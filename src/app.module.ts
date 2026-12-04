import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './infra/prisma/prisma.module.js';
import { ConfigModule } from '@nestjs/config';
import { ApiModule } from './api/api.module.js';
import { LinkService } from './api/link/link.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      cache: true,
    }),
    ApiModule,
    PrismaModule,
  ],
  controllers: [AppController],
  providers: [AppService, LinkService],
})
export class AppModule {}
