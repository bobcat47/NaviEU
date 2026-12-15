import { useState, useRef, useCallback } from 'react';

export interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  altitude: number | null;
  heading: number | null;
  speed: number | null;
  error: string | null;
  loading: boolean;
  permission: 'granted' | 'denied' | 'prompt' | 'unknown';
}

const initialState: GeolocationState = {
  latitude: null,
  longitude: null,
  accuracy: null,
  altitude: null,
  heading: null,
  speed: null,
  error: null,
  loading: false,
  permission: 'unknown',
};

/**
 * Lazy geolocation hook — does NOT auto-request on mount.
 * Location is only requested when requestPermission() is called.
 * This prevents permission denied errors on page load.
 */
export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>(initialState);
  const watchIdRef = useRef<number | null>(null);
  const hasRequested = useRef(false);

  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const handleSuccess = useCallback((position: GeolocationPosition) => {
    const { latitude, longitude, accuracy, altitude, heading, speed } = position.coords;
    setState({
      latitude,
      longitude,
      accuracy,
      altitude,
      heading,
      speed,
      loading: false,
      error: null,
      permission: 'granted',
    });
  }, []);

  const handleError = useCallback((error: GeolocationPositionError) => {
    let message = 'Unable to retrieve your location';
    if (error.code === error.PERMISSION_DENIED) {
      message = 'Location access denied. Please allow location access in your browser settings and try again.';
    } else if (error.code === error.POSITION_UNAVAILABLE) {
      message = 'Location information is unavailable. Check your GPS signal.';
    } else if (error.code === error.TIMEOUT) {
      message = 'Location request timed out. Please try again.';
    }
    setState((prev) => ({
      ...prev,
      loading: false,
      error: message,
      permission: error.code === error.PERMISSION_DENIED ? 'denied' : 'prompt',
    }));
  }, []);

  /** Call this to request location — e.g. when user taps "Locate Me" */
  const requestPermission = useCallback(() => {
    if (!navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        error: 'Geolocation is not supported by this browser.',
      }));
      return;
    }

    // Clear any previous watch
    clearWatch();

    hasRequested.current = true;
    setState((prev) => ({
      ...prev,
      loading: true,
      error: null,
      permission: 'prompt',
    }));

    // Try to get current position
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handleSuccess(pos);
        // Start watching after successful initial fix
        watchIdRef.current = navigator.geolocation.watchPosition(
          handleSuccess,
          handleError,
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 10000,
          }
        );
      },
      (err) => {
        handleError(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }, [handleSuccess, handleError, clearWatch]);

  /** Stop tracking and clear position */
  const stopTracking = useCallback(() => {
    clearWatch();
    setState(initialState);
  }, [clearWatch]);

  return {
    ...state,
    requestPermission,
    stopTracking,
    isSupported: typeof navigator !== 'undefined' && !!navigator.geolocation,
  };
}
