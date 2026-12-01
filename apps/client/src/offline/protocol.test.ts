import { describe, it, expect } from 'vitest';
import { RegisterResponseSchema, SyncResponseSchema } from './protocol';

describe('SyncResponseSchema', () => {
  it('accetta una risposta valida', () => {
    const r = SyncResponseSchema.safeParse({
      results: [{ deviceId: 'd1', seq: 0, outcome: 'acked' }],
      totalPoints: 10,
    });
    expect(r.success).toBe(true);
  });

  it('accetta un esito rifiutato con motivo', () => {
    const r = SyncResponseSchema.safeParse({
      results: [{ deviceId: 'd1', seq: 1, outcome: 'rejected', reason: 'too-far' }],
      totalPoints: 0,
    });
    expect(r.success).toBe(true);
  });

  it('scarta una risposta senza totalPoints', () => {
    expect(SyncResponseSchema.safeParse({ results: [] }).success).toBe(false);
  });

  it('scarta un esito sconosciuto', () => {
    const r = SyncResponseSchema.safeParse({
      results: [{ deviceId: 'd1', seq: 0, outcome: 'boh' }],
      totalPoints: 0,
    });
    expect(r.success).toBe(false);
  });
});

describe('RegisterResponseSchema', () => {
  it('accetta token e userId', () => {
    expect(RegisterResponseSchema.safeParse({ token: 'a.b', userId: 'u1' }).success).toBe(true);
  });
  it('scarta un token vuoto', () => {
    expect(RegisterResponseSchema.safeParse({ token: '', userId: 'u1' }).success).toBe(false);
  });
});
