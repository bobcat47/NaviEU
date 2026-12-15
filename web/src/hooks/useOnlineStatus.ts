import { useState, useEffect, useCallback } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [hasCachedData, setHasCachedData] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check if we have cached data
    checkCachedData().then(setHasCachedData).catch(() => setHasCachedData(false));

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const checkCachedData = useCallback(async (): Promise<boolean> => {
    try {
      const { getStorageUsage } = await import('@/lib/db');
      const usage = await getStorageUsage();
      return usage.total > 0;
    } catch {
      // Fallback: check localStorage for any trail data
      try {
        const sessions = localStorage.getItem('navieu_trail_sessions');
        return sessions ? JSON.parse(sessions).length > 0 : false;
      } catch {
        return false;
      }
    }
  }, []);

  const refreshCachedStatus = useCallback(async () => {
    const hasData = await checkCachedData();
    setHasCachedData(hasData);
  }, [checkCachedData]);

  return { isOnline, hasCachedData, refreshCachedStatus };
}
