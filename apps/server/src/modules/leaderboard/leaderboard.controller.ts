import { Controller, Get, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../repository/database.module';

@Controller('leaderboard')
export class LeaderboardController {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  @Get()
  async get() {
    const r = await this.pool.query<{ name: string; points: number }>(
      `SELECT t.name, (COALESCE(SUM(s.points), 0)
   + COALESCE((SELECT SUM(d.points) FROM team_challenges_done d WHERE d.team_id = t.id), 0))::int AS points
       FROM teams t
       LEFT JOIN users u ON u.team_id = t.id
       LEFT JOIN score_events s ON s.user_id = u.id
       GROUP BY t.id, t.name
       ORDER BY points DESC, t.name`,
    );
    return { teams: r.rows };
  }
}
