import { Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

@Injectable()
export class AuthService {
  private readonly secret = process.env.AUTH_SECRET ?? 'dev-secret-change-me';

  private mac(userId: string): string {
    return createHmac('sha256', this.secret).update(userId).digest('base64url');
  }

  sign(userId: string): string {
    return `${userId}.${this.mac(userId)}`;
  }

  verify(token: string): string | null {
    const i = token.indexOf('.');
    if (i < 0) return null;
    const userId = token.slice(0, i);
    const given = Buffer.from(token.slice(i + 1));
    const expected = Buffer.from(this.mac(userId));
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    return userId;
  }
}
