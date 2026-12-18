import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SyncRequestSchema } from '@explore/shared';
import { AuthGuard } from '../identity-teams/auth.guard';
import { SyncService } from './sync.service';

@Controller('sync')
@UseGuards(AuthGuard)
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post()
  @HttpCode(200)
  async post(@Body() body: unknown, @Req() req: { userId?: string; tokenIat?:number }) {
    const parsed = SyncRequestSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.sync.process(req.userId as string, parsed.data.commands, req.tokenIat, parsed.data.sentAt);
  }
}
