import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { DatabaseModule } from './modules/repository/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController],
})
export class AppModule {}
