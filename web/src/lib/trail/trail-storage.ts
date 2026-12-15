
// ---- Types ----

export interface TrailPoint {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy?: number;
  altitude?: number;
}

export interface ExploredCell {
  x: number;
  y: number;
  visitCount: number;
  firstVisit: number;
  lastVisit: number;
}

export interface TrailSession {
  id: string;
  startTime: number;
  endTime?: number;
  points: TrailPoint[];
  totalDistance: number;
  duration: number;
  name: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: number;
  progress: number;
  maxProgress: number;
  isUnlocked: boolean;
}

export interface ExplorationStats {
  totalDistance: number;
  totalSessions: number;
  totalDuration: number;
  uniqueCells: number;
  coveragePercent: number;
  explorationScore: number;
  currentStreak: number;
  longestStreak: number;
  lastExploredDate: string;
}

export interface DailyActivity {
  date: string;
  distance: number;
  sessions: number;
  duration: number;
}

// ---- Constants ----

const CELL_SIZE_METERS = 100;
const EARTH_RADIUS = 6371000;
const STORAGE_KEY = 'trail_exploration_data';
const ACHIEVEMENTS_KEY = 'trail_achievements';
const DAILY_KEY = 'trail_daily_activity';

// ---- Cell Grid Conversion ----

function latLngToCell(lat: number, lng: number): { x: number; y: number } {
  const x = Math.floor((lng + 180) * 111320 / CELL_SIZE_METERS);
  const y = Math.floor((lat + 90) * 111320 / CELL_SIZE_METERS);
  return { x, y };
}

function haversineDistance(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const sindLng2 = Math.sin(dLng / 2);
  const sindLat2 = Math.sin(dLat / 2);
  const c = 2 * Math.atan2(
    Math.sqrt(sindLat2 * sindLat2 + Math.cos(lat1) * Math.cos(lat2) * sindLng2 * sindLng2),
    Math.sqrt(1 - (sindLat2 * sindLat2 + Math.cos(lat1) * Math.cos(lat2) * sindLng2 * sindLng2))
  );
  return EARTH_RADIUS * c;
}

// ---- In-Memory State ----

let _exploredCells: Map<string, ExploredCell> = new Map();
let _sessions: TrailSession[] = [];
let _currentSession: TrailSession | null = null;
let _isRecording = false;
let _listeners: Set<() => void> = new Set();

function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

function emitChange() {
  _listeners.forEach((fn) => fn());
}

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

// ---- Persistence ----

function saveToStorage() {
  try {
    const data = {
      cells: Array.from(_exploredCells.values()),
      sessions: _sessions,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

// Save in-progress session for crash/resume recovery
function saveInProgressSession() {
  try {
    if (_currentSession && _isRecording) {
      localStorage.setItem('_trail_recovery', JSON.stringify({
        session: _currentSession,
        isRecording: true,
        savedAt: Date.now(),
      }));
    } else {
      localStorage.removeItem('_trail_recovery');
    }
  } catch {
    // ignore
  }
}

export function loadInProgressSession(): boolean {
  try {
    const raw = localStorage.getItem('_trail_recovery');
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data.session || !data.isRecording) return false;

    // Only resume if session was active within last 24 hours
    const age = Date.now() - data.savedAt;
    if (age > 86400000) {
      localStorage.removeItem('_trail_recovery');
      return false;
    }

    // Restore session state
    _currentSession = data.session;
    _isRecording = true;

    // Merge any explored cells from the recovery session
    for (const p of data.session.points || []) {
      const cell = latLngToCell(p.lat, p.lng);
      const key = cellKey(cell.x, cell.y);
      if (!_exploredCells.has(key)) {
        _exploredCells.set(key, {
          x: cell.x, y: cell.y,
          visitCount: 1, firstVisit: p.timestamp, lastVisit: p.timestamp,
        });
      }
    }

    saveToStorage();
    return true;
  } catch {
    return false;
  }
}

export function canResumeRecording(): boolean {
  try {
    const raw = localStorage.getItem('_trail_recovery');
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data.session || !data.isRecording) return false;
    return (Date.now() - data.savedAt) < 86400000;
  } catch {
    return false;
  }
}

export function discardRecoverySession() {
  localStorage.removeItem('_trail_recovery');
  _currentSession = null;
  _isRecording = false;
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data.cells) {
        _exploredCells = new Map(data.cells.map((c: ExploredCell) => [cellKey(c.x, c.y), c]));
      }
      if (data.sessions) {
        _sessions = data.sessions;
      }
    }
  } catch {
    // ignore
  }
}

