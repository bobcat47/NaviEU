/**
 * OGAC-style governed AI layer for NaviEU.
 * Architecture adapted from off-grid-ai/OGAC (governance spine concepts:
 * gateway, pipelines, egress policy, guardrails, audit, observability),
 * re-implemented as an original client-side control layer. No OGAC code
 * is copied; OGAC is server-side (Next.js/Postgres/Keycloak) and this is
 * the faithful on-device analogue for a privacy-first PWA.
 */

/** What kind of data a call carries. The egress leash resolves per class. */
export type DataClass =
  | 'precise_location' // exact GPS coords — hardest floor
  | 'route'            // route geometry, waypoints
  | 'personal'         // profile, saved places, history
  | 'general'          // free-text chat
  | 'public';          // landmarks, general knowledge

/** Where a call may run. 'blocked' is a tightening, never a loosening. */
export type EgressDecision = 'local' | 'cloud' | 'blocked';

export interface EgressPolicy {
  /** per data-class decision; org default = everything local, cloud is opt-in */
  classes: Record<DataClass, EgressDecision>;
  /** hard floor nobody can loosen: precise_location may never leave the device */
  floors: Partial<Record<DataClass, EgressDecision>>;
}

export interface GuardrailConfig {
  /** regex PII floor is always on and cannot be disabled */
  regexPiiFloor: true;
  /** optional ML content scanner (LLM-Guard-compatible /analyze endpoint) */
  mlScannerUrl: string | null;
  /** fail-closed when the scanner is configured but unreachable */
  mlScannerFailClosed: boolean;
}

export interface PipelineDef {
  id: string;
  name: string;
  description: string;
  dataClass: DataClass;
  /** citations required → judge scores groundedness */
  citesRequired: boolean;
  guardrails: string[];
}

export interface CloudProviderConfig {
  endpoint: string; // OpenAI-compatible base URL
  apiKey: string;
  model: string;
}

export type RunOutcome =
  | 'success'
  | 'blocked_policy'
  | 'blocked_guardrail'
  | 'not_configured'
  | 'provider_error';

export interface AuditRun {
  id?: number;
  ts: number;
  pipeline: string;
  dataClass: DataClass;
  decision: EgressDecision;
  outcome: RunOutcome;
  /** milliseconds, -1 when blocked before a provider call */
  latencyMs: number;
  promptMasked: string;
  response: string;
  /** judge result: 'pass' | 'uncited' | 'flagged:<reason>' */
  judge: string;
  piiRedactions: number;
  estCostUsd: number;
  prevHash: string;
  hash: string;
  signature: string;
}

export interface GatewayResult {
  outcome: RunOutcome;
  text: string;
  decision: EgressDecision;
  judge: string;
  piiRedactions: number;
  latencyMs: number;
  estCostUsd: number;
}

export interface PipelineStats {
  calls: number;
  blocked: number;
  cloudCalls: number;
  totalLatencyMs: number;
  estCostUsd: number;
}
