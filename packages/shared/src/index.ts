import { z } from 'zod';

export const APP_NAME = 'PixelOps';

/** Response of GET /api/health. */
export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  db: z.boolean(),
  version: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

/** ISO date without time (YYYY-MM-DD). Used across the domain for working days. */
export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato AAAA-MM-DD');
export type IsoDate = z.infer<typeof IsoDateSchema>;
