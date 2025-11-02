import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const AnalyticsSummaryResponseSchema = z.object({
  totalUsers: z.number().int().min(0),
  percentNearLimit: z.number().min(0).max(100),
});

export class AnalyticsSummaryResponseDto extends createZodDto(
  AnalyticsSummaryResponseSchema,
) {}

export const TopUserItemSchema = z.object({
  userId: z.string(),
  count: z.number().int().min(0),
});

export const AnalyticsTopResponseSchema = z.object({
  users: z.array(TopUserItemSchema),
});

export class AnalyticsTopResponseDto extends createZodDto(
  AnalyticsTopResponseSchema,
) {}
