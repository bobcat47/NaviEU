import { useState, useEffect } from 'react';
import { X, Moon, Sun, Satellite, Ruler, Trash2, ChevronRight, HardDrive, Shield, Zap, KeyRound } from 'lucide-react';
import type { MapStyle, NavigationPreferences } from '@/types/map';
import { cn } from '@/lib/utils';
import { getAutoWipeEnabled, setAutoWipeEnabled } from '@/lib/privacy';
import { getTfLAppKey, setTfLAppKey } from '@/lib/transit/tfl-api';

interface SettingsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  mapStyle: MapStyle;
  onStyleChange: (style: MapStyle) => void;
  navPrefs: NavigationPreferences;
  onNavPrefsChange: (prefs: NavigationPreferences) => void;
  isMobile: boolean;
  onOpenAIGateway?: () => void;
}

export default function SettingsMenu({
  isOpen, onClose, mapStyle, onStyleChange, navPrefs, onNavPrefsChange, isMobile, onOpenAIGateway,
}: SettingsMenuProps) {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [autoWipe, setAutoWipe] = useState(false);
  const [tflKey, setTflKey] = useState('');

  useEffect(() => {
    setAutoWipe(getAutoWipeEnabled());
    setTflKey(getTfLAppKey());
  }, [isOpen]);

  const updatePref = <K extends keyof NavigationPreferences>(key: K, value: NavigationPreferences[K]) => {
    onNavPrefsChange({ ...navPrefs, [key]: value });
  };

  const handleClearData = () => {
    localStorage.clear();
    setShowClearConfirm(false);
    window.location.reload();
  };

  if (!isOpen) return null;

  const containerStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed', bottom: 0, left: 0, right: 0,
        maxHeight: '70vh', overflowY: 'auto',
        backgroundColor: '#111827', borderRadius: '24px 24px 0 0',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        zIndex: 100,
        animation: 'slideUp 300ms cubic-bezier(0.16,1,0.3,1)',
      }
    : {
        position: 'fixed', top: 80, right: 72,
        width: 320, maxHeight: '70vh', overflowY: 'auto',
        backgroundColor: 'rgba(17,24,39,0.98)', backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        zIndex: 100,
        animation: 'fadeSlide 200ms cubic-bezier(0.16,1,0.3,1)',
      };

  return (
    <>
      <div className="fixed inset-0 z-[99]" style={{ backgroundColor: isMobile ? 'rgba(0,0,0,0.4)' : 'transparent' }} onClick={onClose} />
      <div style={containerStyle}>
        {isMobile && (
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-[#3B4A65]" />
          </div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg text-[#F8FAFC]">Settings</h2>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[rgba(255,255,255,0.1)] transition-colors">
              <X size={18} className="text-[#94A3B8]" />
            </button>
          </div>

          {/* Map Style */}
          <div className="mb-5">
            <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2">Map Style</h3>
            <div className="flex gap-2">
              {([
                { key: 'dark' as MapStyle, icon: <Moon size={16} />, label: 'Dark' },
                { key: 'light' as MapStyle, icon: <Sun size={16} />, label: 'Light' },
                { key: 'satellite' as MapStyle, icon: <Satellite size={16} />, label: 'Sat' },
              ]).map((s) => (
                <button
                  key={s.key}
                  onClick={() => onStyleChange(s.key)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all duration-200 border',
                    mapStyle === s.key
                      ? 'text-[#38BDF8] border-[#38BDF8] bg-[rgba(56,189,248,0.1)]'
                      : 'text-[#94A3B8] border-[rgba(255,255,255,0.1)] hover:border-[rgba(255,255,255,0.2)]'
                  )}
                >
                  {s.icon}
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Navigation Preferences */}
          <div className="mb-5">
            <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2">Navigation</h3>
            <div className="space-y-2">
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(17,24,39,0.6)] cursor-pointer">
                <span className="text-sm text-[#94A3B8]">Avoid tolls</span>
                <input
                  type="checkbox"
                  checked={navPrefs.avoidTolls}
                  onChange={(e) => updatePref('avoidTolls', e.target.checked)}
                  className="w-4 h-4 accent-[#38BDF8]"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(17,24,39,0.6)] cursor-pointer">
                <span className="text-sm text-[#94A3B8]">Avoid motorways</span>
                <input
                  type="checkbox"
                  checked={navPrefs.avoidHighways}
                  onChange={(e) => updatePref('avoidHighways', e.target.checked)}
                  className="w-4 h-4 accent-[#38BDF8]"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(17,24,39,0.6)] cursor-pointer">
                <span className="text-sm text-[#94A3B8]">Prefer scenic</span>
                <input
                  type="checkbox"
                  checked={navPrefs.preferScenic}
                  onChange={(e) => updatePref('preferScenic', e.target.checked)}
                  className="w-4 h-4 accent-[#38BDF8]"
                />
              </label>

              {/* Route preference */}
              <div className="p-2.5 rounded-lg bg-[rgba(17,24,39,0.6)]">
                <span className="text-sm text-[#94A3B8] block mb-2">Route preference</span>
                <div className="flex gap-1">
                  {(['fastest', 'shortest', 'balanced'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => updatePref('routePreference', p)}
                      className={cn(
                        'flex-1 py-1.5 rounded-md text-xs font-medium transition-all duration-200',
                        navPrefs.routePreference === p
                          ? 'text-[#38BDF8] bg-[rgba(56,189,248,0.1)]'
                          : 'text-[#64748B] hover:text-[#94A3B8]'
                      )}
                    >
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Units */}
          <div className="mb-5">
            <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2">Units</h3>
            <div className="flex gap-1 p-1 rounded-lg bg-[rgba(17,24,39,0.6)]">
              {([
                { key: 'metric' as const, label: 'Metric (km)', icon: <Ruler size={14} /> },
                { key: 'imperial' as const, label: 'Imperial (mi)', icon: <Ruler size={14} /> },
              ]).map((u) => (
                <button
                  key={u.key}
                  onClick={() => updatePref('units', u.key)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1 py-2 rounded-md text-xs font-medium transition-all duration-200',
                    navPrefs.units === u.key
                      ? 'text-[#F8FAFC] bg-[#243049]'
                      : 'text-[#64748B] hover:text-[#94A3B8]'
                  )}
                >
                  {u.icon}
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          {/* Storage */}
          <div className="mb-5">
            <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2">Storage</h3>
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[rgba(17,24,39,0.6)]">
              <HardDrive size={16} className="text-[#64748B]" />
              <div className="flex-1">
                <p className="text-xs text-[#94A3B8]">Offline data</p>
              </div>
              <ChevronRight size={14} className="text-[#64748B]" />
            </div>
          </div>

          {/* API Keys */}
          <div className="mb-5">
            <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <KeyRound size={12} /> API Keys
            </h3>
            <label className="block text-[11px] text-[#94A3B8] mb-1.5">
              Transport for London (TfL) — optional, free
            </label>
            <input
              type="text"
              value={tflKey}
              onChange={(e) => setTflKey(e.target.value)}
              onBlur={() => setTfLAppKey(tflKey)}
              placeholder="Paste TfL app_key…"
              className="w-full h-9 px-3 rounded-lg bg-[rgba(17,24,39,0.6)] border border-[rgba(255,255,255,0.1)] text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-emerald-400/50 transition-colors"
            />
            <p className="text-[10px] text-[#64748B] mt-1.5 leading-relaxed">
              Get a free key at{' '}
              <span className="text-emerald-400">api-portal.tfl.gov.uk</span>
              {' '}→ register → add app. Without a key, NaviEU uses the free Transitous feed for UK arrivals.
            </p>
          </div>

          {/* AI Gateway (OGAC governance spine) */}
          {onOpenAIGateway && (
            <div className="mb-5">
              <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Shield size={12} /> AI Gateway
              </h3>
              <button
                onClick={() => { onClose(); onOpenAIGateway(); }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-r from-emerald-500/15 to-teal-500/10 border border-emerald-400/30 text-xs text-emerald-300 hover:bg-emerald-500/20 transition-colors"
              >
                <Shield size={14} />
                Open gateway console
                <span className="ml-auto text-[10px] text-emerald-400/70">egress · guardrails · audit</span>
              </button>
              <p className="text-[10px] text-[#64748B] mt-1.5 leading-relaxed">
                Governed AI layer adapted from off-grid-ai/OGAC: one door for all model calls,
                per-data-class egress leash, PII floor, signed audit log.
              </p>
            </div>
          )}

          {/* Privacy — Auto-wipe */}
          <div className="mb-5">
            <h3 className="text-xs font-medium text-[#64748B] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Shield size={12} /> Privacy
            </h3>
            <label className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(17,24,39,0.6)] cursor-pointer">
              <div className="flex items-center gap-2">
                <Zap size={14} className={autoWipe ? 'text-amber-400' : 'text-[#64748B]'} />
                <div>
                  <span className="text-sm text-[#94A3B8] block">Auto-clear after use</span>
                  <span className="text-[10px] text-[#64748B]">Wipe all data after search or journey</span>
                </div>
              </div>
              <button
                onClick={() => {
                  const next = !autoWipe;
                  setAutoWipe(next);
                  setAutoWipeEnabled(next);
                }}
                className={cn(
                  'w-11 h-6 rounded-full transition-colors duration-200 relative',
                  autoWipe ? 'bg-amber-500' : 'bg-[#3B4A65]'
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200',
                    autoWipe ? 'translate-x-5.5' : 'translate-x-0.5'
                  )}
                />
              </button>
            </label>
          </div>

          {/* Clear data */}
          <div>
            {!showClearConfirm ? (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="w-full flex items-center justify-center gap-2 h-10 rounded-lg text-sm font-medium text-[#FB7185] border border-[rgba(251,113,133,0.2)] hover:bg-[rgba(251,113,133,0.1)] transition-colors"
              >
                <Trash2 size={16} /> Clear all cached data
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[#94A3B8] text-center">Are you sure? This will delete all offline maps and saved data.</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleClearData}
                    className="flex-1 h-9 rounded-lg text-xs font-medium text-white bg-[#FB7185] hover:brightness-110 transition-all"
                  >
                    Yes, clear all
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="flex-1 h-9 rounded-lg text-xs font-medium text-[#94A3B8] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Version */}
          <p className="text-center text-xs text-[#64748B] mt-5">NaviEU v1.0.0</p>
        </div>

        <style>{`
          @keyframes slideUp {
            from { transform: translateY(100%); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          @keyframes fadeSlide {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    </>
  );
}
