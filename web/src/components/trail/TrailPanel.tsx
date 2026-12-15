import { useState, useEffect } from 'react';
import { Route, Pause, Square, Trophy, MapPin, TrendingUp, Zap, Play, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TrailPanelProps {
  visible: boolean;
  onClose: () => void;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onLoadDemo: () => void;
  onResumeRecording: () => void;
  onDiscardRecovery: () => void;
  distance: number;
  duration: number;
  points: Array<{ lat: number; lng: number; timestamp: number; speed?: number }>;
  uniqueCells: number;
  coveragePercent: number;
  explorationScore: number;
  gpsError: string | null;
  hasRecoverySession: boolean;
}

export default function TrailPanel({
  visible,
  onClose,
  isRecording,
  onStartRecording,
  onStopRecording,
  onLoadDemo,
  onResumeRecording,
  gpsError,
  distance,
  duration,
  points,
  uniqueCells,
  coveragePercent,
  explorationScore,
}: TrailPanelProps) {
  const [activeTab, setActiveTab] = useState<'record' | 'stats'>('record');
  const navigate = useNavigate();

  useEffect(() => {
    if (isRecording) setActiveTab('record');
  }, [isRecording]);

  if (!visible) return null;

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const distStr = distance >= 1000
    ? `${(distance / 1000).toFixed(2)} km`
    : `${Math.round(distance)} m`;

  const hasStats = distance > 0 || points.length > 0 || explorationScore > 0;

  return (
    <div className="absolute bottom-0 left-0 right-0 z-[800] bg-white rounded-t-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.15)] max-h-[60vh] flex flex-col">
      {/* Drag handle */}
      <div className="flex justify-center pt-2 pb-1" onClick={onClose}>
        <div className="w-10 h-1 bg-gray-300 rounded-full" />
      </div>

      {/* Header */}
      <div className="px-4 pb-2 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-purple-500" />
            <h3 className="font-semibold text-gray-900">Trail Explorer</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-100 px-4">
        {(['record', 'stats'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-purple-500 text-purple-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'record' && (
              <span className="flex items-center justify-center gap-1">
                <Route className="w-3.5 h-3.5" /> Record
              </span>
            )}
            {tab === 'stats' && (
              <span className="flex items-center justify-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Stats
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {activeTab === 'record' && (
          <div className="space-y-3">
            {/* GPS Error */}
            {gpsError && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <div>
                    <p className="font-medium">GPS Issue</p>
                    <p className="text-yellow-700 mt-0.5">{gpsError}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Recording Status */}
            {isRecording && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-sm font-semibold text-purple-900">Recording in progress</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white rounded p-2">
                    <div className="text-lg font-bold text-purple-600">{distStr}</div>
                    <div className="text-[10px] text-gray-500">Distance</div>
                  </div>
                  <div className="bg-white rounded p-2">
                    <div className="text-lg font-bold text-purple-600">
                      {formatDuration(duration)}
                    </div>
                    <div className="text-[10px] text-gray-500">Duration</div>
                  </div>
                  <div className="bg-white rounded p-2">
                    <div className="text-lg font-bold text-purple-600">{points.length}</div>
                    <div className="text-[10px] text-gray-500">Points</div>
                  </div>
                </div>
              </div>
            )}

            {/* Lifetime Stats Summary */}
            {hasStats && (
              <div className="bg-gray-50 rounded-lg p-3">
                <h4 className="text-xs font-semibold text-gray-600 mb-2">Current Session</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
                    <span className="text-gray-600">{distStr}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-gray-600">{uniqueCells} cells</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-purple-500" />
                    <span className="text-gray-600">{coveragePercent.toFixed(1)}% coverage</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-gray-600">Score: {explorationScore}</span>
                  </div>
                </div>
                <button
                  onClick={() => { onClose(); navigate('/explore'); }}
                  className="w-full mt-2 py-1.5 text-xs bg-white border border-purple-200 text-purple-600 rounded-md hover:bg-purple-50 transition-colors"
                >
                  View Full Dashboard
                </button>
              </div>
            )}

            {/* Control Buttons */}
            {!isRecording ? (
              <div className="space-y-2">
                <button
                  onClick={onStartRecording}
                  className="w-full py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-lg font-semibold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  Start Recording
                </button>
                {!hasStats && (
                  <button
                    onClick={onLoadDemo}
                    className="w-full py-2.5 bg-gradient-to-r from-blue-500 to-sky-500 text-white rounded-lg font-medium text-sm shadow hover:shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4" />
                    Load Demo Trail
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onResumeRecording}
                  className="py-3 bg-amber-500 text-white rounded-lg font-semibold text-sm shadow flex items-center justify-center gap-2 hover:bg-amber-600 transition-colors"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
                <button
                  onClick={onStopRecording}
                  className="py-3 bg-red-500 text-white rounded-lg font-semibold text-sm shadow flex items-center justify-center gap-2 hover:bg-red-600 transition-colors"
                >
                  <Square className="w-4 h-4" /> Stop
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-3">
            <div className="bg-gray-50 rounded-lg p-3">
              <h4 className="text-xs font-semibold text-gray-600 mb-2">Exploration Stats</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Distance</span>
                  <span className="font-medium text-gray-800">{distStr}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Duration</span>
                  <span className="font-medium text-gray-800">{formatDuration(duration)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">GPS Points</span>
                  <span className="font-medium text-gray-800">{points.length}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Unique Cells</span>
                  <span className="font-medium text-gray-800">{uniqueCells}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Coverage</span>
                  <span className="font-medium text-gray-800">{coveragePercent.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Score</span>
                  <span className="font-medium text-purple-600">{explorationScore}</span>
                </div>
              </div>
              <button
                onClick={() => { onClose(); navigate('/explore'); }}
                className="w-full mt-3 py-2 text-xs bg-purple-500 text-white rounded-md hover:bg-purple-600 transition-colors flex items-center justify-center gap-1"
              >
                <Eye className="w-3 h-3" /> View Full Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
