import { Inject, Injectable } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { z } from 'zod';
import {
  MAX_ACCURACY_TOLERANCE_M,
  MAX_SPEED_MPS,
  SCORE_RULES,
  type OutboxCommand,
  type SyncResult,
} from '@explore/shared';
import { PG_POOL } from '../repository/database.module';
import { withTransaction } from '../repository/transaction';
import { ContentService } from '../heritage-content/content.service';

class DuplicateOpError extends Error {}

const PoiPayload = z.object({ poiId: z.string().min(1) });
const QuizPayload = PoiPayload.extend({
  questionId: z.string().min(1),
  answerIndex: z.number().int().min(0),
});
const MissionPayload = PoiPayload.extend({ missionId: z.string().min(1) });

interface Verdict {
  outcome: 'acked' | 'rejected';
  reason?: string;
}
const ok = (reason?: string): Verdict => ({ outcome: 'acked', reason });
const no = (reason: string): Verdict => ({ outcome: 'rejected', reason });

// Riferimenti per controllare l'orario dei comandi, calcolati una volta per richiesta.
interface Timing {
  anchors: Map<string, number>; // per dispositivo: orario minimo accettato (ms)
  adjust: (iso: string) => number; // orario del comando corretto con lo scarto dell'orologio
}

interface ExistingRow {
  user_id: string | null;
  outcome: SyncResult['outcome'];
  reason: string | null;
}

