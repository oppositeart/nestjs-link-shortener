import { Module } from '@nestjs/common';
import { LinkModule } from './link/link.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [AuthModule, LinkModule],
})
export class ApiModule {}
