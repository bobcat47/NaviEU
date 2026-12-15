import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Navigation, X, ArrowUpDown, Car, Footprints, Bike, Bus,
  Loader2, MapPin, Circle, ChevronLeft, Share, Bookmark,
  Star, Route,
} from 'lucide-react';
import type { RoutingState, TransportMode, ValhallaRoute, RouteSummary, TurnInstruction, NominatimResult } from '@/types/map';
import { cn } from '@/lib/utils';

interface RoutingPanelProps {
  state: RoutingState;
  onStateChange: (state: RoutingState) => void;
  onRouteCalculate: (route: ValhallaRoute | null) => void;
  route: ValhallaRoute | null;
  onStartNavigation: () => void;
  origin: NominatimResult | null;
  destination: NominatimResult | null;
  onOriginChange: (origin: NominatimResult | null) => void;
  onDestinationChange: (dest: NominatimResult | null) => void;
  userLocation: { lat: number; lon: number } | null;
  isAiRouting: boolean;
  onToggleAiRouting: () => void;
  onZoomToRoute?: () => void;
}

const MODES: { key: TransportMode; icon: React.ReactNode; label: string }[] = [
  { key: 'auto', icon: <Car size={18} />, label: 'Drive' },
  { key: 'pedestrian', icon: <Footprints size={18} />, label: 'Walk' },
  { key: 'bicycle', icon: <Bike size={18} />, label: 'Cycle' },
  { key: 'bus', icon: <Bus size={18} />, label: 'Transit' },
];

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.ceil((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins} min`;
}

function formatDistance(miles: number, metric: boolean): string {
  if (metric) {
    const km = miles * 1.60934;
    if (km >= 10) return `${Math.round(km)} km`;
    return `${km.toFixed(1)} km`;
  }
  if (miles >= 10) return `${Math.round(miles)} miles`;
  return `${miles.toFixed(1)} miles`;
}

function getTurnIcon(type: number): string {
  const turnMap: Record<number, string> = {
    1: 'straight', 2: 'slight-right', 3: 'right', 4: 'sharp-right',
    5: 'u-turn', 6: 'sharp-left', 7: 'left', 8: 'slight-left',
    9: 'straight', 10: 'straight', 11: 'roundabout', 12: 'roundabout',
    15: 'destination',
  };
  return turnMap[type] || 'straight';
}

function getAiRoutePreference(isAi: boolean, mode: TransportMode): Record<string, unknown> {
  if (!isAi) return {};
  if (mode === 'auto') return { use_highways: 0.3, use_tolls: 0.5 };
  if (mode === 'pedestrian') return { use_hills: 0.8, shortest: false };
  if (mode === 'bicycle') return { use_roads: 0.3, use_hills: 0.6 };
  return {};
}

export default function RoutingPanel({
  state,
  onStateChange,
  onRouteCalculate,
  route,
  onStartNavigation,
  onOriginChange,
  onDestinationChange,
  userLocation,
  isAiRouting,
  onToggleAiRouting,
}: RoutingPanelProps) {
  const [mode, setMode] = useState<TransportMode>('auto');
  const [originText, setOriginText] = useState('');
  const [destText, setDestText] = useState('');
  const [calculating, setCalculating] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [instructions, setInstructions] = useState<TurnInstruction[]>([]);
  const [showOptions, setShowOptions] = useState(false);
  const [avoidTolls, setAvoidTolls] = useState(false);
  const [avoidHighways, setAvoidHighways] = useState(false);
  const [preferScenic, setPreferScenic] = useState(false);
  const originDebounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  const destDebounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [originResults, setOriginResults] = useState<NominatimResult[]>([]);
  const [destResults, setDestResults] = useState<NominatimResult[]>([]);
  const [showOriginDropdown, setShowOriginDropdown] = useState(false);
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [altRoutes, setAltRoutes] = useState<Array<{ time: number; distance: number; label: string }>>([]);

  // Auto-fill origin with user location
  useEffect(() => {
    if (userLocation && !originText) {
      setOriginText('Your location');
    }
  }, [userLocation]);

  const searchNominatim = useCallback(async (query: string, setter: React.Dispatch<React.SetStateAction<NominatimResult[]>>) => {
    if (!query.trim() || query === 'Your location') { setter([]); return; }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=4&addressdetails=1`,
        { headers: { 'Accept-Language': 'en-GB' } }
      );
      const data = await res.json();
      setter(data || []);
    } catch {
      setter([]);
    }
  }, []);

  useEffect(() => {
    if (originDebounce.current) clearTimeout(originDebounce.current);
    originDebounce.current = setTimeout(() => searchNominatim(originText, setOriginResults), 400);
  }, [originText, searchNominatim]);

  useEffect(() => {
    if (destDebounce.current) clearTimeout(destDebounce.current);
    destDebounce.current = setTimeout(() => searchNominatim(destText, setDestResults), 400);
  }, [destText, searchNominatim]);

  const calculateRoute = useCallback(async () => {
    const originLat = originText === 'Your location' && userLocation
      ? userLocation.lat
      : null;
    const originLon = originText === 'Your location' && userLocation
      ? userLocation.lon
      : null;

    if ((!originLat || !originLon) && !originText) return;
    if (!destText) return;

    setCalculating(true);

    try {
      let oLat = originLat;
      let oLon = originLon;

      // If origin is not user location, geocode it
      if (!oLat || !oLon) {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(originText)}&limit=1`,
          { headers: { 'Accept-Language': 'en-GB' } }
        );
        const data = await res.json();
        if (!data?.[0]) { setCalculating(false); return; }
        oLat = parseFloat(data[0].lat);
        oLon = parseFloat(data[0].lon);
      }

      // Geocode destination
      const dRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destText)}&limit=1`,
        { headers: { 'Accept-Language': 'en-GB' } }
      );
      const dData = await dRes.json();
      if (!dData?.[0]) { setCalculating(false); return; }
      const dLat = parseFloat(dData[0].lat);
      const dLon = parseFloat(dData[0].lon);

      const costingMode = mode === 'bus' ? 'bus' : mode;
      const aiPrefs = getAiRoutePreference(isAiRouting, mode);
      const costingOpts: Record<string, unknown> = {};
      if (avoidTolls) costingOpts.toll_booths = 1;
      if (avoidHighways) costingOpts.use_highways = 0.1;
      if (preferScenic) costingOpts.use_roads = 0.3;
      if (isAiRouting) Object.assign(costingOpts, aiPrefs);

      const requestBody = {
        locations: [{ lat: oLat, lon: oLon }, { lat: dLat, lon: dLon }],
        costing: costingMode,
        directions_options: { units: 'miles', language: 'en-GB' },
        ...(Object.keys(costingOpts).length > 0 ? { costing_options: { [costingMode]: costingOpts } } : {}),
      };

      const response = await fetch('https://valhalla1.openstreetmap.de/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const valhallaRoute: ValhallaRoute = await response.json();

      if (valhallaRoute.trip?.status === 0) {
        onRouteCalculate(valhallaRoute);
        const summary = valhallaRoute.trip.summary;
        setRouteSummary({
          time: summary.time,
          distance: summary.length,
          hasToll: summary.has_toll,
          hasHighway: summary.has_highway,
        });

        // Generate instructions
        const legs = valhallaRoute.trip.legs;
        const allInstructions: TurnInstruction[] = [];
        legs.forEach((leg) => {
          leg.maneuvers.forEach((m) => {
            allInstructions.push({
              type: m.type,
              instruction: m.instruction,
              streetName: m.street_names?.[0] || '',
              distance: m.length,
              time: m.time,
              icon: getTurnIcon(m.type),
            });
          });
        });
        setInstructions(allInstructions);

        // Simulated alternative routes
        setAltRoutes([
          { time: summary.time * 1.15, distance: summary.length * 0.92, label: 'Scenic' },
          { time: summary.time * 0.98, distance: summary.length * 1.05, label: 'Fastest' },
        ]);

        onStateChange('preview');

        // Fly map to route bounds
        // This is handled by parent via route change
      }
    } catch (err) {
      console.error('Route calculation failed:', err);
    } finally {
      setCalculating(false);
    }
  }, [originText, destText, mode, userLocation, isAiRouting, avoidTolls, avoidHighways, preferScenic, onRouteCalculate, onStateChange]);

  const handleSwap = () => {
    const tmp = originText;
    setOriginText(destText);
    setDestText(tmp);
  };

  if (state === 'collapsed') {
    return (
      <button
        onClick={() => onStateChange('active')}
        className="fixed z-[35] left-4 bottom-8 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 hover:brightness-110 hover:scale-105 active:scale-95"
        style={{
          background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
          boxShadow: '0 0 20px rgba(56,189,248,0.3)',
        }}
      >
        <Navigation size={22} className="text-white" />
        {route && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#FB7185] rounded-full" />
        )}
      </button>
    );
  }

  if (state === 'active') {
    return (
      <div
        className="fixed z-[40] flex flex-col"
        style={{
          left: 0,
          bottom: 0,
          width: '100%',
          maxHeight: '70vh',
          backgroundColor: 'rgba(17,24,39,0.95)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '24px 24px 0 0',
          animation: 'slideUp 300ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-[#3B4A65]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-3">
          <h2 className="font-display font-bold text-xl text-[#F8FAFC]">Directions</h2>
          <button onClick={() => onStateChange('collapsed')} className="p-1 rounded-full hover:bg-[rgba(255,255,255,0.1)] transition-colors">
            <X size={20} className="text-[#94A3B8]" />
          </button>
        </div>

        {/* Mode tabs */}
        <div className="flex px-4 pb-3">
          {MODES.map((m) => (
            <button
              key={m.key}
              onClick={() => setMode(m.key)}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium border-b-2 transition-all duration-200',
                mode === m.key
                  ? 'text-[#38BDF8] border-[#38BDF8]'
                  : 'text-[#64748B] border-transparent hover:text-[#94A3B8]'
              )}
            >
              {m.icon}
              <span className="hidden sm:inline">{m.label}</span>
            </button>
          ))}
        </div>

        {/* Origin / Destination inputs */}
        <div className="px-4 pb-3 space-y-2">
          <div className="relative">
            <div className="flex items-center gap-2 px-3 h-11 rounded-lg border border-[rgba(255,255,255,0.1)] bg-[rgba(17,24,39,0.6)] focus-within:border-[#38BDF8] transition-colors">
              <Circle size={12} className="text-[#34D399] shrink-0" fill="#34D399" />
              <input
                type="text"
                value={originText}
                onChange={(e) => { setOriginText(e.target.value); setShowOriginDropdown(true); }}
                onFocus={() => setShowOriginDropdown(true)}
                placeholder="Your location"
                className="flex-1 bg-transparent text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none"
              />
            </div>
            {showOriginDropdown && originResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#1A2235] rounded-lg shadow-lg border border-[rgba(255,255,255,0.1)] z-50 max-h-40 overflow-auto">
                {originResults.map((r) => (
                  <button
                    key={r.place_id}
                    onClick={() => { setOriginText(r.display_name.split(',')[0]); onOriginChange(r); setShowOriginDropdown(false); }}
                    className="w-full text-left px-3 py-2 text-sm text-[#F8FAFC] hover:bg-[rgba(56,189,248,0.08)]"
                  >
                    <MapPin size={14} className="inline mr-2 text-[#38BDF8]" />
                    {r.display_name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <div className="flex items-center gap-2 px-3 h-11 rounded-lg border border-[rgba(255,255,255,0.1)] bg-[rgba(17,24,39,0.6)] focus-within:border-[#38BDF8] transition-colors">
              <MapPin size={14} className="text-[#FB7185] shrink-0" />
              <input
                type="text"
                value={destText}
                onChange={(e) => { setDestText(e.target.value); setShowDestDropdown(true); }}
                onFocus={() => setShowDestDropdown(true)}
                placeholder="Where to?"
                className="flex-1 bg-transparent text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none"
              />
            </div>
            {showDestDropdown && destResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#1A2235] rounded-lg shadow-lg border border-[rgba(255,255,255,0.1)] z-50 max-h-40 overflow-auto">
                {destResults.map((r) => (
                  <button
                    key={r.place_id}
                    onClick={() => { setDestText(r.display_name.split(',')[0]); onDestinationChange(r); setShowDestDropdown(false); }}
                    className="w-full text-left px-3 py-2 text-sm text-[#F8FAFC] hover:bg-[rgba(56,189,248,0.08)]"
                  >
                    <MapPin size={14} className="inline mr-2 text-[#FB7185]" />
                    {r.display_name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Swap button */}
          <div className="flex justify-center">
            <button
              onClick={handleSwap}
              className="p-1.5 rounded-full border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.06)] transition-all duration-200 hover:rotate-180"
            >
              <ArrowUpDown size={16} className="text-[#94A3B8]" />
            </button>
          </div>
        </div>

        {/* Options toggle */}
        <div className="px-4 pb-2">
          <button
            onClick={() => setShowOptions(!showOptions)}
            className="flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
          >
            Options
            <ChevronLeft size={14} className={cn('transition-transform duration-200', showOptions ? '-rotate-90' : '')} />
          </button>
          {showOptions && (
            <div className="mt-2 space-y-2 p-3 rounded-lg bg-[rgba(17,24,39,0.6)] border border-[rgba(255,255,255,0.06)]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={avoidTolls} onChange={(e) => setAvoidTolls(e.target.checked)} className="accent-[#38BDF8]" />
                <span className="text-sm text-[#94A3B8]">Avoid tolls</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={avoidHighways} onChange={(e) => setAvoidHighways(e.target.checked)} className="accent-[#38BDF8]" />
                <span className="text-sm text-[#94A3B8]">Avoid motorways</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={preferScenic} onChange={(e) => setPreferScenic(e.target.checked)} className="accent-[#38BDF8]" />
                <span className="text-sm text-[#94A3B8]">Prefer scenic route</span>
              </label>
              {/* AI Routing toggle */}
              <label className="flex items-center gap-2 cursor-pointer pt-1 border-t border-[rgba(255,255,255,0.06)]">
                <input type="checkbox" checked={isAiRouting} onChange={onToggleAiRouting} className="accent-[#38BDF8]" />
                <Star size={14} className="text-[#38BDF8]" />
                <span className="text-sm text-[#38BDF8] font-medium">Smart Route (AI)</span>
              </label>
            </div>
          )}
        </div>

        {/* Calculate button */}
        <div className="px-4 pb-6 pt-2">
          <button
            onClick={calculateRoute}
            disabled={(!originText && !userLocation) || !destText || calculating}
            className={cn(
              'w-full h-12 rounded-full text-sm font-semibold text-white transition-all duration-200 flex items-center justify-center gap-2',
              (!originText && !userLocation) || !destText || calculating
                ? 'bg-[#3B4A65] cursor-not-allowed opacity-60'
                : 'hover:brightness-110 active:scale-[0.97]'
            )}
            style={
              (!originText && !userLocation) || !destText || calculating
                ? {}
                : { background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)', boxShadow: '0 0 20px rgba(56,189,248,0.3)' }
            }
          >
            {calculating ? <Loader2 size={18} className="animate-spin" /> : <Route size={18} />}
            {calculating ? 'Calculating...' : 'Calculate Route'}
          </button>
        </div>

        <style>{`
          @keyframes slideUp {
            from { transform: translateY(100%); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  if (state === 'preview' && routeSummary) {
    const eta = new Date(Date.now() + routeSummary.time * 1000);
    const etaStr = eta.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    return (
      <div
        className="fixed z-[40] flex flex-col"
        style={{
          left: 0,
          bottom: 0,
          width: '100%',
          maxHeight: '80vh',
          backgroundColor: 'rgba(17,24,39,0.95)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '24px 24px 0 0',
          animation: 'slideUp 300ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-[#3B4A65]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-3">
          <button onClick={() => { onStateChange('active'); onRouteCalculate(null); }} className="flex items-center gap-1 text-sm text-[#94A3B8] hover:text-[#F8FAFC]">
            <ChevronLeft size={18} /> Back
          </button>
          <button onClick={() => onStateChange('collapsed')} className="p-1 rounded-full hover:bg-[rgba(255,255,255,0.1)]">
            <X size={18} className="text-[#94A3B8]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {/* Route summary cards */}
          <div className="space-y-2 mb-4">
            <button
              onClick={() => setSelectedRouteIndex(0)}
              className={cn(
                'w-full p-4 rounded-xl text-left transition-all duration-200 border',
                selectedRouteIndex === 0
                  ? 'bg-[rgba(56,189,248,0.12)] border-[rgba(56,189,248,0.3)]'
                  : 'bg-[rgba(17,24,39,0.6)] border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.1)]'
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-display font-bold text-2xl text-[#F8FAFC]">{formatDuration(routeSummary.time)}</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(52,211,153,0.15)', color: '#34D399' }}>
                  Fastest
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#94A3B8]">
                <span>{formatDistance(routeSummary.distance, false)}</span>
                <span>Arrive at {etaStr}</span>
              </div>
            </button>

            {/* Alternative routes */}
            {altRoutes.map((alt, i) => (
              <button
                key={i}
                onClick={() => setSelectedRouteIndex(i + 1)}
                className={cn(
                  'w-full p-3 rounded-xl text-left transition-all duration-200 border',
                  selectedRouteIndex === i + 1
                    ? 'bg-[rgba(56,189,248,0.08)] border-[rgba(56,189,248,0.2)]'
                    : 'bg-[rgba(17,24,39,0.4)] border-[rgba(255,255,255,0.04)] hover:border-[rgba(255,255,255,0.08)]'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#F8FAFC]">{formatDuration(alt.time)}</span>
                  <span className="text-xs text-[#64748B]">{alt.label}</span>
                </div>
                <span className="text-xs text-[#64748B]">{formatDistance(alt.distance, false)}</span>
              </button>
            ))}
          </div>

          {/* Turn-by-turn instructions */}
          <div className="mb-4">
            <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2">Turn-by-turn</h3>
            <div className="space-y-0">
              {instructions.slice(0, 20).map((inst, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 py-2.5 border-t border-[rgba(255,255,255,0.04)]"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <TurnIcon type={inst.type} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#F8FAFC]">{inst.instruction}</p>
                    {inst.streetName && <p className="text-xs text-[#64748B]">{inst.streetName}</p>}
                  </div>
                  <span className="text-xs text-[#64748B] shrink-0">{formatDistance(inst.distance, false)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={onStartNavigation}
              className="flex-1 h-12 rounded-full text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 active:scale-[0.97]"
              style={{ background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)', boxShadow: '0 0 20px rgba(56,189,248,0.3)' }}
            >
              Start Navigation
            </button>
          </div>
          <div className="flex gap-2 mt-2">
            <button className="flex-1 h-10 rounded-full text-xs font-medium text-[#94A3B8] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.06)] transition-colors flex items-center justify-center gap-1">
              <Share size={14} /> Share
            </button>
            <button className="flex-1 h-10 rounded-full text-xs font-medium text-[#94A3B8] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.06)] transition-colors flex items-center justify-center gap-1">
              <Bookmark size={14} /> Save
            </button>
          </div>
        </div>

        <style>{`
          @keyframes slideUp {
            from { transform: translateY(100%); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  return null;
}

function TurnIcon({ type }: { type: number }) {
  const iconMap: Record<number, React.ReactNode> = {
    1: <Navigation size={18} className="text-[#38BDF8]" />,
    2: <Navigation size={18} className="text-[#38BDF8] rotate-45" />,
    3: <Navigation size={18} className="text-[#38BDF8] rotate-90" />,
    4: <Navigation size={18} className="text-[#38BDF8] rotate-135" />,
    6: <Navigation size={18} className="text-[#38BDF8] -rotate-135" />,
    7: <Navigation size={18} className="text-[#38BDF8] -rotate-90" />,
    8: <Navigation size={18} className="text-[#38BDF8] -rotate-45" />,
    15: <MapPin size={18} className="text-[#34D399]" />,
  };
  return <div className="w-8 h-8 rounded-full bg-[rgba(56,189,248,0.1)] flex items-center justify-center shrink-0">{iconMap[type] || <Navigation size={18} className="text-[#38BDF8]" />}</div>;
}
