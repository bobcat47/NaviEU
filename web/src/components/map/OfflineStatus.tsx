import { Wifi, WifiOff, AlertTriangle, Loader2 } from 'lucide-react';

export type OfflineStatusType = 'online' | 'offline' | 'caching' | 'nodata';

interface OfflineStatusProps {
  status: OfflineStatusType;
  onClick: () => void;
}

export default function OfflineStatus({ status, onClick }: OfflineStatusProps) {
  const config = {
    online: {
      icon: <Wifi size={14} className="text-[#34D399]" />,
      text: 'Offline Ready',
      bgColor: 'rgba(52,211,153,0.1)',
      borderColor: 'rgba(52,211,153,0.2)',
      textColor: '#34D399',
    },
    offline: {
      icon: <WifiOff size={14} className="text-[#FBBF24]" />,
      text: 'Offline Mode',
      bgColor: 'rgba(251,191,36,0.1)',
      borderColor: 'rgba(251,191,36,0.2)',
      textColor: '#FBBF24',
    },
    caching: {
      icon: <Loader2 size={14} className="text-[#FBBF24] animate-spin" />,
      text: 'Caching...',
      bgColor: 'rgba(251,191,36,0.1)',
      borderColor: 'rgba(251,191,36,0.2)',
      textColor: '#FBBF24',
    },
    nodata: {
      icon: <AlertTriangle size={14} className="text-[#FB7185]" />,
      text: 'Download Required',
      bgColor: 'rgba(251,113,133,0.1)',
      borderColor: 'rgba(251,113,133,0.2)',
      textColor: '#FB7185',
    },
  };

  const c = config[status];

  return (
    <button
      onClick={onClick}
      className={`relative z-[30] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full transition-all duration-200 hover:brightness-110 whitespace-nowrap ${
        status === 'offline' ? 'animate-[offlinePulse_2s_ease-in-out_infinite]' : ''
      }`}
      style={{
        backgroundColor: c.bgColor,
        border: `1px solid ${c.borderColor}`,
      }}
    >
      {c.icon}
      <span className="text-[11px] sm:text-xs font-medium" style={{ color: c.textColor }}>
        {c.text}
      </span>
      {status === 'offline' && (
        <style>{`
          @keyframes offlinePulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.7; }
          }
        `}</style>
      )}
    </button>
  );
}
