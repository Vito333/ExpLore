import { Module } from '@nestjs/common';
import { HeritageContentModule } from '../heritage-content/heritage-content.module';
import { IdentityTeamsModule } from '../identity-teams/identity.module';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';

@Module({
  imports: [IdentityTeamsModule, HeritageContentModule],
  controllers: [SyncController],
  providers: [SyncService],
})
export class SyncModule {}
