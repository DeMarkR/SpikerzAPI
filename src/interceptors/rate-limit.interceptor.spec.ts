import { ExecutionContext, CallHandler, HttpException } from '@nestjs/common';
import { of } from 'rxjs';
import { RateLimitInterceptor } from './rate-limit.interceptor';
import { RateLimitService } from 'src/services/rate-limit.service';
import { RateLimitGateway } from 'src/gateways/rate-limit.gateway';

describe('RateLimitInterceptor', () => {
  let interceptor: RateLimitInterceptor;
  let rlService: jest.Mocked<RateLimitService>;
  let gateway: jest.Mocked<RateLimitGateway>;

  beforeEach(() => {
    rlService = {
      isSuspended: jest.fn(),
      incrementAndGet: jest.fn(),
      getCurrent: jest.fn(),
    } as unknown as jest.Mocked<RateLimitService>;

    gateway = {
      broadcastUpdate: jest.fn(),
      broadcastLimitExceeded: jest.fn(),
    } as unknown as jest.Mocked<RateLimitGateway>;

    interceptor = new RateLimitInterceptor(rlService, gateway);
  });

  const createContext = (headers: Record<string, string> = {}) => {
    const req = { headers };
    const res = { setHeader: jest.fn() };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
    } as unknown as ExecutionContext;
    const next: CallHandler = { handle: jest.fn(() => of('ok')) };
    return { ctx, req, res, next };
  };

  it('sets headers correctly under limit', async () => {
    const { ctx, next, res } = createContext({ 'x-user-id': 'u1' });

    rlService.isSuspended.mockResolvedValue(false);
    rlService.incrementAndGet.mockResolvedValue({
      count: 1,
      limit: 100,
      remaining: 99,
      resetAt: new Date(),
    });

    await interceptor.intercept(ctx, next);

    expect(rlService.incrementAndGet).toHaveBeenCalledWith('u1', 100, 3600);
    expect(res.setHeader).toHaveBeenCalledWith('x-count', '99');
    expect(gateway.broadcastUpdate).toHaveBeenCalled();
    expect(next.handle).toHaveBeenCalled();
  });

  it('throws 429 when limit exceeded', async () => {
    const { ctx, next } = createContext({ 'x-user-id': 'u2' });

    rlService.isSuspended.mockResolvedValue(false);
    rlService.incrementAndGet.mockResolvedValue({
      count: 101,
      limit: 100,
      remaining: 0,
      resetAt: new Date(),
    });

    await expect(interceptor.intercept(ctx, next)).rejects.toThrow(
      HttpException,
    );
    expect(gateway.broadcastLimitExceeded).toHaveBeenCalledWith({
      userId: 'u2',
    });
  });

  it('should skip if no user id', async () => {
    const { ctx, next } = createContext();

    await interceptor.intercept(ctx, next);

    expect(rlService.incrementAndGet).not.toHaveBeenCalled();
    expect(next.handle).toHaveBeenCalled();
  });

  it('should fail open when RateLimitService throws', async () => {
    const { ctx, next, res } = createContext({ 'x-user-id': 'u3' });

    rlService.isSuspended.mockResolvedValue(false);
    rlService.incrementAndGet.mockRejectedValue(new Error('Redis down'));

    await interceptor.intercept(ctx, next);

    // When the RateLimitService throws, we set the rate limit status to disabled
    expect(res.setHeader).toHaveBeenCalledWith(
      'x-rate-limit-status',
      'disabled',
    );
    expect(next.handle).toHaveBeenCalled();
  });

  it('should skip increment when user suspended', async () => {
    const { ctx, next } = createContext({ 'x-user-id': 'u4' });

    rlService.isSuspended.mockResolvedValue(true);
    rlService.getCurrent.mockResolvedValue({
      count: 50,
      limit: 100,
      remaining: 50,
      resetAt: new Date(),
    });

    await interceptor.intercept(ctx, next);

    expect(rlService.incrementAndGet).not.toHaveBeenCalled();
    // Make sure the remaining count is 50, it didnt increment
    expect(gateway.broadcastUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u4', remaining: 50 }),
    );
  });
});
