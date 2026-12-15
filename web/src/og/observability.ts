import type { PipelineStats } from './types';

/**
 * Observability / FinOps-lite. Per-pipeline counters kept in localStorage.
 * Tracks the full run lifecycle: calls, blocks, cloud egress, latency, est. cost.
 */
const STATS_KEY = 'navieu_og_stats';

export function getStats(): Record<string, PipelineStats> {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function recordRun(
  pipeline: string,
  patch: Partial<Pick<PipelineStats, 'blocked' | 'cloudCalls'>> & { latencyMs: number; estCostUsd: number }
): void {
  const stats = getStats();
  const s: PipelineStats = stats[pipeline] ?? { calls: 0, blocked: 0, cloudCalls: 0, totalLatencyMs: 0, estCostUsd: 0 };
  s.calls += 1;
  if (patch.blocked) s.blocked += 1;
  if (patch.cloudCalls) s.cloudCalls += 1;
  s.totalLatencyMs += Math.max(0, patch.latencyMs);
  s.estCostUsd += patch.estCostUsd;
  stats[pipeline] = s;
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

export function resetStats(): void {
  localStorage.removeItem(STATS_KEY);
}

export function totals(stats: Record<string, PipelineStats>) {
  const values = Object.values(stats);
  const calls = values.reduce((a, v) => a + v.calls, 0);
  const blocked = values.reduce((a, v) => a + v.blocked, 0);
  const cloudCalls = values.reduce((a, v) => a + v.cloudCalls, 0);
  const cost = values.reduce((a, v) => a + v.estCostUsd, 0);
  const lat = values.reduce((a, v) => a + v.totalLatencyMs, 0);
  return { calls, blocked, cloudCalls, cost, avgLatencyMs: calls ? lat / calls : 0 };
}
