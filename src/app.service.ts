import { Injectable } from '@nestjs/common';
import { LinkService } from './api/link/link.service.js';

@Injectable()
export class AppService {
  constructor(private readonly linkService: LinkService) {}

  async getLinkByShortCode(code: string) {
    return await this.linkService.getLinkByShortCode(code);
  }

  async trackClick(
    linkId: string,
    ipAddress: string | null,
    userAgent: string | undefined,
  ) {
    await this.linkService.trackClick(linkId, ipAddress, userAgent);
  }
}
