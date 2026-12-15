import { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Mountain, Compass, Layers, RotateCcw, AlertTriangle } from 'lucide-react';

interface Terrain3DProps {
  isVisible: boolean;
  onClose: () => void;
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
}

// Free terrain DEM tiles from Mapzen/Terrarium (AWS-hosted, no API key)
const TERRAIN_SOURCE = {
  type: 'raster-dem' as const,
  tiles: [
    'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  ],
  tileSize: 256,
  encoding: 'terrarium' as const,
  maxzoom: 14,
  attribution: '<a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>',
};

// OpenStreetMap standard raster tiles — free, no API key
const OSM_TILES = ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'];

// Esri World Dark Gray base — free, no API key
const DARK_TILES = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
];

function buildMapStyle(dark = false) {
  return {
    version: 8 as const,
    sources: {
      carto: {
        type: 'raster' as const,
        tiles: dark ? DARK_TILES : OSM_TILES,
        tileSize: 256,
        attribution: dark
          ? 'Esri, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      },
      terrain: TERRAIN_SOURCE,
    },
    layers: [
      {
        id: 'carto-base',
        type: 'raster' as const,
        source: 'carto',
        paint: { 'raster-opacity': dark ? 0.9 : 0.85 },
      },
    ],
  };
}

export default function Terrain3D({
  isVisible,
  onClose,
  centerLat = 50.0,
  centerLng = 10.0,
  zoom = 5,
}: Terrain3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [elevation, setElevation] = useState<number | null>(null);
  const [pitch, setPitch] = useState(60);
  const [terrainExaggeration, setTerrainExaggeration] = useState(1.5);
  const [isDark, setIsDark] = useState(false);
  const [showBuildings] = useState(true);
  // Refs so initMap never re-creates the map when these change
  const exaggerationRef = useRef(terrainExaggeration);
  const isDarkRef = useRef(isDark);

  const initMap = useCallback(() => {
    if (!containerRef.current || mapRef.current) return;
    setLoadError(null);
    setIsLoaded(false);

    // Safety net: if 'load' never fires (e.g. WebGL unavailable), surface an error.
    // IMPORTANT: only a successful 'load' may clear this timer. A single stray
    // 'error' event (WebGL failure, one bad tile) must NOT cancel it, otherwise
    // the map hangs silently on a black screen forever.
    const loadFiredRef = { current: false };
    const loadTimeout = window.setTimeout(() => {
      if (!loadFiredRef.current) {
        setLoadError('3D view failed to load. Check your connection and retry.');
      }
    }, 20000);

    // MapLibre v5 requires WebGL2 — fail fast with a clear message if missing
    try {
      const testCanvas = document.createElement('canvas');
      if (!testCanvas.getContext('webgl2')) {
        window.clearTimeout(loadTimeout);
        setLoadError('This device or browser does not support WebGL2, which the 3D view needs. Try updating your browser, or use the 2D map.');
        return;
      }
    } catch {
      window.clearTimeout(loadTimeout);
      setLoadError('Could not initialise graphics on this device. Try the 2D map.');
      return;
    }

    let handleWindowResize: (() => void) | null = null;

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: buildMapStyle(isDarkRef.current),
        center: [centerLng, centerLat],
        zoom,
        pitch: 60,
        bearing: 0,
        maxPitch: 85,
        antialias: true,
      } as maplibregl.MapOptions);

      // If the canvas was created while the container still had no final
      // layout, it renders nothing — resize once the style is ready.
      map.once('load', () => {
        try {
          map.resize();
          map.triggerRepaint();
        } catch {
          // non-critical
        }
      });

      // Recover from GPU context loss instead of showing a frozen dark canvas
      map.on('webglcontextlost', () => {
        setLoadError('Graphics context lost. Retry to reload the 3D view.');
        setIsLoaded(false);
      });

      // Only 'load' clears the safety timeout — a stray 'error' must not,
      // or the view hangs silently on a black screen (see note above).
      // If the timeout already fired on a slow connection, clear that error
      // the moment the map actually finishes loading.
      map.once('load', () => {
        loadFiredRef.current = true;
        window.clearTimeout(loadTimeout);
        setLoadError(null);
      });

      // Some mobile browsers give the canvas the wrong size at creation time —
      // force a relayout immediately and again on the next frame.
      try { map.resize(); } catch { /* non-critical */ }
      requestAnimationFrame(() => {
        try { map.resize(); map.triggerRepaint(); } catch { /* non-critical */ }
      });

      // Keep the canvas sized to its container if the viewport changes
      handleWindowResize = () => { try { map.resize(); } catch { /* non-critical */ } };
      window.addEventListener('resize', handleWindowResize);

      map.on('load', () => {
        try {
          // Add terrain
          map.setTerrain({
            source: 'terrain',
            exaggeration: exaggerationRef.current,
          });

          // Add sky atmosphere
          try {
            map.setSky({
              'sky-type': 'atmosphere',
              'sky-atmosphere-sun': [0.0, 90.0],
              'sky-atmosphere-sun-intensity': 15,
            } as any);
          } catch {
            // Sky not supported in this build — non-critical
          }

          // Add hillshade for better terrain viz
          try {
            if (!map.getLayer('hillshade')) {
              map.addLayer(
                {
                  id: 'hillshade',
                  type: 'hillshade',
                  source: 'terrain',
                  paint: {
                    'hillshade-exaggeration': 0.4,
                    'hillshade-shadow-color': isDark
                      ? 'rgba(0, 0, 0, 0.5)'
                      : 'rgba(0, 0, 0, 0.3)',
                    'hillshade-highlight-color': isDark
                      ? 'rgba(255, 255, 255, 0.15)'
                      : 'rgba(255, 255, 255, 0.25)',
                    'hillshade-accent-color': 'rgba(0, 0, 0, 0.1)',
                  },
                },
                'carto-base'
              );
            }
          } catch {
            // Hillshade failed — terrain still works
          }

          // Add 3D buildings (best-effort)
          if (showBuildings) {
            try {
              if (!map.getSource('openmaptiles')) {
                map.addSource('openmaptiles', {
                  type: 'vector',
                  tiles: ['https://tiles.openfreemap.org/tiles/{z}/{x}/{y}.pbf'],
                  maxzoom: 14,
                  attribution: '&copy; <a href="https://openfreemap.org/">OpenFreeMap</a>',
                });

                map.addLayer({
                  id: '3d-buildings',
                  type: 'fill-extrusion',
                  source: 'openmaptiles',
                  'source-layer': 'building',
                  paint: {
                    'fill-extrusion-color': isDark
                      ? ['interpolate', ['linear'], ['get', 'render_height'], 0, '#3a3a4a', 50, '#4a4a5a', 100, '#5a5a6a', 200, '#6a6a7a']
                      : ['interpolate', ['linear'], ['get', 'render_height'], 0, '#e8e0d4', 50, '#d4c8b8', 100, '#c0b0a0', 200, '#a89888'],
                    'fill-extrusion-height': ['get', 'render_height'],
                    'fill-extrusion-base': ['get', 'render_min_height'],
                    'fill-extrusion-opacity': 0.75,
                  },
                });
              }
            } catch {
              // Buildings failed — terrain still works
            }
          }

          setIsLoaded(true);
        } catch (err: any) {
          setLoadError(err?.message || 'Failed to initialize terrain');
        }
      });

      map.on('error', (e) => {
        console.warn('MapLibre error:', e);
        const msg = (e?.error?.message || '').toLowerCase();
        // Fatal graphics failures must surface — otherwise the view hangs black
        if (msg.includes('webgl') || msg.includes('context') || msg.includes('gpu') || msg.includes('shader')) {
          setLoadError('Graphics failed on this device. Try the 2D map, or Retry.');
          setIsLoaded(false);
        } else if (msg.includes('terrain') || msg.includes('source')) {
          setLoadError('Terrain data unavailable. Try again later.');
        }
        // Non-fatal tile errors: keep the safety timeout alive so a total hang
        // still produces an error message instead of an eternal black screen.
      });

      // Track pitch changes
      map.on('pitchend', () => {
        setPitch(map.getPitch());
      });

      // Query elevation at center
      map.on('moveend', () => {
        try {
          const center = map.getCenter();
          // @ts-ignore — queryTerrainElevation available in v3+
          const elev = map.queryTerrainElevation?.(center);
          if (elev !== null && elev !== undefined) {
            setElevation(Math.round(elev));
          }
        } catch {
          // Elevation query failed
        }
      });

      // Navigation controls
      map.addControl(
        new maplibregl.NavigationControl({
          visualizePitch: true,
          showCompass: true,
        }),
        'bottom-right'
      );

      map.addControl(new maplibregl.FullscreenControl(), 'bottom-right');
      map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

      mapRef.current = map;
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load 3D map');
    }

    return () => {
      window.clearTimeout(loadTimeout);
      if (handleWindowResize) window.removeEventListener('resize', handleWindowResize);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // exaggeration/dark-mode changes are applied live via separate effects —
    // they must NOT tear down and recreate the whole map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, centerLat, centerLng, zoom, showBuildings]);

  // Keep refs in sync so the map is only rebuilt for real viewport changes
  useEffect(() => {
    exaggerationRef.current = terrainExaggeration;
  }, [terrainExaggeration]);
  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  // Initialize map
  useEffect(() => {
    if (!isVisible) return;
    const cleanup = initMap();
    return cleanup;
  }, [isVisible, initMap]);

  // Update terrain exaggeration when changed
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;
    try {
      mapRef.current.setTerrain({
        source: 'terrain',
        exaggeration: terrainExaggeration,
      });
    } catch {
      // Ignore
    }
  }, [terrainExaggeration, isLoaded]);

  // Toggle dark mode
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;
    try {
      const style = buildMapStyle(isDark);
      mapRef.current.setStyle(style);
      // Re-apply terrain after style change
      mapRef.current.once('style.load', () => {
        try {
          mapRef.current?.setTerrain({ source: 'terrain', exaggeration: exaggerationRef.current });
          // Re-add hillshade
          mapRef.current?.addLayer(
            {
              id: 'hillshade',
              type: 'hillshade',
              source: 'terrain',
              paint: {
                'hillshade-exaggeration': 0.4,
                'hillshade-shadow-color': isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.3)',
                'hillshade-highlight-color': isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.25)',
              },
            },
            'carto-base'
          );
        } catch {
          // Ignore
        }
      });
    } catch {
      // Ignore
    }
    // exaggeration is read via exaggerationRef so changing height multipliers
    // never triggers a full style reload (which blanks the screen)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDark, isLoaded]);

  const handleRotateLeft = () => {
    if (!mapRef.current) return;
    mapRef.current.rotateTo(mapRef.current.getBearing() - 45, { duration: 1000 });
  };

  const handleRotateRight = () => {
    if (!mapRef.current) return;
    mapRef.current.rotateTo(mapRef.current.getBearing() + 45, { duration: 1000 });
  };

  const handleResetView = () => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({
      center: [centerLng, centerLat],
      zoom,
      pitch: 60,
      bearing: 0,
      duration: 1500,
    });
  };

  const handleIncreasePitch = () => {
    if (!mapRef.current) return;
    const newPitch = Math.min(mapRef.current.getPitch() + 15, 85);
    mapRef.current.setPitch(newPitch, { duration: 500 });
    setPitch(newPitch);
  };

  const handleDecreasePitch = () => {
    if (!mapRef.current) return;
    const newPitch = Math.max(mapRef.current.getPitch() - 15, 0);
    mapRef.current.setPitch(newPitch, { duration: 500 });
    setPitch(newPitch);
  };

  if (!isVisible) return null;

  // z-[1100]: above the 2D map UI (controls z-700, FAB z-710, top bar z-1000)
  // so the 3D view is a clean full-screen layer instead of stacking under it
  return (
    <div className="absolute inset-0 z-[1100] bg-[#0f172a]">
      {/* 3D Map Container */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* Loading indicator */}
      {!isLoaded && !loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a] z-10">
          <div className="text-center">
            <Mountain className="w-12 h-12 text-purple-500 animate-bounce mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-200">Loading 3D Terrain...</p>
            <p className="text-xs text-gray-500 mt-1">Downloading elevation data</p>
          </div>
        </div>
      )}

      {/* Error state */}
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a] z-20">
          <div className="text-center max-w-xs px-4">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-200 mb-2">3D Terrain Error</p>
            <p className="text-xs text-gray-400 mb-4">{loadError}</p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => { setLoadError(null); initMap(); }}
                className="px-4 py-2 rounded-lg bg-purple-600 text-white text-xs font-medium hover:bg-purple-500 transition-colors"
              >
                Retry
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-gray-700 text-gray-300 text-xs font-medium hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-3 py-2 bg-gradient-to-b from-black/60 to-transparent pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="bg-black/60 backdrop-blur rounded-full px-3 py-1.5 flex items-center gap-1.5 shadow-lg border border-white/10">
            <Mountain className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-semibold text-white">3D Terrain</span>
          </div>
          {elevation !== null && (
            <div className="bg-black/60 backdrop-blur rounded-full px-2.5 py-1 flex items-center gap-1 shadow-lg border border-white/10">
              <span className="text-[10px] font-medium text-gray-300">{elevation}m</span>
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          className="pointer-events-auto bg-black/60 backdrop-blur rounded-full p-2 shadow-lg hover:bg-black/80 transition-colors border border-white/10"
        >
          <Layers className="w-4 h-4 text-white" />
        </button>
      </div>

      {/* 3D Controls overlay */}
      {isLoaded && (
        <div className="absolute top-14 right-3 z-10 flex flex-col gap-2">
          {/* Pitch control */}
          <div className="bg-black/80 backdrop-blur rounded-xl shadow-lg p-2 flex flex-col gap-1.5 border border-white/10">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider text-center">Pitch</span>
            <button
              onClick={handleIncreasePitch}
              className="w-10 h-10 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 flex items-center justify-center transition-colors"
              title="Increase tilt"
            >
              <svg className="w-4 h-4 text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <div className="text-[10px] font-medium text-gray-300 text-center">{Math.round(pitch)}°</div>
            <button
              onClick={handleDecreasePitch}
              className="w-10 h-10 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 flex items-center justify-center transition-colors"
              title="Decrease tilt"
            >
              <svg className="w-4 h-4 text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Rotation */}
          <div className="bg-black/80 backdrop-blur rounded-xl shadow-lg p-2 flex flex-col gap-1.5 border border-white/10">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider text-center">Rotate</span>
            <button
              onClick={handleRotateLeft}
              className="w-10 h-10 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 flex items-center justify-center transition-colors"
              title="Rotate left"
            >
              <RotateCcw className="w-4 h-4 text-blue-300" />
            </button>
            <button
              onClick={handleRotateRight}
              className="w-10 h-10 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 flex items-center justify-center transition-colors"
              title="Rotate right"
            >
              <Compass className="w-4 h-4 text-blue-300" />
            </button>
          </div>

          {/* Exaggeration */}
          <div className="bg-black/80 backdrop-blur rounded-xl shadow-lg p-2 border border-white/10">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider text-center block mb-1">Height</span>
            <div className="flex flex-col gap-1">
              {[1, 1.5, 2, 3].map((val) => (
                <button
                  key={val}
                  onClick={() => setTerrainExaggeration(val)}
                  className={`text-[10px] font-medium px-2 py-1 rounded-md transition-colors ${
                    terrainExaggeration === val
                      ? 'bg-purple-500 text-white'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  {val}x
                </button>
              ))}
            </div>
          </div>

          {/* Dark mode toggle */}
          <button
            onClick={() => setIsDark((d) => !d)}
            className={`bg-black/80 backdrop-blur rounded-xl shadow-lg p-2 flex items-center justify-center gap-1 transition-colors border border-white/10 ${
              isDark ? 'text-purple-300 bg-purple-500/20' : 'text-gray-300 hover:bg-white/10'
            }`}
            title="Toggle dark mode"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
          </button>

          {/* Reset */}
          <button
            onClick={handleResetView}
            className="bg-black/80 backdrop-blur rounded-xl shadow-lg p-2 flex items-center justify-center gap-1 hover:bg-white/10 transition-colors border border-white/10"
            title="Reset view"
          >
            <RotateCcw className="w-4 h-4 text-gray-300" />
          </button>
        </div>
      )}

      {/* Info panel */}
      {isLoaded && (
        <div className="absolute bottom-4 left-3 z-10 bg-black/80 backdrop-blur rounded-xl shadow-lg p-3 max-w-[220px] border border-white/10">
          <h4 className="text-xs font-semibold text-white flex items-center gap-1.5 mb-1">
            <Mountain className="w-3.5 h-3.5 text-purple-400" />
            3D Terrain Mode
          </h4>
          <p className="text-[10px] text-gray-400 leading-relaxed">
            Elevation data from global terrain tiles. Tilt and rotate your view. Zoom into mountain regions for dramatic 3D effect.
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <span className="text-[9px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded-full font-medium">Alps</span>
            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-full font-medium">Pyrenees</span>
            <span className="text-[9px] bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded-full font-medium">Dolomites</span>
          </div>
        </div>
      )}
    </div>
  );
}
