import { Injectable } from '@nestjs/common';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const hashSecret = (s: string) => {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(s, salt, 64).toString('hex')}`;
};
export const verifySecret = (s: string, stored: string) => {
  const [salt, h] = stored.split(':');
  return timingSafeEqual(scryptSync(s, Buffer.from(salt, 'hex'), 64), Buffer.from(h, 'hex'));
};
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 32 simboli, senza I e O
export const newRecoveryCode = () =>
  [...randomBytes(16)].map((b) => ALPHABET[b % 32]).join('').match(/.{4}/g)!.join('-');
export const normalizeCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

@Injectable()
export class AuthService {
  private readonly secret = AuthService.loadSecret();

  // In produzione il segreto è obbligatorio e non può essere quello di sviluppo
  private static loadSecret(): string {
    const s = process.env.AUTH_SECRET;
    if (s && s !== 'dev-secret-change-me' && s.length >= 16) return s;
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET mancante o troppo debole: impostalo nel file .env (almeno 16 caratteri)');
    }
    console.warn('[auth] AUTH_SECRET non impostato: uso il valore di sviluppo (non usare in produzione)');
    return 'dev-secret-change-me';
  }

  private mac(userId: string): string {
    return createHmac('sha256', this.secret).update(userId).digest('base64url');
  }

  sign(userId: string): string {
    const iat = Date.now();
    return `${userId}.${iat}.${this.mac(`${userId}.${iat}`)}`;
  }
  verify(token: string): { userId: string; iat: number } | null {
    const [userId, iat, sig] = token.split('.');
    if (!userId || !iat || !sig) return null;
    const given = Buffer.from(sig);
    const expected = Buffer.from(this.mac(`${userId}.${iat}`));
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    return { userId, iat: Number(iat) };
  }
}
