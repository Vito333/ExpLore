import { describe, expect, it } from 'vitest';
import { computeBadges } from './badges';

const quizLength = (poi: string) => (poi === 'castello-svevo' ? 2 : poi === 'sconosciuto' ? null : 3);

describe('computeBadges', () => {
  it('senza punti non ci sono badge', () => {
    expect(computeBadges({ reasons: [], totalPois: 15, quizLength })).toEqual([]);
  });

  it('la prima visita dà "Primo passo"', () => {
    expect(computeBadges({ reasons: ['visit:castello-svevo'], totalPois: 15, quizLength })).toEqual(['first-step']);
  });

  it('cinque racconti letti danno "Curioso"', () => {
    const reasons = ['a', 'b', 'c', 'd', 'e'].map((p) => `story:${p}`);
    expect(computeBadges({ reasons, totalPois: 15, quizLength })).toContain('curious');
    expect(computeBadges({ reasons: reasons.slice(0, 4), totalPois: 15, quizLength })).not.toContain('curious');
  });

  it('tutte le domande di un luogo giuste danno "Esperto"', () => {
    const tutte = ['quiz:castello-svevo:q1', 'quiz:castello-svevo:q2'];
    expect(computeBadges({ reasons: tutte, totalPois: 15, quizLength })).toContain('expert');
    expect(computeBadges({ reasons: tutte.slice(0, 1), totalPois: 15, quizLength })).not.toContain('expert');
  });

  it('un luogo inesistente non dà "Esperto"', () => {
    expect(computeBadges({ reasons: ['quiz:sconosciuto:q1'], totalPois: 15, quizLength })).not.toContain('expert');
  });

  it('missioni: una, cinque e tutte', () => {
    const missioni = (n: number) => Array.from({ length: n }, (_, i) => `mission:m-${i}`);
    expect(computeBadges({ reasons: missioni(1), totalPois: 15, quizLength })).toEqual(['mission-complete']);
    expect(computeBadges({ reasons: missioni(5), totalPois: 15, quizLength })).toEqual(['mission-complete', 'explorer']);
    expect(computeBadges({ reasons: missioni(15), totalPois: 15, quizLength })).toEqual([
      'mission-complete',
      'explorer',
      'master-of-bari',
    ]);
  });
});
