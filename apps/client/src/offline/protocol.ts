import { z } from 'zod';

// Questi schemi vivono in @explore/shared (li mantiene Fabio)
export { SyncResponseSchema, RegisterResponseSchema } from '@explore/shared';
export type { SyncResponse, RegisterResponse } from '@explore/shared';

// Risposta di GET /api/leaderboard (non è in shared)
export const LeaderboardSchema = z.object({
  teams: z.array(z.object({ name: z.string(), points: z.number() })),
});
export type Leaderboard = z.infer<typeof LeaderboardSchema>;
