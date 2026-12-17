import { z } from 'zod';

export const RegisterSchema = z.object({
  nickname: z.string().trim().min(2).max(30),
  password: z.string().min(8).max(100).optional(),
  teamName: z.string().trim().min(2).max(30),
  consent: z.literal(true),
});
export const LoginSchema = z.object({
  nickname: z.string().trim().min(2).max(30),
  password: z.string().min(1).max(100),
});
export const RecoverSchema = z.object({
  nickname: z.string().trim().min(2).max(30),
  recoveryCode: z.string().min(8).max(40),
  newPassword: z.string().min(8).max(100),
});
export const RegisterResponseSchema = z.object({
  token: z.string().min(1),
  userId: z.string().min(1),
  recoveryCode: z.string().optional(),
});

export const AuthResponseSchema = RegisterResponseSchema;

export type RegisterRequest = z.infer<typeof RegisterSchema>;
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;
