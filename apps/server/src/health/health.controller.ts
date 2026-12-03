import { Controller, Get, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { PROTOCOL_VERSION } from '@explore/shared';
import { PG_POOL } from '../modules/repository/database.module';

@Controller('health')
export class HealthController {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  @Get()
  check() {
    return { status: 'ok', protocol: PROTOCOL_VERSION };
  }

  @Get('db')
  async db() {
    const r = await this.pool.query<{ v: string }>('SELECT PostGIS_Version() AS v');
    return { status: 'ok', postgis: r.rows[0].v };
  }
}
