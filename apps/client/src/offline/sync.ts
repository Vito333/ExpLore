import type { OutboxCommand, Position } from '@explore/shared';
import { db, getMeta, setMeta } from './db';
import { enqueue } from './outbox';
import { SyncResponseSchema } from './protocol';
import { nextState } from '../game/mission';
import { getProgress, saveProgress } from '../game/progress';

export type SyncStatus = 'idle' | 'offline' | 'no-session' | 'error' | 'ok';

let running = false;
let attempt = 0;
let timer: number | undefined;
let started = false;

export async function syncNow(): Promise<SyncStatus> {
  if (running) return 'idle';
  if (!navigator.onLine) return 'offline';
  const token = await getMeta<string>('token');
  if (!token) return 'no-session';

  running = true;
  try {
    const batch = await db.outbox.orderBy('seq').limit(200).toArray();
    if (batch.length === 0) return 'ok';

    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ commands: batch }),
    });
    if (res.status === 401) return 'no-session';
    if (!res.ok) return 'error';

    const parsed = SyncResponseSchema.safeParse(await res.json());
    if (!parsed.success) return 'error';

    // acked, rejected o conflict sono esiti definitivi: il server li ha registrati
    await db.outbox.bulkDelete(parsed.data.results.map((r) => r.seq));
    await setMeta('totalPoints', parsed.data.totalPoints);
        // l'esito finale della missione lo decide il server
    for (const r of parsed.data.results) {
      const c = batch.find((b) => b.seq === r.seq);
      if (c?.type !== 'MissionCompleted') continue;
      const poiId = String(c.payload.poiId);
      const p = await getProgress(poiId);
      p.state = nextState(p.state, r.outcome === 'acked' ? 'VERIFIED' : 'REJECTED');
      await saveProgress(p);
    }

    const bad = parsed.data.results.filter((r) => r.outcome !== 'acked');
    if (bad.length > 0) {
      const prev = (await getMeta<string[]>('rejections')) ?? [];
      const lines = bad.map((r) => `#${r.seq}: ${r.reason ?? r.outcome}`);
      await setMeta('rejections', [...prev, ...lines].slice(-20));
    }
    return 'ok';
  } catch {
    return 'error'; // rete caduta a metà: i comandi restano in coda
  } finally {
    running = false;
  }
}

export function scheduleSync(delayMs = 0): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    void (async () => {
      const status = await syncNow();
      if (status === 'error') {
        attempt += 1;
        scheduleSync(Math.min(60_000, 2_000 * 2 ** attempt)); // attesa crescente
        return;
      }
      attempt = 0;
      if (status === 'ok' && (await db.outbox.count()) > 0) scheduleSync(0);
    })();
  }, delayMs);
}

export function startSyncTriggers(): void {
  if (started) return;
  started = true;
  window.addEventListener('online', () => scheduleSync());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleSync();
  });
  scheduleSync();
}

// Salva un'azione nella coda e prova subito a inviarla
export async function recordAction(
  type: OutboxCommand['type'],
  payload: Record<string, unknown>,
  position?: Position,
): Promise<void> {
  await enqueue(type, payload, position);
  scheduleSync();
}
