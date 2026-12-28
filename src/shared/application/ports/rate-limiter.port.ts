export const RATE_LIMITER_PORT = Symbol('RATE_LIMITER_PORT');

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
}

export interface RateLimiterPort {
  consume(key: string, maxRequests: number, windowSeconds: number): Promise<RateLimitDecision>;
}
