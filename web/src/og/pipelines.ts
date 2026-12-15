import type { PipelineDef } from './types';

/**
 * Pipelines: model + guardrails + evals bound once to a use case.
 * NaviEU ships three; each carries its own data class and citation rule.
 */
export const PIPELINES: PipelineDef[] = [
  {
    id: 'navibot-qa',
    name: 'NaviBot Q&A',
    description: 'Answers navigation, services and safety questions with grounded, cited replies.',
    dataClass: 'general',
    citesRequired: true,
    guardrails: ['pii_floor', 'judge_groundedness'],
  },
  {
    id: 'trip-planning',
    name: 'Trip Planning',
    description: 'Multi-stop itineraries from your saved places and routes.',
    dataClass: 'route',
    citesRequired: true,
    guardrails: ['pii_floor', 'judge_groundedness'],
  },
  {
    id: 'translation',
    name: 'Translation',
    description: 'On-trip phrase and sign translation across 24 European languages.',
    dataClass: 'general',
    citesRequired: false,
    guardrails: ['pii_floor', 'ml_scanner'],
  },
];

export function getPipeline(id: string): PipelineDef | undefined {
  return PIPELINES.find((p) => p.id === id);
}
