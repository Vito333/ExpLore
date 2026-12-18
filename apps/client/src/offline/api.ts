import { z } from 'zod';
import { db, getMeta, setMeta } from './db';
import { AuthResponseSchema, LeaderboardSchema, MeSchema } from './protocol';
import type { Leaderboard } from './protocol';
import { restoreFromServer } from './restore';
import { syncNow } from './sync';

export type { Leaderboard };

export interface AuthOptions {
  // chiede conferma quando su questo telefono ci sono azioni non inviate di un altro account
  confirmSwitch?: () => boolean;
}

// Chiamata comune a registrazione, accesso e recupero
async function authCall(path: 'register' | 'login' | 'recover', body: unknown) {
  const res = await fetch(`/api/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.status === 409) throw new Error('nickname-taken');
  if (res.status === 401) throw new Error('bad-credentials');
  if (res.status === 429) throw new Error('locked');
  if (!res.ok) throw new Error('auth-failed');
  const parsed = AuthResponseSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error('auth-bad-response');
  return parsed.data;
}

// Se su questo telefono c'era un altro account, via i suoi dati locali.
// NON si toccano deviceId e nextSeq: la coppia (deviceId, seq) non deve mai ripetersi.
async function dropPreviousUser(newUserId: string, confirmSwitch: () => boolean): Promise<void> {
  const old = await getMeta<string>('userId');
  if (!old || old === newUserId) return;
  if ((await db.outbox.count()) > 0 && !confirmSwitch()) throw new Error('login-cancelled');
  await Promise.all([db.outbox.clear(), db.progress.clear()]);
  for (const k of ['totalPoints', 'rejections', 'leaderboard', 'badges', 'nickname', 'team', 'teamChallenges']) {
    await db.meta.delete(k);
  }
}

async function startSession(token: string, userId: string, nickname: string): Promise<void> {
  await setMeta('token', token);
  await setMeta('userId', userId);
  await setMeta('nickname', nickname);
}

// Restituisce il codice di recupero da mostrare una sola volta
export async function register(
  nickname: string,
  teamName: string,
  password: string,
  opts: AuthOptions = {},
): Promise<string> {
  const data = await authCall('register', { nickname, teamName, password, consent: true });
  await dropPreviousUser(data.userId, opts.confirmSwitch ?? (() => true));
  await startSession(data.token, data.userId, nickname);
  await setMeta('team', teamName);
  return data.recoveryCode ?? '';
}

export async function login(nickname: string, password: string, opts: AuthOptions = {}): Promise<void> {
  const data = await authCall('login', { nickname, password });
  await dropPreviousUser(data.userId, opts.confirmSwitch ?? (() => true));
  await startSession(data.token, data.userId, nickname);
  await syncNow(); // prima si inviano le azioni non ancora inviate
  await restoreFromServer(); // poi si riparte dallo stato ufficiale
}

// Restituisce il NUOVO codice di recupero (quello vecchio non vale più)
export async function recover(
  nickname: string,
  recoveryCode: string,
  newPassword: string,
  opts: AuthOptions = {},
): Promise<string> {
  const data = await authCall('recover', { nickname, recoveryCode, newPassword });
  await dropPreviousUser(data.userId, opts.confirmSwitch ?? (() => true));
  await startSession(data.token, data.userId, nickname);
  await syncNow();
  await restoreFromServer();
  return data.recoveryCode ?? '';
}

// Esce senza cancellare nulla: restano progressi, deviceId e nextSeq. Restituisce false se l'utente rinuncia.
export async function logout(confirmLeave: () => boolean = () => true): Promise<boolean> {
  await syncNow();
  if ((await db.outbox.count()) > 0 && !confirmLeave()) return false;
  await db.meta.delete('token');
  return true;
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

export async function loadTeamChallenges() {
  try {
    const token = await getMeta<string>('token');
    const res = await fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('bad-status');
    const me = MeSchema.parse(await res.json());
    await setMeta('teamChallenges', me.teamChallenges ?? []);
    return { data: me.teamChallenges ?? [], stale: false };
  } catch {
    return {
      data: (await getMeta<NonNullable<z.infer<typeof MeSchema>['teamChallenges']>>('teamChallenges')) ?? [],
      stale: true,
    };
  }
}

export async function deleteAccount(): Promise<void> {
  const token = await getMeta<string>('token');
  if (token) {
    const res = await fetch('/api/me', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    // 401 o 404: l'account sul server non esiste più, si possono cancellare i dati locali
    if (!res.ok && res.status !== 401 && res.status !== 404) throw new Error('delete-failed');
  }
  await Promise.all([db.outbox.clear(), db.meta.clear(), db.progress.clear()]);
}
