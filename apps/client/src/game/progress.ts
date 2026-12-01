import { SCORE_RULES } from '@explore/shared';
import { db } from '../offline/db';
import type { Poi } from '../content/types';
import type { MissionState } from './mission';

export interface PoiProgress {
  poiId: string;
  state: MissionState;
  visited: boolean;
  storyViewed: boolean;
  answers: Record<string, number>;
  missionDone: boolean;
}

const key = (poiId: string) => `poi:${poiId}`;

export function emptyProgress(poiId: string): PoiProgress {
  return { poiId, state: 'locked', visited: false, storyViewed: false, answers: {}, missionDone: false };
}

export async function getProgress(poiId: string): Promise<PoiProgress> {
  const row = await db.progress.get(key(poiId));
  return (row?.value as PoiProgress | undefined) ?? emptyProgress(poiId);
}

export async function saveProgress(p: PoiProgress): Promise<void> {
  await db.progress.put({ key: key(p.poiId), value: p });
}

export async function loadAllProgress(): Promise<Record<string, PoiProgress>> {
  const rows = await db.progress.where('key').startsWith('poi:').toArray();
  const out: Record<string, PoiProgress> = {};
  for (const r of rows) {
    const p = r.value as PoiProgress;
    out[p.poiId] = p;
  }
  return out;
}

// Punti provvisori: stesse regole del server, ma l'ufficiale lo decide il server
export function provisionalPoints(progress: Record<string, PoiProgress>, pois: Poi[]): number {
  let total = 0;
  for (const poi of pois) {
    const p = progress[poi.id];
    if (!p) continue;
    if (p.visited) total += SCORE_RULES.visit;
    if (p.storyViewed) total += SCORE_RULES.story;
    for (const q of poi.i18n.it.quiz) {
      if (p.answers[q.id] === q.correctIndex) total += SCORE_RULES.quizCorrect;
    }
    if (p.missionDone) total += SCORE_RULES.mission;
  }
  return total;
}
