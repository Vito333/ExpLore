import { describe, it, expect } from 'vitest';
import { nextState } from './mission';

describe('nextState', () => {
  it('esegue tutte le transizioni fino a verified', () => {
    expect(nextState('locked', 'ENTER')).toBe('available');
    expect(nextState('available', 'START')).toBe('inProgress');
    expect(nextState('inProgress', 'COMPLETE')).toBe('completed');
    expect(nextState('completed', 'VERIFIED')).toBe('verified');
  });

  it('esegue la transizione da completed a rejected', () => {
    expect(nextState('completed', 'REJECTED')).toBe('rejected');
  });

  it('lascia invariato lo stato su evento non previsto o fuori sequenza', () => {
    expect(nextState('locked', 'COMPLETE')).toBe('locked');
    expect(nextState('locked', 'VERIFIED')).toBe('locked');
    expect(nextState('available', 'COMPLETE')).toBe('available');
    expect(nextState('inProgress', 'ENTER')).toBe('inProgress');
    expect(nextState('completed', 'START')).toBe('completed');
    expect(nextState('verified', 'ENTER')).toBe('verified');
    expect(nextState('rejected', 'START')).toBe('rejected');
  });
});
