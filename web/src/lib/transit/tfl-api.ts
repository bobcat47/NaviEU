// TfL Unified API client — London/UK public transport
// Anonymous access is now behind Cloudflare bot protection and frequently 403s.
// Register a FREE app_key at https://api-portal.tfl.gov.uk and add it in Settings → API Keys.
// Without a key, NaviEU falls back to the Transitous API for UK departures.

const BASE = 'https://api.tfl.gov.uk';

const TFL_KEY_STORAGE = 'navieu_tfl_api_key';

export function getTfLAppKey(): string {
  try {
    return (localStorage.getItem(TFL_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setTfLAppKey(key: string): void {
  try {
    localStorage.setItem(TFL_KEY_STORAGE, key.trim());
  } catch {
    // ignore
  }
}

function withKey(url: string): string {
  const key = getTfLAppKey();
  if (!key) return url;
  return url + (url.includes('?') ? '&' : '?') + 'app_key=' + encodeURIComponent(key);
}

export interface TfLStopPoint {
  id: string;
  naptanId: string;
  commonName: string;
  indicator?: string;
  lat: number;
  lon: number;
  distance?: number;
  modes: string[];
  lines: { id: string; name: string }[];
  stopType: string;
}

export interface TfLArrival {
  id: string;
  lineId: string;
  lineName: string;
  platformName: string;
  destinationName: string;
  destinationNaptanId?: string;
  timeToStation: number; // seconds
  expectedArrival: string;
  towards: string;
  modeName: string;
  currentLocation: string;
  bearing?: number;
}

export interface TfLLineStatus {
  id: string;
  name: string;
  modeName: string;
  lineStatuses: {
    statusSeverity: number;
    statusSeverityDescription: string;
    reason?: string;
  }[];
}

/** Fetch nearby TfL stops by coordinates */
export async function fetchNearbyTfLStops(
  lat: number,
  lon: number,
  radius = 500
): Promise<TfLStopPoint[]> {
  const url = `${BASE}/StopPoint?lat=${lat}&lon=${lon}&stopTypes=NaptanPublicBusCoachTram,NaptanMetroStation,NaptanRailStation&radius=${radius}&returnLines=true&useStopPointHierarchy=true`;
  const res = await fetch(withKey(url), { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`TfL stops error: ${res.status}`);
  const data = await res.json();
  const stops: TfLStopPoint[] = (data.stopPoints || [])
    .filter((s: any) => s.lines?.length > 0)
    .map((s: any) => ({
      id: s.id,
      naptanId: s.naptanId || s.id,
      commonName: s.commonName,
      indicator: s.indicator,
      lat: s.lat,
      lon: s.lon,
      distance: s.distance,
      modes: s.modes || [],
      lines: s.lines || [],
      stopType: s.stopType,
    }));
  // Sort by distance
  return stops.sort((a, b) => (a.distance || 0) - (b.distance || 0));
}

/** Fetch live arrivals for a stop */
export async function fetchTfLArrivals(naptanId: string): Promise<TfLArrival[]> {
  const url = `${BASE}/StopPoint/${encodeURIComponent(naptanId)}/Arrivals`;
  const res = await fetch(withKey(url), { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`TfL arrivals error: ${res.status}`);
  const data = await res.json();
  const arrivals: TfLArrival[] = data.map((a: any) => ({
    id: a.id,
    lineId: a.lineId,
    lineName: a.lineName,
    platformName: a.platformName,
    destinationName: a.destinationName,
    destinationNaptanId: a.destinationNaptanId,
    timeToStation: a.timeToStation,
    expectedArrival: a.expectedArrival,
    towards: a.towards,
    modeName: a.modeName,
    currentLocation: a.currentLocation,
    bearing: a.bearing,
  }));
  // Sort by arrival time
  return arrivals.sort((a, b) => a.timeToStation - b.timeToStation);
}

/** Fetch line status for all Tube / Overground / DLR / Elizabeth line */
export async function fetchTubeStatus(): Promise<TfLLineStatus[]> {
  const url = `${BASE}/Line/Mode/tube,dlr,overground,elizabeth-line,tflrail/Status`;
  const res = await fetch(withKey(url), { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`TfL status error: ${res.status}`);
  const data = await res.json();
  return data.map((l: any) => ({
    id: l.id,
    name: l.name,
    modeName: l.modeName,
    lineStatuses: l.lineStatuses.map((s: any) => ({
      statusSeverity: s.statusSeverity,
      statusSeverityDescription: s.statusSeverityDescription,
      reason: s.reason,
    })),
  }));
}

/** Get colour for a TfL line */
export function getTfLLineColor(lineId: string): string {
  const colors: Record<string, string> = {
    bakerloo: '#B36305',
    central: '#E32017',
    circle: '#FFD300',
    district: '#00782A',
    'hammersmith-city': '#F3A9BB',
    jubilee: '#A0A5A9',
    metropolitan: '#9B0056',
    northern: '#000000',
    piccadilly: '#003688',
    victoria: '#0098D4',
    'waterloo-city': '#95CDBA',
    'elizabeth-line': '#6950A1',
    dlr: '#00A4A7',
    'london-overground': '#EE7C0E',
    tram: '#84B817',
    bus: '#E31937',
    river: '#0072CE',
  };
  return colors[lineId] || '#64748B';
}

/** Format seconds to "2 min" or "Due" */
export function formatCountdown(seconds: number): string {
  if (seconds <= 30) return 'Due';
  const min = Math.ceil(seconds / 60);
  return `${min} min`;
}
