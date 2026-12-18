import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { IdentityController } from './identity.controller';
import { HeritageContentModule } from '../heritage-content/heritage-content.module';

@Module({
  imports: [HeritageContentModule],
  controllers: [IdentityController],
  providers: [AuthService, AuthGuard],
  exports: [AuthService, AuthGuard],
})
export class IdentityTeamsModule {}
