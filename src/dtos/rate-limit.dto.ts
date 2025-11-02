import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const AdjustBodySchema = z.object({
  value: z.number().int().min(0),
});

export type AdjustBody = z.infer<typeof AdjustBodySchema>;

export class AdjustBodyDto extends createZodDto(AdjustBodySchema) {}

export const AddBodySchema = z.object({
  extra: z.number().int().positive(),
});

export type AddBody = z.infer<typeof AddBodySchema>;

export class AddBodyDto extends createZodDto(AddBodySchema) {}

export const SuspendBodySchema = z.object({
  seconds: z.number().int().positive().optional(),
});

export type SuspendBody = z.infer<typeof SuspendBodySchema>;

export class SuspendBodyDto extends createZodDto(SuspendBodySchema) {}
