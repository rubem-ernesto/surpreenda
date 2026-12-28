import { Inject, Injectable } from '@nestjs/common';
import { CLOCK_PORT, ClockPort } from '../application/ports/clock.port';
import {
  RateLimitDecision,
  RateLimiterPort,
} from '../application/ports/rate-limiter.port';

interface Bucket {
  count: number;
  resetAtMs: number;
}

@Injectable()
export class InMemoryRateLimiterAdapter implements RateLimiterPort {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async consume(
    key: string,
    maxRequests: number,
    windowSeconds: number,
  ): Promise<RateLimitDecision> {
    const nowMs = this.clock.now().getTime();
    const windowMs = windowSeconds * 1000;
    const existing = this.buckets.get(key);

    if (!existing || existing.resetAtMs <= nowMs) {
      this.buckets.set(key, { count: 1, resetAtMs: nowMs + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (existing.count >= maxRequests) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000)),
      };
    }

    existing.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }
}
