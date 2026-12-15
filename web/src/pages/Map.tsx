import { useState, useEffect, useRef, useCallback, lazy, Suspense, Component } from 'react';
import type { ReactNode, ErrorInfo } from 'react';

// Catches crashes inside lazily-loaded map overlays (e.g. the 3D terrain chunk
// failing on a device) so they show a recoverable panel instead of
// white-screening the entire app.
class OverlayErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[map overlay] crashed:', error, info);
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useTrailRecording } from '@/hooks/useTrailRecording';
import { useExplorationStats } from '@/hooks/useExplorationStats';
import { getExploredCells, subscribeToChanges } from '@/lib/trail/trail-storage';
import type { ExploredCell } from '@/lib/trail/trail-storage';
import { getAutoWipeEnabled, wipeAllAndReload } from '@/lib/privacy';
import type {
  NominatimResult,
  ValhallaRoute,
  POIInfo,
  MapStyle,
  NavigationPreferences,
  RoutingState,
} from '@/types/map';

// Lazy load heavy components
const SearchBar = lazy(() => import('@/components/map/SearchBar'));
const LocateButton = lazy(() => import('@/components/map/LocateButton'));
const RoutingPanel = lazy(() => import('@/components/map/RoutingPanel'));
const OfflineStatus = lazy(() => import('@/components/map/OfflineStatus'));
const DownloadManager = lazy(() => import('@/components/map/DownloadManager'));
const NaviBot = lazy(() => import('@/components/map/NaviBot'));
const POIDetail = lazy(() => import('@/components/map/POIDetail'));
const SettingsMenu = lazy(() => import('@/components/map/SettingsMenu'));
const Onboarding = lazy(() => import('@/components/map/Onboarding'));
const NavigationOverlay = lazy(() => import('@/components/map/NavigationOverlay'));

// 3D Terrain
const Terrain3D = lazy(() => import('@/components/map/Terrain3D'));

// Public Transport
const PublicTransportPanel = lazy(() => import('@/components/map/PublicTransportPanel'));
const LocationPicker = lazy(() => import('@/components/map/LocationPicker'));
const AIGatewayPanel = lazy(() => import('@/components/og/AIGatewayPanel'));

// Trail components
const FogOfWarOverlay = lazy(() => import('@/components/trail/FogOfWarOverlay'));
const TrailLegend = lazy(() => import('@/components/trail/TrailLegend'));
const TrailPanel = lazy(() => import('@/components/trail/TrailPanel'));
const ReturnToStart = lazy(() => import('@/components/trail/ReturnToStart'));

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Toaster, toast } from 'sonner';

type OfflineStatusType = 'online' | 'offline' | 'caching' | 'nodata';

// ===== TILE SOURCES =====
const TILE_LAYERS: Record<MapStyle, { url: string; attribution: string; subdomains: string }> = {
  light: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: '',
  },
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Esri, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: '',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Esri, Maxar, Earthstar Geographics',
    subdomains: '',
  },
};

const DEFAULT_CENTER: L.LatLngExpression = [50.0, 10.0];
const DEFAULT_ZOOM = 4;

