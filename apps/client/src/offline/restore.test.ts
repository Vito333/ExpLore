import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, getMeta, setMeta } from './db';
import { restoreFromServer } from './restore';
import { loadAllProgress } from '../game/progress';

const ME = {
  nickname: 'anna',
  team: 'Squadra A',
  totalPoints: 85,
  badges: ['first-visit'],
  progress: [
    { poiId: 'castello-svevo', visited: true, storyViewed: true, answers: { q1: 2, q2: 0 }, missionDone: true },
    { poiId: 'basilica-san-nicola', visited: true, storyViewed: false, answers: {}, missionDone: false },
    { poiId: 'teatro-petruzzelli', visited: true, storyViewed: true, answers: { q1: 1 }, missionDone: false },
  ],
};

describe('restoreFromServer', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    vi.unstubAllGlobals();
  });

  it('ricostruisce punti, nickname e avanzamento per luogo', async () => {
    await setMeta('token', 't');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(ME), { status: 200 })));
    await restoreFromServer();
    expect(await getMeta<number>('totalPoints')).toBe(85);
    expect(await getMeta<string>('nickname')).toBe('anna');
    const p = await loadAllProgress();
    expect(Object.keys(p)).toHaveLength(3);
    expect(p['castello-svevo'].answers).toEqual({ q1: 2, q2: 0 });
  });

  it('assegna lo stato giusto alla missione', async () => {
    await setMeta('token', 't');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(ME), { status: 200 })));
    await restoreFromServer();
    const p = await loadAllProgress();
    expect(p['castello-svevo'].state).toBe('verified');
    expect(p['basilica-san-nicola'].state).toBe('available');
    expect(p['teatro-petruzzelli'].state).toBe('inProgress');
  });

  it('se il server risponde con un errore lancia e non tocca i dati locali', async () => {
    await setMeta('token', 't');
    await setMeta('totalPoints', 10);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
    await expect(restoreFromServer()).rejects.toThrow('restore-failed');
    expect(await getMeta<number>('totalPoints')).toBe(10);
  });
});