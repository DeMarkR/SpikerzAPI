import { Injectable, Logger } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';
import { RateLimitResult, UserID } from 'src/types';
import { getRateLimit, TTL } from 'src/lib/config';

export interface RateLimitExtraResult {
  count: number;
  ttl: number;
}

export interface RateLimitUser {
  userId: string;
  key: string;
}

@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);
  private client: RedisClientType;
  private readonly ttl: number;

  constructor() {
    this.ttl = TTL;
    this.client = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });
    this.client.connect().catch((err) => {
      this.logger.error('Redis connect error', err);
    });
  }

  // key naming
  private keyFor(userId: UserID) {
    return `rate:${userId}`;
  }

  /**
   * Atomically increments counter and returns RateLimitResult
   * limit: requests allowed in the window
   */
  async incrementAndGet(
    userId: UserID,
    limit = 100,
    ttl = this.ttl,
  ): Promise<RateLimitResult> {
    const key = this.keyFor(userId);

    // INCR is atomic. If the key is new, we want to set TTL.
    // We do INCR, then if returned value === 1 -> set EXPIRE.
    const count = await this.client.incr(key); // atomic
    if (count === 1) {
      // set expiry only when the key was newly created
      await this.client.expire(key, ttl);
    }

    // Get TTL to compute reset time
    const ttlRemaining = await this.client.ttl(key); // seconds remaining
    const resetAt = new Date(
      Date.now() + (ttlRemaining > 0 ? ttlRemaining * 1000 : ttl * 1000),
    );

    // track last request and history list (trim to recent 1000 entries)
    const nowIso = new Date().toISOString();
    await this.client.set(`rate:lastRequest:${userId}`, nowIso, {
      EX: ttl,
    });
    await this.client.lPush(`rate:history:${userId}`, nowIso);
    await this.client.lTrim(`rate:history:${userId}`, 0, 999);

    return {
      count,
      limit,
      remaining: Math.max(0, limit - count),
      resetAt,
    };
  }

  // admin helpers
  async reset(userId: UserID) {
    await this.client.del(this.keyFor(userId));
  }

  async adjust(userId: UserID, value: number) {
    // set the counter to specific value (use set)
    if (value <= 0) {
      await this.reset(userId);
      return;
    }
    await this.client.set(this.keyFor(userId), `${value}`, {
      EX: this.ttl,
    });
  }

  async addExtra(
    userId: UserID,
    extra: number,
  ): Promise<RateLimitExtraResult | undefined> {
    if (extra <= 0) return;
    const key = this.keyFor(userId);
    const count = await this.client.incrBy(key, extra);
    // ensure TTL exists
    const ttl = await this.client.ttl(key);
    if (ttl === -1) {
      await this.client.expire(key, this.ttl);
    }
    const ttlAfter = await this.client.ttl(key);
    return {
      count,
      ttl: ttlAfter,
    };
  }

  // suspension helpers
  async suspend(userId: UserID, seconds?: number) {
    const key = `rate:suspend:${userId}`;
    if (seconds && seconds > 0) {
      await this.client.set(key, '1', { EX: seconds });
    } else {
      await this.client.set(key, '1');
    }
  }

  async unsuspend(userId: UserID) {
    await this.client.del(`rate:suspend:${userId}`);
  }

  async isSuspended(userId: UserID): Promise<boolean> {
    const v = await this.client.get(`rate:suspend:${userId}`);
    return v === '1';
  }

  // read current values without incrementing
  async getCurrent(
    userId: UserID,
    limit = getRateLimit(),
    windowSec = this.ttl,
  ): Promise<RateLimitResult & { lastRequest?: string }> {
    console.log('limit', limit);
    console.log('envlimit', process.env.RATE_LIMIT);
    const key = this.keyFor(userId);
    const raw = await this.client.get(key);
    const count = raw ? parseInt(raw, 10) : 0;
    const ttl = await this.client.ttl(key);
    const resetAt = new Date(
      Date.now() + (ttl > 0 ? ttl * 1000 : windowSec * 1000),
    );
    const lastRequest =
      (await this.client.get(`rate:lastRequest:${userId}`)) || undefined;
    return {
      count,
      limit,
      remaining: Math.max(0, limit - count),
      resetAt,
      lastRequest,
    };
  }

  async getHistory(userId: UserID): Promise<string[]> {
    // returns ISO timestamps, newest first
    return this.client.lRange(`rate:history:${userId}`, 0, 999);
  }

  async getAllUsers(): Promise<RateLimitUser[]> {
    // scan keys of form rate:<userId> (exclude subkeys like lastRequest/history/suspend)
    const result: RateLimitUser[] = [];
    let cursor = '0';
    do {
      const reply = await this.client.scan(cursor, {
        MATCH: 'rate:*',
        COUNT: 100,
      });
      cursor = reply.cursor;
      for (const key of reply.keys) {
        if (!key.startsWith('rate:')) continue;
        const rest = key.slice(5);
        if (rest.includes(':')) continue; // exclude sub-keys
        result.push({ userId: rest, key });
      }
    } while (cursor !== '0');
    return result;
  }

  async getAnalytics(limit = getRateLimit()) {
    const users = await this.getAllUsers();
    let nearLimit = 0;
    const items: Array<{
      userId: string;
      count: number;
    }> = [];
    for (const u of users) {
      const raw = await this.client.get(u.key);
      const count = raw ? parseInt(raw, 10) : 0;
      const remaining = Math.max(0, limit - count);
      if (remaining <= limit * 0.2) nearLimit += 1;
      items.push({ userId: u.userId, count });
    }
    const totalUsers = users.length;
    const percentNear = totalUsers
      ? Math.round((nearLimit / totalUsers) * 100)
      : 0;
    items.sort((a, b) => b.count - a.count);
    return { totalUsers, percentNear, items };
  }
}
