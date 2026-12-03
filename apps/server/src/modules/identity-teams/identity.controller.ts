import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Pool } from 'pg';
import { RegisterSchema } from '@explore/shared';
import { PG_POOL } from '../repository/database.module';
import { withTransaction } from '../repository/transaction';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';

@Controller()
export class IdentityController {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly auth: AuthService,
  ) {}

  @Post('auth/register')
  async register(@Body() body: unknown) {
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const { nickname, teamName } = parsed.data;

    const userId = await withTransaction(this.pool, async (db) => {
      const team = await db.query<{ id: string }>(
        `INSERT INTO teams (name) VALUES ($1)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [teamName],
      );
      const user = await db.query<{ id: string }>(
        `INSERT INTO users (nickname, team_id, consent_at)
         VALUES ($1, $2, now()) RETURNING id`,
        [nickname, team.rows[0].id],
      );
      return user.rows[0].id;
    });

    return { token: this.auth.sign(userId), userId };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  async me(@Req() req: { userId?: string }) {
    const id = req.userId as string;
    const user = await this.pool.query<{ nickname: string; team: string | null }>(
      `SELECT u.nickname, t.name AS team FROM users u
       LEFT JOIN teams t ON t.id = u.team_id WHERE u.id = $1`,
      [id],
    );
    const total = await this.pool.query<{ n: number }>(
      'SELECT COALESCE(SUM(points), 0)::int AS n FROM score_events WHERE user_id = $1',
      [id],
    );
    const visits = await this.pool.query<{ poi_id: string }>(
      'SELECT poi_id FROM visits WHERE user_id = $1',
      [id],
    );
    const pois = await this.pool.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM pois');
    const quiz = await this.pool.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM score_events WHERE user_id = $1 AND reason LIKE 'quiz:%'`,
      [id],
    );

    // Badge calcolati al momento (regole da allineare con docs/regole-gioco.md)
    const visited = visits.rows.length;
    const badges: string[] = [];
    if (visited >= 1) badges.push('first-visit');
    if (pois.rows[0].n > 0 && visited >= pois.rows[0].n) badges.push('all-places');
    if (quiz.rows[0].n >= 3) badges.push('quiz-ace');

    return {
      nickname: user.rows[0].nickname,
      team: user.rows[0].team,
      totalPoints: total.rows[0].n,
      visitedPoiIds: visits.rows.map((r) => r.poi_id),
      badges,
    };
  }

  @Delete('me')
  @UseGuards(AuthGuard)
  async remove(@Req() req: { userId?: string }) {
    const id = req.userId as string;
    await withTransaction(this.pool, async (db) => {
      await db.query('DELETE FROM score_events WHERE user_id = $1', [id]);
      await db.query('DELETE FROM visits WHERE user_id = $1', [id]);
      await db.query('DELETE FROM processed_ops WHERE user_id = $1', [id]);
      await db.query('DELETE FROM users WHERE id = $1', [id]);
    });
    return { deleted: true };
  }
}
