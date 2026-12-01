import type { Poi } from '../content/types';
import { recordAction } from '../offline/sync';
import { nextState } from './mission';
import { getProgress, saveProgress } from './progress';
import type { PoiProgress } from './progress';

export async function onPoiEntered(
  poi: Poi,
  pos: { lat: number; lng: number; accuracy: number },
): Promise<boolean> {
  const p = await getProgress(poi.id);
  if (p.visited) return false; // già registrata: niente comando doppio
  p.visited = true;
  p.state = nextState(p.state, 'ENTER');
  await saveProgress(p);
  await recordAction('VisitPoi', { poiId: poi.id }, pos);
  return true;
}

export async function viewStory(poi: Poi): Promise<PoiProgress> {
  const p = await getProgress(poi.id);
  if (!p.visited || p.storyViewed) return p;
  p.storyViewed = true;
  p.state = nextState(p.state, 'START');
  await saveProgress(p);
  await recordAction('StoryViewed', { poiId: poi.id });
  return p;
}

export async function answerQuestion(
  poi: Poi,
  questionId: string,
  answerIndex: number,
): Promise<PoiProgress> {
  const p = await getProgress(poi.id);
  if (!p.storyViewed || p.answers[questionId] !== undefined) return p; // si risponde una volta
  p.answers[questionId] = answerIndex;
  await saveProgress(p);
  await recordAction('QuizAnswered', { poiId: poi.id, questionId, answerIndex });

  const all = poi.i18n.it.quiz.every((q) => p.answers[q.id] !== undefined);
  if (all && !p.missionDone) {
    p.missionDone = true;
    p.state = nextState(p.state, 'COMPLETE');
    await saveProgress(p);
    await recordAction('MissionCompleted', { poiId: poi.id, missionId: poi.mission.id });
  }
  return p;
}
