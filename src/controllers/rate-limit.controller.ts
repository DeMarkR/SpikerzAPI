import { Controller, Post, Body, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RateLimitService } from 'src/services/rate-limit.service';
import type { UserID } from 'src/types';
import {
  AdjustBodyDto,
  AddBodyDto,
  SuspendBodyDto,
} from 'src/dtos/rate-limit.dto';

@ApiTags('Admin - Rate Limit')
@Controller('admin/rate')
export class RateLimitAdminController {
  constructor(private readonly rlService: RateLimitService) {}

  @Post('reset/:userId')
  async reset(@Param('userId') userId: UserID) {
    await this.rlService.reset(userId);
    return { ok: true };
  }

  @Post('adjust/:userId')
  async adjust(@Param('userId') userId: UserID, @Body() body: AdjustBodyDto) {
    await this.rlService.adjust(userId, body.value);
    return { ok: true };
  }

  @Post('add/:userId')
  async add(@Param('userId') userId: UserID, @Body() body: AddBodyDto) {
    const r = await this.rlService.addExtra(userId, body.extra);
    return { ok: true, details: r };
  }

  @Post('suspend/:userId')
  async suspend(@Param('userId') userId: UserID, @Body() body: SuspendBodyDto) {
    await this.rlService.suspend(userId, body?.seconds);
    return { ok: true };
  }

  @Post('unsuspend/:userId')
  async unsuspend(@Param('userId') userId: UserID) {
    await this.rlService.unsuspend(userId);
    return { ok: true };
  }
}
