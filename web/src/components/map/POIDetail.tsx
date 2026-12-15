import { X, MapPin, Navigation, Bookmark, Share, Phone, Clock, Globe } from 'lucide-react';
import type { POIInfo } from '@/types/map';

interface POIDetailProps {
  poi: POIInfo | null;
  onClose: () => void;
  onDirections: (poi: POIInfo) => void;
  isMobile: boolean;
}

export default function POIDetail({ poi, onClose, onDirections, isMobile }: POIDetailProps) {
  if (!poi) return null;

  const nearby = [
    { name: 'The Red Lion', type: 'Pub', distance: '120m' },
    { name: 'Tesco Express', type: 'Convenience', distance: '250m' },
    { name: 'St. James Park', type: 'Park', distance: '400m' },
  ];

  const containerStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed', left: 0, right: 0, bottom: 0,
        maxHeight: '70vh', overflowY: 'auto',
        backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)',
        borderRadius: '28px 28px 0 0',
        borderTop: '1px solid rgba(255,255,255,0.9)',
        boxShadow: '0 -20px 60px rgba(15,23,42,0.18)',
        zIndex: 50,
        animation: 'slideUp 300ms cubic-bezier(0.16,1,0.3,1)',
      }
    : {
        position: 'fixed', right: 0, top: 0,
        width: 380, height: '100vh', overflowY: 'auto',
        backgroundColor: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(20px)',
        borderLeft: '1px solid rgba(255,255,255,0.9)',
        boxShadow: '-20px 0 60px rgba(15,23,42,0.14)',
        zIndex: 50,
        animation: 'slideRight 300ms cubic-bezier(0.16,1,0.3,1)',
      };

  return (
    <>
      <div
        className="fixed inset-0 z-[40]"
        style={{ backgroundColor: 'rgba(15,23,42,0.25)' }}
        onClick={onClose}
      />
      <div style={containerStyle}>
        {isMobile && (
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-slate-300" />
          </div>
        )}

        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-xl text-slate-900">{poi.name}</h2>
              <div className="flex items-center gap-2 mt-1.5">
                <span
                  className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: 'rgba(16,185,129,0.1)', color: '#059669', border: '1px solid rgba(16,185,129,0.25)' }}
                >
                  {poi.type}
                </span>
                {poi.distance && <span className="text-xs text-slate-500">{poi.distance}</span>}
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-900/5 transition-colors ml-2 shrink-0">
              <X size={20} className="text-slate-500" />
            </button>
          </div>

          {/* Address */}
          <div className="flex items-start gap-2 mb-4">
            <MapPin size={16} className="text-rose-500 mt-0.5 shrink-0" />
            <p className="text-sm text-slate-600">{poi.address}</p>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 mb-5">
            <button
              onClick={() => onDirections(poi)}
              className="flex-1 h-10 rounded-full text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 active:scale-[0.97] flex items-center justify-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #0F172A, #334155)', boxShadow: '0 10px 24px -8px rgba(15,23,42,0.45)' }}
            >
              <Navigation size={16} /> Directions
            </button>
            <button className="h-10 px-4 rounded-full text-sm font-medium text-slate-600 border border-slate-900/10 bg-white/70 hover:bg-white transition-colors flex items-center gap-1.5">
              <Bookmark size={16} /> Save
            </button>
            <button className="w-10 h-10 rounded-full border border-slate-900/10 bg-white/70 text-slate-600 hover:bg-white transition-colors flex items-center justify-center">
              <Share size={16} />
            </button>
          </div>

          {/* Details */}
          <div className="space-y-3 mb-5">
            {poi.phone && (
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Phone size={15} className="text-slate-400" />
                {poi.phone}
              </div>
            )}
            {poi.openingHours && (
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Clock size={15} className="text-slate-400" />
                {poi.openingHours}
              </div>
            )}
            {poi.website && (
              <div className="flex items-center gap-2 text-sm text-emerald-600">
                <Globe size={15} />
                {poi.website}
              </div>
            )}
          </div>

          {/* Nearby places */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Nearby Places</h3>
            <div className="space-y-2">
              {nearby.map((place) => (
                <div
                  key={place.name}
                  className="flex items-center justify-between p-3 rounded-2xl bg-white/70 border border-slate-900/5 hover:border-slate-900/10 transition-colors"
                >
                  <div>
                    <p className="text-sm text-slate-800">{place.name}</p>
                    <p className="text-xs text-slate-400">{place.type}</p>
                  </div>
                  <span className="text-xs text-slate-400">{place.distance}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <style>{`
          @keyframes slideUp {
            from { transform: translateY(100%); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          @keyframes slideRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}</style>
      </div>
    </>
  );
}
