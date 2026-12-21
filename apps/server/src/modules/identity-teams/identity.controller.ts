import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Inject,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Pool } from 'pg';
import { LoginSchema, RecoverSchema, RegisterSchema } from '@explore/shared';
import { PG_POOL } from '../repository/database.module';
import { withTransaction } from '../repository/transaction';
import {
  AuthService,
  hashSecret,
  newRecoveryCode,
  normalizeCode,
  verifySecret,
} from './auth.service';
import { AuthGuard } from './auth.guard';
import { ContentService } from '../heritage-content/content.service';
import { computeBadges } from './badges';


const MAX_FAILED_ATTEMPTS = 5; // al quinto errore l'account si blocca
const LOCK_MINUTES = 15;
const INVALID_CREDENTIALS = 'Credenziali non valide';

// Hash "finto": serve a fare comunque un confronto quando il nickname non esiste,
// così il tempo di risposta è lo stesso e non rivela se il nickname c'è.
const DUMMY_HASH = hashSecret('password-finta-per-pareggiare-i-tempi');

interface AuthRow {
  id: string;
  password_hash: string | null;
  recovery_hash: string | null;
  locked_until: Date | null;
}

const isUniqueViolation = (err: unknown): boolean =>
  typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505';

@Controller()
export class IdentityController {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly auth: AuthService,
    private readonly content: ContentService,
  ) {}

  private async findForAuth(nickname: string): Promise<AuthRow | undefined> {
    const r = await this.pool.query<AuthRow>(
      `SELECT id, password_hash, recovery_hash, locked_until
       FROM users WHERE lower(nickname) = lower($1)`,
      [nickname],
    );
    return r.rows[0];
  }

  private assertNotLocked(user: AuthRow | undefined): void {
    if (user?.locked_until && user.locked_until.getTime() > Date.now()) {
      throw new HttpException('Troppi tentativi, riprova più tardi', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  // Conta l'errore; al quinto imposta il blocco e riparte da zero.
  private async registerFailure(userId: string): Promise<void> {
    await this.pool.query(
      `UPDATE users SET
         failed_attempts = CASE WHEN failed_attempts + 1 >= $2::int
                                THEN 0 ELSE failed_attempts + 1 END,
         locked_until    = CASE WHEN failed_attempts + 1 >= $2::int
                                THEN now() + make_interval(mins => $3::int)
                                ELSE locked_until END
       WHERE id = $1`,
      [userId, MAX_FAILED_ATTEMPTS, LOCK_MINUTES],
    );
  }

  @Post('auth/register')
  async register(@Body() body: unknown) {
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const { nickname, password, teamName } = parsed.data;

    const recoveryCode = newRecoveryCode();
    const passwordHash = hashSecret(password);
    const recoveryHash = hashSecret(normalizeCode(recoveryCode));

    let userId: string;
    try {
      userId = await withTransaction(this.pool, async (db) => {
        const team = await db.query<{ id: string }>(
          `INSERT INTO teams (name) VALUES ($1)
           ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [teamName],
        );
        const user = await db.query<{ id: string }>(
          `INSERT INTO users (nickname, team_id, consent_at, password_hash, recovery_hash)
           VALUES ($1, $2, now(), $3, $4) RETURNING id`,
          [nickname, team.rows[0].id, passwordHash, recoveryHash],
        );
        return user.rows[0].id;
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('Nickname già in uso');
      throw err;
    }

    return { token: this.auth.sign(userId), userId, recoveryCode };
  }

  @Post('auth/login')
  async login(@Body() body: unknown) {
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const { nickname, password } = parsed.data;

    const user = await this.findForAuth(nickname);
    this.assertNotLocked(user);

    // Il confronto si fa sempre, anche se l'utente non esiste (hash finto).
    const ok = verifySecret(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !user.password_hash || !ok) {
      if (user) await this.registerFailure(user.id);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    await this.pool.query(
      'UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = $1',
      [user.id],
    );
    return { token: this.auth.sign(user.id), userId: user.id };
  }

  @Post('auth/recover')
  async recover(@Body() body: unknown) {
    const parsed = RecoverSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const { nickname, recoveryCode, newPassword } = parsed.data;

    const user = await this.findForAuth(nickname);
    this.assertNotLocked(user);

    const ok = verifySecret(normalizeCode(recoveryCode), user?.recovery_hash ?? DUMMY_HASH);
    if (!user || !user.recovery_hash || !ok) {
      if (user) await this.registerFailure(user.id);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const newCode = newRecoveryCode();
    await this.pool.query(
      `UPDATE users SET password_hash = $2, recovery_hash = $3,
                        failed_attempts = 0, locked_until = NULL
       WHERE id = $1`,
      [user.id, hashSecret(newPassword), hashSecret(normalizeCode(newCode))],
    );
    return { token: this.auth.sign(user.id), userId: user.id, recoveryCode: newCode };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  async me(@Req() req: { userId?: string }) {
    const id = req.userId as string;
    const user = await this.pool.query<{ nickname: string; team: string | null; team_id: string | null }>(
      `SELECT u.nickname, t.name AS team, u.team_id FROM users u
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
    const reason = await this.pool.query<{ reason: string }>(
      'SELECT reason FROM score_events WHERE user_id = $1',
      [id],
    );
    const badges = computeBadges({
      reasons: reason.rows.map((r) => r.reason),
      totalPois: pois.rows[0].n,
      quizLength: (poiId) => this.content.getPoi(poiId)?.i18n.it.quiz.length ?? null,
    });

    // Avanzamento per luogo, ricostruito da score_events e dai contenuti.
    // Ogni racconto, quiz o missione richiede una visita: ogni luogo con avanzamento ha una riga in visits.
    const events = await this.pool.query<{ reason: string }>(
      `SELECT reason FROM score_events
       WHERE user_id = $1
         AND (reason LIKE 'story:%' OR reason LIKE 'quiz:%' OR reason LIKE 'mission:%')`,
      [id],
    );
    const reasons = new Set(events.rows.map((r) => r.reason));
    const chosen = await this.pool.query<{
      poi_id: string;
      question_id: string;
      answer_index: number;
    }>('SELECT poi_id, question_id, answer_index FROM quiz_answers WHERE user_id = $1', [id]);
    const progress = visits.rows.map(({ poi_id: poiId }) => {
      const poi = this.content.getPoi(poiId);
      const answers: Record<string, number> = {};
      // Dati vecchi, senza riga in quiz_answers: una domanda con punti è stata risolta giusta.
      for (const q of poi?.i18n.it.quiz ?? []) {
        if (reasons.has(`quiz:${poiId}:${q.id}`)) answers[q.id] = q.correctIndex;
      }
      // Le risposte salvate in quiz_answers hanno la precedenza.
      for (const a of chosen.rows) {
        if (a.poi_id === poiId) answers[a.question_id] = a.answer_index;
      }
      return {
        poiId,
        visited: true,
        storyViewed: reasons.has(`story:${poiId}`),
        answers,
        missionDone: poi ? reasons.has(`mission:${poi.mission.id}`) : false,
      };
    });

    const teamId = user.rows[0]?.team_id;
    let teamChallenges: { id: string; visited: number; target: number; done: boolean }[] = [];

    if (teamId) {
      const [teamVisited, doneRows] = await Promise.all([
        this.pool.query<{ n: number }>(
          `SELECT count(DISTINCT v.poi_id)::int AS n
           FROM visits v
           JOIN users u ON u.id = v.user_id
           WHERE u.team_id = $1`,
          [teamId],
        ),
        this.pool.query<{ challenge_id: string }>(
          `SELECT challenge_id FROM team_challenges_done WHERE team_id = $1`,
          [teamId],
        ),
      ]);

      const teamVisitedCount = teamVisited.rows[0]?.n ?? 0;
      const doneSet = new Set(doneRows.rows.map((r) => r.challenge_id));

      teamChallenges = this.content.getChallenges().map((c) => ({
        id: c.id,
        visited: teamVisitedCount,
        target: c.target,
        done: doneSet.has(c.id),
      }));
    }

    return {
      nickname: user.rows[0].nickname,
      team: user.rows[0].team,
      totalPoints: total.rows[0].n,
      visitedPoiIds: visits.rows.map((r) => r.poi_id),
      badges,
      progress,
      teamChallenges
    };
  }

  @Delete('me')
  @UseGuards(AuthGuard)
  async remove(@Req() req: { userId?: string }) {
    const id = req.userId as string;
    await withTransaction(this.pool, async (db) => {
      const t = await db.query<{ team_id: string | null }>('SELECT team_id FROM users WHERE id = $1', [id]);
      await db.query('DELETE FROM score_events WHERE user_id = $1', [id]);
      await db.query('DELETE FROM visits WHERE user_id = $1', [id]);
      await db.query('DELETE FROM processed_ops WHERE user_id = $1', [id]);
      await db.query('DELETE FROM users WHERE id = $1', [id]);
      const teamId = t.rows[0]?.team_id;
      if (teamId) {
        await db.query(
          'DELETE FROM teams WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM users WHERE team_id = $1)',
          [teamId],
        );
      }
    });
    return { deleted: true };
  }
}