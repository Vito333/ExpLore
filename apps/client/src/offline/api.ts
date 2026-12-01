import { db, getMeta, setMeta } from './db';
import { LeaderboardSchema, RegisterResponseSchema } from './protocol';
import type { Leaderboard } from './protocol';

export type { Leaderboard };

export async function register(nickname: string, teamName: string): Promise<void> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, teamName, consent: true }),
  });
  if (!res.ok) throw new Error('register-failed');
  const parsed = RegisterResponseSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error('register-bad-response');
  await setMeta('token', parsed.data.token);
  await setMeta('userId', parsed.data.userId);
  await setMeta('nickname', nickname);
  await setMeta('team', teamName);
}

// Prima la rete; se non c'è, l'ultima copia salvata
export async function loadLeaderboard(): Promise<{ data: Leaderboard | null; stale: boolean }> {
  try {
    const res = await fetch('/api/leaderboard');
    if (!res.ok) throw new Error('bad-status');
    const data = LeaderboardSchema.parse(await res.json());
    await setMeta('leaderboard', data);
    return { data, stale: false };
  } catch {
    return { data: (await getMeta<Leaderboard>('leaderboard')) ?? null, stale: true };
  }
}

export async function deleteAccount(): Promise<void> {
  const token = await getMeta<string>('token');
  if (token) {
    const res = await fetch('/api/me', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('delete-failed');
  }
  await Promise.all([db.outbox.clear(), db.meta.clear(), db.progress.clear()]);
}
