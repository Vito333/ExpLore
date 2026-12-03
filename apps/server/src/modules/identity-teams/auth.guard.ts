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
    }>();
    const header = req.headers['authorization'] ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const userId = this.auth.verify(token);
    if (!userId) throw new UnauthorizedException();
    // l'utente potrebbe aver cancellato i suoi dati
    const exists = await this.pool.query('SELECT 1 FROM users WHERE id = $1', [userId]);
    if (exists.rows.length === 0) throw new UnauthorizedException();
    req.userId = userId;
    return true;
  }
}
