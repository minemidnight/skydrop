import { z } from 'zod';

export const dropzoneAircraftSchema = z.object({
  type: z.string(),
  capacity: z.number().int().min(0).nullable().optional(),
  registration: z.string().nullable().optional(),
});

export type DropzoneAircraft = z.infer<typeof dropzoneAircraftSchema>;

export const dropzoneFacilitiesSchema = z
  .object({
    gearRental: z.boolean().optional(),
    indoorTunnel: z.boolean().optional(),
    onSiteRigging: z.boolean().optional(),
    camping: z.boolean().optional(),
    lodging: z.boolean().optional(),
    restaurant: z.boolean().optional(),
    gearStore: z.boolean().optional(),
  })
  .catchall(z.boolean());

export type DropzoneFacilities = z.infer<typeof dropzoneFacilitiesSchema>;

const seasonFlagsSchema = z.object({
  spring: z.boolean(),
  summer: z.boolean(),
  fall: z.boolean(),
  winter: z.boolean(),
});

export const dropzoneOpeningMonthsSchema = z.object({
  months: z.array(z.number().int().min(1).max(12)),
  seasons: seasonFlagsSchema,
});

export type DropzoneOpeningMonths = z.infer<typeof dropzoneOpeningMonthsSchema>;

export const dropzonePhotoSchema = z.object({
  url: z.string().url(),
  caption: z.string().nullable().optional(),
});

export type DropzonePhoto = z.infer<typeof dropzonePhotoSchema>;

export const dropzonePricingAmountSchema = z.object({
  amount: z.number().int(),
  currency: z.string(),
  formatted: z.string(),
});

export type DropzonePricingAmount = z.infer<typeof dropzonePricingAmountSchema>;

export const dropzonePricingSchema = z.object({
  currency: z.string(),
  tandem: dropzonePricingAmountSchema.nullable(),
  aff: dropzonePricingAmountSchema.nullable(),
  minimum: dropzonePricingAmountSchema.nullable(),
  maximum: dropzonePricingAmountSchema.nullable(),
});

export type DropzonePricing = z.infer<typeof dropzonePricingSchema>;

export const dropzoneReviewSchema = z.object({
  id: z.string(),
  rating: z.number().int().min(1).max(5),
  title: z.string().nullable(),
  content: z.string().nullable(),
  createdAt: z.string().datetime(),
  isAnonymous: z.boolean(),
  user: z
    .object({
      name: z.string().nullable(),
    })
    .nullable(),
});

export type DropzoneReview = z.infer<typeof dropzoneReviewSchema>;

export const dropzoneSchema = z.object({
  id: z.string(),
  name: z.string(),
  country: z.string(),
  region: z.string().nullable(),
  city: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
  currency: z.string(),
  priceTandem: z.number().int().nullable(),
  priceAff: z.number().int().nullable(),
  pricing: dropzonePricingSchema,
  website: z.string().url().nullable(),
  phone: z.string().nullable(),
  email: z.string().email().nullable(),
  description: z.string().nullable(),
  altitudeMeters: z.number().int().nullable(),
  aircraft: z.array(dropzoneAircraftSchema).nullable(),
  facilities: dropzoneFacilitiesSchema.nullable(),
  isYearRound: z.boolean(),
  indoorTunnel: z.boolean(),
  hasAff: z.boolean(),
  rating: z.number().nullable(),
  openingMonths: dropzoneOpeningMonthsSchema.nullable(),
  logoUrl: z.string().url().nullable(),
  photos: z.array(dropzonePhotoSchema).nullable(),
  hasAccommodation: z.boolean(),
  hasRestaurant: z.boolean(),
  hasEquipmentRental: z.boolean(),
  
  // Lead Gen & Monetization
  isClaimed: z.boolean(),
  claimedBy: z.string().nullable(),
  claimedAt: z.string().datetime().nullable(),
  verifiedPrice: z.boolean(),
  lastPriceUpdate: z.string().datetime().nullable(),
  outboundClicks: z.number().int(),
  isFeatured: z.boolean(),
  featuredUntil: z.string().datetime().nullable(),
  
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Dropzone = z.infer<typeof dropzoneSchema>;

export const dropzoneWithReviewsSchema = dropzoneSchema.extend({
  reviews: z.array(dropzoneReviewSchema),
});

export type DropzoneWithReviews = z.infer<typeof dropzoneWithReviewsSchema>;

export const dropzonePreviewSchema = dropzoneSchema.pick({
  id: true,
  name: true,
  description: true,
  country: true,
  region: true,
  city: true,
  hasAff: true,
  isYearRound: true,
  indoorTunnel: true,
  priceTandem: true,
  pricing: true,
});

export type DropzonePreview = z.infer<typeof dropzonePreviewSchema>;
