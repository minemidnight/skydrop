import { z } from 'zod';

export const booleanFromString = z
  .union([z.boolean(), z.string()])
  .transform(val => {
    if (typeof val === 'boolean') return val;
    const v = val.toLowerCase();
    if (v === 'true') return true;
    if (v === 'false') return false;
    return undefined as unknown as boolean | undefined;
  })
  .optional();

export const dropzoneFilterSchema = z.object({
  q: z.string().trim().optional(),
  country: z.string().trim().optional(),
  maxPrice: z.coerce.number().int().positive().optional(),
  hasAff: booleanFromString,
  indoorTunnel: booleanFromString,
  isYearRound: booleanFromString,
  lat: z.coerce
    .number()
    .refine(v => isFinite(v), { message: 'lat' })
    .optional(),
  lon: z.coerce
    .number()
    .refine(v => isFinite(v), { message: 'lon' })
    .optional(),
  radiusKm: z.coerce.number().positive().max(20000).optional(),
});

export type DropzoneFilters = z.infer<typeof dropzoneFilterSchema>;

export const emailSchema = z.object({ email: z.string().email() });
export const reviewSchema = z.object({
  dropzoneId: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional(),
  content: z.string().trim().max(1000).optional(),
  isAnonymous: booleanFromString,
});

export type ReviewInput = z.infer<typeof reviewSchema>;

// Fields that operators can propose when submitting a new dropzone or updating an existing one
export const dropzoneUpsertPayloadSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    country: z.string().trim().min(1).optional(),
    region: z.string().trim().optional().nullable(),
    city: z.string().trim().optional().nullable(),
    latitude: z.coerce
      .number()
      .refine(v => isFinite(v), { message: 'latitude' })
      .optional(),
    longitude: z.coerce
      .number()
      .refine(v => isFinite(v), { message: 'longitude' })
      .optional(),
    currency: z.string().trim().optional(),
    priceTandem: z.coerce.number().int().positive().optional().nullable(),
    priceAff: z.coerce.number().int().positive().optional().nullable(),
    website: z.string().url().optional().nullable(),
    phone: z.string().trim().optional().nullable(),
    email: z.string().email().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    altitudeMeters: z.coerce.number().int().positive().optional().nullable(),
    aircraft: z.any().optional().nullable(),
    facilities: z.any().optional().nullable(),
    isYearRound: booleanFromString,
    indoorTunnel: booleanFromString,
    hasAff: booleanFromString,
    openingMonths: z.any().optional().nullable(),
  })
  .refine(obj => Object.keys(obj).length > 0, {
    message: 'At least one field is required',
  });

export const dropzoneSubmissionSchema = z
  .object({
    dropzoneId: z.string().trim().optional(),
    submitterName: z.string().trim().optional(),
    submitterEmail: z.string().email().optional(),
    message: z.string().trim().optional(),
    payload: dropzoneUpsertPayloadSchema,
  })
  .refine(
    data => {
      // If creating a brand-new dropzone (no dropzoneId), basic fields should be provided
      if (!data.dropzoneId) {
        const must =
          !!data.payload.name &&
          !!data.payload.country &&
          typeof data.payload.latitude === 'number' &&
          typeof data.payload.longitude === 'number';
        return must;
      }
      return true;
    },
    {
      message:
        'For new dropzones, name, country, latitude and longitude are required',
    }
  );

export type DropzoneUpsertPayload = z.infer<typeof dropzoneUpsertPayloadSchema>;
export type DropzoneSubmissionInput = z.infer<typeof dropzoneSubmissionSchema>;
