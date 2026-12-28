import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import {
  RATE_LIMITER_PORT,
  RateLimiterPort,
} from '../../application/ports/rate-limiter.port';

export const RATE_LIMIT_KEY = 'rate_limit_options';

export interface RateLimitOptions {
  maxRequests: number;
  windowSeconds: number;
}

export const RateLimit = (maxRequests: number, windowSeconds: number) =>
  SetMetadata(RATE_LIMIT_KEY, { maxRequests, windowSeconds } satisfies RateLimitOptions);

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(RATE_LIMITER_PORT)
    private readonly rateLimiter: RateLimiterPort,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const clientIp = request.ip || request.socket?.remoteAddress || 'unknown';
    const routeKey = `${request.method}:${request.baseUrl}${request.route?.path ?? request.path}`;
    const decision = await this.rateLimiter.consume(
      `${routeKey}:${clientIp}`,
      options.maxRequests,
      options.windowSeconds,
    );

    if (!decision.allowed) {
      throw new HttpException(
        {
          error: 'TOO_MANY_REQUESTS',
          message: `Too many requests. Retry after ${decision.retryAfterSeconds} seconds.`,
          retryAfterSeconds: decision.retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
