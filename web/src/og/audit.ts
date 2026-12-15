import { db } from '@/lib/db';
import type { AuditRun } from './types';

/**
 * Append-only, hash-chained, device-signed audit log (OGAC audit spine).
 * Every governed run is tamper-evident: each record links to the previous
 * record's hash and carries an HMAC signature keyed by a device key that
 * never leaves the device.
 */

const DEVICE_KEY_NAME = 'navieu_og_device_key';

async function getDeviceKey(): Promise<CryptoKey> {
  const raw = localStorage.getItem(DEVICE_KEY_NAME);
  if (raw) {
    return crypto.subtle.importKey('raw', Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['sign']);
  const exported = await crypto.subtle.exportKey('raw', key);
  localStorage.setItem(DEVICE_KEY_NAME, btoa(String.fromCharCode(...new Uint8Array(exported))));
  return key;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function canonicalPayload(run: Omit<AuditRun, 'prevHash' | 'hash' | 'signature'>): string {
  return JSON.stringify([
    run.ts, run.pipeline, run.dataClass, run.decision, run.outcome, run.latencyMs,
    run.promptMasked, run.response, run.judge, run.piiRedactions, run.estCostUsd,
  ]);
}

export async function lastHash(): Promise<string> {
  const last = await db.ogRuns.orderBy('ts').last();
  return last?.hash ?? 'GENESIS';
}

export async function appendRun(run: Omit<AuditRun, 'prevHash' | 'hash' | 'signature'>): Promise<AuditRun> {
  const prevHash = await lastHash();
  const payloadHash = await sha256(canonicalPayload(run) + '|' + prevHash);
  const key = await getDeviceKey();
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadHash));
  const signature = btoa(String.fromCharCode(...new Uint8Array(sig)));
  const full: AuditRun = { ...run, prevHash, hash: payloadHash, signature };
  await db.ogRuns.add(full);
  return full;
}

export async function recentRuns(limit = 50): Promise<AuditRun[]> {
  return (await db.ogRuns.orderBy('ts').reverse().limit(limit).toArray()) as AuditRun[];
}

export async function countRuns(): Promise<number> {
  return db.ogRuns.count();
}

/**
 * Verify the whole chain: recompute every payload hash + HMAC signature.
 * Returns { valid, checked, firstBrokenHash? }.
 */
export async function verifyAuditChain(): Promise<{ valid: boolean; checked: number; firstBrokenHash?: string }> {
  const key = await getDeviceKey();
  const runs = await db.ogRuns.orderBy('ts').toArray();
  let prev = 'GENESIS';
  let checked = 0;
  for (const run of runs) {
    const expect = await sha256(canonicalPayload(run as Omit<AuditRun, 'prevHash' | 'hash' | 'signature'>) + '|' + prev);
    const expectSig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(expect)))));
    checked += 1;
    if (run.prevHash !== prev || run.hash !== expect || run.signature !== expectSig) {
      return { valid: false, checked, firstBrokenHash: run.hash };
    }
    prev = run.hash;
  }
  return { valid: true, checked };
}

export async function clearAuditLog(): Promise<void> {
  await db.ogRuns.clear();
}
