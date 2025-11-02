import { Controller, Get, Query } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { RateLimitService } from 'src/services/rate-limit.service';
import {
  AnalyticsSummaryResponseDto,
  AnalyticsTopResponseDto,
} from 'src/dtos/analytics.dto';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly rlService: RateLimitService) {}

  @Get('summary')
  @ApiResponse({ type: AnalyticsSummaryResponseDto })
  async summary() {
    const a = await this.rlService.getAnalytics();
    return {
      totalUsers: a.totalUsers,
      percentNearLimit: a.percentNear,
    };
  }

  @Get('top')
  @ApiResponse({ type: AnalyticsTopResponseDto })
  async top(@Query('limit') limit = '10') {
    const a = await this.rlService.getAnalytics();
    const n = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    return { users: a.items.slice(0, n) };
  }
}
