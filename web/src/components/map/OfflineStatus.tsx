import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

interface OfflineStatusProps {
  status: 'online' | 'offline' | 'reconnecting';
  onClick?: () => void;
}

export default function OfflineStatus({ status, onClick }: OfflineStatusProps) {
  const config = {
    online: {
      icon: <Wifi size={14} className="text-emerald-500" />,
      text: 'Online',
      bgColor: 'rgba(16, 185, 129, 0.1)',
      borderColor: 'rgba(16, 185, 129, 0.3)',
      textColor: '#059669',
    },
    offline: {
      icon: <WifiOff size={14} className="text-amber-500" />,
      text: 'Offline',
      bgColor: 'rgba(245, 158, 11, 0.1)',
      borderColor: 'rgba(245, 158, 11, 0.3)',
      textColor: '#d97706',
    },
    reconnecting: {
      icon: <RefreshCw size={14} className="text-sky-500 animate-spin" />,
      text: 'Reconnecting...',
      bgColor: 'rgba(14, 165, 233, 0.1)',
      borderColor: 'rgba(14, 165, 233, 0.3)',
      textColor: '#0284c7',
    },
  };

  const c = config[status];

  return (
    <button
      onClick={onClick}
      className="fixed z-[30] flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all duration-200 hover:brightness-110"
      style={{
        left: 16,
        top: 80,
        backgroundColor: c.bgColor,
        border: `1px solid ${c.borderColor}`,
      }}
    >
      {c.icon}
      <span className="text-xs font-medium" style={{ color: c.textColor }}>
        {c.text}
      </span>
      {status === 'offline' && (
        <style>{`
          button[style*="top: 80px"] {
            animation: offlinePulse 2s ease-in-out infinite;
          }
          @keyframes offlinePulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.7; }
          }
        `}</style>
      )}
    </button>
  );
}
