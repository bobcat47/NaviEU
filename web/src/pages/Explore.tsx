import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useExplorationStats } from '@/hooks/useExplorationStats';
import {
  Footprints, Map, Route, Mountain, Trophy, Calendar, Flame, Zap,
  Moon, Sunrise, ArrowLeft, ChevronRight, Play, RotateCcw,
  TrendingUp, Clock, Target, Award, Navigation
} from 'lucide-react';

const ICON_MAP: Record<string, React.ReactNode> = {
  footprints: <Footprints className="w-6 h-6" />,
  map: <Map className="w-6 h-6" />,
  route: <Route className="w-6 h-6" />,
  mountain: <Mountain className="w-6 h-6" />,
  trophy: <Trophy className="w-6 h-6" />,
  calendar: <Calendar className="w-6 h-6" />,
  flame: <Flame className="w-6 h-6" />,
  zap: <Zap className="w-6 h-6" />,
  moon: <Moon className="w-6 h-6" />,
  sunrise: <Sunrise className="w-6 h-6" />,
};

function formatDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Explore() {
  const navigate = useNavigate();
  const { stats, achievements, sessions, dailyActivity, clearAll } = useExplorationStats();
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || null,
    [sessions, selectedSessionId]
  );

  // Weekly chart data
  const weekDays = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return dailyActivity.map((d, i) => {
      const date = new Date(d.date);
      const label = i === 6 ? 'Today' : days[date.getDay()];
      return { ...d, label };
    });
  }, [dailyActivity]);

  const maxDist = Math.max(...weekDays.map((d) => d.distance), 1);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F8FAFC]">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-[#0B0F19]/90 backdrop-blur-md border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => navigate('/map')}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white/5 hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-[#94A3B8]" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
              <Navigation className="w-5 h-5 text-[#38BDF8]" />
              Exploration Dashboard
            </h1>
            <p className="text-xs text-[#64748B] mt-0.5">Track your journeys and discoveries</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard
            icon={<Route className="w-5 h-5" />}
            label="Total Distance"
            value={formatDistance(stats.totalDistance)}
            accent="#38BDF8"
          />
          <StatCard
            icon={<Calendar className="w-5 h-5" />}
            label="Sessions"
            value={String(stats.totalSessions)}
            accent="#34D399"
          />
          <StatCard
            icon={<Target className="w-5 h-5" />}
            label="Coverage"
            value={`${stats.coveragePercent}%`}
            accent="#FBBF24"
          />
          <StatCard
            icon={<Trophy className="w-5 h-5" />}
            label="Score"
            value={String(stats.explorationScore)}
            accent="#A78BFA"
          />
        </div>

        {/* Secondary Stats */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-1.5 text-[#94A3B8]">
            <Clock className="w-4 h-4" />
            <span>{formatDuration(stats.totalDuration)} total time</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#94A3B8]">
            <Map className="w-4 h-4" />
            <span>{stats.uniqueCells} cells explored</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#94A3B8]">
            <Flame className="w-4 h-4" />
            <span>{stats.currentStreak}-day streak</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#94A3B8]">
            <TrendingUp className="w-4 h-4" />
            <span>Best: {stats.longestStreak} days</span>
          </div>
        </div>

        {/* Weekly Activity Chart */}
        <section>
          <h2 className="text-sm font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
            Weekly Activity
          </h2>
          <div className="bg-[#1A2235]/60 rounded-2xl border border-white/5 p-4">
            <div className="flex items-end gap-2 h-32">
              {weekDays.map((day, i) => {
                const heightPct = day.distance > 0 ? Math.max(8, (day.distance / maxDist) * 100) : 4;
                const isToday = i === 6;
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5">
                    <div className="relative w-full flex justify-center">
                      <div
                        className="w-full max-w-[40px] rounded-t-md transition-all duration-500"
                        style={{
                          height: `${heightPct}px`,
                          background: isToday
                            ? 'linear-gradient(to top, #22D3EE, #38BDF8)'
                            : day.distance > 0
                              ? 'linear-gradient(to top, #38BDF8, #7DD3FC)'
                              : 'rgba(255,255,255,0.05)',
                          minHeight: day.distance > 0 ? '8px' : '4px',
                        }}
                      />
                      {day.distance > 0 && (
                        <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] text-[#38BDF8] whitespace-nowrap opacity-0 hover:opacity-100 transition-opacity">
                          {formatDistance(day.distance)}
                        </div>
                      )}
                    </div>
                    <span className={`text-[10px] ${isToday ? 'text-[#22D3EE] font-semibold' : 'text-[#64748B]'}`}>
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Achievements Grid */}
        <section>
          <h2 className="text-sm font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
            Achievements
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`relative rounded-xl border p-3 transition-all ${
                  ach.isUnlocked
                    ? 'bg-[#1A2235]/80 border-[#38BDF8]/20'
                    : 'bg-[#1A2235]/30 border-white/5 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      ach.isUnlocked ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-white/5 text-[#64748B]'
                    }`}
                  >
                    {ICON_MAP[ach.icon] || <Award className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-medium text-[#F8FAFC] truncate">{ach.title}</h3>
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-tight">{ach.description}</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-2.5">
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className={ach.isUnlocked ? 'text-[#34D399]' : 'text-[#64748B]'}>
                      {ach.isUnlocked ? 'Unlocked' : `${ach.progress}/${ach.maxProgress}`}
                    </span>
                    {ach.unlockedAt && (
                      <span className="text-[#64748B]">
                        {formatDate(ach.unlockedAt)}
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        ach.isUnlocked
                          ? 'bg-gradient-to-r from-[#34D399] to-[#38BDF8]'
                          : 'bg-[#38BDF8]/40'
                      }`}
                      style={{ width: `${Math.min(100, (ach.progress / ach.maxProgress) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Session History */}
        <section>
          <h2 className="text-sm font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
            Session History
          </h2>
          <div className="space-y-2">
            {sessions.length === 0 && (
              <div className="text-center py-8 text-[#64748B] text-sm bg-[#1A2235]/30 rounded-xl border border-white/5">
                <Route className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p>No sessions yet. Start exploring to record your first trail!</p>
              </div>
            )}
            {sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => setSelectedSessionId(session.id === selectedSessionId ? null : session.id)}
                className={`rounded-xl border p-3 cursor-pointer transition-all ${
                  selectedSessionId === session.id
                    ? 'bg-[#1A2235]/80 border-[#38BDF8]/20'
                    : 'bg-[#1A2235]/40 border-white/5 hover:bg-[#1A2235]/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#38BDF8]/10 flex items-center justify-center">
                      <Play className="w-4 h-4 text-[#38BDF8]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-[#F8FAFC]">{session.name}</h3>
                      <p className="text-[11px] text-[#64748B]">
                        {formatDate(session.startTime)} at {formatTime(session.startTime)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <p className="text-sm font-medium text-[#38BDF8]">
                        {formatDistance(session.totalDistance)}
                      </p>
                      <p className="text-[10px] text-[#64748B]">{formatDuration(session.duration)}</p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-[#64748B] transition-transform ${
                        selectedSessionId === session.id ? 'rotate-90' : ''
                      }`}
                    />
                  </div>
                </div>

                {/* Expanded session detail */}
                {selectedSessionId === session.id && selectedSession && (
                  <div className="mt-3 pt-3 border-t border-white/5">
                    <div className="grid grid-cols-3 gap-3 text-center mb-3">
                      <div className="bg-white/3 rounded-lg p-2">
                        <p className="text-xs text-[#64748B]">Points</p>
                        <p className="text-sm font-semibold text-[#F8FAFC]">{selectedSession.points.length}</p>
                      </div>
                      <div className="bg-white/3 rounded-lg p-2">
                        <p className="text-xs text-[#64748B]">Avg Speed</p>
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          {selectedSession.duration > 0
                            ? `${((selectedSession.totalDistance / selectedSession.duration) * 3.6).toFixed(1)} km/h`
                            : '—'}
                        </p>
                      </div>
                      <div className="bg-white/3 rounded-lg p-2">
                        <p className="text-xs text-[#64748B]">Duration</p>
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          {formatDuration(selectedSession.duration)}
                        </p>
                      </div>
                    </div>

                    {/* Mini map replay placeholder */}
                    {selectedSession.points.length >= 2 && (
                      <SessionMapReplay points={selectedSession.points} />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Actions */}
        <div className="flex gap-3 pb-8">
          <button
            onClick={() => navigate('/map')}
            className="flex-1 bg-[#38BDF8] hover:bg-[#38BDF8]/90 text-[#0B0F19] font-semibold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Map className="w-4 h-4" />
            Open Map
          </button>
          {!showConfirmClear ? (
            <button
              onClick={() => setShowConfirmClear(true)}
              className="bg-white/5 hover:bg-white/10 text-[#64748B] py-3 px-4 rounded-xl transition-colors flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          ) : (
            <button
              onClick={() => {
                clearAll();
                setShowConfirmClear(false);
              }}
              className="bg-red-500/15 hover:bg-red-500/25 text-red-400 py-3 px-4 rounded-xl transition-colors"
            >
              Confirm Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Sub-components ----

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="bg-[#1A2235]/60 rounded-xl border border-white/5 p-3">
      <div className="flex items-center gap-2 mb-2">
        <div style={{ color: accent }}>{icon}</div>
        <span className="text-xs text-[#64748B]">{label}</span>
      </div>
      <p className="text-xl font-bold text-[#F8FAFC]">{value}</p>
    </div>
  );
}

/**
 * A simple SVG-based mini map that draws the session trail.
 */
function SessionMapReplay({ points }: { points: Array<{ lat: number; lng: number }> }) {
  const svgSize = { w: 300, h: 160 };

  // Normalize points to SVG coordinates
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const pad = 10;
  const latRange = Math.max(maxLat - minLat, 0.0001);
  const lngRange = Math.max(maxLng - minLng, 0.0001);

  const toSvg = (lat: number, lng: number) => ({
    x: pad + ((lng - minLng) / lngRange) * (svgSize.w - 2 * pad),
    y: svgSize.h - (pad + ((lat - minLat) / latRange) * (svgSize.h - 2 * pad)),
  });

  const pathD = points
    .map((p, i) => {
      const { x, y } = toSvg(p.lat, p.lng);
      return `${i === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ');

  const startPt = toSvg(points[0].lat, points[0].lng);
  const endPt = toSvg(points[points.length - 1].lat, points[points.length - 1].lng);

  return (
    <div className="bg-[#0B0F19] rounded-lg overflow-hidden border border-white/5">
      <svg width="100%" height={svgSize.h} viewBox={`0 0 ${svgSize.w} ${svgSize.h}`} className="block">
        {/* Background grid */}
        <defs>
          <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />

        {/* Trail path */}
        <path
          d={pathD}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.9}
        />

        {/* Glow effect */}
        <path
          d={pathD}
          fill="none"
          stroke="#22D3EE"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.15}
        />

        {/* Start point */}
        <circle cx={startPt.x} cy={startPt.y} r="4" fill="#34D399" stroke="#0B0F19" strokeWidth="1.5" />

        {/* End point */}
        <circle cx={endPt.x} cy={endPt.y} r="4" fill="#FBBF24" stroke="#0B0F19" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
