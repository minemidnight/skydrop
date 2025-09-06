import { z } from 'zod';

/**
 * Common pagination validation schema
 */
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(1000).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

/**
 * Common search/filter validation schema
 */
export const searchSchema = z.object({
  q: z.string().optional(), // Changed from 'search' to 'q' for consistency
});

/**
 * Common ID parameter validation
 */
export const idParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});

/**
 * Common boolean filter schema
 */
export const booleanFilterSchema = z.object({
  hasAff: z.coerce.boolean().optional(),
  isYearRound: z.coerce.boolean().optional(),
  indoorTunnel: z.coerce.boolean().optional(),
});

/**
 * Price range filter schema
 */
export const priceFilterSchema = z.object({
  maxPrice: z.coerce.number().int().positive().optional(),
});

/**
 * Location filter schema
 */
export const locationFilterSchema = z.object({
  country: z.string().optional(),
  region: z.string().optional(),
});

/**
 * Combined dropzone query schema (replaces the inline one in dropzones.ts)
 */
export const dropzoneQuerySchema = paginationSchema
  .extend(searchSchema.shape)
  .extend(booleanFilterSchema.shape)
  .extend(priceFilterSchema.shape)
  .extend(locationFilterSchema.shape);

/**
 * User role enum validation
 */
export const userRoleSchema = z.enum(['USER', 'ADMIN', 'MODERATOR']);

/**
 * Email validation schema
 */
export const emailSchema = z.email('Invalid email format');

/**
 * Password validation schema
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/\d/, 'Password must contain at least one number');

/**
 * Rating validation schema
 */
export const ratingSchema = z
  .number()
  .min(1, 'Rating must be at least 1')
  .max(5, 'Rating must be at most 5');

/**
 * Generic validation helper with error handling
 */
export function validateWithSchema<T>(
  schema: z.ZodType<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: z.ZodError } {
  const result = schema.safeParse(data);
  return result.success
    ? { success: true, data: result.data }
    : { success: false, error: result.error };
}
