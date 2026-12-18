import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, getMeta, setMeta } from './db';
import { enqueue } from './outbox';
import { flushOutbox } from './flush';
import { restoreFromServer } from './restore';
import { login } from './api';

describe('flushOutbox', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    vi.unstubAllGlobals();
  });

  it('cancella dalla coda i comandi con esito e salva i punti', async () => {
    await setMeta('token', 't');
    await enqueue('VisitPoi', { poiId: 'castello-svevo' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ results: [{ deviceId: 'd', seq: 0, outcome: 'acked' }], totalPoints: 10 }),
          { status: 200 },
        ),
      ),
    );
    expect(await flushOutbox()).toBe('ok');
    expect(await db.outbox.count()).toBe(0);
    expect((await db.meta.get('totalPoints'))?.value).toBe(10);
  });

  it('lascia i comandi in coda se il server risponde 500', async () => {
    await setMeta('token', 't');
    await enqueue('VisitPoi', { poiId: 'castello-svevo' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
    expect(await flushOutbox()).toBe('error');
    expect(await db.outbox.count()).toBe(1);
  });

  it('senza token non invia nulla', async () => {
    expect(await flushOutbox()).toBe('no-session');
  });
});

describe('restoreFromServer, enqueue e dropPreviousUser', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    vi.unstubAllGlobals();
  });

  it('restoreFromServer imposta state a verified se la missione è fatta', async () => {
    await setMeta('token', 't');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            nickname: 'mario',
            team: 'alpha',
            totalPoints: 30,
            badges: [],
            progress: [
              {
                poiId: 'castello-svevo',
                visited: true,
                storyViewed: true,
                answers: {},
                missionDone: true,
              },
            ],
            teamChallenges: [],
          }),
          { status: 200 },
        ),
      ),
    );

    await restoreFromServer();

    const row = await db.progress.get('poi:castello-svevo');
    expect((row?.value as { state?: string } | undefined)?.state).toBe('verified');
  });

  it('enqueue assegna seq crescente senza buchi anche con chiamate concorrenti', async () => {
    await Promise.all([
      enqueue('VisitPoi', { poiId: 'poi-1' }),
      enqueue('VisitPoi', { poiId: 'poi-2' }),
      enqueue('VisitPoi', { poiId: 'poi-3' }),
    ]);

    const items = await db.outbox.orderBy('seq').toArray();
    expect(items.map((x) => x.seq)).toEqual([0, 1, 2]);
  });

  it('dropPreviousUser pulisce i dati del vecchio utente ma conserva deviceId e nextSeq', async () => {
    await setMeta('userId', 'user-1');
    await setMeta('totalPoints', 100);
    await db.progress.put({ key: 'poi:vecchio', value: { state: 'verified' } });
    await enqueue('VisitPoi', { poiId: 'vecchio' });
    const deviceIdPrima = await getMeta<string>('deviceId');

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/api/auth/login')) {
          return new Response(JSON.stringify({ token: 'new-token', userId: 'user-2' }), { status: 200 });
        }
        return new Response(
          JSON.stringify({
            nickname: 'luigi',
            team: null,
            totalPoints: 0,
            badges: [],
            progress: [],
            teamChallenges: [],
          }),
          { status: 200 },
        );
      }),
    );

    await login('luigi', 'password123', { confirmSwitch: () => true });

    expect(await getMeta('userId')).toBe('user-2');
    expect(await db.progress.get('poi:vecchio')).toBeUndefined();
    expect(await db.outbox.count()).toBe(0);
    expect(await getMeta('deviceId')).toBe(deviceIdPrima);
    expect(await getMeta('nextSeq')).toBe(1);
  });
});
