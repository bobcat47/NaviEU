import { useEffect, useRef } from 'react';
import type { ExploredCell } from '@/lib/trail/trail-storage';

interface FogOfWarOverlayProps {
  exploredCells: ExploredCell[];
  revealRadiusMeters: number;
  zIndex?: number;
}

export default function FogOfWarOverlay({ exploredCells, revealRadiusMeters, zIndex = 500 }: FogOfWarOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Size canvas to window
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Fill with semi-transparent dark fog
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Punch holes for each explored cell (simplified - centers on screen)
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = Math.max(revealRadiusMeters / 10, 20);

    for (const cell of exploredCells.slice(0, 500)) {
      // Convert cell to approximate screen position (simplified)
      const offsetX = ((cell.x % 100) - 50) * 3;
      const offsetY = ((cell.y % 100) - 50) * 3;

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const gradient = ctx.createRadialGradient(
        cx + offsetX, cy + offsetY, 0,
        cx + offsetX, cy + offsetY, radius
      );
      gradient.addColorStop(0, 'rgba(0,0,0,1)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx + offsetX, cy + offsetY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [exploredCells, revealRadiusMeters]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex,
        pointerEvents: 'none',
      }}
    />
  );
}
