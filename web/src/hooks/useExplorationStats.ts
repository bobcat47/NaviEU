import { useState, useEffect, useCallback } from 'react';
import {
  getExplorationStats,
  getAchievements,
  getAllSessions,
  getDailyActivity,
  subscribeToChanges,
  clearAllTrailData,
} from '@/lib/trail/trail-storage';
import type { ExplorationStats, Achievement, TrailSession, DailyActivity } from '@/lib/trail/trail-storage';

export interface UseExplorationStatsReturn {
  stats: ExplorationStats;
  achievements: Achievement[];
  sessions: TrailSession[];
  dailyActivity: DailyActivity[];
  refresh: () => void;
  clearAll: () => void;
}

export function useExplorationStats(): UseExplorationStatsReturn {
  const [stats, setStats] = useState<ExplorationStats>(getExplorationStats);
  const [achievements, setAchievements] = useState<Achievement[]>(getAchievements);
  const [sessions, setSessions] = useState<TrailSession[]>(getAllSessions);
  const [dailyActivity, setDailyActivity] = useState<DailyActivity[]>(getDailyActivity);

  const refresh = useCallback(() => {
    setStats(getExplorationStats());
    setAchievements(getAchievements());
    setSessions(getAllSessions());
    setDailyActivity(getDailyActivity());
  }, []);

  const clearAll = useCallback(() => {
    clearAllTrailData();
    refresh();
  }, [refresh]);

  useEffect(() => {
    const unsubscribe = subscribeToChanges(() => {
      refresh();
    });
    return unsubscribe;
  }, [refresh]);

  return {
    stats,
    achievements,
    sessions,
    dailyActivity,
    refresh,
    clearAll,
  };
}
