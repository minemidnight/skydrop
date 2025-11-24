import type { Dropzone as DbDropzone, Prisma, Review as DbReview } from '@skydrop/db';
import type {
  Dropzone,
  DropzoneWithReviews,
  DropzoneAircraft,
  DropzoneFacilities,
  DropzoneOpeningMonths,
  DropzonePhoto,
  DropzonePricing,
  DropzonePricingAmount,
  DropzoneReview,
} from '@skydrop/types';

const SEASON_TO_MONTHS = {
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  fall: [9, 10, 11],
  winter: [12, 1, 2],
} as const satisfies Record<'spring' | 'summer' | 'fall' | 'winter', readonly number[]>;

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function createPricingAmount(
  amount: number | null | undefined,
  currency: string
): DropzonePricingAmount | null {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return null;
  }

  return {
    amount,
    currency,
    formatted: formatCurrency(amount, currency),
  };
}

function deriveSeasonality(months: number[]): DropzoneOpeningMonths['seasons'] {
  const distinctMonths = new Set(months);

  return {
    spring: SEASON_TO_MONTHS.spring.some(month => distinctMonths.has(month)),
    summer: SEASON_TO_MONTHS.summer.some(month => distinctMonths.has(month)),
    fall: SEASON_TO_MONTHS.fall.some(month => distinctMonths.has(month)),
    winter: SEASON_TO_MONTHS.winter.some(month => distinctMonths.has(month)),
  };
}

function normalizeMonthsFromInput(value: Prisma.JsonValue | null): number[] {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value
      .filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
      .map(item => Math.min(12, Math.max(1, Math.round(item))));
  }

  if (typeof value === 'object') {
    const possibleObject = value as Record<string, unknown>;

    if (Array.isArray(possibleObject.months)) {
      return normalizeMonthsFromInput(possibleObject.months as Prisma.JsonValue);
    }

    const monthCandidates = Object.values(possibleObject)
      .filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
      .map(item => Math.min(12, Math.max(1, Math.round(item))));

    if (monthCandidates.length > 0) {
      return monthCandidates;
    }
  }

  return [];
}

function coerceBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', 'yes', 'y', '1'].includes(normalized)) {
      return true;
    }
    if (['false', 'no', 'n', '0'].includes(normalized)) {
      return false;
    }
  }

  return null;
}

function normalizeAircraft(
  value: Prisma.JsonValue | null
): DropzoneAircraft[] | null {
  if (!value) {
    return null;
  }

  const sourceArray: unknown[] | null = Array.isArray(value)
    ? value
    : typeof value === 'object' && value !== null && Array.isArray((value as Record<string, unknown>).fleet)
      ? ((value as { fleet: unknown[] }).fleet ?? null)
      : null;

  if (!sourceArray) {
    return null;
  }

  const normalized: DropzoneAircraft[] = [];

  for (const item of sourceArray) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }

    const record = item as Record<string, unknown>;
    if (typeof record.type !== 'string' || record.type.trim() === '') {
      continue;
    }

    const capacity =
      typeof record.capacity === 'number' && Number.isFinite(record.capacity)
        ? Math.max(0, Math.round(record.capacity))
        : null;

    const registration =
      typeof record.registration === 'string' && record.registration.trim() !== ''
        ? record.registration
        : null;

    const aircraft: DropzoneAircraft = {
      type: record.type,
      capacity,
      registration,
    };

    normalized.push(aircraft);
  }

  return normalized.length > 0 ? normalized : null;
}

function normalizeFacilities(
  value: Prisma.JsonValue | null
): DropzoneFacilities | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const facilities: Record<string, boolean> = {};

  for (const [key, rawValue] of Object.entries(value)) {
    const coerced = coerceBoolean(rawValue);
    if (coerced !== null) {
      facilities[key] = coerced;
    }
  }

  return Object.keys(facilities).length > 0 ? facilities : null;
}

function normalizeOpeningMonths(
  value: Prisma.JsonValue | null
): DropzoneOpeningMonths | null {
  const months = normalizeMonthsFromInput(value);
  if (months.length === 0) {
    if (value && typeof value === 'object') {
      const possibleSeasons = value as Record<string, unknown>;
      const derivedMonths = Object.entries(SEASON_TO_MONTHS)
        .filter(([season]) => coerceBoolean(possibleSeasons[season]) ?? false)
        .flatMap(([, seasonMonths]) => seasonMonths);

      if (derivedMonths.length > 0) {
        const normalized = Array.from(new Set(derivedMonths)).sort((a, b) => a - b);
        return {
          months: normalized,
          seasons: deriveSeasonality(normalized),
        };
      }
    }

    return null;
  }

  const normalizedMonths = Array.from(new Set(months)).sort((a, b) => a - b);
  return {
    months: normalizedMonths,
    seasons: deriveSeasonality(normalizedMonths),
  };
}