export default function Map() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const dropPinRef = useRef<L.Marker | null>(null);
  const gpsMarkerRef = useRef<L.CircleMarker | null>(null);
  const gpsRingRef = useRef<L.CircleMarker | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const routeOutlineRef = useRef<L.Polyline | null>(null);
  const trailLayerRef = useRef<L.Polyline | null>(null);
  const userHasInteractedRef = useRef(false);
  const trackingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const geolocation = useGeolocation();
  const { isOnline } = useOnlineStatus();

  // ===== TRAIL SYSTEM =====
  const trailRecording = useTrailRecording();
  const explorationStats = useExplorationStats();
  const [trailModeActive, setTrailModeActive] = useState(false);
  const [exploredCells, setExploredCells] = useState<ExploredCell[]>(getExploredCells);

  useEffect(() => {
    const unsubscribe = subscribeToChanges(() => {
      setExploredCells(getExploredCells());
    });
    return unsubscribe;
  }, []);

  const [mapStyle, setMapStyle] = useState<MapStyle>('light');
  const [routingState, setRoutingState] = useState<RoutingState>('collapsed');
  const [route, setRoute] = useState<ValhallaRoute | null>(null);
  const [selectedPoi, setSelectedPoi] = useState<POIInfo | null>(null);
  const [showDownloadManager, setShowDownloadManager] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [navBotOpen, setNavBotOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [isAiRouting, setIsAiRouting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [origin, setOrigin] = useState<NominatimResult | null>(null);
  const [destination, setDestination] = useState<NominatimResult | null>(null);
  const [show3DTerrain, setShow3DTerrain] = useState(false);
  const [showPublicTransport, setShowPublicTransport] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showAIGateway, setShowAIGateway] = useState(false);

  const [isNavigating, setIsNavigating] = useState(false);
  const [navProgress, setNavProgress] = useState(0);
  const [navNextInstruction, setNavNextInstruction] = useState('Head north');
  const [navNextStreet, setNavNextStreet] = useState('');
  const [navDistToNext, setNavDistToNext] = useState('500m');
  const [navRemainingTime, setNavRemainingTime] = useState(0);
  const [navRemainingDist, setNavRemainingDist] = useState(0);

  const [navPrefs, setNavPrefs] = useState<NavigationPreferences>({
    avoidTolls: false, avoidHighways: false, avoidFerries: false,
    preferScenic: false, routePreference: 'fastest', units: 'metric',
  });

  const navTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ===== AUTO-WIPE HELPER =====
  const maybeWipe = useCallback(() => {
    if (getAutoWipeEnabled()) {
      // Small delay so the user sees the completion toast first
      setTimeout(() => wipeAllAndReload(), 800);
    }
  }, []);

  // Check mobile
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Onboarding
  useEffect(() => {
    if (!localStorage.getItem('naviuk_onboarding_complete')) {
      setShowOnboarding(true);
    }
  }, []);

  // ===== MAP INITIALIZATION — ONCE ONLY =====
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 3,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: false,
      // Touch & interaction settings for mobile
      inertia: true,
      inertiaDeceleration: 3000,
      inertiaMaxSpeed: 1500,
      touchZoom: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      dragging: true,
      // CRITICAL: allow touch actions to pass through properly
      trackResize: true,
    });

    // Detect user interaction — stop auto-flyTo once user touches map
    const onInteraction = () => { userHasInteractedRef.current = true; };
    map.on('mousedown touchstart dragstart zoomstart', onInteraction);

    // Add tiles
    const config = TILE_LAYERS['light'];
    const tileLayer = L.tileLayer(config.url, {
      attribution: config.attribution,
      subdomains: config.subdomains.split('') as string[],
      maxZoom: 19,
      detectRetina: true,
      tileSize: 256,
      updateWhenIdle: true,
      updateWhenZooming: false,
      keepBuffer: 4,
    });
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;

    // Controls
    L.control.scale({ metric: true, imperial: true, maxWidth: 120 }).addTo(map);
    L.control.attribution({ prefix: false }).addTo(map);

    // Click → POI
    map.on('click', async (e) => {
      const { lat, lng } = e.latlng;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
          { headers: { 'Accept-Language': 'en-GB' } }
        );
        const data = await res.json();
        if (data?.display_name) {
          setSelectedPoi({
            id: data.place_id?.toString() || Date.now().toString(),
            name: data.name || data.display_name.split(',')[0],
            type: data.type || 'Place',
            address: data.display_name,
            lat, lon: lng,
            phone: data.address?.phone,
            website: data.address?.website,
          });
        }
      } catch {
        setSelectedPoi({ id: Date.now().toString(), name: 'Location', type: 'Place', address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lon: lng });
      }
    });

    mapRef.current = map;

    // Force size recalculation
    const timer = setTimeout(() => map.invalidateSize(), 300);
    const timer2 = setTimeout(() => map.invalidateSize(), 1000);

    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ===== TILE STYLE CHANGE — only runs when mapStyle actually changes =====
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return;
    // Only change if the URL actually differs
    const currentUrl = (tileLayerRef.current as any)._url;
    const newUrl = TILE_LAYERS[mapStyle].url;
    if (currentUrl === newUrl) return;

    const map = mapRef.current;
    map.removeLayer(tileLayerRef.current);

    const config = TILE_LAYERS[mapStyle];
    const newLayer = L.tileLayer(config.url, {
      attribution: config.attribution,
      subdomains: config.subdomains.split('') as string[],
      maxZoom: 19,
      detectRetina: true,
      tileSize: 256,
      updateWhenIdle: true,
      updateWhenZooming: false,
      keepBuffer: 4,
    });
    newLayer.addTo(map);
    tileLayerRef.current = newLayer;
  }, [mapStyle]);

  // ===== GPS MARKER — update position WITHOUT removing/recreating =====
  useEffect(() => {
    if (!geolocation.latitude || !geolocation.longitude || !mapRef.current) return;

    const map = mapRef.current;
    const lat = geolocation.latitude;
    const lng = geolocation.longitude;

    if (gpsMarkerRef.current) {
      // UPDATE existing marker position — smooth, no flash
      gpsMarkerRef.current.setLatLng([lat, lng]);
    } else {
      // Create marker once
      const marker = L.circleMarker([lat, lng], {
        radius: 8,
        fillColor: '#38BDF8',
        fillOpacity: 1,
        color: '#F8FAFC',
        weight: 2.5,
        pane: 'markerPane',
      }).addTo(map);
      gpsMarkerRef.current = marker;
    }

    // Update accuracy ring
    const accuracy = geolocation.accuracy || 40;
    if (gpsRingRef.current) {
      gpsRingRef.current.setLatLng([lat, lng]);
      gpsRingRef.current.setRadius(accuracy);
    } else {
      gpsRingRef.current = L.circleMarker([lat, lng], {
        radius: accuracy,
        fillColor: 'rgba(56,189,248,0.15)',
        fillOpacity: 0.3,
        color: 'rgba(56,189,248,0.3)',
        weight: 1,
        pane: 'markerPane',
      }).addTo(map);
    }

    // Fly to position ONLY if tracking AND user hasn't manually interacted
    if (isTracking && !userHasInteractedRef.current) {
      map.flyTo([lat, lng], 16, { duration: 1.2 });
      // Auto-disable tracking after 3 seconds so user can take control
      if (trackingTimeoutRef.current) clearTimeout(trackingTimeoutRef.current);
      trackingTimeoutRef.current = setTimeout(() => {
        setIsTracking(false);
      }, 3000);
    }
  }, [geolocation.latitude, geolocation.longitude, geolocation.accuracy]);

  // ===== ROUTE DISPLAY — clear old before drawing new, only fitBounds once =====
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Always clear old route
    if (routeLayerRef.current) { routeLayerRef.current.remove(); routeLayerRef.current = null; }
    if (routeOutlineRef.current) { routeOutlineRef.current.remove(); routeOutlineRef.current = null; }

    if (!route) return;

    const shape = route.trip.legs[0]?.shape;
    if (!shape) return;

    const coords = decodePolyline(shape);
    if (coords.length < 2) return;

    const latLngs: L.LatLngExpression[] = coords.map(([lng, lat]) => [lat, lng]);

    // Route outline (glow)
    routeOutlineRef.current = L.polyline(latLngs, {
      color: '#0EA5E9', weight: 10, opacity: 0.3,
      lineCap: 'round', lineJoin: 'round',
    }).addTo(map);

    // Route line — solid sky blue
    routeLayerRef.current = L.polyline(latLngs, {
      color: '#38BDF8', weight: 6, opacity: 0.95,
      lineCap: 'round', lineJoin: 'round',
    }).addTo(map);

    // Only fit bounds if user hasn't manually panned/zoomed
    if (!userHasInteractedRef.current) {
      const bounds = L.latLngBounds(latLngs as L.LatLng[]);
      map.fitBounds(bounds, { padding: [80, 80], maxZoom: 16 });
    }
  }, [route]);

  // ===== TRAIL POLYLINE — draw directly on map, distinct GREEN color =====
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Clear old trail
    if (trailLayerRef.current) {
      trailLayerRef.current.remove();
      trailLayerRef.current = null;
    }

    const pts = trailRecording.points;
    if (pts.length < 2) return;

    const latLngs = pts.map((p) => [p.lat, p.lng] as L.LatLngExpression);

    // Trail: GREEN so it's distinct from route (blue)
    trailLayerRef.current = L.polyline(latLngs, {
      color: '#A78BFA', // Purple — clearly different from blue route
      weight: 4,
      opacity: 0.85,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);
  }, [trailRecording.points]);

  // ===== NAVIGATION =====
  const handleStartNavigation = useCallback(() => {
    setIsNavigating(true);
    setRoutingState('navigation');
    if (!route) return;
    setNavRemainingTime(route.trip.summary.time);
    setNavRemainingDist(route.trip.summary.length);
    setNavProgress(0);
    setNavNextInstruction('Head toward your destination');
    setNavNextStreet(route.trip.legs[0]?.maneuvers?.[0]?.street_names?.[0] || '');
    setNavDistToNext('200m');

    if (navTimerRef.current) clearInterval(navTimerRef.current);
    navTimerRef.current = setInterval(() => {
      setNavProgress((prev) => {
        if (prev >= 100) {
          if (navTimerRef.current) clearInterval(navTimerRef.current);
          toast.success('You have arrived!', { position: 'top-center', style: { background: 'rgba(17,24,39,0.95)', color: '#34D399', border: '1px solid rgba(52,211,153,0.2)' } });
          setIsNavigating(false);
          setRoutingState('collapsed');
          // Auto-wipe after journey completion if enabled
          maybeWipe();
          return 100;
        }
        return prev + 0.5;
      });
      setNavRemainingTime((prev) => Math.max(0, prev - 10));
      setNavRemainingDist((prev) => Math.max(0, prev - 0.05));
    }, 200);
  }, [route, maybeWipe]);

  const handleEndNavigation = useCallback(() => {
    if (navTimerRef.current) clearInterval(navTimerRef.current);
    setIsNavigating(false);
    setRoutingState('preview');
    setNavProgress(0);
    // Auto-wipe after journey if enabled
    maybeWipe();
  }, [maybeWipe]);

  // Bias search suggestions towards the user's real position (GPS fix if we
  // have one, otherwise wherever the map is currently centred) so generic
  // queries return nearby results instead of the same central-London picks.
  const getSearchCenter = useCallback(() => {
    if (geolocation.latitude != null && geolocation.longitude != null) {
      return { lat: geolocation.latitude, lng: geolocation.longitude };
    }
    if (mapRef.current) {
      const c = mapRef.current.getCenter();
      return { lat: c.lat, lng: c.lng };
    }
    return null;
  }, [geolocation.latitude, geolocation.longitude]);

  const handleLocateMe = useCallback(() => {
    if (geolocation.latitude && geolocation.longitude && mapRef.current) {
      // Reset user interaction flag so flyTo works
      userHasInteractedRef.current = false;
      setIsTracking(true);
      mapRef.current.flyTo([geolocation.latitude, geolocation.longitude], 16, { duration: 1.2 });
    } else {
      geolocation.requestPermission();
    }
  }, [geolocation.latitude, geolocation.longitude]);

  const handleSearchResult = useCallback((result: NominatimResult) => {
    if (mapRef.current) {
      const lat = parseFloat(result.lat);
      const lon = parseFloat(result.lon);
      mapRef.current.flyTo([lat, lon], 16, { duration: 1.2 });
      // Spline-style red pin drop
      if (dropPinRef.current) {
        mapRef.current.removeLayer(dropPinRef.current);
      }
      const icon = L.divIcon({
        className: 'navieu-spline-pin',
        html: `<div class="pin-drop"><svg width="38" height="50" viewBox="0 0 38 50" xmlns="http://www.w3.org/2000/svg"><ellipse cx="19" cy="46" rx="10" ry="3.5" fill="rgba(0,0,0,0.18)"/><path d="M19 1C9.6 1 2 8.6 2 18c0 12.5 17 31 17 31s17-18.5 17-31C36 8.6 28.4 1 19 1z" fill="#FF5A5F"/><circle cx="19" cy="17" r="6.5" fill="#fff"/></svg></div>`,
        iconSize: [38, 50],
        iconAnchor: [19, 46],
      });
      dropPinRef.current = L.marker([lat, lon], { icon }).addTo(mapRef.current);
    }
    setSelectedPoi({
      id: result.place_id.toString(),
      name: result.display_name.split(',')[0],
      type: result.type || 'Place',
      address: result.display_name,
      lat: parseFloat(result.lat),
      lon: parseFloat(result.lon),
    });
    // Auto-wipe after search if enabled
    maybeWipe();
  }, [maybeWipe]);

  const handlePickerResult = useCallback((result: NominatimResult) => {
    setShowLocationPicker(false);
    handleSearchResult(result);
  }, [handleSearchResult]);

  const handlePickerUseLocation = useCallback(() => {
    setShowLocationPicker(false);
    if (mapRef.current && geolocation.latitude && geolocation.longitude) {
      mapRef.current.flyTo([geolocation.latitude, geolocation.longitude], 16, { duration: 1.5 });
    }
    toast.success('Flying to your location', { position: 'top-center', style: { background: 'rgba(17,24,39,0.95)', color: '#34D399', border: '1px solid rgba(52,211,153,0.2)' } });
  }, [geolocation.latitude, geolocation.longitude]);

  const handleDirectionsToPoi = useCallback((poi: POIInfo) => {
    setSelectedPoi(null);
    setRoutingState('active');
    setDestination({
      place_id: parseInt(poi.id),
      display_name: poi.name,
      lat: poi.lat.toString(),
      lon: poi.lon.toString(),
      type: poi.type,
      class: poi.type,
      importance: 1,
    } as NominatimResult);
  }, []);

  const handleSearchPoi = useCallback((type: string) => {
    // keep NaviBot open so the user sees the governed answer next to the POI results
    toast.info(`Showing nearby ${type} stations on map`, { position: 'top-center', style: { background: 'rgba(17,24,39,0.95)', color: '#38BDF8', border: '1px solid rgba(56,189,248,0.2)' } });
  }, []);

  // ===== TRAIL HANDLERS =====
  const handleToggleTrailMode = useCallback(() => {
    setTrailModeActive((prev) => !prev);
  }, []);

  const handleStartTrailRecording = useCallback(() => {
    trailRecording.startRecording();
  }, [trailRecording]);

  const handleStopTrailRecording = useCallback(() => {
    trailRecording.stopRecording();
    // Auto-wipe after trail recording if enabled
    maybeWipe();
  }, [trailRecording, maybeWipe]);

  const handleReturnToStart = useCallback(() => {
    if (trailRecording.points.length > 0 && mapRef.current) {
      const start = trailRecording.points[0];
      mapRef.current.flyTo([start.lat, start.lng], 16, { duration: 1.5 });
    }
  }, [trailRecording.points]);

  useEffect(() => {
    return () => { if (navTimerRef.current) clearInterval(navTimerRef.current); };
  }, []);

  const offlineStatus: OfflineStatusType = !isOnline ? 'offline' : 'online';

  const isRoutingExpanded = routingState === 'active' || routingState === 'preview' || routingState === 'navigation';

  return (
    <div className="relative w-full" style={{ height: 'calc(100dvh - 56px)', marginTop: '56px', touchAction: 'none' }}>
      {/* Map container — z-0 base layer */}
      <div ref={mapContainerRef} className="absolute inset-0 w-full h-full" style={{ cursor: 'grab', backgroundColor: '#e8e8e3', zIndex: 0 }} />

      {/* ===== z-[250] Fog of War Overlay — stable, doesn't re-mount on cell changes ===== */}
      {trailModeActive && (
        <Suspense fallback={null}>
          <FogOfWarOverlay
            exploredCells={exploredCells}
            revealRadiusMeters={100}
          />
        </Suspense>
      )}

      {/* ===== TOP BAR: Search + Offline merged into one row ===== */}
      <div className="absolute z-[1000] w-full px-3 flex items-start gap-2" style={{ top: 12 }}>
        {/* Offline status — compact, left side */}
        <div className="shrink-0 pt-0.5">
          <Suspense fallback={null}>
            <OfflineStatus status={offlineStatus} onClick={() => setShowDownloadManager(true)} />
          </Suspense>
        </div>
        {/* Search bar — takes remaining space, NOT overlapping offline */}
        <div className="flex-1" style={{ maxWidth: 480 }}>
          <Suspense fallback={null}>
            <SearchBar onResultSelect={handleSearchResult} getSearchCenter={getSearchCenter} />
          </Suspense>
        </div>
      </div>

      {/* ===== z-[750] Trail Legend — positioned below search, no overlap ===== */}
      <TrailLegend visible={trailModeActive} />

      {/* ===== z-[750] Return to Start ===== */}
      {trailRecording.isRecording && trailRecording.points.length > 0 && (
        <Suspense fallback={null}>
          <ReturnToStart visible={true} onNavigate={handleReturnToStart} />
        </Suspense>
      )}

      {/* ===== z-[600] Locate Button — bottom left, consistent position ===== */}
      <div className="absolute z-[600]" style={{ left: 16, bottom: 24 }}>
        <Suspense fallback={null}>
          <LocateButton
            onClick={handleLocateMe}
            isTracking={isTracking}
            isLoading={geolocation.loading}
            hasLocation={!!geolocation.latitude}
            permission={geolocation.permission}
          />
        </Suspense>
      </div>

      {/* ===== z-[1100] 3D Terrain ===== */}
      {show3DTerrain && (
        <OverlayErrorBoundary
          fallback={
            <div className="absolute inset-0 z-[1100] bg-[#0f172a] flex items-center justify-center">
              <div className="text-center max-w-xs px-4">
                <p className="text-sm font-medium text-gray-200 mb-2">3D view crashed on this device</p>
                <p className="text-xs text-gray-400 mb-4">A rendering error stopped the 3D terrain. The 2D map still works fine.</p>
                <button
                  onClick={() => setShow3DTerrain(false)}
                  className="px-4 py-2 rounded-lg bg-gray-700 text-gray-300 text-xs font-medium hover:bg-gray-600 transition-colors"
                >
                  Back to 2D map
                </button>
              </div>
            </div>
          }
        >
          <Suspense fallback={<div className="absolute inset-0 z-[1100] bg-[#0f172a] flex items-center justify-center"><div className="text-center"><div className="w-8 h-8 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin mx-auto mb-2"/><p className="text-xs text-gray-400">Loading 3D Terrain...</p></div></div>}>
            <Terrain3D
              isVisible={show3DTerrain}
              onClose={() => setShow3DTerrain(false)}
              centerLat={mapRef.current?.getCenter().lat ?? 50.0}
              centerLng={mapRef.current?.getCenter().lng ?? 10.0}
              zoom={mapRef.current?.getZoom() ?? 5}
            />
          </Suspense>
        </OverlayErrorBoundary>
      )}

      {/* ===== z-[350] Public Transport Panel ===== */}
      <Suspense fallback={null}>
        <PublicTransportPanel
          isOpen={showPublicTransport}
          onClose={() => setShowPublicTransport(false)}
          userLat={geolocation.latitude}
          userLon={geolocation.longitude}
          onOpenSettings={() => setShowSettings(true)}
        />
      </Suspense>

      {/* ===== z-[1250] AI Gateway console (OGAC governance spine) ===== */}
      <Suspense fallback={null}>
        <AIGatewayPanel isOpen={showAIGateway} onClose={() => setShowAIGateway(false)} />
      </Suspense>

      {/* ===== z-[900] Spline-style Location Picker ===== */}
      <Suspense fallback={null}>
        <LocationPicker
          isOpen={showLocationPicker}
          onClose={() => setShowLocationPicker(false)}
          onResultSelect={handlePickerResult}
          onUseMyLocation={handlePickerUseLocation}
        />
      </Suspense>

      {/* ===== z-[700] Right-side Controls — positioned in upper area, NOT center ===== */}
      <div className="absolute z-[700] flex flex-col gap-2" style={{ right: 16, top: 72 }}>
        {/* Zoom in */}
        <SmallControl onClick={() => mapRef.current?.zoomIn()} title="Zoom in">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </SmallControl>
        {/* Zoom out */}
        <SmallControl onClick={() => mapRef.current?.zoomOut()} title="Zoom out">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </SmallControl>
        {/* Map style */}
        <SmallControl onClick={() => setMapStyle((prev) => ({ dark: 'satellite' as MapStyle, satellite: 'light' as MapStyle, light: 'dark' as MapStyle }[prev]))} title="Map style">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
        </SmallControl>
        {/* Settings */}
        <SmallControl onClick={() => { setNavBotOpen(false); setShowSettings(true); }} title="Settings">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </SmallControl>
        {/* 3D Terrain */}
        <SmallControl onClick={() => setShow3DTerrain((v) => !v)} title="3D Terrain" active={show3DTerrain}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={show3DTerrain ? '#fff' : '#A78BFA'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3l4 8 5-5 5 15H2L8 3z"/><path d="M4 14l4-4 3 3 4-4 5 5"/></svg>
        </SmallControl>
        {/* Public Transport */}
        <SmallControl onClick={() => setShowPublicTransport((v) => !v)} title="Public Transport" active={showPublicTransport}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={showPublicTransport ? '#fff' : '#34D399'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="M8 19l-2 3"/><path d="M16 19l2 3"/></svg>
        </SmallControl>
        {/* Location Picker — Spline-style "choose your place" */}
        <SmallControl onClick={() => setShowLocationPicker((v) => !v)} title="Choose your place" active={showLocationPicker}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={showLocationPicker ? '#fff' : '#67E8F9'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
        </SmallControl>
      </div>

      {/* ===== z-[710] PROMINENT Explore FAB — right side, above locate button ===== */}
      <div className="absolute z-[710]" style={{ right: 16, bottom: 100 }}>
        <button
          onClick={handleToggleTrailMode}
          className="w-14 h-14 rounded-full flex flex-col items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90 shadow-lg"
          style={{
            background: trailModeActive
              ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
              : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
            color: '#FFFFFF',
            boxShadow: trailModeActive
              ? '0 4px 20px rgba(239,68,68,0.4)'
              : '0 4px 20px rgba(16,185,129,0.4)',
            border: '2px solid rgba(255,255,255,0.15)',
          }}
          title={trailModeActive ? 'Close trail panel' : 'Trail recording'}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {trailModeActive ? (
              <><path d="M18 6L6 18"/><path d="M6 6l12 12"/></>
            ) : (
              <><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><path d="M12 2v4m0 12v4m-8-8h4m12 0h4" opacity="0.5"/></>
            )}
          </svg>
          <span className="text-[7px] font-bold mt-0.5">{trailModeActive ? 'Close' : 'Trail'}</span>
        </button>
      </div>

      {/* ===== z-[800] Routing Panel ===== */}
      <div className="absolute z-[800]" style={{ left: 0, bottom: 0, width: '100%', pointerEvents: isRoutingExpanded ? 'auto' : 'none' }}>
        <Suspense fallback={null}>
          <RoutingPanel
            state={routingState}
            onStateChange={setRoutingState}
            onRouteCalculate={setRoute}
            route={route}
            onStartNavigation={handleStartNavigation}
            origin={origin}
            destination={destination}
            onOriginChange={setOrigin}
            onDestinationChange={setDestination}
            userLocation={geolocation.latitude && geolocation.longitude ? { lat: geolocation.latitude, lon: geolocation.longitude } : null}
            isAiRouting={isAiRouting}
            onToggleAiRouting={() => setIsAiRouting((prev) => !prev)}
            onZoomToRoute={() => { /* handled by route effect */ }}
          />
        </Suspense>
      </div>

      {/* ===== z-[800] Trail Panel ===== */}
      <Suspense fallback={null}>
        <TrailPanel
          visible={trailModeActive}
          onClose={() => setTrailModeActive(false)}
          isRecording={trailRecording.isRecording}
          onStartRecording={handleStartTrailRecording}
          onStopRecording={handleStopTrailRecording}
          onLoadDemo={trailRecording.loadDemo}
          onResumeRecording={trailRecording.resumeRecording}
          onDiscardRecovery={trailRecording.discardRecovery}
          distance={trailRecording.distance}
          duration={trailRecording.duration}
          points={trailRecording.points}
          uniqueCells={explorationStats.stats?.uniqueCells ?? 0}
          coveragePercent={explorationStats.stats?.coveragePercent ?? 0}
          explorationScore={explorationStats.stats?.explorationScore ?? 0}
          gpsError={trailRecording.gpsError}
          hasRecoverySession={trailRecording.hasRecoverySession}
        />
      </Suspense>

      {/* ===== z-[900] POI Detail ===== */}
      <div className="absolute z-[900]" style={{ left: 0, bottom: 0, width: '100%', pointerEvents: selectedPoi ? 'auto' : 'none' }}>
        <Suspense fallback={null}>
          <POIDetail poi={selectedPoi} onClose={() => setSelectedPoi(null)} onDirections={handleDirectionsToPoi} isMobile={isMobile} />
        </Suspense>
      </div>

      {/* ===== z-[1000+] Modals ===== */}
      <Suspense fallback={null}>
        <DownloadManager isOpen={showDownloadManager} onClose={() => setShowDownloadManager(false)} isMobile={isMobile} />
      </Suspense>
      <Suspense fallback={null}>
        <SettingsMenu isOpen={showSettings} onClose={() => setShowSettings(false)} onOpenAIGateway={() => { setShowSettings(false); setShowAIGateway(true); }} mapStyle={mapStyle} onStyleChange={setMapStyle} navPrefs={navPrefs} onNavPrefsChange={setNavPrefs} isMobile={isMobile} />
      </Suspense>
      <Suspense fallback={null}>
        <NaviBot isOpen={navBotOpen} onToggle={() => setNavBotOpen((prev) => !prev)} onSearchPoi={handleSearchPoi} isMobile={isMobile} />
      </Suspense>
      {isNavigating && (
        <Suspense fallback={null}>
          <NavigationOverlay route={route} onEndNavigation={handleEndNavigation} remainingTime={navRemainingTime} remainingDistance={navRemainingDist} nextInstruction={navNextInstruction} nextStreet={navNextStreet} distanceToNext={navDistToNext} progress={navProgress} />
        </Suspense>
      )}
      {showOnboarding && (
        <Suspense fallback={null}>
          <Onboarding onComplete={() => setShowOnboarding(false)} />
        </Suspense>
      )}

      {/* Toast */}
      <Toaster position="top-center" toastOptions={{ style: { background: 'rgba(17,24,39,0.95)', color: '#F8FAFC', border: '1px solid rgba(255,255,255,0.1)' } }} />

      {/* Attribution */}
      <div className="absolute bottom-2 left-14 z-[100] text-[10px] text-[#64748B]">
        <span className="bg-[rgba(255,255,255,0.7)] px-1.5 py-0.5 rounded">
          &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="hover:text-[#0f172a]">OpenStreetMap</a>
          {mapStyle !== 'light' && <> &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer" className="hover:text-[#0f172a]">Esri</a>, Garmin, FAO, NOAA, USGS</>}
        </span>
      </div>

      {/* Global styles — LIGHT MAP THEME */}
      <style>{`
        @keyframes navieuPinDrop {
          0% { transform: translateY(-150px); opacity: 0; }
          55% { transform: translateY(8px); opacity: 1; }
          75% { transform: translateY(-4px); }
          100% { transform: translateY(0); }
        }
        .navieu-spline-pin .pin-drop {
          animation: navieuPinDrop 0.85s cubic-bezier(0.34,1.3,0.64,1) both;
          transform-origin: bottom center;
        }
        @keyframes gpsRingExpand {
          0% { transform: translate(-50%,-50%) scale(1); opacity: 0.5; border-width: 2px; }
          100% { transform: translate(-50%,-50%) scale(2.2); opacity: 0; border-width: 1px; }
        }
        /* Light map theme */
        .leaflet-container { background: #e8e8e3 !important; }
        .leaflet-control-scale-line { border-color: rgba(15,23,42,0.5) !important; color: #0f172a !important; background: rgba(255,255,255,0.9) !important; border-radius: 4px; font-weight: 500; }
        .leaflet-control-attribution { background: rgba(255,255,255,0.85) !important; font-size: 9px !important; border-radius: 4px; box-shadow: 0 1px 4px rgba(0,0,0,0.08) !important; }
        .leaflet-control-attribution a { color: #64748B !important; text-decoration: none; }
        .leaflet-control-attribution a:hover { color: #0f172a !important; }
        .leaflet-tile { transition: opacity 0.15s ease; }
        /* Smooth tiles: don't flash on zoom */
        .leaflet-fade-anim .leaflet-tile { will-change: auto; }
        /* Ensure touch works properly */
        .leaflet-touch .leaflet-bar a { width: 30px; height: 30px; line-height: 30px; }
        /* GPS marker always on top */
        .leaflet-marker-icon { z-index: 1000 !important; }
      `}</style>
    </div>
  );
}

// ===== Small Control Button (for zoom/layers/settings) =====
function SmallControl({ children, onClick, title, active }: {
  children: React.ReactNode; onClick: () => void; title: string; active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="w-11 h-11 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90"
      style={{
        background: active
          ? 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)'
          : 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
        backdropFilter: 'blur(12px)',
        border: active
          ? '1.5px solid rgba(167,139,250,0.4)'
          : '1.5px solid rgba(148,163,184,0.12)',
        boxShadow: active
          ? '0 2px 12px rgba(139,92,246,0.4), inset 0 1px 0 rgba(255,255,255,0.15)'
          : '0 2px 10px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)',
        color: active ? '#fff' : '#94A3B8',
      }}
      title={title}
    >
      {children}
    </button>
  );
}

// Polyline decoder for Valhalla shape
function decodePolyline(encoded: string): number[][] {
  const points: number[][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
    lat += dlat;
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
    lng += dlng;
    points.push([lng * 1e-6, lat * 1e-6]);
  }
  return points;
}
