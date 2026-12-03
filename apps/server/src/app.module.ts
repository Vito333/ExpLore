import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { DatabaseModule } from './modules/repository/database.module';
import { IdentityTeamsModule } from './modules/identity-teams/identity.module';
import { SyncModule } from './modules/sync/sync.module';
import { HeritageContentModule } from './modules/heritage-content/heritage-content.module';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module';

@Module({
  imports: [DatabaseModule, IdentityTeamsModule, SyncModule, HeritageContentModule, LeaderboardModule],
  controllers: [HealthController],
})
export class AppModule {}
