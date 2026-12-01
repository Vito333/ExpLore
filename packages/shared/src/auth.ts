import { z } from 'zod';

export const RegisterSchema = z.object({
  nickname: z.string().trim().min(2).max(30),
  teamName: z.string().trim().min(2).max(30),
  consent: z.literal(true), // senza consenso esplicito non si registra nessuno
});

export const RegisterResponseSchema = z.object({
  token: z.string().min(1),
  userId: z.string().min(1),
});

export type RegisterRequest = z.infer<typeof RegisterSchema>;
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;
