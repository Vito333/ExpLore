import { db, getMeta } from './db';
import { MeSchema } from './protocol';
import { emptyProgress } from '../game/progress';
import type { MissionState } from '../game/mission';

// Ricostruisce il profilo locale dallo stato ufficiale del server
export async function restoreFromServer(): Promise<void> {
  const token = await getMeta<string>('token');
  if (!token) return;
  const res = await fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error('restore-failed');
  const parsed = MeSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error('restore-bad-response');
  const me = parsed.data;

  await db.transaction('rw', db.progress, db.meta, async () => {
    await db.progress.clear();
    for (const s of me.progress) {
      const p = emptyProgress(s.poiId);
      p.visited = s.visited;
      p.storyViewed = s.storyViewed;
      p.answers = s.answers;
      p.missionDone = s.missionDone;
      const state: MissionState = s.missionDone
        ? 'verified'
        : s.storyViewed
          ? 'inProgress'
          : s.visited
            ? 'available'
            : 'locked';
      p.state = state;
      await db.progress.put({ key: `poi:${s.poiId}`, value: p });
    }
    await db.meta.bulkPut([
      { key: 'totalPoints', value: me.totalPoints },
      { key: 'nickname', value: me.nickname },
      { key: 'team', value: me.team ?? null },
      { key: 'badges', value: me.badges },
      { key: 'teamChallenges', value: me.teamChallenges ?? [] },
    ]);
  });
}