@Injectable()
export class SyncService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly content: ContentService,
  ) {}

  async process(
    userId: string,
    commands: OutboxCommand[],
    tokenIat?: number,
    sentAt?: string,
  ) {
    // in ordine di dispositivo e numero: un comando può dipendere dai precedenti
    const ordered = [...commands].sort(
      (a, b) => a.deviceId.localeCompare(b.deviceId) || a.seq - b.seq,
    );

    // una volta sola, a inizio batch: i comandi possono venire da più dispositivi
    const anchors = new Map<string, number>();
    for (const d of new Set(commands.map((c) => c.deviceId))) {
      const r = await this.pool.query<{ t: Date | null }>(
        'SELECT MAX(received_at) AS t FROM processed_ops WHERE device_id = $1',
        [d],
      );
      anchors.set(d, Math.max(r.rows[0].t?.getTime() ?? 0, tokenIat ?? 0) - 5 * 60_000);
    }
    // scarto tra l'orologio del telefono e quello del server
    const skew = sentAt ? Date.now() - Date.parse(sentAt) : 0;
    const adjust = (iso: string) => Date.parse(iso) + (Math.abs(skew) > 60_000 ? skew : 0);
    const timing: Timing = { anchors, adjust };

    const results: SyncResult[] = [];
    for (const cmd of ordered) results.push(await this.processOne(userId, cmd, timing));

    const total = await this.pool.query<{ n: number }>(
      'SELECT COALESCE(SUM(points), 0)::int AS n FROM score_events WHERE user_id = $1',
      [userId],
    );
    return { results, totalPoints: total.rows[0].n };
  }

  private async findExisting(cmd: OutboxCommand): Promise<ExistingRow | null> {
    const r = await this.pool.query<ExistingRow>(
      'SELECT user_id, outcome, reason FROM processed_ops WHERE device_id = $1 AND seq = $2',
      [cmd.deviceId, cmd.seq],
    );
    return r.rows[0] ?? null;
  }

  private fromExisting(userId: string, cmd: OutboxCommand, row: ExistingRow): SyncResult {
    if (row.user_id !== userId) {
      return {
        deviceId: cmd.deviceId,
        seq: cmd.seq,
        outcome: 'rejected',
        reason: 'device-owned-by-other-user',
      };
    }
    return {
      deviceId: cmd.deviceId,
      seq: cmd.seq,
      outcome: row.outcome,
      reason: row.reason ?? undefined,
    };
  }

  private async processOne(
    userId: string,
    cmd: OutboxCommand,
    timing: Timing,
  ): Promise<SyncResult> {
    const existing = await this.findExisting(cmd);
    if (existing) return this.fromExisting(userId, cmd, existing);

    try {
      return await withTransaction(this.pool, async (db) => {
        const v = await this.apply(db, userId, cmd, timing);
        const ins = await db.query(
          `INSERT INTO processed_ops (device_id, seq, user_id, type, outcome, reason)
           VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
          [cmd.deviceId, cmd.seq, userId, cmd.type, v.outcome, v.reason ?? null],
        );
        if (ins.rowCount === 0) throw new DuplicateOpError();
        return { deviceId: cmd.deviceId, seq: cmd.seq, outcome: v.outcome, reason: v.reason };
      });
    } catch (err) {
      if (err instanceof DuplicateOpError) {
        const again = await this.findExisting(cmd);
        if (again) return this.fromExisting(userId, cmd, again);
      }
      throw err; // errore vero: il client riprova, e l'idempotenza protegge
    }
  }

  private async apply(
    db: PoolClient,
    userId: string,
    cmd: OutboxCommand,
    timing: Timing,
  ): Promise<Verdict> {
    // controllo sull'orario, per ogni tipo di comando
    const when = timing.adjust(cmd.createdAt);
    if (Number.isNaN(when)) return no('bad-timestamp');
    if (when > Date.now() + 5 * 60_000) return no('timestamp-in-future');
    if (when < timing.anchors.get(cmd.deviceId)!) return no('timestamp-before-account');

    switch (cmd.type) {
      case 'VisitPoi':
        return this.visit(db, userId, cmd, when);
      case 'StoryViewed':
        return this.story(db, userId, cmd);
      case 'QuizAnswered':
        return this.quiz(db, userId, cmd);
      case 'MissionCompleted':
        return this.mission(db, userId, cmd);
    }
  }

  private async award(db: PoolClient, userId: string, reason: string, points: number) {
    // l'indice unico (user_id, reason) rende l'assegnazione idempotente
    await db.query(
      `INSERT INTO score_events (user_id, reason, points) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, reason) DO NOTHING`,
      [userId, reason, points],
    );
  }

  private async hasVisit(db: PoolClient, userId: string, poiId: string) {
    const r = await db.query('SELECT 1 FROM visits WHERE user_id = $1 AND poi_id = $2', [
      userId,
      poiId,
    ]);
    return r.rows.length > 0;
  }

  private async visit(
    db: PoolClient,
    userId: string,
    cmd: OutboxCommand,
    when: number,
  ): Promise<Verdict> {
    const p = PoiPayload.safeParse(cmd.payload);
    if (!p.success) return no('bad-payload');
    if (!cmd.position) return no('position-required');
    const { poiId } = p.data;

    // 1) distanza dal luogo, calcolata da PostGIS
    const poi = await db.query<{ radius_m: number; dist: number }>(
      `SELECT radius_m,
              ST_Distance(location, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography) AS dist
       FROM pois WHERE id = $1`,
      [poiId, cmd.position.lng, cmd.position.lat],
    );
    if (poi.rows.length === 0) return no('unknown-poi');
    const { radius_m, dist } = poi.rows[0];
    const tolerance = Math.min(cmd.position.accuracy, MAX_ACCURACY_TOLERANCE_M);
    if (dist > radius_m + tolerance) return no('too-far');

    // 2) plausibilità: nessuna visita a un altro luogo a velocità impossibile
    const others = await db.query<{ visited_at: Date; dist: number }>(
      `SELECT v.visited_at, ST_Distance(p.location, t.location) AS dist
       FROM visits v
       JOIN pois p ON p.id = v.poi_id
       JOIN pois t ON t.id = $2
       WHERE v.user_id = $1 AND v.poi_id <> $2`,
      [userId, poiId],
    );
    for (const o of others.rows) {
      const seconds = Math.max(1, Math.abs(when - o.visited_at.getTime()) / 1000);
      if (o.dist / seconds > MAX_SPEED_MPS) return no('implausible-speed');
    }

    // 3) unione: la visita si registra una sola volta
    const ins = await db.query(
      `INSERT INTO visits (user_id, poi_id, visited_at) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [userId, poiId, new Date(when)],
    );
    if (ins.rowCount === 0) return ok('already-visited');
    await this.award(db, userId, `visit:${poiId}`, SCORE_RULES.visit);
    await this.checkTeamChallenges(db, userId);
    return ok();
  }

  private async story(db: PoolClient, userId: string, cmd: OutboxCommand): Promise<Verdict> {
    const p = PoiPayload.safeParse(cmd.payload);
    if (!p.success) return no('bad-payload');
    if (!(await this.hasVisit(db, userId, p.data.poiId))) return no('visit-required');
    await this.award(db, userId, `story:${p.data.poiId}`, SCORE_RULES.story);
    return ok();
  }

  private async quiz(db: PoolClient, userId: string, cmd: OutboxCommand): Promise<Verdict> {
    const p = QuizPayload.safeParse(cmd.payload);
    if (!p.success) return no('bad-payload');
    const { poiId, questionId, answerIndex } = p.data;
    if (!(await this.hasVisit(db, userId, poiId))) return no('visit-required');
    const q = this.content.getPoi(poiId)?.i18n.it.quiz.find((x) => x.id === questionId);
    if (!q) return no('unknown-question');

    // la risposta scelta si salva; una risposta giusta, una volta registrata, non si sovrascrive
    await db.query(
      `INSERT INTO quiz_answers (user_id, poi_id, question_id, answer_index)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, poi_id, question_id)
       DO UPDATE SET answer_index = EXCLUDED.answer_index, answered_at = now()
       WHERE quiz_answers.answer_index <> $5`,
      [userId, poiId, questionId, answerIndex, q.correctIndex],
    );

    if (answerIndex !== q.correctIndex) return ok('wrong-answer'); // nessun punto, azione valida
    await this.award(db, userId, `quiz:${poiId}:${questionId}`, SCORE_RULES.quizCorrect);
    return ok();
  }

  private async mission(db: PoolClient, userId: string, cmd: OutboxCommand): Promise<Verdict> {
    const p = MissionPayload.safeParse(cmd.payload);
    if (!p.success) return no('bad-payload');
    const { poiId, missionId } = p.data;
    if (!(await this.hasVisit(db, userId, poiId))) return no('visit-required');
    if (this.content.getPoi(poiId)?.mission.id !== missionId) return no('unknown-mission');
    await this.award(db, userId, `mission:${missionId}`, SCORE_RULES.mission);
    return ok();
  }

  private async checkTeamChallenges(db: PoolClient, userId: string) {
    const userRes = await db.query<{ team_id: string | null }>(
      `SELECT team_id FROM users WHERE id = $1`,
      [userId],
    );
    const teamId = userRes.rows[0]?.team_id;
    if (!teamId) return; // l'utente non ha una squadra

    await db.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [teamId]);

    const { rows } = await db.query<{ n: number }>(
      `SELECT count(DISTINCT v.poi_id)::int AS n
        FROM visits v
        JOIN users u ON u.id = v.user_id
        WHERE u.team_id = $1`,
      [teamId],
    );
    const visitedCount = rows[0].n;

    for (const challenge of this.content.getChallenges()) {
      if (visitedCount >= challenge.target) {
        await db.query(
          `INSERT INTO team_challenges_done (team_id, challenge_id, completed_by, points)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT DO NOTHING`,
          [teamId, challenge.id, userId, challenge.bonusPoints],
        );
      }
    }
  }
}