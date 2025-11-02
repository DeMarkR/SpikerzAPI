import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { RateLimitService } from 'src/services/rate-limit.service';
import type { UserID } from 'src/types';
import {
  UserHistoryQueryDto,
  UserHistoryResponseDto,
  UserListResponseDto,
  UserStatsDto,
} from 'src/dtos/users.dto';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly rlService: RateLimitService) {}

  @Get()
  @ApiResponse({
    type: UserListResponseDto,
  })
  async list() {
    const found = await this.rlService.getAllUsers();
    const users = await Promise.all(
      found.map(async (u) => {
        const s = await this.rlService.getCurrent(u.userId);
        return {
          userId: u.userId,
          count: s.count,
          limit: s.limit,
          remaining: s.remaining,
          resetAt: s.resetAt.toISOString(),
          lastRequest: s.lastRequest ?? null,
        };
      }),
    );
    return { users };
  }

  @Get(':userId/stats')
  @ApiResponse({ type: UserStatsDto })
  async stats(@Param('userId') userId: UserID) {
    const s = await this.rlService.getCurrent(userId);
    return {
      userId,
      count: s.count,
      limit: s.limit,
      remaining: s.remaining,
      resetAt: s.resetAt.toISOString(),
      lastRequest: s.lastRequest ?? null,
    };
  }

  @Get(':userId/history')
  @ApiResponse({ type: UserHistoryResponseDto })
  async history(
    @Param('userId') userId: UserID,
    @Query() query: UserHistoryQueryDto,
  ) {
    const { range } = query;
    const list = await this.rlService.getHistory(userId);
    const now = Date.now();
    const ms = range === 'day' ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
    const cutoff = now - ms;
    const filtered = list.filter((iso) => new Date(iso).getTime() >= cutoff);
    return { userId, range, timestamps: filtered };
  }
}
