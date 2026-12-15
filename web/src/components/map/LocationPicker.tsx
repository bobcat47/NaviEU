import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  MapPin,
  Navigation,
  Clock,
  Heart,
  Sparkles,
  Compass,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import L from 'leaflet';
import type { NominatimResult } from '@/types/map';

interface LocationPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onResultSelect: (result: NominatimResult) => void;
  onUseMyLocation: () => void;
}

const RECENT_KEY = 'naviuk_recent_searches';
const SAVED_KEY = 'navieu_saved_places';
const POPULAR_PLACES = ['London', 'Prague', 'Paris', 'Berlin', 'Vienna', 'Amsterdam'];

/* Per-type cover gradients for the "photo card" */
const TYPE_COVERS: [string, string][] = [
  ['city|town|village|capital|administrative', 'linear-gradient(160deg,#0EA5E9,#6366F1 60%,#312E81)'],
  ['station|stop|transport|terminal|platform', 'linear-gradient(160deg,#10B981,#0F766E 60%,#134E4A)'],
  ['restaurant|cafe|food|pub|bar|bakery', 'linear-gradient(160deg,#F59E0B,#EA580C 60%,#7C2D12)'],
  ['hotel|guest|hostel|accommodation', 'linear-gradient(160deg,#8B5CF6,#6D28D9 60%,#4C1D95)'],
  ['park|nature|forest|peak|mountain|river|lake|beach', 'linear-gradient(160deg,#22C55E,#15803D 60%,#14532D)'],
  ['museum|attraction|tourism|gallery|monument|castle|church', 'linear-gradient(160deg,#EC4899,#BE185D 60%,#831843)'],
  ['shop|mall|market|retail', 'linear-gradient(160deg,#F43F5E,#BE123C 60%,#881337)'],
  ['country|state|county|continent', 'linear-gradient(160deg,#14B8A6,#0F766E 60%,#115E59)'],
];
const DEFAULT_COVER = 'linear-gradient(160deg,#64748B,#334155 60%,#0F172A)';

function coverFor(result: NominatimResult | null): string {
  if (!result) return DEFAULT_COVER;
  const t = `${result.type} ${result.class}`.toLowerCase();
  for (const [pattern, gradient] of TYPE_COVERS) {
    if (pattern.split('|').some((p) => t.includes(p))) return gradient;
  }
  return DEFAULT_COVER;
}

function loadList(key: string): NominatimResult[] {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
}

function saveList(key: string, list: NominatimResult[]) {
  localStorage.setItem(key, JSON.stringify(list.slice(0, 12)));
}

const RED_PIN_SVG = `<svg width="38" height="50" viewBox="0 0 38 50" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="19" cy="46" rx="10" ry="3.5" fill="rgba(0,0,0,0.18)"/>
  <path d="M19 1C9.6 1 2 8.6 2 18c0 12.5 17 31 17 31s17-18.5 17-31C36 8.6 28.4 1 19 1z" fill="#FF5A5F"/>
  <circle cx="19" cy="17" r="6.5" fill="#fff"/>
</svg>`;

function createPinIcon() {
  return L.divIcon({
    className: 'navieu-spline-pin',
    html: `<div class="pin-drop">${RED_PIN_SVG}</div>`,
    iconSize: [38, 50],
    iconAnchor: [19, 46],
  });
}

/* ---------------- Mini map card ---------------- */
function MiniMap({ target, userLat, userLon }: { target: NominatimResult | null; userLat: number | null; userLon: number | null }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  const center: [number, number] = target
    ? [parseFloat(target.lat), parseFloat(target.lon)]
    : userLat && userLon
      ? [userLat, userLon]
      : [50.0755, 14.4378];

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center,
      zoom: target ? 14 : 11,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
      dragging: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    mapRef.current = map;
    // container animates in — force leaflet to re-measure once layout settles
    setTimeout(() => map.invalidateSize(), 450);
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !target) return;
    // stage can be display:none while searching — wait for it to come back
    const t = setTimeout(() => {
      map.invalidateSize();
      if (pinRef.current) map.removeLayer(pinRef.current);
      if (circleRef.current) map.removeLayer(circleRef.current);
      const c: [number, number] = [parseFloat(target.lat), parseFloat(target.lon)];
      if (Number.isNaN(c[0]) || Number.isNaN(c[1])) return;
      pinRef.current = L.marker(c, { icon: createPinIcon() }).addTo(map);
      circleRef.current = L.circle(c, {
        radius: 450,
        color: '#22C55E',
        weight: 2,
        fillColor: '#22C55E',
        fillOpacity: 0.14,
      }).addTo(map);
      map.flyTo(c, 14, { duration: 0.9 });
    }, 160);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.place_id]);

  return <div ref={containerRef} className="h-full w-full" />;
}

