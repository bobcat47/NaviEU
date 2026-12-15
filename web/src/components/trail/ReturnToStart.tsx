import { Navigation } from 'lucide-react';

interface ReturnToStartProps {
  visible: boolean;
  distanceMeters?: number;
  onNavigate: () => void;
}

export default function ReturnToStart({ visible, distanceMeters, onNavigate }: ReturnToStartProps) {
  if (!visible) return null;

  const dm = distanceMeters ?? 0;
  const dist = dm >= 1000
    ? `${(dm / 1000).toFixed(1)} km`
    : `${Math.round(dm)} m`;

  return (
    <div className="absolute bottom-[140px] left-4 z-[560] pointer-events-auto">
      <button
        onClick={onNavigate}
        className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold px-3 py-2 rounded-full shadow-lg flex items-center gap-1.5 animate-pulse"
      >
        <Navigation className="w-3.5 h-3.5" />
        <span>Return to Start ({dist})</span>
      </button>
    </div>
  );
}