// ---- Daily Activity ----

function recordDailyActivity(distance: number, duration: number) {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    const activity: Record<string, DailyActivity> = raw ? JSON.parse(raw) : {};
    const today = getToday();
    if (!activity[today]) {
      activity[today] = { date: today, distance: 0, sessions: 0, duration: 0 };
    }
    activity[today].distance += distance;
    activity[today].duration += duration;
    activity[today].sessions += 1;

    // Keep only last 30 days
    const keys = Object.keys(activity).sort();
    if (keys.length > 30) {
      keys.slice(0, keys.length - 30).forEach((k) => delete activity[k]);
    }
    localStorage.setItem(DAILY_KEY, JSON.stringify(activity));
  } catch {
    // ignore
  }
}

export function getDailyActivity(): DailyActivity[] {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    const activity: Record<string, DailyActivity> = raw ? JSON.parse(raw) : {};
    const result: DailyActivity[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      result.push(activity[key] || { date: key, distance: 0, sessions: 0, duration: 0 });
    }
    return result;
  } catch {
    return [];
  }
}

// ---- Achievements ----

export const ACHIEVEMENT_DEFINITIONS = [
  { id: 'first_steps', title: 'First Steps', description: 'Record your first exploration session', icon: 'footprints', maxProgress: 1 },
  { id: 'explorer', title: 'Explorer', description: 'Explore 10 unique grid cells', icon: 'map', maxProgress: 10 },
  { id: 'wanderer', title: 'Wanderer', description: 'Walk a total of 5 km', icon: 'route', maxProgress: 5000 },
  { id: 'adventurer', title: 'Adventurer', description: 'Walk a total of 25 km', icon: 'mountain', maxProgress: 25000 },
  { id: 'marathoner', title: 'Marathoner', description: 'Walk a total of 42 km', icon: 'trophy', maxProgress: 42000 },
  { id: 'dedicated', title: 'Dedicated', description: 'Record 10 sessions', icon: 'calendar', maxProgress: 10 },
  { id: 'streak_3', title: '3-Day Streak', description: 'Explore for 3 days in a row', icon: 'flame', maxProgress: 3 },
  { id: 'streak_7', title: 'Week Streak', description: 'Explore for 7 days in a row', icon: 'zap', maxProgress: 7 },
  { id: 'night_owl', title: 'Night Owl', description: 'Record a session between 10 PM and 5 AM', icon: 'moon', maxProgress: 1 },
  { id: 'early_bird', title: 'Early Bird', description: 'Record a session before 7 AM', icon: 'sunrise', maxProgress: 1 },
];

export function getAchievements(): Achievement[] {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
    const unlocked: Record<string, { unlockedAt: number; progress: number }> = raw ? JSON.parse(raw) : {};
    const stats = getExplorationStats();

    return ACHIEVEMENT_DEFINITIONS.map((def) => {
      const u = unlocked[def.id];
      let progress = u?.progress || 0;

      // Auto-calculate progress based on stats
      if (def.id === 'first_steps') progress = Math.max(progress, stats.totalSessions > 0 ? 1 : 0);
      if (def.id === 'explorer') progress = Math.max(progress, stats.uniqueCells);
      if (def.id === 'wanderer') progress = Math.max(progress, stats.totalDistance);
      if (def.id === 'adventurer') progress = Math.max(progress, stats.totalDistance);
      if (def.id === 'marathoner') progress = Math.max(progress, stats.totalDistance);
      if (def.id === 'dedicated') progress = Math.max(progress, stats.totalSessions);
      if (def.id === 'streak_3') progress = Math.max(progress, stats.currentStreak);
      if (def.id === 'streak_7') progress = Math.max(progress, stats.currentStreak);

      return {
        id: def.id,
        title: def.title,
        description: def.description,
        icon: def.icon,
        unlockedAt: u?.unlockedAt,
        progress: Math.min(progress, def.maxProgress),
        maxProgress: def.maxProgress,
        isUnlocked: progress >= def.maxProgress,
      };
    });
  } catch {
    return [];
  }
}

