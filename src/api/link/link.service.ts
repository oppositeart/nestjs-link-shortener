import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { CreateLinkDto } from './dto/create-link.dto.js';
import { customAlphabet } from 'nanoid';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '#prismaClient';

const generateShortCode = customAlphabet(
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  8,
);

const MAX_ATTEMPTS = 3;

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

    // Try MAX_ATTEMPTS times if the generated short code exists in DB
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      try {
        const link = await this.prismaService.link.create({
          data: {
            originalUrl,
            shortCode: generateShortCode(),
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
      } catch (error) {
        const isCollision =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002';

        if (!isCollision) throw error;
      }
    }

    throw new InternalServerErrorException(
      'Could not generate a unique short code',
    );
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

  async getLinksByUser(userId: string) {
    const links = await this.prismaService.link.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return links.map((link) => ({
      ...link,
      link: `${this.appUrl}/${link.shortCode}`,
    }));
  }

  async trackClick(
    linkId: string,
    ipAddress: string | null,
    userAgent: string | undefined,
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