/* ---------------- Main picker ---------------- */
export default function LocationPicker({ isOpen, onClose, onResultSelect, onUseMyLocation }: LocationPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [recents, setRecents] = useState<NominatimResult[]>([]);
  const [saved, setSaved] = useState<NominatimResult[]>([]);
  const [picked, setPicked] = useState<NominatimResult | null>(null);
  const [leaving, setLeaving] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setRecents(loadList(RECENT_KEY).slice(0, 4));
      setSaved(loadList(SAVED_KEY).slice(0, 6));
      setQuery('');
      setResults([]);
      setPicked(null);
      setLeaving(false);
      setTimeout(() => inputRef.current?.focus(), 350);
    }
  }, [isOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (isOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=6&addressdetails=1`,
        { headers: { 'Accept-Language': 'en-GB' } }
      );
      setResults((await res.json()) || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim()) {
      debounceRef.current = setTimeout(() => performSearch(query), 300);
    } else {
      setResults([]);
    }
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, performSearch]);

  const commitPick = useCallback((result: NominatimResult) => {
    setPicked(result);
    setQuery(''); // dismiss results, bring the picked cards back on stage
    // keep recents in sync with the map search bar
    const recent = loadList(RECENT_KEY).filter((r) => r.place_id !== result.place_id);
    recent.unshift(result);
    saveList(RECENT_KEY, recent);
    setRecents(recent.slice(0, 4));
  }, []);

  const confirm = useCallback(() => {
    if (!picked || leaving) return;
    setLeaving(true);
    setTimeout(() => {
      onResultSelect(picked);
      setLeaving(false);
    }, 320);
  }, [picked, leaving, onResultSelect]);

  const useLocation = useCallback(() => {
    setLeaving(true);
    setTimeout(() => {
      onUseMyLocation();
      setLeaving(false);
    }, 320);
  }, [onUseMyLocation]);

  const toggleSaved = useCallback((result: NominatimResult) => {
    setSaved((prev) => {
      const exists = prev.some((p) => p.place_id === result.place_id);
      const next = exists ? prev.filter((p) => p.place_id !== result.place_id) : [result, ...prev];
      saveList(SAVED_KEY, next);
      return next.slice(0, 12);
    });
  }, []);

  const isSearching = query.trim().length > 0;
  const pickedId = picked ? picked.place_id : null;
  const mainName = picked ? picked.display_name.split(',')[0] : null;
  const subName = picked ? picked.display_name.split(',').slice(1).join(',').trim() : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[1200] overflow-y-auto"
          style={{
            background: '#F4F1EA',
            backgroundImage:
              'radial-gradient(ellipse 70% 45% at 15% 0%, rgba(244,114,182,0.14), transparent), radial-gradient(ellipse 70% 45% at 90% 100%, rgba(52,211,153,0.16), transparent)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <style>{`
            @keyframes navieu-float { 0%,100% { transform: translateY(-6px); } 50% { transform: translateY(8px); } }
            @keyframes navieu-drop { 0% { transform: translateY(-150px); opacity: 0; } 55% { transform: translateY(8px); opacity: 1; } 75% { transform: translateY(-4px); } 100% { transform: translateY(0); } }
            @keyframes navieu-shadow { 0%, 60% { opacity: 0; transform: scale(0.5); } 100% { opacity: 1; transform: scale(1); } }
            .navieu-spline-pin .pin-drop { animation: navieu-drop 0.85s cubic-bezier(0.34,1.3,0.64,1) both; transform-origin: bottom center; }
            .lp-float { animation: navieu-float 7s ease-in-out infinite; }
            .lp-float-slow { animation: navieu-float 9s ease-in-out infinite reverse; }
            .lp-card {
              background: rgba(255,255,255,0.72);
              backdrop-filter: blur(18px);
              border: 1px solid rgba(255,255,255,0.9);
              box-shadow: 0 24px 60px -18px rgba(15,23,42,0.22), 0 4px 14px rgba(15,23,42,0.06);
            }
            .lp-chip {
              background: rgba(255,255,255,0.8); border: 1px solid rgba(15,23,42,0.08);
              box-shadow: 0 2px 8px rgba(15,23,42,0.06);
              transition: all 0.2s cubic-bezier(0.16,1,0.3,1);
            }
            .lp-chip:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15,23,42,0.10); border-color: rgba(15,23,42,0.16); }
            .lp-result { background: rgba(255,255,255,0.75); border: 1px solid rgba(15,23,42,0.06); transition: all 0.18s cubic-bezier(0.16,1,0.3,1); }
            .lp-result:hover { background: #fff; transform: translateY(-1px); box-shadow: 0 10px 24px rgba(15,23,42,0.10); }
            .lp-input {
              background: rgba(255,255,255,0.85); border: 1px solid rgba(15,23,42,0.08);
              box-shadow: 0 10px 30px -10px rgba(15,23,42,0.15);
              transition: border-color 0.2s ease, box-shadow 0.2s ease;
            }
            .lp-input:focus-within { border-color: rgba(15,23,42,0.28); box-shadow: 0 14px 36px -10px rgba(15,23,42,0.22); }
            .leaflet-fade-anim .leaflet-tile { transition-duration: 0.4s; }
          `}</style>

          {/* close */}
          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.08, rotate: 90 }}
            whileTap={{ scale: 0.94 }}
            className="fixed top-5 right-5 z-10 flex cursor-pointer items-center justify-center rounded-full border border-slate-900/10 bg-white/80 backdrop-blur-md"
            style={{ width: 42, height: 42, boxShadow: '0 6px 18px rgba(15,23,42,0.12)' }}
          >
            <X size={18} className="text-slate-700" />
          </motion.button>

          <div className="relative z-[1] mx-auto flex min-h-full w-full max-w-3xl flex-col items-center px-5 pt-12 pb-10">
            {/* headline */}
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, type: 'spring', stiffness: 200, damping: 20 }}
              className="text-center font-display text-4xl font-bold tracking-tight text-slate-900"
            >
              Where to?
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.18 }}
              className="mt-2 text-center text-[13px] text-slate-500"
            >
              Anywhere in Europe. Your picks stay on your device.
            </motion.p>

            {/* search */}
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 240, damping: 22 }}
              className="lp-input mt-6 flex w-full max-w-xl items-center gap-3 rounded-full px-5 py-3.5"
            >
              {loading ? (
                <Loader2 size={18} className="shrink-0 animate-spin text-slate-400" />
              ) : (
                <Search size={18} className="shrink-0 text-slate-400" />
              )}
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a city, street, station, café…"
                className="w-full bg-transparent text-[15px] text-slate-900 placeholder-slate-400 outline-none"
              />
              {query && (
                <button onClick={() => setQuery('')} className="shrink-0 cursor-pointer">
                  <X size={16} className="text-slate-400 hover:text-slate-600" />
                </button>
              )}
            </motion.div>

            {/* ===== the two-card stage (Spline) — hidden while searching ===== */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: isSearching ? 0 : 1, y: isSearching ? 10 : 0 }}
              transition={{ delay: isSearching ? 0 : 0.28, type: 'spring', stiffness: 160, damping: 20 }}
              className="mt-8 flex w-full max-w-xl flex-col items-stretch gap-4 sm:flex-row"
              style={{ display: isSearching ? 'none' : 'flex' }}
            >
              {/* left — photo card */}
              <motion.div
                className="lp-float lp-card relative w-full overflow-hidden rounded-[28px] sm:w-[42%]"
                style={{ minHeight: 300 }}
              >
                <div
                  className="absolute inset-0 transition-all duration-700"
                  style={{ background: picked ? coverFor(picked) : 'linear-gradient(160deg,#E2E8F0,#CBD5E1 60%,#94A3B8)' }}
                />
                {/* texture lines to suggest a photo */}
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    background:
                      'repeating-linear-gradient(115deg, transparent 0 26px, rgba(255,255,255,0.14) 26px 27px), radial-gradient(circle at 75% 18%, rgba(255,255,255,0.28) 0%, transparent 34%)',
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

                {/* content */}
                <div className="relative flex h-full min-h-[300px] flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
                      {picked ? (picked.type || 'place') : 'place'}
                    </span>
                    {picked && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSaved(picked);
                        }}
                        className="rounded-full bg-white/25 p-2 backdrop-blur-sm transition-colors hover:bg-white/40"
                      >
                        <Heart
                          size={14}
                          className={saved.some((s) => s.place_id === picked.place_id) ? 'fill-rose-400 text-rose-400' : 'text-white'}
                        />
                      </button>
                    )}
                  </div>

                  <div>
                    <AnimatePresence mode="wait">
                      {picked ? (
                        <motion.div
                          key={picked.place_id}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.25 }}
                        >
                          <h3 className="font-display text-2xl font-bold leading-tight text-white drop-shadow-sm">
                            {mainName}
                          </h3>
                          {subName && <p className="mt-1 line-clamp-2 text-[12px] text-white/85">{subName}</p>}
                        </motion.div>
                      ) : (
                        <motion.div
                          key="empty"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex flex-col items-start gap-2"
                        >
                          <Compass size={26} className="text-white/90" />
                          <p className="text-sm font-medium text-white">Pick a place and watch the pin drop</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>

              {/* right — frosted map card */}
              <motion.div
                className="lp-float-slow lp-card relative w-full overflow-hidden rounded-[28px] sm:w-[58%]"
                style={{ minHeight: 300, animationDelay: '0.6s' }}
              >
                <MiniMap target={picked} userLat={null} userLon={null} />
                {/* frosted header pill */}
                <div className="absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 backdrop-blur-md" style={{ boxShadow: '0 4px 14px rgba(15,23,42,0.12)' }}>
                  <MapPin size={12} className="text-rose-500" />
                  <span className="text-[11px] font-semibold text-slate-800">{picked ? mainName : 'Europe'}</span>
                </div>
                {/* green radius badge */}
                <div className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 backdrop-blur-md" style={{ boxShadow: '0 4px 14px rgba(15,23,42,0.10)' }}>
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  <span className="text-[10px] font-semibold text-slate-700">{picked ? '450 m radius' : 'live preview'}</span>
                </div>
              </motion.div>

            </motion.div>

            {/* confirm bar */}
            <AnimatePresence>
              {picked && (
                <motion.button
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: leaving ? 0.4 : 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  onClick={confirm}
                  className="mt-6 flex cursor-pointer items-center gap-2.5 rounded-full bg-slate-900 py-3.5 pl-7 pr-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  style={{ boxShadow: '0 16px 40px -10px rgba(15,23,42,0.45)' }}
                >
                  Fly to {mainName}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                    <ArrowRight size={16} />
                  </span>
                </motion.button>
              )}
            </AnimatePresence>

            {/* results list — takes the stage's spot while searching, hides once picked */}
            {isSearching && !picked && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 w-full max-w-xl space-y-2"
                style={{ minHeight: 300 }}
              >
                {results.length === 0 && !loading && (
                  <p className="py-6 text-center text-xs text-slate-400">No places found — try another spelling</p>
                )}
                {results.map((r) => (
                  <button
                    key={r.place_id}
                    onClick={() => commitPick(r)}
                    className={`lp-result flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left ${
                      pickedId === r.place_id ? 'border-slate-900/30 bg-white' : ''
                    }`}
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ background: coverFor(r).match(/#([0-9A-Fa-f]{6})/)?.[0] ?? '#64748B' }}
                    >
                      <MapPin size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">
                        {r.display_name.split(',')[0]}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {r.display_name.split(',').slice(1).join(',').trim() || r.type}
                      </span>
                    </span>
                    <Heart
                      size={15}
                      className={`shrink-0 cursor-pointer ${
                        saved.some((s) => s.place_id === r.place_id) ? 'fill-rose-400 text-rose-400' : 'text-slate-300'
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSaved(r);
                      }}
                    />
                  </button>
                ))}
              </motion.div>
            )}

            {/* idle content */}
            {!isSearching && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.36 }}
                className="mt-7 w-full max-w-xl"
              >
                <button
                  onClick={useLocation}
                  className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-slate-900/8 bg-white/75 p-4 text-left backdrop-blur-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  style={{ boxShadow: '0 8px 24px rgba(15,23,42,0.08)' }}
                >
                  <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500">
                    <Navigation size={18} className="text-white" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-slate-900">Use my location</span>
                    <span className="block text-[11px] text-slate-500">Fly to where you are right now</span>
                  </span>
                  <ArrowRight size={16} className="text-slate-400 transition-transform group-hover:translate-x-1" />
                </button>

                {(recents.length > 0 || saved.length > 0) && (
                  <div className="mt-6 space-y-2">
                    {recents.map((r) => (
                      <button
                        key={r.place_id}
                        onClick={() => commitPick(r)}
                        className="lp-result flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left"
                      >
                        <Clock size={15} className="ml-1 shrink-0 text-slate-400" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-800">{r.display_name.split(',')[0]}</span>
                          <span className="block truncate text-[11px] text-slate-500">{r.display_name.split(',').slice(1).join(',').trim()}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-6">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    <Sparkles size={11} className="text-emerald-500" />
                    Popular in Europe
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {POPULAR_PLACES.map((p) => (
                      <button
                        key={p}
                        onClick={() => setQuery(p)}
                        className="lp-chip cursor-pointer rounded-full px-4 py-2 text-xs font-medium text-slate-700"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-10 flex items-center gap-1.5 text-[11px] text-slate-400"
            >
              <MapPin size={12} className="text-rose-400" />
              NaviEU · places live in your browser, nothing is uploaded
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
