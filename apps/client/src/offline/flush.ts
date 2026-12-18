import { db, getMeta, setMeta } from './db';
import { SyncResponseSchema } from './protocol';
import { nextState } from '../game/mission';
import { getProgress, saveProgress } from '../game/progress';

export type FlushStatus = 'ok' | 'error' | 'no-session';

// Invia la coda al server. Se la rete cade, fetch lancia un errore: lo gestisce chi chiama.
// Non usa nulla della pagina (window): la possono chiamare sia l'app sia il service worker.
export async function flushOutbox(): Promise<FlushStatus> {
  const token = await getMeta<string>('token');
  if (!token) return 'no-session';

  const batch = await db.outbox.orderBy('seq').limit(200).toArray();
  if (batch.length === 0) return 'ok';

  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ commands: batch, sentAt: new Date().toISOString() }),
  });
  if (res.status === 401) {
    await db.meta.delete('token');
    return 'no-session';
  }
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
    const p = await getProgress(String(c.payload.poiId));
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
}

