import { Navigation, X, Clock, MapPin } from 'lucide-react';
import type { ValhallaRoute } from '@/types/map';

interface NavigationOverlayProps {
  route: ValhallaRoute | null;
  onEndNavigation: () => void;
  remainingTime: number;
  remainingDistance: number;
  nextInstruction: string;
  nextStreet: string;
  distanceToNext: string;
  progress: number;
}

export default function NavigationOverlay({
  route,
  onEndNavigation,
  remainingTime,
  remainingDistance,
  nextInstruction,
  nextStreet,
  distanceToNext,
  progress,
}: NavigationOverlayProps) {
  if (!route) return null;

  const eta = new Date(Date.now() + remainingTime * 1000);
  const etaStr = eta.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.ceil((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m} min`;
  };

  const formatDist = (miles: number) => {
    if (miles >= 10) return `${Math.round(miles)} mi`;
    return `${miles.toFixed(1)} mi`;
  };

  return (
    <div className="fixed inset-x-0 top-0 z-[45] pointer-events-none">
      {/* Top nav bar */}
      <div
        className="pointer-events-auto"
        style={{
          backgroundColor: 'rgba(17,24,39,0.9)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          animation: 'navSlideDown 300ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Progress bar */}
        <div className="h-[3px] bg-[#243049] w-full">
          <div
            className="h-full rounded-r-full transition-all duration-1000"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #38BDF8, #0EA5E9)',
            }}
          />
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[rgba(56,189,248,0.1)] flex items-center justify-center">
              <Navigation size={20} className="text-[#38BDF8]" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#F8FAFC]">{nextInstruction}</p>
              <p className="text-xs text-[#94A3B8]">{nextStreet}</p>
            </div>
          </div>
          <div className="text-right mr-2">
            <p className="font-display font-bold text-2xl text-[#38BDF8]">{distanceToNext}</p>
          </div>
          <button
            onClick={onEndNavigation}
            className="w-9 h-9 rounded-full bg-[rgba(251,113,133,0.15)] flex items-center justify-center hover:bg-[rgba(251,113,133,0.25)] transition-colors"
          >
            <X size={18} className="text-[#FB7185]" />
          </button>
        </div>
      </div>

      {/* Bottom info strip */}
      <div
        className="pointer-events-auto fixed bottom-0 left-0 right-0"
        style={{
          backgroundColor: 'rgba(17,24,39,0.9)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          animation: 'navSlideUp 300ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <div className="flex items-center justify-around px-4 py-3">
          <div className="flex items-center gap-1.5">
            <Clock size={14} className="text-[#94A3B8]" />
            <span className="text-sm text-[#F8FAFC]">{formatTime(remainingTime)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin size={14} className="text-[#94A3B8]" />
            <span className="text-sm text-[#F8FAFC]">{formatDist(remainingDistance)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm text-[#34D399] font-medium">ETA {etaStr}</span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes navSlideDown {
          from { transform: translateY(-100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes navSlideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