function checkAndUnlockAchievements() {
  const achievements = getAchievements();
  const newlyUnlocked: Achievement[] = [];

  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
    const data: Record<string, { unlockedAt: number; progress: number }> = raw ? JSON.parse(raw) : {};

    for (const ach of achievements) {
      if (ach.isUnlocked && !data[ach.id]?.unlockedAt) {
        data[ach.id] = { unlockedAt: Date.now(), progress: ach.progress };
        newlyUnlocked.push(ach);
      } else {
        data[ach.id] = { unlockedAt: data[ach.id]?.unlockedAt, progress: ach.progress };
      }
    }

    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }

  return newlyUnlocked;
}

// ---- Public API ----

export function startRecordingSession(name?: string): TrailSession {
  _isRecording = true;
  _currentSession = {
    id: `session_${Date.now()}`,
    startTime: Date.now(),
    points: [],
    totalDistance: 0,
    duration: 0,
    name: name || `Session ${_sessions.length + 1}`,
  };
  emitChange();
  return _currentSession;
}

export function stopRecordingSession(): TrailSession | null {
  if (!_currentSession) return null;
  _isRecording = false;
  _currentSession.endTime = Date.now();
  _currentSession.duration = (_currentSession.endTime - _currentSession.startTime) / 1000;

  if (_currentSession.points.length >= 2) {
    _sessions.push({ ..._currentSession });
    recordDailyActivity(_currentSession.totalDistance, _currentSession.duration);
    saveToStorage();
    checkAndUnlockAchievements();
  }

  const session = _currentSession;
  _currentSession = null;
  saveInProgressSession(); // clears recovery since _currentSession is null
  emitChange();
  return session;
}

export function addTrailPoint(lat: number, lng: number, accuracy?: number, altitude?: number) {
  if (!_isRecording || !_currentSession) return;

  const point: TrailPoint = { lat, lng, timestamp: Date.now(), accuracy, altitude };
  const points = _currentSession.points;

  // Only add if meaningful distance from last point (> 5m)
  if (points.length > 0) {
    const last = points[points.length - 1];
    const dist = haversineDistance(last, point);
    if (dist < 5) return;
    _currentSession.totalDistance += dist;
  }

  points.push(point);

  // Auto-save every 10 points + every minute of elapsed time
  if (points.length % 10 === 0) {
    saveToStorage();
    saveInProgressSession();
  }

  // Mark cell as explored
  const cell = latLngToCell(lat, lng);
  const key = cellKey(cell.x, cell.y);
  const existing = _exploredCells.get(key);
  if (existing) {
    existing.visitCount += 1;
    existing.lastVisit = Date.now();
  } else {
    _exploredCells.set(key, {
      x: cell.x,
      y: cell.y,
      visitCount: 1,
      firstVisit: Date.now(),
      lastVisit: Date.now(),
    });
  }

  emitChange();
}

export function getCurrentTrail(): TrailPoint[] {
  return _currentSession ? [..._currentSession.points] : [];
}

export function getExploredCells(): ExploredCell[] {
  return Array.from(_exploredCells.values());
}

export function getIsRecording(): boolean {
  return _isRecording;
}

export function getCurrentSession(): TrailSession | null {
  return _currentSession;
}

export function getAllSessions(): TrailSession[] {
  return [..._sessions];
}

