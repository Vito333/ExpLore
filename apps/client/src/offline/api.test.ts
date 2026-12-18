import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { login, logout } from './api';
import { db, getMeta, setMeta } from './db';
import { enqueue } from './outbox';

const ME = { nickname: 'bruno', team: null, totalPoints: 0, badges: [], progress: [] };

function server(userId: string) {
  return vi.fn(async (url: string) => {
    if (url.includes('/api/auth/login')) return new Response(JSON.stringify({ token: `t.${userId}`, userId }), { status: 200 });
    if (url.includes('/api/me')) return new Response(JSON.stringify(ME), { status: 200 });
    return new Response('', { status: 404 });
  });
}

describe('login e cambio account', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    vi.unstubAllGlobals();
  });

  it('salva token e utente e ripristina il profilo', async () => {
    vi.stubGlobal('fetch', server('u2'));
    await login('bruno', 'password123');
    expect(await getMeta<string>('token')).toBe('t.u2');
    expect(await getMeta<string>('userId')).toBe('u2');
    expect(await getMeta<string>('nickname')).toBe('bruno');
  });

  it('con un altro account e azioni non inviate: se rifiuti, non cambia nulla', async () => {
    await setMeta('userId', 'u1');
    await setMeta('token', 't.u1');
    await enqueue('VisitPoi', { poiId: 'castello-svevo' });
    vi.stubGlobal('fetch', server('u2'));
    await expect(login('bruno', 'password123', { confirmSwitch: () => false })).rejects.toThrow('login-cancelled');
    expect(await db.outbox.count()).toBe(1);
    expect(await getMeta<string>('userId')).toBe('u1');
  });

  it('con un altro account: i dati locali vanno via ma deviceId e nextSeq restano', async () => {
    await setMeta('userId', 'u1');
    await enqueue('VisitPoi', { poiId: 'castello-svevo' });
    const deviceId = await getMeta<string>('deviceId');
    const nextSeq = await getMeta<number>('nextSeq');
    expect(deviceId).toBeTruthy();
    vi.stubGlobal('fetch', server('u2'));
    await login('bruno', 'password123', { confirmSwitch: () => true });
    expect(await db.outbox.count()).toBe(0);
    expect(await getMeta<string>('deviceId')).toBe(deviceId);
    expect(await getMeta<number>('nextSeq')).toBe(nextSeq);
  });

  it('logout toglie solo il token', async () => {
    await setMeta('token', 't');
    await setMeta('userId', 'u1');
    expect(await logout()).toBe(true);
    expect(await getMeta<string>('token')).toBeUndefined();
    expect(await getMeta<string>('userId')).toBe('u1');
  });
});