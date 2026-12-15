import { getEgress } from './policy';
import { maskPII } from './pii';
import { appendRun } from './audit';
import { recordRun } from './observability';
import { getPipeline } from './pipelines';
import { callCloudProvider, callLocalEngine, estimateCost, getCloudProvider } from './providers';
import type { GatewayResult } from './types';

/**
 * The Gateway: one governed door between NaviEU and every model.
 *
 * Every call flows:  policy (egress leash) → guardrails (PII floor, optional ML)
 *                  → provider (local-by-default, cloud only by opt-in)
 *                  → judge → audit (append-only, signed) → observability.
 *
 * Adapted from OGAC's governance spine; re-implemented for on-device operation.
 */

const SYSTEM_PROMPTS: Record<string, string> = {
  'navibot-qa':
    'You are NaviBot, the on-device navigation assistant for NaviEU, a privacy-first European navigation app. Answer concisely for drivers and hikers. Never request or expose precise user coordinates. Cite the feature or data source you relied on in [brackets].',
  'trip-planning':
    'You are the NaviEU trip planner. Suggest realistic multi-stop itineraries in Europe using only place names and durations; never include raw coordinates. Cite assumptions in [brackets].',
  translation:
    'You are the NaviEU translator. Translate the user text faithfully. Preserve place names. No commentary.',
};

export interface OgRunInput {
  pipelineId: string;
  prompt: string;
  /** override the pipeline's class, e.g. when the prompt embeds coordinates */
  dataClassOverride?: Parameters<typeof getEgress>[0];
}

async function maybeMlScan(text: string): Promise<{ blocked: boolean; reason: string } | null> {
  const url = getMlScannerUrl();
  if (!url) return null;
  try {
    const res = await fetch(url.replace(/\/$/, '') + '/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(`scanner ${res.status}`);
    const data = await res.json();
    if (data.blocked) return { blocked: true, reason: data.reason ?? 'content policy' };
    return null;
  } catch (err) {
    return { blocked: true, reason: `ML scanner unreachable (${String(err).slice(0, 40)}), fail-closed` };
  }
}

export function getMlScannerUrl(): string | null {
  try {
    return localStorage.getItem('navieu_og_ml_scanner') || null;
  } catch {
    return null;
  }
}

export function setMlScannerUrl(url: string | null): void {
  if (url) localStorage.setItem('navieu_og_ml_scanner', url);
  else localStorage.removeItem('navieu_og_ml_scanner');
}

/** Local, heuristic judge (OGAC's eval spine, on-device form). */
function judgeAnswer(pipelineId: string, response: string, citesRequired: boolean): string {
  void pipelineId; // reserved per-pipeline eval hooks
  if (!citesRequired) return 'pass';
  const hasCite = /\[.*\]/.test(response);
  const suspicious = /i('m| am) sorry, i can('t|not)/i.test(response) && /(hack|bomb|weapon|illegal)/i.test(response);
  if (suspicious) return 'flagged:suspicious-content';
  return hasCite ? 'pass' : 'uncited';
}

export async function ogRun(input: OgRunInput): Promise<GatewayResult> {
  const started = performance.now();
  const pipeline = getPipeline(input.pipelineId);
  if (!pipeline) {
    throw new Error(`unknown pipeline '${input.pipelineId}'`);
  }
  const dataClass = input.dataClassOverride ?? pipeline.dataClass;

  // 1. EGRESS LEASH — resolve where this call may run
  const decision = getEgress(dataClass);

  const fail = async (outcome: GatewayResult['outcome'], text: string): Promise<GatewayResult> => {
    const latencyMs = Math.round(performance.now() - started);
    const result: GatewayResult = { outcome, text, decision, judge: 'not-run', piiRedactions: 0, latencyMs, estCostUsd: 0 };
    await appendRun({
      ts: Date.now(), pipeline: pipeline.id, dataClass, decision, outcome, latencyMs,
      promptMasked: input.prompt.slice(0, 400), response: text.slice(0, 800),
      judge: 'not-run', piiRedactions: 0, estCostUsd: 0,
    });
    recordRun(pipeline.id, { latencyMs, estCostUsd: 0, blocked: outcome === 'blocked_policy' || outcome === 'blocked_guardrail' ? 1 : 0 });
    return result;
  };

  if (decision === 'blocked') {
    return fail('blocked_policy',
      'Blocked by org policy: this data class is not permitted to reach any model. Tightening came from your AI Gateway settings.');
  }

  // 2. GUARDRAILS — PII floor always runs before anything else
  const masked = maskPII(input.prompt);
  const scan = await maybeMlScan(masked.text);
  if (scan?.blocked) {
    return fail('blocked_guardrail', `Guardrail blocked the request: ${scan.reason}.`);
  }

  // 3. PROVIDER
  let responseText = '';
  let grounded = true;
  let estCostUsd = 0;
  let cloud = false;

  if (decision === 'cloud') {
    const cfg = getCloudProvider();
    if (!cfg) {
      return fail('not_configured',
        'Policy allows cloud for this data class, but no cloud endpoint is configured. Add one in Settings → AI Gateway → Cloud provider. Fail-closed by design.');
    }
    try {
      const out = await callCloudProvider(cfg, SYSTEM_PROMPTS[pipeline.id] ?? '', masked.text);
      responseText = out.text;
      estCostUsd = estimateCost(cfg.model, out.promptTokens, out.completionTokens);
      cloud = true;
    } catch (err) {
      return fail('provider_error', `Cloud provider failed: ${String(err).slice(0, 160)}. Nothing was retried silently — this run is in the audit log.`);
    }
  } else {
    const out = await callLocalEngine(SYSTEM_PROMPTS[pipeline.id] ?? '', masked.text);
    responseText = out.text;
    grounded = out.grounded;
  }

  // 4. JUDGE (out of band)
  const judge = grounded ? judgeAnswer(pipeline.id, responseText, pipeline.citesRequired) : 'flagged:ungrounded';

  const latencyMs = Math.round(performance.now() - started);
  await appendRun({
    ts: Date.now(), pipeline: pipeline.id, dataClass, decision, outcome: 'success', latencyMs,
    promptMasked: masked.text.slice(0, 400), response: responseText.slice(0, 800),
    judge, piiRedactions: masked.redactions, estCostUsd,
  });
  recordRun(pipeline.id, { latencyMs, estCostUsd, cloudCalls: cloud ? 1 : 0 });

  return { outcome: 'success', text: responseText, decision, judge, piiRedactions: masked.redactions, latencyMs, estCostUsd };
}

export { PIPELINES } from './pipelines';
export { getPolicy, getEgress, setEgress, canSetEgress, DATA_CLASS_LABELS, ALL_CLASSES } from './policy';
export { maskPII } from './pii';
export { recentRuns, verifyAuditChain, clearAuditLog, countRuns } from './audit';
export { getStats, resetStats, totals } from './observability';
export { getCloudProvider, setCloudProvider, localEngineReady } from './providers';
