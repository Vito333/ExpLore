import { describe, expect, it } from 'vitest';
import { checkTimestamp, FUTURE_TOLERANCE_MS } from './timestamp';

const NOW = Date.parse('2026-12-18T10:00:00Z');
const ANCHOR = NOW - 60 * 60_000; // un'ora fa

describe('checkTimestamp', () => {
  it('accetta un orario recente', () => {
    expect(checkTimestamp(NOW - 1_000, ANCHOR, NOW)).toBeNull();
  });

  it('accetta fino a 5 minuti nel futuro', () => {
    expect(checkTimestamp(NOW + FUTURE_TOLERANCE_MS, ANCHOR, NOW)).toBeNull();
  });

  it('rifiuta oltre 5 minuti nel futuro', () => {
    expect(checkTimestamp(NOW + FUTURE_TOLERANCE_MS + 1, ANCHOR, NOW)).toBe('timestamp-in-future');
  });

  it('accetta un orario uguale al minimo del dispositivo', () => {
    expect(checkTimestamp(ANCHOR, ANCHOR, NOW)).toBeNull();
  });

  it('rifiuta un orario precedente al minimo del dispositivo', () => {
    expect(checkTimestamp(ANCHOR - 1, ANCHOR, NOW)).toBe('timestamp-before-account');
  });

  it('rifiuta una data non valida', () => {
    expect(checkTimestamp(NaN, ANCHOR, NOW)).toBe('bad-timestamp');
  });
});
