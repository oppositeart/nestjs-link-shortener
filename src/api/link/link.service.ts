import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { CreateLinkDto } from './dto/create-link.dto.js';
import { customAlphabet } from 'nanoid';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LinkService {
  private readonly appUrl;

  constructor(
    private readonly prismaService: PrismaService,
    configService: ConfigService,
  ) {
    this.appUrl = configService.getOrThrow<string>('APP_URL');
  }

  async create(dto: CreateLinkDto, userId: string) {
    const { originalUrl } = dto;

    const shortCode = customAlphabet(
      '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
      8,
    )();

    const link = await this.prismaService.link.create({
      data: {
        originalUrl,
        shortCode,
        user: {
          connect: {
            id: userId,
          },
        },
      },
    });

    const shortUrl = `${this.appUrl}/${link.shortCode}`;

    return {
      link: shortUrl,
    };
  }

  async getLinkByShortCode(shortCode: string) {
    const link = await this.prismaService.link.findUnique({
      where: {
        shortCode,
      },
    });

    if (!link) {
      throw new NotFoundException('Link not found');
    }

    return link;
  }

  async trackClick(
    linkId: string,
    ipAddress: string | null,
    userAgent: string,
  ) {
    await this.prismaService.click.create({
      data: {
        ipAddress,
        userAgent,
        link: {
          connect: {
            id: linkId,
          },
        },
      },
    });
  }

  async delete(linkId: string, userId: string) {
    const { count } = await this.prismaService.link.deleteMany({
      where: {
        id: linkId,
        userId,
      },
    });

    if (count === 0) {
      throw new NotFoundException('Link not found');
    }
  }
}
