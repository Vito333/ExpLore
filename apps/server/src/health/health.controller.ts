import { Controller, Get } from '@nestjs/common';
import { PROTOCOL_VERSION } from '@explore/shared';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok', protocol: PROTOCOL_VERSION };
  }
}
