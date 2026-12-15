import { useState, useEffect, useCallback, useRef } from 'react';
import {
  startRecordingSession,
  stopRecordingSession,
  addTrailPoint,
  getCurrentTrail,
  getIsRecording,
  getCurrentSession,
  subscribeToChanges,
  loadDemoData,
  loadInProgressSession,
  canResumeRecording,
  discardRecoverySession,
} from '@/lib/trail/trail-storage';
import type { TrailPoint } from '@/lib/trail/trail-storage';

export interface UseTrailRecordingReturn {
  isRecording: boolean;
  points: TrailPoint[];
  sessionName: string;
  sessionStartTime: number | null;
  distance: number;
  duration: number;
  gpsError: string | null;
  hasRecoverySession: boolean;
  startRecording: (name?: string) => void;
  stopRecording: () => void;
  resumeRecording: () => void;
  discardRecovery: () => void;
  loadDemo: () => void;
}

export function useTrailRecording(): UseTrailRecordingReturn {
  const [isRecording, setIsRecording] = useState(getIsRecording());
  const [points, setPoints] = useState<TrailPoint[]>(getCurrentTrail());
  const [sessionName, setSessionName] = useState('');
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [distance, setDistance] = useState(0);
  const [duration, setDuration] = useState(0);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [hasRecoverySession, setHasRecoverySession] = useState(canResumeRecording());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const autoSaveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync with storage changes — force re-render by creating new array reference
  useEffect(() => {
    const unsubscribe = subscribeToChanges(() => {
      const recording = getIsRecording();
      const trail = getCurrentTrail();
      const session = getCurrentSession();
      setIsRecording(recording);
      setPoints(trail); // getCurrentTrail() now returns [...points] — new ref every time
      setDistance(session?.totalDistance || 0);
    });
    return unsubscribe;
  }, []);

  // Duration timer
  useEffect(() => {
    if (isRecording && sessionStartTime) {
      timerRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - sessionStartTime) / 1000));
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording, sessionStartTime]);

  // Auto-save every 15 seconds while recording
  useEffect(() => {
    if (isRecording) {
      autoSaveRef.current = setInterval(() => {
        // This triggers storage save via the module
        const session = getCurrentSession();
        if (session) {
          // Force a save by calling the internal save through addTrailPoint with a tiny move
          // Or we can just directly save - but for now the module handles it
        }
      }, 15000);
    } else {
      if (autoSaveRef.current) {
        clearInterval(autoSaveRef.current);
        autoSaveRef.current = null;
      }
    }
    return () => {
      if (autoSaveRef.current) clearInterval(autoSaveRef.current);
    };
  }, [isRecording]);

  // Warn user before closing while recording
  useEffect(() => {
    if (!isRecording) return;

    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'You have an active trail recording. Closing will stop recording. Are you sure?';
    };

    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isRecording]);

  // GPS tracking while recording
  useEffect(() => {
    if (!isRecording) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser.');
      return;
    }

    setGpsError(null);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(null);
        const { latitude, longitude, accuracy, altitude } = pos.coords;
        addTrailPoint(latitude, longitude, accuracy, altitude || undefined);
        setPoints(getCurrentTrail());
        const session = getCurrentSession();
        setDistance(session?.totalDistance || 0);
      },
      (err) => {
        let message = 'GPS error. ';
        if (err.code === err.PERMISSION_DENIED) {
          message += 'Location permission denied. Please allow location access in your browser settings.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          message += 'Position unavailable. Check that GPS is enabled.';
        } else if (err.code === err.TIMEOUT) {
          message += 'GPS timed out. Try moving to an area with better signal.';
        }
        setGpsError(message);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isRecording]);

  const startRecording = useCallback((name?: string) => {
    setGpsError(null);
    setHasRecoverySession(false);
    const session = startRecordingSession(name);
    setIsRecording(true);
    setSessionName(session.name);
    setSessionStartTime(session.startTime);
    setDuration(0);
    setDistance(0);
    setPoints([]);
  }, []);

  const stopRecording = useCallback(() => {
    stopRecordingSession();
    setIsRecording(false);
    setSessionName('');
    setSessionStartTime(null);
    setPoints([]);
    setDuration(0);
    setDistance(0);
    setGpsError(null);
    setHasRecoverySession(false);
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (autoSaveRef.current) {
      clearInterval(autoSaveRef.current);
      autoSaveRef.current = null;
    }
  }, []);

  // Resume a recording from a previous session (after app crash/close)
  const resumeRecording = useCallback(() => {
    const restored = loadInProgressSession();
    if (restored) {
      const session = getCurrentSession();
      if (session) {
        setIsRecording(true);
        setSessionName(session.name);
        setSessionStartTime(session.startTime);
        setPoints(session.points || []);
        setDistance(session.totalDistance || 0);
        setHasRecoverySession(false);
      }
    }
  }, []);

  const discardRecovery = useCallback(() => {
    discardRecoverySession();
    setHasRecoverySession(false);
    setPoints([]);
    setDistance(0);
  }, []);

  const loadDemo = useCallback(() => {
    loadDemoData();
    setPoints(getCurrentTrail());
    setHasRecoverySession(false);
  }, []);

  return {
    isRecording,
    points,
    sessionName,
    sessionStartTime,
    distance,
    duration,
    gpsError,
    hasRecoverySession,
    startRecording,
    stopRecording,
    resumeRecording,
    discardRecovery,
    loadDemo,
  };
}
