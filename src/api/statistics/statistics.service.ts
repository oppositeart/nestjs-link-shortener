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

  /**
   * Helper to get clicks object by link id. Also checks if the link relates to the current user
   * @param linkId
   * @param userId
   * @returns Array of clicks objects
   */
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

  /**
   * Helper to parse user agent from string
   * @param userAgent
   * @returns Object containing browser name
   */
  private getBrowserByUserAgent(userAgent: string) {
    this.parser.setUA(userAgent);

    const result = this.parser.getResult();

    return {
      browser: result.browser.name ?? '',
    };
  }

  /**
   * Helper to find country name by user IP
   * @param ip
   * @returns Object containing country name
   */
  private getCountryByIp(ip: string) {
    const geo = lookup(ip);

    return { country: geo?.name };
  }

  async getBrowserStats(linkId: string, userId: string) {
    const clicks = await this.getClicksByLinkId(linkId, userId);

    // Combines object with list of browsers and count of visits by each of it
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

    // Combines object with list of countries and count of visits by each of it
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
