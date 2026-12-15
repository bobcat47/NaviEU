// Privacy / Auto-wipe utilities for NaviEU

const AUTO_WIPE_KEY = 'navieu_auto_wipe_enabled';

export function getAutoWipeEnabled(): boolean {
  try {
    return localStorage.getItem(AUTO_WIPE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAutoWipeEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_WIPE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

/** Wipe everything: trail data, explored cells, sessions, achievements, routes, search history, profile */
export function wipeAllData(): void {
  try {
    // Trail & exploration data
    localStorage.removeItem('trail_exploration_data');
    localStorage.removeItem('trail_achievements');
    localStorage.removeItem('trail_daily_activity');
    localStorage.removeItem('_trail_recovery');

    // User profile
    localStorage.removeItem('navieu_user_profile');
    localStorage.removeItem('navieu_avatar');

    // Route / navigation state
    localStorage.removeItem('navieu_last_route');
    localStorage.removeItem('navieu_search_history');

    // Settings (except auto-wipe itself — preserve the toggle)
    const autoWipe = getAutoWipeEnabled();
    const onboarding = localStorage.getItem('naviuk_onboarding_complete');

    // IndexedDB — clear trail sessions
    import('./db').then(({ db }) => {
      db.trailSessions.clear().catch(() => {});
      db.downloads.clear().catch(() => {});
    }).catch(() => {});

    // Restore preserved settings
    setAutoWipeEnabled(autoWipe);
    if (onboarding) {
      localStorage.setItem('naviuk_onboarding_complete', onboarding);
    }
  } catch {
    // ignore
  }
}

/** Wipe performed after a journey/search — reloads page to clear all in-memory state */
export function wipeAllAndReload(): void {
  wipeAllData();
  window.location.reload();
}
