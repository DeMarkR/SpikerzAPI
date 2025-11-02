import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import type { Response as ExpressResponse } from 'express';
import { RateLimitService } from 'src/services/rate-limit.service';
import { RateLimitGateway } from 'src/gateways/rate-limit.gateway';
import { getRateLimit, TTL } from 'src/lib/config';
import { extractUserId } from 'src/lib/utils';
import type { AuthenticatedRequest } from 'src/types';

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RateLimitInterceptor.name);

  constructor(
    private readonly rlService: RateLimitService,
    private readonly gateway: RateLimitGateway,
  ) {}

  async intercept<T>(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Promise<Observable<T>> {
    const http = context.switchToHttp();
    const req = http.getRequest<AuthenticatedRequest>();
    const res = http.getResponse<ExpressResponse>();

    // IMPORTANT: identify user by ID — in real apps from JWT or session
    // For assignment, we'll look for req.headers['x-user-id'] or req.user?.id
    const headerUserId = req.headers['x-user-id'];
    const userId = extractUserId(headerUserId, req.user);
    if (!userId) {
      // If user ID not present — either reject or treat as a generic user.
      // We'll allow through but do not rate limit (or could assign anonymous id).
      return next.handle();
    }

    // handle Redis connection errors gracefully
    try {
      const limit = getRateLimit();
      const ttl = TTL;

      // bypass limiter if suspended
      const suspended = await this.rlService.isSuspended(userId);
      if (suspended) {
        const current = await this.rlService.getCurrent(userId, limit, ttl);
        // still broadcast activity (without increment)
        this.gateway.broadcastUpdate({
          userId,
          count: current.count,
          limit: current.limit,
          remaining: current.remaining,
          resetAt: current.resetAt.toISOString(),
          lastRequest: new Date().toISOString(),
        });
        return next.handle();
      }

      const result = await this.rlService.incrementAndGet(userId, limit, ttl);

      // set x-count header (how many left)
      res.setHeader('x-count', result.remaining.toString());
      res.setHeader('x-rate-limit-reset', result.resetAt.toISOString());

      // broadcast realtime update
      this.gateway.broadcastUpdate({
        userId,
        count: result.count,
        limit: result.limit,
        remaining: result.remaining,
        resetAt: result.resetAt.toISOString(),
        lastRequest: new Date().toISOString(),
      });

      if (result.count > result.limit) {
        // If exceeded, emit event and throw 429
        this.gateway.broadcastLimitExceeded({ userId });
        throw new HttpException(
          {
            status: HttpStatus.TOO_MANY_REQUESTS,
            message: `Rate limit exceeded. Try again at ${result.resetAt.toISOString()}`,
            resetAt: result.resetAt.toISOString(),
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      return next.handle();
    } catch (err: unknown) {
      // Re-throw HttpExceptions so Nest responds with the correct status (e.g., 429)
      if (err instanceof HttpException) {
        throw err;
      }
      // If Redis error – fail open but log
      const errorMessage = err instanceof Error ? err.message : String(err);
      this.logger.warn('RateLimiter error', errorMessage);
      // optionally set header to indicate limiter offline
      res.setHeader('x-rate-limit-status', 'disabled');
      return next.handle();
    }
  }
}
