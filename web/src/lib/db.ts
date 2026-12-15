import Dexie, { type Table } from 'dexie';

/** Audit-run record stored in the OGAC-style governed AI layer (src/og) */
export interface OgAuditRun {
  id?: number;
  ts: number;
  pipeline: string;
  dataClass: string;
  decision: string;
  outcome: string;
  latencyMs: number;
  promptMasked: string;
  response: string;
  judge: string;
  piiRedactions: number;
  estCostUsd: number;
  prevHash: string;
  hash: string;
  signature: string;
}

export interface TrailSessionRecord {
  id?: number;
  name: string;
  date: string;
  duration: string;
  distance: number;
  points: Array<{ lat: number; lng: number; timestamp: number; speed: number }>;
  cells: string[];
  status: string;
}

export interface DownloadRecord {
  id?: number;
  region: string;
  status: 'downloading' | 'paused' | 'completed' | 'failed';
  progress: number;
  sizeBytes: number;
  downloadedBytes: number;
  createdAt: string;
}

export class NaviEUDatabase extends Dexie {
  trailSessions!: Table<TrailSessionRecord>;
  downloads!: Table<DownloadRecord>;
  ogRuns!: Table<OgAuditRun>;

  constructor() {
    super('NaviEUDB');
    this.version(1).stores({
      trailSessions: '++id, name, date, status',
      downloads: '++id, region, status',
    });
    this.version(2).stores({
      trailSessions: '++id, name, date, status',
      downloads: '++id, region, status',
      ogRuns: '++id, pipeline, ts, outcome',
    });
  }
}

export const db = new NaviEUDatabase();

// Download helpers
export async function getDownloadRecords(): Promise<DownloadRecord[]> {
  return db.downloads.toArray();
}

export async function saveDownloadRecord(record: DownloadRecord): Promise<number> {
  return db.downloads.add(record);
}

export async function deleteDownloadRecord(id: number): Promise<void> {
  await db.downloads.delete(id);
}

export async function getStorageUsage(): Promise<{ total: number; sessions: number }> {
  const sessions = await db.trailSessions.count();
  return { total: sessions, sessions };
}
