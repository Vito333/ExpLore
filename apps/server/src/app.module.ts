import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { DatabaseModule } from './modules/repository/database.module';
import { IdentityTeamsModule } from './modules/identity-teams/identity.module';

@Module({
  imports: [DatabaseModule, IdentityTeamsModule],
  controllers: [HealthController],
})
export class AppModule {}
