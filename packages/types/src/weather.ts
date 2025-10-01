import { z } from 'zod';

export const seasonSchema = z.enum(['spring', 'summer', 'fall', 'winter']);
export type Season = z.infer<typeof seasonSchema>;

export const weatherMonthlySchema = z.object({
  month: z.number().int().min(1).max(12),
  season: seasonSchema,
  avgTempCelsius: z.number(),
  avgWindSpeedKmh: z.number(),
  rainyDaysPct: z.number().min(0).max(100),
  jumpableDaysPct: z.number().min(0).max(100),
  cloudCoverPct: z.number().min(0).max(100).nullable(),
  lastUpdated: z.string().datetime(),
});

export type WeatherMonthly = z.infer<typeof weatherMonthlySchema>;

export const weatherSeasonSummarySchema = z.object({
  season: seasonSchema,
  averageJumpableDaysPct: z.number().min(0).max(100).nullable(),
  bestMonth: z.number().int().min(1).max(12).nullable(),
  bestJumpableDaysPct: z.number().min(0).max(100).nullable(),
});

export type WeatherSeasonSummary = z.infer<typeof weatherSeasonSummarySchema>;

export const weatherSummaryResponseSchema = z.object({
  dropzone: z.object({
    id: z.string(),
    name: z.string(),
    country: z.string().nullable(),
    region: z.string().nullable(),
    city: z.string().nullable(),
  }),
  seasonal: z.array(weatherMonthlySchema),
  seasons: z.array(weatherSeasonSummarySchema),
  lastUpdated: z.string().datetime().nullable(),
});

export type WeatherSummaryResponse = z.infer<typeof weatherSummaryResponseSchema>;
