import { headersFirstValue } from '#common/utils';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

function normalizeIp(ip: string): string {
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

export const UserAgent = createParamDecorator(
  (_: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest() as Request;

    return request.headers['user-agent'];
  },
);

export const ClientIp = createParamDecorator(
  (_: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest() as Request;

    const rawIp =
      headersFirstValue(request.headers['cf-connecting-ip']) ||
      headersFirstValue(request.headers['x-forwarded-for'])
        ?.split(',')[0]
        ?.trim() ||
      request.ip ||
      request.socket.remoteAddress;

    return rawIp ? normalizeIp(rawIp) : null;
  },
);
