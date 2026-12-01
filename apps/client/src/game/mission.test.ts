import { describe, it, expect } from 'vitest';
import { nextState } from './mission';

describe('nextState', () => {
  it('percorre il ciclo completo', () => {
    let s = nextState('locked', 'ENTER');
    s = nextState(s, 'START');
    s = nextState(s, 'COMPLETE');
    expect(nextState(s, 'VERIFIED')).toBe('verified');
  });
  it('ignora eventi fuori sequenza', () => {
    expect(nextState('locked', 'COMPLETE')).toBe('locked');
  });
});
