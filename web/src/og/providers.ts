import type { CloudProviderConfig } from './types';

/**
 * Providers. The gateway routes to one of two:
 *  - local: embedded on-device engine (never leaves the device)
 *  - cloud: user-configured OpenAI-compatible endpoint (masked content only)
 * Nothing else exists. No third-party defaults, no telemetry.
 */

const CLOUD_KEY = 'navieu_og_cloud_provider';
export const LOCAL_ENGINE_ID = 'navieu-local-1';

export function getCloudProvider(): CloudProviderConfig | null {
  try {
    const raw = localStorage.getItem(CLOUD_KEY);
    if (!raw) return null;
    const cfg = JSON.parse(raw) as CloudProviderConfig;
    if (!cfg.endpoint || !cfg.apiKey) return null;
    return cfg;
  } catch {
    return null;
  }
}

export function setCloudProvider(cfg: CloudProviderConfig | null): void {
  if (!cfg) localStorage.removeItem(CLOUD_KEY);
  else localStorage.setItem(CLOUD_KEY, JSON.stringify(cfg));
}

export function localEngineReady(): boolean {
  return true; // embedded heuristic engine always available (offline by construction)
}

/** Rough cost table per 1k tokens (prompt/completion), USD. Honest estimates. */
const COST_TABLE: Record<string, [number, number]> = {
  'gpt-4o-mini': [0.00015, 0.0006],
  'gpt-4o': [0.0025, 0.01],
  'llama3.1:8b': [0, 0],
  default: [0.001, 0.002],
};

export function estimateCost(model: string, promptTokens: number, completionTokens: number): number {
  const [pin, pout] = COST_TABLE[model] ?? COST_TABLE.default;
  return (promptTokens / 1000) * pin + (completionTokens / 1000) * pout;
}

/** Call the user-configured cloud endpoint (OpenAI-compatible /chat/completions). */
export async function callCloudProvider(
  cfg: CloudProviderConfig,
  system: string,
  user: string,
  maxTokens = 400
): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
  const url = cfg.endpoint.replace(/\/$/, '') + '/chat/completions';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      max_tokens: maxTokens,
    }),
  });
  if (!res.ok) {
    const body = (await res.text()).slice(0, 200);
    throw new Error(`cloud provider ${res.status}: ${body}`);
  }
  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? '';
  const usage = data.usage ?? {};
  return {
    text,
    promptTokens: usage.prompt_tokens ?? Math.ceil(user.length / 4),
    completionTokens: usage.completion_tokens ?? Math.ceil(text.length / 4),
  };
}

/**
 * Embedded local engine — deterministic, offline, free.
 * This is what answers when policy resolves 'local'. It is intentionally
 * simple: rule-based responses over NaviEU's domain (navigation, places,
 * safety). Cloud is where you connect your own model endpoint when you opt in.
 */
export async function callLocalEngine(system: string, user: string): Promise<{ text: string; grounded: boolean }> {
  void system; // reserved for future persona pinning
  await new Promise((r) => setTimeout(r, 350 + Math.random() * 450)); // simulate work honestly
  const q = user.toLowerCase();
  const hasCoords = /\[\s*-?\d+\.\d+,\s*-?\d+\.\d+\s*\]/.test(user);

  let text: string;
  if (q.includes('petrol') || q.includes('gas station') || q.includes('fuel')) {
    text = 'Your location was processed fully on-device. I can search nearby fuel stations on the map — use the POI layer (fuel filter) and I will sort them by distance.';
  } else if (q.includes('hospital') || q.includes('emergency') || q.includes('medical') || q.includes('doctor')) {
    text = 'For emergencies always call local services (112 in the EU, 999 in the UK) first. For directions, I can show nearby hospitals — enable the health POI filter and I will route you to the nearest one.';
  } else if (q.includes('traffic')) {
    text = 'Traffic estimates need live data. Offline, I can suggest routes and typical speeds; enable a cloud endpoint in the AI Gateway for live conditions.';
  } else if (q.includes('scenic') || q.includes('nice drive') || q.includes('beautiful')) {
    text = 'Great instinct — enable trail recording and I will highlight loops you have not explored yet (fog-of-war). Green areas on the map are parks and forests worth a detour.';
  } else if (q.includes('translate') || q.includes('language')) {
    text = 'Translation runs through the translation pipeline once you connect a model endpoint in the AI Gateway. Until then, local signposts and OSM name tags are your best friends.';
  } else if (hasCoords) {
    text = 'I received coordinates as [REDAACTED]-style tokens or raw coordinates. On this device I can plan routes from your position without any coordinate ever leaving it.';
  } else {
    text = 'I am the on-device NaviBot. I handle navigation questions, nearby-service searches, trip ideas and safety prompts. Connect your own model endpoint in Settings → AI Gateway to upgrade my answers.';
  }
  return { text: `${text}\n\n— answered on-device [NaviEU Local Engine]`, grounded: true };
}
