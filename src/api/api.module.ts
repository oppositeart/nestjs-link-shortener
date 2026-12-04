import { Module } from '@nestjs/common';
import { RouterModule } from '@nestjs/core';
import { LinkModule } from './link/link.module.js';
import { AuthModule } from './auth/auth.module.js';
import { StatisticsModule } from './statistics/statistics.module.js';

const API_MODULES = [AuthModule, LinkModule, StatisticsModule];

@Module({
  imports: [
    ...API_MODULES,
    // Serve every API module under /api, so its routes can't collide with the
    // short-link redirect GET /:code, which stays at the root (AppController).
    RouterModule.register([{ path: 'api', children: API_MODULES }]),
  ],
})
export class ApiModule {}
