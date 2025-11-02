import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const UserStatsSchema = z.object({
  userId: z.string(),
  count: z.number().int().min(0),
  limit: z.number().int().min(0),
  remaining: z.number().int().min(0),
  resetAt: z.string().datetime(),
  lastRequest: z.string().datetime().nullable(),
});

export class UserStatsDto extends createZodDto(UserStatsSchema) {}

export const UserListResponseSchema = z.object({
  users: z.array(UserStatsSchema),
});

export class UserListResponseDto extends createZodDto(UserListResponseSchema) {}

export const UserHistoryQuerySchema = z.object({
  range: z.enum(['hour', 'day']).default('hour'),
});

export class UserHistoryQueryDto extends createZodDto(UserHistoryQuerySchema) {}

export const UserHistoryResponseSchema = z.object({
  userId: z.string(),
  range: z.enum(['hour', 'day']),
  timestamps: z.array(z.string().datetime()),
});

export class UserHistoryResponseDto extends createZodDto(
  UserHistoryResponseSchema,
) {}
