import type { DataClass, EgressDecision, EgressPolicy } from './types';

/**
 * Org egress policy. The org default is the most permissive anything can
 * ever be: local-by-default, cloud only by explicit opt-in, and a hard
 * floor that precise_location may never leave the device. Users/operators
 * may tighten (→ blocked) but never loosen below the org default.
 */
const ORG_DEFAULT: EgressPolicy = {
  classes: {
    precise_location: 'local',
    route: 'local',
    personal: 'local',
    general: 'local',
    public: 'local',
  },
  floors: {
    precise_location: 'local', // cloud is forbidden for this class, always
  },
};

const POLICY_KEY = 'navieu_og_policy';

function clone(): EgressPolicy {
  return {
    classes: { ...ORG_DEFAULT.classes },
    floors: { ...ORG_DEFAULT.floors },
  };
}

function load(): EgressPolicy {
  try {
    const raw = localStorage.getItem(POLICY_KEY);
    if (!raw) return clone();
    const saved = JSON.parse(raw) as EgressPolicy;
    // enforce org default + floors over whatever is stored (tightening-only)
    const policy = clone();
    (Object.keys(policy.classes) as DataClass[]).forEach((c) => {
      const v = saved.classes?.[c];
      if (v === 'cloud') {
        policy.classes[c] = ORG_DEFAULT.floors[c] === 'local' ? 'local' : 'cloud';
      } else if (v === 'blocked' || v === 'local') {
        policy.classes[c] = v;
      }
    });
    return policy;
  } catch {
    return clone();
  }
}

export function getPolicy(): EgressPolicy {
  return load();
}

export function getEgress(dataClass: DataClass): EgressDecision {
  const p = load();
  const floor = p.floors[dataClass];
  const value = p.classes[dataClass];
  if (floor === 'local' && value === 'cloud') return 'local'; // floor enforcement
  return value;
}

export function setEgress(dataClass: DataClass, decision: EgressDecision): boolean {
  const p = load();
  if (decision === 'cloud' && p.floors[dataClass] === 'local') return false; // floor forbids
  if (ORG_DEFAULT.classes[dataClass] === 'local' && decision === 'cloud') {
    // cloud is an explicit opt-in upgrade from the org default: allowed
    p.classes[dataClass] = 'cloud';
  } else {
    p.classes[dataClass] = decision; // local or blocked
  }
  localStorage.setItem(POLICY_KEY, JSON.stringify(p));
  return true;
}

/** Can this decision be applied? (floor enforcement for UI) */
export function canSetEgress(dataClass: DataClass, decision: EgressDecision): boolean {
  if (decision === 'cloud' && ORG_DEFAULT.floors[dataClass] === 'local') return false;
  return true;
}

export const DATA_CLASS_LABELS: Record<DataClass, { label: string; desc: string }> = {
  precise_location: { label: 'Precise GPS', desc: 'Exact coordinates — never leaves this device' },
  route: { label: 'Routes', desc: 'Your planned and recorded journeys' },
  personal: { label: 'Personal data', desc: 'Profile, saved places, search history' },
  general: { label: 'General chat', desc: 'NaviBot conversation text' },
  public: { label: 'Public facts', desc: 'Landmarks and general knowledge' },
};

export const ALL_CLASSES: DataClass[] = ['precise_location', 'route', 'personal', 'general', 'public'];
