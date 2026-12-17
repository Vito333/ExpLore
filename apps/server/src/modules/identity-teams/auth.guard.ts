import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../repository/database.module';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    @Inject(PG_POOL) private readonly pool: Pool,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      userId?: string;
      tokenIat?: number;
    }>();
    const header = req.headers['authorization'] ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const t = this.auth.verify(token);
    if (!t) throw new UnauthorizedException();
    // l'utente potrebbe aver cancellato i suoi dati
    const exists = await this.pool.query('SELECT 1 FROM users WHERE id = $1', [t.userId]);
    if (exists.rows.length === 0) throw new UnauthorizedException();
    req.userId = t.userId;
    req.tokenIat = t.iat;
    return true;
  }
}
