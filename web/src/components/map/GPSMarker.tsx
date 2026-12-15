import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface GPSMarkerProps {
  map: L.Map | null;
  position: { latitude: number; longitude: number; accuracy: number } | null;
  heading: number | null;
}

export function GPSMarker({ map, position, heading }: GPSMarkerProps) {
  const markerRef = useRef<L.CircleMarker | null>(null);
  const accuracyRef = useRef<L.Circle | null>(null);

  useEffect(() => {
    if (!map || !position) return;

    const { latitude, longitude, accuracy } = position;

    // Create or update accuracy circle
    if (!accuracyRef.current) {
      accuracyRef.current = L.circle([latitude, longitude], {
        radius: accuracy,
        color: '#06b6d4',
        fillColor: '#06b6d4',
        fillOpacity: 0.15,
        weight: 1,
        opacity: 0.5,
      }).addTo(map);
    } else {
      accuracyRef.current.setLatLng([latitude, longitude]);
      accuracyRef.current.setRadius(accuracy);
    }

    // Create or update position dot
    if (!markerRef.current) {
      markerRef.current = L.circleMarker([latitude, longitude], {
        radius: 8,
        fillColor: '#06b6d4',
        color: '#fff',
        weight: 2.5,
        fillOpacity: 1,
        opacity: 1,
      }).addTo(map);
    } else {
      markerRef.current.setLatLng([latitude, longitude]);
    }

    return () => {
      if (accuracyRef.current) {
        try { accuracyRef.current.remove(); } catch (e) {}
        accuracyRef.current = null;
      }
      if (markerRef.current) {
        try { markerRef.current.remove(); } catch (e) {}
        markerRef.current = null;
      }
    };
  }, [map, position, heading]);

  return null;
}
