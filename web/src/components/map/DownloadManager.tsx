import { useState, useEffect, useCallback } from 'react';
import { X, Database, Download, Check, Trash2, Pause, Loader2, HardDrive } from 'lucide-react';
import { getDownloadRecords, saveDownloadRecord, deleteDownloadRecord } from '@/lib/db';
import type { DownloadRecord } from '@/lib/db';

interface DownloadManagerProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

const REGIONS = [
  { id: 'uk-full', name: 'Europe & UK - Complete', sizeGB: 2.3, description: 'All streets, motorways, A/B roads, residential roads, POIs, terrain data' },
  { id: 'england', name: 'England', sizeGB: 1.4, description: 'All roads and POIs in England' },
  { id: 'scotland', name: 'Scotland', sizeGB: 0.5, description: 'All roads and POIs in Scotland' },
  { id: 'wales', name: 'Wales', sizeGB: 0.2, description: 'All roads and POIs in Wales' },
  { id: 'northern-ireland', name: 'Northern Ireland', sizeGB: 0.15, description: 'All roads and POIs in Northern Ireland' },
];

export default function DownloadManager({ isOpen, onClose, isMobile }: DownloadManagerProps) {
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [activeDownloads, setActiveDownloads] = useState<Record<string, { progress: number; paused: boolean }>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOpen) loadDownloads();
  }, [isOpen]);

  const loadDownloads = async () => {
    const records = await getDownloadRecords();
    setDownloads(records);
  };

  const simulateDownload = useCallback(async (regionId: string) => {
    const region = REGIONS.find((r) => r.id === regionId);
    if (!region) return;

    setLoading((prev) => ({ ...prev, [regionId]: true }));
    setActiveDownloads((prev) => ({ ...prev, [regionId]: { progress: 0, paused: false } }));

    const sizeBytes = region.sizeGB * 1024 * 1024 * 1024;

    // Save initial record
    await saveDownloadRecord({
      region: regionId,
      status: 'downloading',
      progress: 0,
      sizeBytes,
      downloadedBytes: 0,
      createdAt: new Date().toISOString(),
    });
    await loadDownloads();

    // Simulate download progress
    const totalSteps = 20;
    for (let i = 1; i <= totalSteps; i++) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const current = activeDownloads[regionId];
      if (current?.paused) {
        await saveDownloadRecord({
          region: regionId, status: 'paused', progress: Math.round((i / totalSteps) * 100),
          sizeBytes, downloadedBytes: Math.floor((i / totalSteps) * sizeBytes),
          createdAt: new Date().toISOString(),
        });
        await loadDownloads();
        setLoading((prev) => ({ ...prev, [regionId]: false }));
        return;
      }
      setActiveDownloads((prev) => ({ ...prev, [regionId]: { ...prev[regionId], progress: (i / totalSteps) * 100 } }));
    }

    // Complete
    await saveDownloadRecord({
      region: regionId, status: 'completed', progress: 100,
      sizeBytes, downloadedBytes: sizeBytes,
      createdAt: new Date().toISOString(),
    });
    setActiveDownloads((prev) => {
      const next = { ...prev };
      delete next[regionId];
      return next;
    });
    setLoading((prev) => ({ ...prev, [regionId]: false }));
    await loadDownloads();
  }, [activeDownloads]);

  const handleDownload = async (regionId: string) => {
    const existing = downloads.find((d) => d.region === regionId);
    if (existing?.status === 'completed') return;
    if (existing?.status === 'paused') {
      setActiveDownloads((prev) => ({ ...prev, [regionId]: { ...prev[regionId], paused: false } }));
      await simulateDownload(regionId);
      return;
    }
    simulateDownload(regionId);
  };

  const handlePause = async (regionId: string) => {
    setActiveDownloads((prev) => ({
      ...prev,
      [regionId]: { ...prev[regionId], paused: true },
    }));
  };

  const handleDelete = async (regionId: string) => {
    const existing = downloads.find((d) => d.region === regionId);
    if (existing?.id) {
      await deleteDownloadRecord(existing.id);
    }
    setActiveDownloads((prev) => {
      const next = { ...prev };
      delete next[regionId];
      return next;
    });
    await loadDownloads();
  };

  const getStorageEstimate = () => {
    const usedGB = downloads.reduce((acc, d) => acc + (d.downloadedBytes / (1024 * 1024 * 1024)), 0);
    const freeGB = 14.2;
    return { used: usedGB, free: Math.max(0, freeGB - usedGB), total: freeGB };
  };

  const storage = getStorageEstimate();

  if (!isOpen) return null;

  const containerStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed', bottom: 0, left: 0, right: 0,
        maxHeight: '90vh', overflowY: 'auto',
        backgroundColor: '#111827', borderRadius: '24px 24px 0 0',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        zIndex: 100,
        animation: 'slideUp 300ms cubic-bezier(0.16,1,0.3,1)',
      }
    : {
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 480, maxHeight: '80vh', overflowY: 'auto',
        backgroundColor: '#111827', borderRadius: 16,
        border: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        zIndex: 100,
        animation: 'fadeScale 300ms cubic-bezier(0.16,1,0.3,1)',
      };

  return (
    <>
      <div className="fixed inset-0 z-[99]" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }} onClick={onClose} />
      <div style={containerStyle}>
        {isMobile && (
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-10 h-1 rounded-full bg-[#3B4A65]" />
          </div>
        )}
        <div className="flex items-center justify-between p-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#F8FAFC]">Download Maps</h2>
            <p className="text-sm text-[#94A3B8]">Download once, navigate forever.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[rgba(255,255,255,0.1)] transition-colors">
            <X size={20} className="text-[#94A3B8]" />
          </button>
        </div>
        <div className="px-4 pb-4">
          <div className="flex items-center justify-between text-xs text-[#64748B] mb-1.5">
            <span className="flex items-center gap-1"><HardDrive size={12} /> Storage</span>
            <span>{storage.free.toFixed(1)} GB free</span>
          </div>
          <div className="h-2 rounded-full bg-[#243049] overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(storage.used / storage.total) * 100}%`, background: 'linear-gradient(90deg, #38BDF8, #0EA5E9)' }} />
          </div>
        </div>
        <div className="px-4 pb-4 space-y-3">
          {REGIONS.map((region) => {
            const download = downloads.find((d) => d.region === region.id);
            const isDownloading = !!activeDownloads[region.id];
            const isCompleted = download?.status === 'completed';
            const isPaused = download?.status === 'paused' || activeDownloads[region.id]?.paused;
            return (
              <div key={region.id} className="p-4 rounded-xl border border-[rgba(255,255,255,0.06)] bg-[rgba(17,24,39,0.6)]">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[rgba(56,189,248,0.1)] flex items-center justify-center shrink-0">
                    <Database size={20} className="text-[#38BDF8]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">{region.name}</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">{region.description}</p>
                    <p className="text-xs text-[#94A3B8] mt-1">{region.sizeGB} GB</p>
                    {isDownloading && !isPaused && (
                      <div className="mt-2">
                        <div className="h-1.5 rounded-full bg-[#243049] overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${activeDownloads[region.id]?.progress || 0}%`, background: 'linear-gradient(90deg, #38BDF8, #0EA5E9)' }} />
                        </div>
                        <p className="text-xs text-[#38BDF8] mt-1">Downloading... {Math.round(activeDownloads[region.id]?.progress || 0)}%</p>
                      </div>
                    )}
                    {isPaused && <p className="text-xs text-[#FBBF24] mt-1">Paused</p>}
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    {isCompleted ? (
                      <button onClick={() => handleDelete(region.id)} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-[#FB7185] border border-[rgba(251,113,133,0.2)] hover:bg-[rgba(251,113,133,0.1)] transition-colors">
                        <Trash2 size={12} /> Remove
                      </button>
                    ) : isDownloading && !isPaused ? (
                      <button onClick={() => handlePause(region.id)} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-[#FBBF24] border border-[rgba(251,191,36,0.2)] hover:bg-[rgba(251,191,36,0.1)] transition-colors">
                        <Pause size={12} /> Pause
                      </button>
                    ) : (
                      <button onClick={() => handleDownload(region.id)} disabled={loading[region.id]} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60" style={{ background: 'linear-gradient(135deg, #38BDF8, #0EA5E9)' }}>
                        {loading[region.id] ? <Loader2 size={12} className="animate-spin" /> : isPaused ? <><Download size={12} /> Resume</> : <><Download size={12} /> Download</>}
                      </button>
                    )}
                    {isCompleted && <Check size={16} className="text-[#34D399] self-center mt-1" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <style>{`
          @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
          @keyframes fadeScale { from { opacity: 0; transform: translate(-50%, -50%) scale(0.95) translateY(16px); } to { opacity: 1; transform: translate(-50%, -50%) scale(1) translateY(0); } }
        `}</style>
      </div>
    </>
  );
}
