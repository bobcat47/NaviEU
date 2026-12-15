import { useState } from 'react';
import {
  Train,
  Bus,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  Clock,
  MapPin,
  Navigation,
  ChevronRight,
  X,
  Activity,
  CircleDot,
  KeyRound,
  Layers,
} from 'lucide-react';
import { usePublicTransport } from '@/hooks/usePublicTransport';
import { formatCountdown, getTfLLineColor } from '@/lib/transit/tfl-api';
import {
  formatTransitousCountdown,
  formatTransitousDelay,
  getModeIcon,
  getModeColor,
} from '@/lib/transit/transitous-api';

interface PublicTransportPanelProps {
  isOpen: boolean;
  onClose: () => void;
  userLat: number | null;
  userLon: number | null;
  onOpenSettings?: () => void;
}

type PTTab = 'nearby' | 'status';

export default function PublicTransportPanel({
  isOpen,
  onClose,
  userLat,
  userLon,
  onOpenSettings,
}: PublicTransportPanelProps) {
  const pt = usePublicTransport(userLat, userLon, isOpen);
  const [activeTab, setActiveTab] = useState<PTTab>('nearby');

  if (!isOpen) return null;

  const regionLabel =
    pt.region === 'uk' ? 'United Kingdom' : pt.region === 'czech' ? 'Czech Republic / EU' : 'Auto-detect';

  const hasSelection = pt.selectedTfLStop || pt.selectedTrStop;

  return (
    <div className="absolute bottom-20 left-3 z-[350] w-[340px] max-h-[70vh] flex flex-col rounded-2xl bg-[rgba(17,24,39,0.95)] backdrop-blur-xl border border-[rgba(255,255,255,0.08)] shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[rgba(255,255,255,0.06)]">
        <div className="flex items-center gap-2">
          <Train size={18} className="text-emerald-400" />
          <div>
            <h3 className="text-sm font-semibold text-white">Public Transport</h3>
            <p className="text-[10px] text-[#64748B]">{regionLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {pt.lastUpdated > 0 && (
            <span className="text-[9px] text-[#64748B]">
              <Clock size={9} className="inline mr-0.5" />
              {Math.max(0, Math.round((Date.now() - pt.lastUpdated) / 1000 / 60))}m ago
            </span>
          )}
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[rgba(255,255,255,0.08)] transition-colors"
          >
            <X size={16} className="text-[#94A3B8]" />
          </button>
        </div>
      </div>

      {/* Region selector */}
      <div className="flex px-3 pt-2 pb-1 gap-1.5">
        {(['auto', 'uk', 'czech'] as const).map((r) => (
          <button
            key={r}
            onClick={() => pt.setRegion(r)}
            className={`text-[10px] font-medium px-2.5 py-1 rounded-full transition-colors ${
              pt.region === r
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-[rgba(255,255,255,0.05)] text-[#64748B] hover:text-[#94A3B8]'
            }`}
          >
            {r === 'auto' ? 'Auto' : r === 'uk' ? 'UK / London' : 'Czech / EU'}
          </button>
        ))}
      </div>

      {/* TfL key hint */}
      {pt.region === 'uk' && pt.tflKeyMissing && !hasSelection && (
        <div className="mx-3 mt-1.5 p-2 rounded-lg bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.15)] flex items-start gap-2">
          <KeyRound size={13} className="text-amber-400 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-amber-300 leading-snug">
              TfL now requires a free API key. Showing Transitous data instead.
            </p>
            {onOpenSettings && (
              <button
                onClick={() => { onClose(); onOpenSettings(); }}
                className="text-[10px] text-amber-400 underline underline-offset-2 hover:text-amber-300 mt-0.5"
              >
                Add key in Settings → API Keys
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex px-3 pt-1 border-b border-[rgba(255,255,255,0.06)]">
        <button
          onClick={() => setActiveTab('nearby')}
          className={`flex-1 pb-2 text-xs font-medium transition-colors border-b-2 ${
            activeTab === 'nearby'
              ? 'text-emerald-400 border-emerald-400'
              : 'text-[#64748B] border-transparent hover:text-[#94A3B8]'
          }`}
        >
          Nearby Stops
        </button>
        {pt.region === 'uk' && !pt.usingTransitousFallback && pt.tubeStatus.length > 0 && (
          <button
            onClick={() => setActiveTab('status')}
            className={`flex-1 pb-2 text-xs font-medium transition-colors border-b-2 ${
              activeTab === 'status'
                ? 'text-emerald-400 border-emerald-400'
                : 'text-[#64748B] border-transparent hover:text-[#94A3B8]'
            }`}
          >
            Line Status
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
        {pt.isLoading && !hasSelection && pt.trStops.length === 0 && pt.tflStops.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8">
            <RefreshCw size={20} className="text-emerald-400 animate-spin mb-2" />
            <p className="text-xs text-[#94A3B8]">Finding nearby stops...</p>
          </div>
        )}

        {pt.error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-[rgba(251,113,133,0.1)] border border-[rgba(251,113,133,0.15)]">
            <AlertCircle size={14} className="text-[#FB7185] mt-0.5 shrink-0" />
            <p className="text-[11px] text-[#FB7185]">{pt.error}</p>
          </div>
        )}

        {/* ================= NEARBY TAB ================= */}
        {activeTab === 'nearby' && (
          <>
            {/* ----- TfL selected stop ----- */}
            {pt.selectedTfLStop && (
              <div>
                <button
                  onClick={pt.backToStops}
                  className="flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#94A3B8] mb-2 transition-colors"
                >
                  <ArrowLeft size={12} /> Back to stops
                </button>
                <div className="p-2.5 rounded-lg bg-[rgba(255,255,255,0.04)] mb-3">
                  <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <MapPin size={12} className="text-emerald-400" />
                    {pt.selectedTfLStop.commonName}
                    {pt.selectedTfLStop.indicator && (
                      <span className="text-[10px] text-[#64748B]">({pt.selectedTfLStop.indicator})</span>
                    )}
                  </h4>
                  <p className="text-[10px] text-[#64748B] mt-0.5">
                    {pt.selectedTfLStop.modes?.join(', ')} · {Math.round(pt.selectedTfLStop.distance || 0)}m away
                  </p>
                </div>

                {pt.tflArrivals.length === 0 && !pt.isLoading ? (
                  <p className="text-[11px] text-[#64748B] text-center py-4">No arrivals in the next 30 minutes</p>
                ) : (
                  <div className="space-y-1.5">
                    {pt.tflArrivals.map((a) => {
                      const color = getTfLLineColor(a.lineId);
                      const countdown = formatCountdown(a.timeToStation);
                      return (
                        <div
                          key={a.id}
                          className="flex items-center gap-2.5 p-2 rounded-lg bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                        >
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: color + '20' }}
                          >
                            <span className="text-[10px] font-bold" style={{ color }}>
                              {a.lineName.slice(0, 3)}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-white truncate">
                              {a.towards || a.destinationName}
                            </p>
                            <p className="text-[10px] text-[#64748B]">
                              {a.modeName} · {a.platformName}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={`text-sm font-bold ${countdown === 'Due' ? 'text-emerald-400' : 'text-white'}`}>
                              {countdown}
                            </p>
                            <p className="text-[9px] text-[#64748B]">{a.currentLocation}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {pt.tflArrivals.length > 0 && (
                  <button
                    onClick={pt.refreshArrivals}
                    className="w-full mt-3 py-1.5 rounded-lg bg-[rgba(255,255,255,0.05)] text-[10px] text-[#64748B] hover:text-[#94A3B8] hover:bg-[rgba(255,255,255,0.08)] transition-colors flex items-center justify-center gap-1"
                  >
                    <RefreshCw size={10} /> Refresh arrivals
                  </button>
                )}
              </div>
            )}

            {/* ----- Transitous selected stop ----- */}
            {pt.selectedTrStop && !pt.selectedTfLStop && (
              <div>
                <button
                  onClick={pt.backToStops}
                  className="flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#94A3B8] mb-2 transition-colors"
                >
                  <ArrowLeft size={12} /> Back to stops
                </button>
                <div className="p-2.5 rounded-lg bg-[rgba(255,255,255,0.04)] mb-3">
                  <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <MapPin size={12} className="text-emerald-400" />
                    {pt.selectedTrStop.name}
                  </h4>
                  <div className="flex items-center gap-1 mt-1 flex-wrap">
                    {pt.selectedTrStop.modes.map((m) => (
                      <span
                        key={m}
                        className="text-[9px] font-medium px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: getModeColor(m) + '20', color: getModeColor(m) }}
                      >
                        {getModeIcon(m)} {m.replace('_', ' ')}
                      </span>
                    ))}
                    {pt.selectedTrStop.distance != null && (
                      <span className="text-[10px] text-[#64748B]">{Math.round(pt.selectedTrStop.distance)}m</span>
                    )}
                  </div>
                </div>

                {pt.trDepartures.length === 0 && !pt.isLoading ? (
                  <p className="text-[11px] text-[#64748B] text-center py-4">No departures in the next hour</p>
                ) : (
                  <div className="space-y-1.5">
                    {pt.trDepartures.map((d, i) => {
                      const countdown = formatTransitousCountdown(d.departure);
                      const delayText = formatTransitousDelay(d.delaySeconds, d.realTime);
                      const isDelayed = d.realTime && d.delaySeconds >= 60;
                      const color = d.routeColor ? `#${d.routeColor.replace('#', '')}` : getModeColor(d.mode);
                      return (
                        <div
                          key={`${d.stopId}-${d.departure}-${i}`}
                          className={`flex items-center gap-2.5 p-2 rounded-lg transition-colors ${
                            d.cancelled
                              ? 'bg-[rgba(251,113,133,0.08)]'
                              : 'bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.06)]'
                          }`}
                        >
                          <div
                            className="w-9 h-8 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: color + '20' }}
                          >
                            <span className="text-[10px] font-bold" style={{ color }}>
                              {d.routeShortName.slice(0, 4)}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-white truncate">
                              {d.headsign || d.stopName}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-[10px] text-[#94A3B8]">
                                {getModeIcon(d.mode)} {d.mode.replace('_', ' ')}
                              </span>
                              {d.track && (
                                <span className="text-[9px] bg-[rgba(255,255,255,0.08)] text-[#94A3B8] px-1 py-0.5 rounded">
                                  Track {d.track}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p
                              className={`text-sm font-bold ${
                                d.cancelled
                                  ? 'text-[#FB7185] line-through'
                                  : isDelayed
                                    ? 'text-amber-400'
                                    : countdown === 'Due'
                                      ? 'text-emerald-400'
                                      : 'text-white'
                              }`}
                            >
                              {d.cancelled ? 'Cancelled' : countdown}
                            </p>
                            {!d.cancelled && (
                              <p className={`text-[9px] ${isDelayed ? 'text-amber-400' : 'text-[#64748B]'}`}>
                                {delayText}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {pt.trDepartures.length > 0 && (
                  <button
                    onClick={pt.refreshArrivals}
                    className="w-full mt-3 py-1.5 rounded-lg bg-[rgba(255,255,255,0.05)] text-[10px] text-[#64748B] hover:text-[#94A3B8] hover:bg-[rgba(255,255,255,0.08)] transition-colors flex items-center justify-center gap-1"
                  >
                    <RefreshCw size={10} /> Refresh departures
                  </button>
                )}
              </div>
            )}

            {/* ----- TfL stops list ----- */}
            {!hasSelection && pt.tflStops.length > 0 && (
              <div className="space-y-1.5">
                {pt.tflStops.map((stop) => (
                  <button
                    key={stop.id}
                    onClick={() => pt.selectTfLStop(stop)}
                    className="w-full text-left p-2.5 rounded-lg bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.07)] transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {stop.modes?.includes('tube') || stop.modes?.includes('metro') ? (
                          <Train size={14} className="text-emerald-400" />
                        ) : stop.modes?.includes('bus') ? (
                          <Bus size={14} className="text-sky-400" />
                        ) : (
                          <Navigation size={14} className="text-amber-400" />
                        )}
                        <div>
                          <p className="text-xs font-medium text-white">{stop.commonName}</p>
                          <div className="flex items-center gap-1 mt-0.5">
                            {stop.lines.slice(0, 4).map((line) => (
                              <span
                                key={line.id}
                                className="text-[9px] font-medium px-1 py-0.5 rounded"
                                style={{
                                  backgroundColor: getTfLLineColor(line.id) + '25',
                                  color: getTfLLineColor(line.id),
                                }}
                              >
                                {line.name}
                              </span>
                            ))}
                            {stop.lines.length > 4 && (
                              <span className="text-[9px] text-[#64748B]">+{stop.lines.length - 4}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-[#64748B]">{Math.round(stop.distance || 0)}m</span>
                        <ChevronRight size={12} className="text-[#64748B] group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* ----- Transitous stops list ----- */}
            {!hasSelection && pt.trStops.length > 0 && (
              <div className="space-y-1.5">
                {pt.trStops.map((stop) => (
                  <button
                    key={stop.parentId}
                    onClick={() => pt.selectTrStop(stop)}
                    className="w-full text-left p-2.5 rounded-lg bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.07)] transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Train size={14} className="text-amber-400" />
                        <div>
                          <p className="text-xs font-medium text-white">{stop.name}</p>
                          <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                            {stop.modes.slice(0, 3).map((m) => (
                              <span
                                key={m}
                                className="text-[9px] font-medium px-1 py-0.5 rounded-full"
                                style={{ backgroundColor: getModeColor(m) + '20', color: getModeColor(m) }}
                              >
                                {getModeIcon(m)} {m.replace('_', ' ')}
                              </span>
                            ))}
                            {stop.nextDeparture && (
                              <span className="text-[9px] text-[#64748B]">
                                next {formatTransitousCountdown(stop.nextDeparture.departure)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {stop.distance != null && (
                          <span className="text-[10px] text-[#64748B]">{Math.round(stop.distance)}m</span>
                        )}
                        <ChevronRight size={12} className="text-[#64748B] group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Empty state */}
            {!hasSelection &&
              pt.tflStops.length === 0 &&
              pt.trStops.length === 0 &&
              !pt.isLoading &&
              !pt.error && (
                <div className="flex flex-col items-center justify-center py-8">
                  <Layers size={20} className="text-[#64748B] mb-2" />
                  <p className="text-xs text-[#94A3B8]">No stops found nearby</p>
                  <p className="text-[10px] text-[#64748B] mt-1">Make sure location is enabled</p>
                </div>
              )}
          </>
        )}

        {/* ================= LINE STATUS TAB (UK / TfL only) ================= */}
        {activeTab === 'status' && pt.region === 'uk' && pt.tubeStatus.length > 0 && (
          <div className="space-y-1.5">
            {pt.tubeStatus.map((line) => {
              const status = line.lineStatuses[0];
              const isGood = status?.statusSeverity === 10;
              const hasIssues = status?.statusSeverity < 10;
              return (
                <div key={line.id} className="flex items-center gap-2.5 p-2 rounded-lg bg-[rgba(255,255,255,0.03)]">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: getTfLLineColor(line.id) }}
                  />
                  <span className="text-xs font-medium text-white flex-1">{line.name}</span>
                  <div className="flex items-center gap-1.5">
                    {isGood ? (
                      <>
                        <CircleDot size={10} className="text-emerald-400" />
                        <span className="text-[10px] text-emerald-400">Good service</span>
                      </>
                    ) : hasIssues ? (
                      <>
                        <AlertCircle size={10} className="text-amber-400" />
                        <span className="text-[10px] text-amber-400">{status?.statusSeverityDescription}</span>
                      </>
                    ) : (
                      <span className="text-[10px] text-[#64748B]">{status?.statusSeverityDescription}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-2 border-t border-[rgba(255,255,255,0.06)] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity size={10} className="text-[#64748B]" />
          <span className="text-[9px] text-[#64748B]">
            {pt.usingTransitousFallback || pt.region !== 'uk'
              ? 'Transitous · community GTFS'
              : 'TfL Unified API'}
          </span>
        </div>
        <button
          onClick={() => pt.loadNearbyStops()}
          className="text-[9px] text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-0.5"
        >
          <RefreshCw size={10} /> Refresh
        </button>
      </div>
    </div>
  );
}
