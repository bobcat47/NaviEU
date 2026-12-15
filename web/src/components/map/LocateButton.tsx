import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

interface LocateButtonProps {
  onClick: () => void;
  isTracking: boolean;
  isLoading: boolean;
  hasLocation: boolean;
  permission: 'granted' | 'denied' | 'prompt' | 'unknown';
}

/**
 * Elegant Locate Me button with:
 * - Ripple pulse animation when idle
 * - Glowing ring when tracking
 * - Smooth spinner when loading
 * - Color state transitions
 */
export default function LocateButton({
  onClick,
  isTracking,
  isLoading,
  hasLocation,
}: LocateButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([]);

  // Remove ripples after animation
  useEffect(() => {
    if (ripples.length === 0) return;
    const timer = setTimeout(() => setRipples([]), 600);
    return () => clearTimeout(timer);
  }, [ripples]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setRipples((prev) => [...prev, { id: Date.now(), x, y }]);
    setPressed(true);
    setTimeout(() => setPressed(false), 150);
    onClick();
  };

  // State-driven styles
  const isActive = isTracking && hasLocation;
  const isSeeking = isLoading;

  const bgGradient = isActive
    ? 'linear-gradient(135deg, #34D399 0%, #10B981 50%, #34D399 100%)'
    : isSeeking
      ? 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 50%, #FBBF24 100%)'
      : 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)';

  const glowColor = isActive
    ? 'rgba(52,211,153,0.4)'
    : isSeeking
      ? 'rgba(251,191,36,0.4)'
      : 'rgba(56,189,248,0.4)';

  const iconColor = '#FFFFFF';

  return (
    <button
      onClick={handleClick}
      className="relative w-14 h-14 rounded-full flex items-center justify-center overflow-visible transition-all duration-300 ease-out select-none"
      style={{
        background: bgGradient,
        boxShadow: `0 0 24px ${glowColor}, 0 4px 16px rgba(0,0,0,0.4)`,
        transform: pressed ? 'scale(0.88)' : isActive ? 'scale(1.05)' : 'scale(1)',
        backdropFilter: 'blur(8px)',
        border: '1.5px solid rgba(255,255,255,0.12)',
      }}
      title={isActive ? 'Tracking your location' : isSeeking ? 'Finding your location...' : 'Show my location'}
    >
      {/* Animated tracking ring */}
      {isActive && (
        <span
          className="absolute inset-0 rounded-full"
          style={{
            border: '2px solid rgba(52,211,153,0.5)',
            animation: 'trackRingExpand 2s ease-out infinite',
          }}
        />
      )}

      {/* Idle pulse rings */}
      {!isActive && !isSeeking && (
        <>
          <span
            className="absolute inset-0 rounded-full"
            style={{
              border: '1.5px solid rgba(56,189,248,0.35)',
              animation: 'locatePulse1 2.8s ease-out infinite',
            }}
          />
          <span
            className="absolute inset-0 rounded-full"
            style={{
              border: '1px solid rgba(56,189,248,0.2)',
              animation: 'locatePulse2 2.8s ease-out 0.9s infinite',
            }}
          />
        </>
      )}

      {/* Ripple effects on click */}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: ripple.x - 6,
            top: ripple.y - 6,
            width: 12,
            height: 12,
            background: 'rgba(255,255,255,0.4)',
            animation: 'rippleExpand 0.55s ease-out forwards',
          }}
        />
      ))}

      {/* Icon */}
      {isSeeking ? (
        <Loader2 size={22} color={iconColor} className="animate-spin" strokeWidth={2.5} />
      ) : (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Crosshair + arrow hybrid */}
          <circle cx="12" cy="12" r="3" />
          <line x1="12" y1="2" x2="12" y2="6" />
          <line x1="12" y1="18" x2="12" y2="22" />
          <line x1="2" y1="12" x2="6" y2="12" />
          <line x1="18" y1="12" x2="22" y2="12" />
          {/* Arrow pointing up */}
          <polyline points="12 2 12 2" style={{ opacity: 0 }} />
        </svg>
      )}

      {/* CSS animations */}
      <style>{`
        @keyframes locatePulse1 {
          0% { transform: scale(1); opacity: 0.6; border-width: 2px; }
          100% { transform: scale(2.6); opacity: 0; border-width: 0.5px; }
        }
        @keyframes locatePulse2 {
          0% { transform: scale(1); opacity: 0.4; border-width: 1.5px; }
          100% { transform: scale(2.4); opacity: 0; border-width: 0.5px; }
        }
        @keyframes trackRingExpand {
          0% { transform: scale(1); opacity: 0.6; }
          50% { opacity: 0.3; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        @keyframes rippleExpand {
          0% { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(6); opacity: 0; }
        }
      `}</style>
    </button>
  );
}
