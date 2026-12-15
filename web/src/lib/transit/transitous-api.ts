// Transitous API client — community-run MOTIS instance covering all of Europe
// Free for open-source projects, no API key, CORS-enabled
// Docs: https://transitous.org/api/ — data sources: transitous.org/sources

const BASE = 'https://api.transitous.org/api';

export interface TransitousStop {
  stopId: string;       // platform-level id
  parentId: string;     // station-level id (use this for departures)
  name: string;
  lat: number;
  lon: number;
  modes: string[];
  nextDeparture?: TransitousDeparture;
  distance?: number;    // metres from query center (computed client-side)
}

export interface TransitousDeparture {
  stopId: string;
  stopName: string;
  mode: string;
  headsign: string;
  routeShortName: string;
  routeColor?: string;
  agencyName?: string;
  departure: string;          // ISO 8601, real-time if available
  scheduledDeparture: string; // ISO 8601
  track?: string;
  cancelled: boolean;
  realTime: boolean;
  delaySeconds: number;
}

interface TransitousPlace {
  name: string;
  stopId: string;
  parentId?: string;
  lat?: number;
  lon?: number;
  scheduledTrack?: string;
  track?: string;
}

interface TransitousStopTime {
  place: TransitousPlace;
  mode: string;
  realTime: boolean;
  headsign?: string;
  agencyName?: string;
  routeShortName?: string;
  routeColor?: string;
  displayName?: string;
  cancelled: boolean;
  tripCancelled: boolean;
  departure?: string;
  scheduledDeparture?: string;
}

interface TransitousStopTimesResponse {
  stopTimes: TransitousStopTime[];
}

function headers(): HeadersInit {
  // Browsers can't set User-Agent on fetch; Transitous accepts the Referer
  // header from browser apps of open-source projects instead.
  return { Accept: 'application/json' };
}

/** Compute great-circle distance in metres */
function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/** Nearby stops with their next departure, deduplicated by station */
export async function fetchTransitousNearbyStops(
  lat: number,
  lon: number,
  radius = 400
): Promise<TransitousStop[]> {
  const n = 40; // plenty to group into distinct stops
  const url = `${BASE}/v6/stoptimes?center=${lat},${lon}&radius=${radius}&n=${n}`;
  const res = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Transitous nearby error: ${res.status}`);
  const data: TransitousStopTimesResponse = await res.json();

  const byStation = new Map<string, TransitousStop>();

  for (const st of data.stopTimes || []) {
    const parentId = st.place.parentId || st.place.stopId;
    const existing = byStation.get(parentId);
    const departure: TransitousDeparture = mapStopTime(st);

    if (!existing) {
      byStation.set(parentId, {
        stopId: st.place.stopId,
        parentId,
        name: st.place.name,
        lat: st.place.lat ?? lat,
        lon: st.place.lon ?? lon,
        modes: [st.mode],
        nextDeparture: departure,
        distance: st.place.lat != null && st.place.lon != null
          ? haversine(lat, lon, st.place.lat, st.place.lon)
          : undefined,
      });
    } else {
      if (!existing.modes.includes(st.mode)) existing.modes.push(st.mode);
    }
  }

  return [...byStation.values()].sort(
    (a, b) => (a.distance ?? 99999) - (b.distance ?? 99999)
  );
}

/** Departures for a station (use parentId — returns all platforms) */
export async function fetchTransitousDepartures(
  stopId: string,
  count = 15
): Promise<TransitousDeparture[]> {
  const url = `${BASE}/v6/stoptimes?stopId=${encodeURIComponent(stopId)}&n=${count}`;
  const res = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Transitous departures error: ${res.status}`);
  const data: TransitousStopTimesResponse = await res.json();

  return (data.stopTimes || []).map(mapStopTime).sort(
    (a, b) => new Date(a.departure).getTime() - new Date(b.departure).getTime()
  );
}

/** Search stops by name */
export async function searchTransitousStops(query: string): Promise<TransitousStop[]> {
  const url = `${BASE}/v1/geocode?text=${encodeURIComponent(query)}&type=STOP`;
  const res = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Transitous search error: ${res.status}`);
  const data = await res.json();
  return (data || []).slice(0, 10).map((m: any) => ({
    stopId: m.id,
    parentId: m.id,
    name: m.name,
    lat: m.lat,
    lon: m.lon,
    modes: m.modes || [],
  }));
}

function mapStopTime(st: TransitousStopTime): TransitousDeparture {
  const dep = st.departure || st.scheduledDeparture || new Date().toISOString();
  const sched = st.scheduledDeparture || dep;
  return {
    stopId: st.place.stopId,
    stopName: st.place.name,
    mode: st.mode,
    headsign: st.headsign || '',
    routeShortName: st.routeShortName || st.displayName || '',
    routeColor: st.routeColor,
    agencyName: st.agencyName,
    departure: dep,
    scheduledDeparture: sched,
    track: st.place.track || st.place.scheduledTrack,
    cancelled: st.cancelled || st.tripCancelled,
    realTime: st.realTime,
    delaySeconds: Math.max(0, Math.round((new Date(dep).getTime() - new Date(sched).getTime()) / 1000)),
  };
}

/** Countdown like "Due" / "4 min" */
export function formatTransitousCountdown(isoTime: string): string {
  const diffSec = Math.round((new Date(isoTime).getTime() - Date.now()) / 1000);
  if (diffSec <= 60) return 'Due';
  return `${Math.ceil(diffSec / 60)} min`;
}

/** Delay label */
export function formatTransitousDelay(delaySeconds: number, realTime: boolean): string {
  if (!realTime || delaySeconds < 60) return realTime ? 'On time' : 'Scheduled';
  const min = Math.round(delaySeconds / 60);
  return `+${min} min`;
}

/** Mode icon */
export function getModeIcon(mode: string): string {
  switch (mode) {
    case 'TRAM': return '🚊';
    case 'SUBWAY': case 'METRO': return '🚇';
    case 'BUS': case 'COACH': return '🚌';
    case 'REGIONAL_RAIL': case 'LONG_DISTANCE': case 'NIGHT_RAIL': return '🚆';
    case 'SUBURBAN': return '🚉';
    case 'FERRY': return '⛴️';
    default: return '🚂';
  }
}

/** Mode colour for badges */
export function getModeColor(mode: string): string {
  switch (mode) {
    case 'TRAM': return '#e5484d';
    case 'SUBWAY': case 'METRO': return '#f76b15';
    case 'BUS': return '#0091ff';
    case 'REGIONAL_RAIL': return '#30a46c';
    case 'LONG_DISTANCE': return '#8e4ec6';
    case 'NIGHT_RAIL': return '#5b5bd6';
    case 'SUBURBAN': return '#12a594';
    case 'FERRY': return '#0ea5e9';
    default: return '#64748B';
  }
}
