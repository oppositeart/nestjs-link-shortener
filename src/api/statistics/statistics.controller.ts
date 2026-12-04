import { Controller, Get, Param } from '@nestjs/common';
import { StatisticsService } from './statistics.service.js';
import { Authorization, CurrentUser } from '#common/decorators';

@Controller('statistics')
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Authorization()
  @Get(':id/browsers')
  async getBrowserStarts(
    @Param('id') linkId: string,
    @CurrentUser('id') userId: string,
  ) {
    return await this.statisticsService.getBrowserStats(linkId, userId);
  }

  @Authorization()
  @Get(':id/countries')
  async getCountryStarts(
    @Param('id') linkId: string,
    @CurrentUser('id') userId: string,
  ) {
    return await this.statisticsService.getCountryStats(linkId, userId);
  }
}
