import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { UAParser } from 'ua-parser-js';
import { lookup } from 'geoip-country';

@Injectable()
export class StatisticsService {
  private readonly parser: UAParser;

  constructor(private readonly prismaService: PrismaService) {
    this.parser = new UAParser();
  }

  private async getClicksByLinkId(linkId: string, userId: string) {
    const links = await this.prismaService.link.findUnique({
      where: {
        id: linkId,
        userId,
      },
      select: {
        clicks: true,
      },
    });

    if (!links) {
      throw new NotFoundException('Link not found');
    }

    return links.clicks;
  }

  private getBrowserByUserAgent(userAgent: string) {
    this.parser.setUA(userAgent);

    const result = this.parser.getResult();

    return {
      browser: result.browser.name ?? '',
    };
  }

  private getCountryByIp(ip: string) {
    const geo = lookup(ip);

    return { country: geo?.name };
  }

  async getBrowserStats(linkId: string, userId: string) {
    const clicks = await this.getClicksByLinkId(linkId, userId);

    const stats = clicks.reduce((acc: { [key: string]: any }, click) => {
      const browser = click.userAgent
        ? this.getBrowserByUserAgent(click.userAgent)?.browser || 'N/A'
        : 'N/A';

      acc[browser] = acc[browser] ? ++acc[browser] : 1;

      return acc;
    }, {});

    return stats;
  }

  async getCountryStats(linkId: string, userId: string) {
    const clicks = await this.getClicksByLinkId(linkId, userId);

    const stats = clicks.reduce((acc: { [key: string]: any }, click) => {
      const country: string = click.ipAddress
        ? this.getCountryByIp(click.ipAddress)?.country || 'N/A'
        : 'N/A';

      acc[country] = acc[country] ? ++acc[country] : 1;

      return acc;
    }, {});

    return stats;
  }
}
