import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Res,
} from '@nestjs/common';
import { AppService } from './app.service.js';
import type { Response } from 'express';
import { ClientIp, CurrentUser, UserAgent } from '#common/decorators';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get(':code')
  async getLinkByShortCode(
    @Param('code') code: string,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ip: string | null,
    @UserAgent() userAgent: string,
  ) {
    const link = await this.appService.getLinkByShortCode(code);

    await this.appService.trackClick(link.id, ip, userAgent);

    res.redirect(link.originalUrl);
  }
}
