import { Global, Module } from '@nestjs/common';
import { Pool } from 'pg';

export const PG_POOL = 'PG_POOL';

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: () =>
        new Pool({
          connectionString:
            process.env.DATABASE_URL ??
            'postgres://explore:change_me@localhost:5432/explore',
        }),
    },
  ],
  exports: [PG_POOL],
})
export class DatabaseModule {}
