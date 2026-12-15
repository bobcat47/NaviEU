import { Route } from 'lucide-react';

interface TrailLegendProps {
  visible?: boolean;
}

export default function TrailLegend({ visible = true }: TrailLegendProps) {
  if (!visible) return null;
  return (
    <div className="absolute bottom-[120px] left-4 z-[550] bg-white/95 backdrop-blur rounded-lg shadow-lg p-3 text-xs pointer-events-auto max-w-[160px]">
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-5 h-0.5 bg-purple-400 rounded" />
        <span className="text-gray-700">Your trail</span>
      </div>
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-5 h-0.5 bg-sky-400 rounded" />
        <span className="text-gray-700">Route</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-emerald-500" />
        <span className="text-gray-700">Your location</span>
      </div>
      <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-200">
        <Route className="w-3 h-3 text-purple-500" />
        <span className="text-gray-500">Offline trail tracking</span>
      </div>
    </div>
  );
}
