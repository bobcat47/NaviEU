import { useState } from 'react';
import { Plus, Minus, Layers, Crosshair, Settings, Loader2, Mountain, Train } from 'lucide-react';
import type { MapStyle } from '@/types/map';

interface FloatingButtonsProps {
  onLocateMe: () => void;
  isTracking: boolean;
  onSettingsClick: () => void;
  onLayersClick: () => void;
  onTerrain3D: () => void;
  onPublicTransport: () => void;
  is3DActive: boolean;
  isPTActive: boolean;
  gpsLoading: boolean;
  style: MapStyle;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
}

export default function FloatingButtons({
  onLocateMe,
  isTracking,
  onSettingsClick,
  onLayersClick,
  onTerrain3D,
  onPublicTransport,
  is3DActive,
  isPTActive,
  gpsLoading,
  onZoomIn,
  onZoomOut,
}: FloatingButtonsProps) {
  const [scale, setScale] = useState<number>(1);

  const pulseButton = () => {
    setScale(0.9);
    setTimeout(() => setScale(1), 100);
  };

  const handleZoomIn = () => {
    onZoomIn?.();
    pulseButton();
  };

  const handleZoomOut = () => {
    onZoomOut?.();
    pulseButton();
  };

  const fabStyle = (active?: boolean): React.CSSProperties => ({
    width: 44,
    height: 44,
    borderRadius: '50%',
    backgroundColor: active ? '#38BDF8' : 'rgba(26,34,53,0.9)',
    backdropFilter: 'blur(8px)',
    border: '1px solid rgba(255,255,255,0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s cubic-bezier(0.16,1,0.3,1)',
    transform: `scale(${scale})`,
    boxShadow: active ? '0 0 20px rgba(56,189,248,0.3)' : '0 4px 16px rgba(0,0,0,0.4)',
  });

  return (
    <div
      className="fixed z-[1000] flex flex-col gap-2"
      style={{ right: 16, top: '50%', transform: 'translateY(-50%)' }}
    >
      <button
        onClick={onLocateMe}
        style={fabStyle(isTracking)}
        className="hover:brightness-110"
        title="Locate me"
      >
        {gpsLoading ? (
          <Loader2 size={22} className="text-white animate-spin" />
        ) : (
          <Crosshair size={22} className={isTracking ? 'text-white' : 'text-white'} />
        )}
      </button>
      <button
        onClick={onLayersClick}
        style={fabStyle()}
        className="hover:brightness-110"
        title="Map layers"
      >
        <Layers size={22} className="text-white" />
      </button>
      <button
        onClick={onPublicTransport}
        style={fabStyle(isPTActive)}
        className="hover:brightness-110"
        title="Public Transport"
      >
        <Train size={20} className={isPTActive ? 'text-white' : 'text-emerald-400'} />
      </button>
      <button
        onClick={onTerrain3D}
        style={fabStyle(is3DActive)}
        className="hover:brightness-110"
        title="3D Terrain"
      >
        <Mountain size={20} className={is3DActive ? 'text-white' : 'text-purple-300'} />
      </button>
      <button
        onClick={handleZoomIn}
        style={fabStyle()}
        className="hover:brightness-110"
        title="Zoom in"
      >
        <Plus size={20} className="text-white" />
      </button>
      <button
        onClick={handleZoomOut}
        style={fabStyle()}
        className="hover:brightness-110"
        title="Zoom out"
      >
        <Minus size={20} className="text-white" />
      </button>
      <button
        onClick={onSettingsClick}
        style={fabStyle()}
        className="hover:brightness-110"
        title="Settings"
      >
        <Settings size={20} className="text-white" />
      </button>
    </div>
  );
}
