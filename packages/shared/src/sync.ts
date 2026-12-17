import { z } from 'zod';

export const PROTOCOL_VERSION = 1;

export const PositionSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative(),
});

export const CommandTypeSchema = z.enum([
  'VisitPoi',
  'StoryViewed',
  'QuizAnswered',
  'MissionCompleted',
]);

// Una voce dell'outbox locale: la coppia (deviceId, seq) identifica l'operazione
export const OutboxCommandSchema = z.object({
  deviceId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  type: CommandTypeSchema,
  payload: z.record(z.string(), z.unknown()),
  position: PositionSchema.optional(),
  createdAt: z.string().datetime(),
});

export const SyncRequestSchema = z.object({
  commands: z.array(OutboxCommandSchema).max(200),
  sentAt: z.string().datetime().optional()
});

export const SyncOutcomeSchema = z.enum(['acked', 'rejected']);

export const SyncResultSchema = z.object({
  deviceId: z.string(),
  seq: z.number().int(),
  outcome: SyncOutcomeSchema,
  reason: z.string().optional(),
});

export type Position = z.infer<typeof PositionSchema>;
export type OutboxCommand = z.infer<typeof OutboxCommandSchema>;
export type SyncRequest = z.infer<typeof SyncRequestSchema>;
export type SyncResult = z.infer<typeof SyncResultSchema>;

export const SyncResponseSchema = z.object({
  results: z.array(SyncResultSchema),
  totalPoints: z.number().int(),
});
export type SyncResponse = z.infer<typeof SyncResponseSchema>;
