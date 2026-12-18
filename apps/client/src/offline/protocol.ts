import { z } from 'zod';

// Questi schemi vivono in @explore/shared (li mantiene Fabio)
export { SyncResponseSchema, RegisterResponseSchema, AuthResponseSchema } from '@explore/shared';
export type { SyncResponse, RegisterResponse } from '@explore/shared';

// Risposta di GET /api/leaderboard (non è in shared)
export const LeaderboardSchema = z.object({
  teams: z.array(z.object({ name: z.string(), points: z.number() })),
});
export type Leaderboard = z.infer<typeof LeaderboardSchema>;

// Risposta di GET /api/me: profilo e avanzamento per luogo (non è in shared)
export const MeSchema = z.object({
  nickname: z.string(),
  team: z.string().nullable().optional(),
  totalPoints: z.number().int(),
  badges: z.array(z.string()).default([]),
  progress: z.array(
    z.object({
      poiId: z.string(),
      visited: z.boolean(),
      storyViewed: z.boolean(),
      answers: z.record(z.string(), z.number().int()),
      missionDone: z.boolean(),
    }),
  ),
  teamChallenges: z
    .array(z.object({ id: z.string(), visited: z.number().int(), target: z.number().int(), done: z.boolean() }))
    .optional(),
});
export type Me = z.infer<typeof MeSchema>;