function normalizePhotos(value: Prisma.JsonValue | null): DropzonePhoto[] | null {
  if (!value || !Array.isArray(value)) {
    return null;
  }

  const normalized: DropzonePhoto[] = [];

  for (const item of value) {
    if (typeof item === 'string' && item.trim() !== '') {
      normalized.push({ url: item, caption: null });
      continue;
    }

    if (typeof item === 'object' && item !== null) {
      const record = item as Record<string, unknown>;
      if (typeof record.url === 'string' && record.url.trim() !== '') {
        const caption =
          typeof record.caption === 'string' && record.caption.trim() !== ''
            ? record.caption
            : null;
        normalized.push({ url: record.url, caption });
      }
    }
  }

  return normalized.length > 0 ? normalized : null;
}

function buildPricing(
  currency: string,
  priceTandem: number | null,
  priceAff: number | null
): DropzonePricing {
  const tandem = createPricingAmount(priceTandem, currency);
  const aff = createPricingAmount(priceAff, currency);
  const amounts = [tandem, aff].filter(
    (value): value is DropzonePricingAmount => value !== null
  );

  const sorted = [...amounts].sort((a, b) => a.amount - b.amount);

  return {
    currency,
    tandem,
    aff,
    minimum: sorted[0] ?? null,
    maximum: sorted[sorted.length - 1] ?? sorted[0] ?? null,
  };
}

function normalizeReview(
  review: DbReview & { user: { name: string | null } | null }
): DropzoneReview {
  return {
    id: review.id,
    rating: review.rating,
    title: review.title,
    content: review.content,
    createdAt: review.createdAt.toISOString(),
    isAnonymous: review.isAnonymous,
    user: review.user ? { name: review.user.name } : null,
  };
}

export function normalizeDropzone(record: DbDropzone): Dropzone {
  return {
    id: record.id,
    name: record.name,
    country: record.country,
    region: record.region ?? null,
    city: record.city ?? null,
    latitude: record.latitude,
    longitude: record.longitude,
    currency: record.currency,
    priceTandem: record.priceTandem ?? null,
    priceAff: record.priceAff ?? null,
    pricing: buildPricing(record.currency, record.priceTandem ?? null, record.priceAff ?? null),
    website: record.website ?? null,
    phone: record.phone ?? null,
    email: record.email ?? null,
    description: record.description ?? null,
    altitudeMeters: record.altitudeMeters ?? null,
    aircraft: normalizeAircraft(record.aircraft),
    facilities: normalizeFacilities(record.facilities),
    isYearRound: record.isYearRound,
    indoorTunnel: record.indoorTunnel,
    hasAff: record.hasAff,
    rating: record.rating ?? null,
    openingMonths: normalizeOpeningMonths(record.openingMonths),
    logoUrl: record.logoUrl ?? null,
    photos: normalizePhotos(record.photos),
    hasAccommodation: record.hasAccommodation,
    hasRestaurant: record.hasRestaurant,
    hasEquipmentRental: record.hasEquipmentRental,
    
    // Lead Gen & Monetization
    isClaimed: record.isClaimed,
    claimedBy: record.claimedBy ?? null,
    claimedAt: record.claimedAt?.toISOString() ?? null,
    verifiedPrice: record.verifiedPrice,
    lastPriceUpdate: record.lastPriceUpdate?.toISOString() ?? null,
    outboundClicks: record.outboundClicks,
    isFeatured: record.isFeatured,
    featuredUntil: record.featuredUntil?.toISOString() ?? null,
    
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function normalizeDropzoneWithReviews(
  record: DbDropzone & { reviews: (DbReview & { user: { name: string | null } | null })[] }
): DropzoneWithReviews {
  return {
    ...normalizeDropzone(record),
    reviews: record.reviews.map(normalizeReview),
  };
}

export function normalizeDropzoneCollection(
  records: DbDropzone[]
): Dropzone[] {
  return records.map(normalizeDropzone);
}

export function normalizeReviews(
  reviews: (DbReview & { user: { name: string | null } | null })[]
): DropzoneReview[] {
  return reviews.map(normalizeReview);
}
