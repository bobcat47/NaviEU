import { useState, useEffect, useCallback, useRef } from 'react';
import {
  fetchNearbyTfLStops,
  fetchTfLArrivals,
  fetchTubeStatus,
  getTfLAppKey,
  type TfLStopPoint,
  type TfLArrival,
  type TfLLineStatus,
} from '@/lib/transit/tfl-api';
import {
  fetchTransitousNearbyStops,
  fetchTransitousDepartures,
  type TransitousStop,
  type TransitousDeparture,
} from '@/lib/transit/transitous-api';

type Region = 'auto' | 'uk' | 'czech';

export interface PublicTransportData {
  region: Region;
  isLoading: boolean;
  error: string | null;
  /** True when TfL failed and we fell back to Transitous for UK data */
  usingTransitousFallback: boolean;
  tflKeyMissing: boolean;
  // TfL (UK, key required)
  tflStops: TfLStopPoint[];
  tflArrivals: TfLArrival[];
  selectedTfLStop: TfLStopPoint | null;
  tubeStatus: TfLLineStatus[];
  // Transitous (Europe-wide)
  trStops: TransitousStop[];
  trDepartures: TransitousDeparture[];
  selectedTrStop: TransitousStop | null;
  lastUpdated: number;
}

function detectRegion(lat: number, lon: number): Region {
  // UK bounding box (rough)
  if (lat >= 49.9 && lat <= 60.9 && lon >= -8.6 && lon <= 1.8) return 'uk';
  // Czech Republic bounding box (rough)
  if (lat >= 48.5 && lat <= 51.1 && lon >= 12.0 && lon <= 18.9) return 'czech';
  return 'czech'; // Transitous covers all of Europe
}

export function usePublicTransport(lat: number | null, lon: number | null, enabled: boolean) {
  const [state, setState] = useState<PublicTransportData>({
    region: 'auto',
    isLoading: false,
    error: null,
    usingTransitousFallback: false,
    tflKeyMissing: false,
    tflStops: [],
    tflArrivals: [],
    selectedTfLStop: null,
    tubeStatus: [],
    trStops: [],
    trDepartures: [],
    selectedTrStop: null,
    lastUpdated: 0,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const loadNearbyStops = useCallback(
    async (forceRegion?: Region) => {
      if (lat == null || lon == null) return;

      setState((s) => ({ ...s, isLoading: true, error: null }));

      try {
        const region = forceRegion || detectRegion(lat, lon);

        if (region === 'uk') {
          const hasKey = !!getTfLAppKey();
          if (hasKey) {
            // Try TfL first — with a registered key it passes Cloudflare
            try {
              const [stops, status] = await Promise.all([
                fetchNearbyTfLStops(lat, lon, 600),
                fetchTubeStatus().catch(() => []),
              ]);
              setState((s) => ({
                ...s,
                region,
                tflStops: stops.slice(0, 12),
                tubeStatus: status,
                tflArrivals: [],
                selectedTfLStop: null,
                trStops: [],
                trDepartures: [],
                selectedTrStop: null,
                isLoading: false,
                usingTransitousFallback: false,
                tflKeyMissing: false,
                lastUpdated: Date.now(),
              }));
              return;
            } catch {
              // fall through to Transitous
            }
          }

          // Transitous fallback (also the primary path when no TfL key is set)
          const stops = await fetchTransitousNearbyStops(lat, lon, 400);
          setState((s) => ({
            ...s,
            region,
            trStops: stops.slice(0, 12),
            trDepartures: [],
            selectedTrStop: null,
            tflStops: [],
            tflArrivals: [],
            selectedTfLStop: null,
            tubeStatus: [],
            isLoading: false,
            usingTransitousFallback: true,
            tflKeyMissing: !hasKey,
            lastUpdated: Date.now(),
          }));
        } else {
          // Czech / all of Europe — Transitous
          const stops = await fetchTransitousNearbyStops(lat, lon, 400);
          setState((s) => ({
            ...s,
            region,
            trStops: stops.slice(0, 12),
            tflStops: [],
            tflArrivals: [],
            selectedTfLStop: null,
            tubeStatus: [],
            isLoading: false,
            usingTransitousFallback: false,
            tflKeyMissing: false,
            lastUpdated: Date.now(),
          }));
        }
      } catch (err: any) {
        setState((s) => ({
          ...s,
          isLoading: false,
          error: err?.message || 'Failed to load transport data',
        }));
      }
    },
    [lat, lon]
  );

  const selectTfLStop = useCallback(async (stop: TfLStopPoint) => {
    setState((s) => ({ ...s, selectedTfLStop: stop, tflArrivals: [], isLoading: true, error: null }));
    try {
      const arrivals = await fetchTfLArrivals(stop.naptanId);
      setState((s) => ({
        ...s,
        tflArrivals: arrivals.slice(0, 20),
        isLoading: false,
        lastUpdated: Date.now(),
      }));
    } catch (err: any) {
      setState((s) => ({
        ...s,
        isLoading: false,
        error: err?.message || 'Failed to load arrivals',
      }));
    }
  }, []);

  const selectTrStop = useCallback(async (stop: TransitousStop) => {
    setState((s) => ({ ...s, selectedTrStop: stop, trDepartures: [], isLoading: true, error: null }));
    try {
      const departures = await fetchTransitousDepartures(stop.parentId, 15);
      setState((s) => ({
        ...s,
        trDepartures: departures,
        isLoading: false,
        lastUpdated: Date.now(),
      }));
    } catch (err: any) {
      setState((s) => ({
        ...s,
        isLoading: false,
        error: err?.message || 'Failed to load departures',
      }));
    }
  }, []);

  const refresh = useCallback(async () => {
    if (state.selectedTfLStop) {
      await selectTfLStop(state.selectedTfLStop);
    } else if (state.selectedTrStop) {
      await selectTrStop(state.selectedTrStop);
    } else {
      await loadNearbyStops();
    }
  }, [state.selectedTfLStop, state.selectedTrStop, selectTfLStop, selectTrStop, loadNearbyStops]);

  const backToStops = useCallback(() => {
    setState((s) => ({
      ...s,
      selectedTfLStop: null,
      selectedTrStop: null,
      tflArrivals: [],
      trDepartures: [],
      error: null,
    }));
  }, []);

  // Auto-refresh arrivals every 30 seconds
  useEffect(() => {
    if (!enabled) {
      clearAutoRefresh();
      return;
    }

    if (state.selectedTfLStop || state.selectedTrStop) {
      intervalRef.current = setInterval(() => {
        refresh();
      }, 30000);
    } else {
      clearAutoRefresh();
    }

    return () => clearAutoRefresh();
  }, [enabled, state.selectedTfLStop, state.selectedTrStop, refresh, clearAutoRefresh]);

  // Initial load when enabled and coords available
  useEffect(() => {
    if (!enabled || lat == null || lon == null) return;
    loadNearbyStops();
  }, [enabled, lat, lon, loadNearbyStops]);

  return {
    ...state,
    loadNearbyStops,
    selectTfLStop,
    selectTrStop,
    refreshArrivals: refresh,
    backToStops,
    setRegion: (r: Region) => loadNearbyStops(r),
  };
}