export function getExplorationStats(): ExplorationStats {
  const totalDistance = _sessions.reduce((s, sess) => s + sess.totalDistance, 0) +
    (_currentSession?.totalDistance || 0);
  const totalDuration = _sessions.reduce((s, sess) => s + sess.duration, 0) +
    (_currentSession ? (Date.now() - _currentSession.startTime) / 1000 : 0);
  const uniqueCells = _exploredCells.size;

  // Estimate coverage: assume each cell is ~100x100m = 0.01 km2
  const coveragePercent = Math.min(100, Math.round(uniqueCells * 0.01 * 100) / 100);

  // Score: distance (1 pt per 100m) + cells (10 pts each) + sessions (50 pts each)
  const explorationScore = Math.floor(totalDistance / 100) + uniqueCells * 10 + _sessions.length * 50;

  // Streak calculation
  const today = getToday();
  const dates = new Set([..._sessions.map((s) => new Date(s.startTime).toISOString().split('T')[0])]);
  if (_currentSession) dates.add(today);

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  // Calculate longest streak
  const sortedDates = Array.from(dates).sort();
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(sortedDates[i - 1]);
      const curr = new Date(sortedDates[i]);
      const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);
  }

  // Current streak: count backwards from today
  const d = new Date();
  while (true) {
    const key = d.toISOString().split('T')[0];
    if (dates.has(key) || (key === today && _isRecording)) {
      currentStreak++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }

  return {
    totalDistance,
    totalSessions: _sessions.length,
    totalDuration,
    uniqueCells,
    coveragePercent,
    explorationScore,
    currentStreak,
    longestStreak,
    lastExploredDate: dates.size > 0 ? sortedDates[sortedDates.length - 1] || today : today,
  };
}

export function subscribeToChanges(fn: () => void): () => void {
  _listeners.add(fn);
  return () => _listeners.delete(fn);
}

export function clearAllTrailData() {
  _exploredCells.clear();
  _sessions = [];
  _currentSession = null;
  _isRecording = false;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(ACHIEVEMENTS_KEY);
  localStorage.removeItem(DAILY_KEY);
  emitChange();
}

// ---- Demo Data ----

export function loadDemoData() {
  if (_exploredCells.size > 0 || _sessions.length > 0) return;

  const centerLat = 51.5074;
  const centerLng = -0.1278;

  // Generate some explored cells around London
  for (let i = 0; i < 200; i++) {
    const lat = centerLat + (Math.random() - 0.5) * 0.08;
    const lng = centerLng + (Math.random() - 0.5) * 0.12;
    const cell = latLngToCell(lat, lng);
    const key = cellKey(cell.x, cell.y);
    if (!_exploredCells.has(key)) {
      _exploredCells.set(key, {
        x: cell.x,
        y: cell.y,
        visitCount: 1 + Math.floor(Math.random() * 3),
        firstVisit: Date.now() - Math.random() * 7 * 86400000,
        lastVisit: Date.now() - Math.random() * 86400000,
      });
    }
  }

  // Generate a few sessions
  for (let s = 0; s < 5; s++) {
    const points: TrailPoint[] = [];
    let lat = centerLat + (Math.random() - 0.5) * 0.03;
    let lng = centerLng + (Math.random() - 0.5) * 0.03;
    for (let p = 0; p < 50 + Math.floor(Math.random() * 100); p++) {
      lat += (Math.random() - 0.5) * 0.0005;
      lng += (Math.random() - 0.5) * 0.0005;
      points.push({
        lat,
        lng,
        timestamp: Date.now() - (5 - s) * 86400000 + p * 30000,
      });
    }
    let dist = 0;
    for (let i = 1; i < points.length; i++) {
      dist += haversineDistance(points[i - 1], points[i]);
    }
    _sessions.push({
      id: `session_${Date.now() - s * 86400000}`,
      startTime: Date.now() - (5 - s) * 86400000,
      endTime: Date.now() - (5 - s) * 86400000 + 3600000,
      points,
      totalDistance: dist,
      duration: 3600,
      name: `Session ${s + 1}`,
    });
  }

  // Set current session to the most recent so trail is visible on map
  if (_sessions.length > 0) {
    _currentSession = _sessions[_sessions.length - 1];
  }

  saveToStorage();
  checkAndUnlockAchievements();
  emitChange();
}

// ---- Init ----
loadFromStorage();
