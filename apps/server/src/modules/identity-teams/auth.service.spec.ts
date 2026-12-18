import { describe, it, expect } from 'vitest';
import { hashSecret, verifySecret, normalizeCode, newRecoveryCode } from './auth.service';

describe('hashSecret e verifySecret', () => {
  it('genera un hash diverso dalla password in chiaro e con salt casuale', () => {
    const h1 = hashSecret('mia-password');
    const h2 = hashSecret('mia-password');
    expect(h1).not.toBe('mia-password');
    expect(h1).not.toBe(h2); // salt diversi -> hash diversi
  });

  it('verifica correttamente una password giusta e rifiuta una sbagliata', () => {
    const stored = hashSecret('mia-password');
    expect(verifySecret('mia-password', stored)).toBe(true);
    expect(verifySecret('password-sbagliata', stored)).toBe(false);
  });
});

describe('normalizeCode', () => {
  it('converte in maiuscolo e rimuove trattini, spazi e simboli', () => {
    expect(normalizeCode('ab12-cd34 ef56-gh78')).toBe('AB12CD34EF56GH78');
  });

  it('funziona con un codice generato da newRecoveryCode', () => {
    const code = newRecoveryCode();
    expect(normalizeCode(code)).toMatch(/^[A-Z0-9]{16}$/);
  });
});
