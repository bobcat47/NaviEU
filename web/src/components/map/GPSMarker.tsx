import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';

interface GPSMarkerProps {
  map: L.Map;
  position: { lat: number; lng: number };
  accuracy?: number;
  heading?: number | null;
  speed?: number | null;
}

export default function GPSMarker({ map, position, accuracy = 0, heading, speed }: GPSMarkerProps) {
  const markerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);

  // Create marker once
  useEffect(() => {
    if (!map) return;

    const iconHtml = renderToStaticMarkup(
      <div className="gps-marker-container">
        <div className="gps-marker-pulse" />
        <div className="gps-marker-dot" />
        <div className="gps-marker-arrow" />
      </div>
    );

    const customIcon = L.divIcon({
      html: iconHtml,
      className: 'custom-gps-marker',
      iconSize: [48, 48],
      iconAnchor: [24, 24],
    });

    markerRef.current = L.marker([position.lat, position.lng], {
      icon: customIcon,
      zIndexOffset: 1000,
      interactive: false,
    }).addTo(map);

    // Accuracy circle (optional)
    if (accuracy > 0) {
      accuracyCircleRef.current = L.circle([position.lat, position.lng], {
        radius: accuracy,
        color: '#3b82f6',
        fillColor: '#3b82f6',
        fillOpacity: 0.1,
        weight: 1,
        opacity: 0.3,
      }).addTo(map);
    }

    return () => {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      if (accuracyCircleRef.current) {
        map.removeLayer(accuracyCircleRef.current);
        accuracyCircleRef.current = null;
      }
    };
  }, [map]);

  // Update position
  useEffect(() => {
    if (markerRef.current && position) {
      markerRef.current.setLatLng([position.lat, position.lng]);
    }
  }, [position]);

  // Update accuracy circle
  useEffect(() => {
    if (accuracyCircleRef.current && position && accuracy > 0) {
      accuracyCircleRef.current.setLatLng([position.lat, position.lng]);
      accuracyCircleRef.current.setRadius(accuracy);
    }
  }, [position, accuracy]);

  return null;
}
