import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { LinkService } from './link.service.js';
import { Authorization, CurrentUser } from '#common/decorators';
import { CreateLinkDto } from './dto/create-link.dto.js';

@Controller('links')
export class LinkController {
  constructor(private readonly linkService: LinkService) {}

  @Authorization()
  @Post()
  async create(@Body() dto: CreateLinkDto, @CurrentUser('id') userId: string) {
    return await this.linkService.create(dto, userId);
  }

  @Authorization()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteLink(
    @Param('id') linkId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.linkService.delete(linkId, userId);
  }

  @Authorization()
  @Get()
  async getLinksByUser(@CurrentUser('id') userId: string) {
    return await this.linkService.getLinksByUser(userId);
  }
}
