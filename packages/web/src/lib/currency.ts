import { prisma } from '@/server/db';

export function formatCurrency(
  amount: number | null | undefined,
  currency: string | null | undefined
): string {
  if (amount == null || currency == null) return '—';
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
    }).format(amount);
  } catch {
    return `$${amount}`;
  }
}

// Schema.org structured data utilities for dropzones
export interface DropzoneWithReviews {
  id: string;
  name: string;
  country: string;
  region: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  currency: string;
  priceTandem: number | null;
  priceAff: number | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  description: string | null;
  altitudeMeters: number | null;
  aircraft: unknown;
  facilities: unknown;
  isYearRound: boolean;
  indoorTunnel: boolean;
  hasAff: boolean;
  rating: number | null;
  openingMonths: unknown;
  reviews: Array<{
    id: string;
    rating: number;
    title: string | null;
    content: string | null;
    createdAt: Date;
    user: {
      email: string;
    } | null;
  }>;
}

export function generateDropzoneStructuredData(
  dropzone: DropzoneWithReviews
): object {
  const location = [dropzone.city, dropzone.region, dropzone.country]
    .filter(Boolean)
    .join(', ');

  // Calculate average rating
  const ratings = dropzone.reviews.map(r => r.rating);
  const avgRating =
    ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': ['SportsActivityLocation', 'Place', 'Organization'],
    '@id': `#dropzone-${dropzone.id}`,
    name: dropzone.name,
    description:
      dropzone.description ||
      `Professional skydiving facility located in ${location}. ${dropzone.hasAff ? 'AFF training available.' : ''} ${dropzone.indoorTunnel ? 'Indoor wind tunnel on-site.' : ''} ${dropzone.isYearRound ? 'Open year-round.' : 'Seasonal operation.'}`.trim(),

    // Location data
    address: {
      '@type': 'PostalAddress',
      addressCountry: dropzone.country,
      ...(dropzone.region && { addressRegion: dropzone.region }),
      ...(dropzone.city && { addressLocality: dropzone.city }),
    },

    geo: {
      '@type': 'GeoCoordinates',
      latitude: dropzone.latitude,
      longitude: dropzone.longitude,
      ...(dropzone.altitudeMeters && {
        elevation: `${dropzone.altitudeMeters} m`,
      }),
    },

    // Contact information
    ...(dropzone.website && { url: dropzone.website }),
    ...(dropzone.phone && { telephone: dropzone.phone }),
    ...(dropzone.email && { email: dropzone.email }),

    // Sports activity specific
    sport: {
      '@type': 'Sport',
      name: 'Skydiving',
    },

    // Services offered
    makesOffer: [
      {
        '@type': 'Offer',
        name: 'Tandem Skydiving',
        description:
          'Experience the thrill of skydiving with a certified instructor',
        ...(dropzone.priceTandem && {
          priceSpecification: {
            '@type': 'PriceSpecification',
            price: dropzone.priceTandem,
            priceCurrency: dropzone.currency,
          },
        }),
      },
      ...(dropzone.hasAff
        ? [
            {
              '@type': 'Offer',
              name: 'AFF Training',
              description:
                'Accelerated Freefall training program for solo skydiving certification',
              ...(dropzone.priceAff && {
                priceSpecification: {
                  '@type': 'PriceSpecification',
                  price: dropzone.priceAff,
                  priceCurrency: dropzone.currency,
                },
              }),
            },
          ]
        : []),
      ...(dropzone.indoorTunnel
        ? [
            {
              '@type': 'Offer',
              name: 'Indoor Wind Tunnel',
              description: 'Indoor skydiving experience and training',
            },
          ]
        : []),
    ],

    // Features and amenities
    amenityFeature: [
      ...(dropzone.hasAff
        ? [
            {
              '@type': 'LocationFeatureSpecification',
              name: 'AFF Training',
              value: true,
            },
          ]
        : []),
      ...(dropzone.indoorTunnel
        ? [
            {
              '@type': 'LocationFeatureSpecification',
              name: 'Indoor Wind Tunnel',
              value: true,
            },
          ]
        : []),
      ...(dropzone.isYearRound
        ? [
            {
              '@type': 'LocationFeatureSpecification',
              name: 'Year-round Operation',
              value: true,
            },
          ]
        : []),
    ],

    // Reviews and ratings
    ...(avgRating && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: Math.round(avgRating * 10) / 10, // Round to 1 decimal
        bestRating: 5,
        worstRating: 1,
        ratingCount: dropzone.reviews.length,
      },
    }),

    // Individual reviews (limited to most recent 5)
    ...(dropzone.reviews.length > 0 && {
      review: dropzone.reviews.slice(0, 5).map((review, index) => ({
        '@type': 'Review',
        '@id': `#review-${review.id}`,
        reviewRating: {
          '@type': 'Rating',
          ratingValue: review.rating,
          bestRating: 5,
          worstRating: 1,
        },
        ...(review.title && { name: review.title }),
        ...(review.content && { reviewBody: review.content }),
        datePublished: review.createdAt.toISOString().split('T')[0],
        author: {
          '@type': 'Person',
          name: review.user?.email
            ? review.user.email.split('@')[0] // Use email prefix as name
            : `Anonymous Reviewer ${index + 1}`,
        },
      })),
    }),

    // Organization details
    foundingLocation: {
      '@type': 'Place',
      name: location,
    },

    // Opening hours (if available)
    ...(dropzone.openingMonths &&
    Array.isArray(dropzone.openingMonths) &&
    dropzone.openingMonths.length > 0
      ? {
          openingHours: dropzone.isYearRound
            ? 'Mo-Su 08:00-18:00'
            : 'Seasonal - Contact for hours',
        }
      : {}),

    // Additional metadata
    keywords: [
      'skydiving',
      'tandem jump',
      'parachuting',
      dropzone.country.toLowerCase(),
      ...(dropzone.region ? [dropzone.region.toLowerCase()] : []),
      ...(dropzone.city ? [dropzone.city.toLowerCase()] : []),
      ...(dropzone.hasAff ? ['aff training', 'solo skydiving'] : []),
      ...(dropzone.indoorTunnel ? ['wind tunnel', 'indoor skydiving'] : []),
    ].join(', '),
  };

  return structuredData;
}

export interface CurrencyConversion {
  original: { amount: number; currency: string };
  converted: { amount: number; currency: string };
  rate: number;
}

// Common currency codes to support
export const SUPPORTED_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'JPY',
  'CHF',
  'SEK',
  'NOK',
  'DKK',
];

// Fetch exchange rates from a free API (using exchangerate-api.com as example)
export async function fetchExchangeRates(
  baseCurrency: string = 'USD'
): Promise<Record<string, number>> {
  try {
    // Using a free API - you might want to use ECB or another provider
    const response = await fetch(
      `https://api.exchangerate-api.com/v4/latest/${baseCurrency}`
    );
    if (!response.ok) throw new Error('Failed to fetch rates');

    const data = await response.json();
    return data.rates;
  } catch (error) {
    console.error('Failed to fetch exchange rates:', error);

    // Fallback rates (approximate, for demo purposes)
    return {
      USD: 1.0,
      EUR: 0.85,
      GBP: 0.73,
      CAD: 1.35,
      AUD: 1.45,
      JPY: 110,
      CHF: 0.92,
      SEK: 10.5,
      NOK: 10.8,
      DKK: 6.3,
    };
  }
}

// Update currency rates in database
export async function updateCurrencyRates(): Promise<void> {
  const rates = await fetchExchangeRates('USD');

  for (const [toCurrency, rate] of Object.entries(rates)) {
    if (toCurrency === 'USD') continue; // Skip USD to USD

    await prisma.currencyRate.upsert({
      where: {
        fromCode_toCode: {
          fromCode: toCurrency,
          toCode: 'USD',
        },
      },
      create: {
        fromCode: toCurrency,
        toCode: 'USD',
        rate: 1 / rate, // Reverse rate (e.g., EUR to USD)
        fetchedAt: new Date(),
      },
      update: {
        rate: 1 / rate,
        fetchedAt: new Date(),
      },
    });

    // Also store USD to other currencies
    await prisma.currencyRate.upsert({
      where: {
        fromCode_toCode: {
          fromCode: 'USD',
          toCode: toCurrency,
        },
      },
      create: {
        fromCode: 'USD',
        toCode: toCurrency,
        rate: rate,
        fetchedAt: new Date(),
      },
      update: {
        rate: rate,
        fetchedAt: new Date(),
      },
    });
  }
}

// Get conversion rate between two currencies
export async function getConversionRate(
  fromCurrency: string,
  toCurrency: string
): Promise<number | null> {
  if (fromCurrency === toCurrency) return 1.0;

  // Try direct conversion
  const directRate = await prisma.currencyRate.findFirst({
    where: {
      fromCode: fromCurrency,
      toCode: toCurrency,
    },
    orderBy: { fetchedAt: 'desc' },
  });

  if (directRate) return directRate.rate;

  // Try conversion via USD
  const toUsdRate = await prisma.currencyRate.findUnique({
    where: {
      fromCode_toCode: {
        fromCode: fromCurrency,
        toCode: 'USD',
      },
    },
  });

  const fromUsdRate = await prisma.currencyRate.findUnique({
    where: {
      fromCode_toCode: {
        fromCode: 'USD',
        toCode: toCurrency,
      },
    },
  });

  if (toUsdRate && fromUsdRate) {
    return toUsdRate.rate * fromUsdRate.rate;
  }

  return null;
}

// Convert price between currencies
export async function convertPrice(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): Promise<CurrencyConversion | null> {
  const rate = await getConversionRate(fromCurrency, toCurrency);

  if (!rate) return null;

  return {
    original: { amount, currency: fromCurrency },
    converted: { amount: Math.round(amount * rate), currency: toCurrency },
    rate,
  };
}

// Check if rates need updating (older than 24 hours)
export async function needsRateUpdate(): Promise<boolean> {
  const latestRate = await prisma.currencyRate.findFirst({
    orderBy: { fetchedAt: 'desc' },
  });

  if (!latestRate) return true;

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return latestRate.fetchedAt < dayAgo;
}

// Enhanced formatting with conversion display
export function formatCurrencyWithConversion(
  amount: number | null | undefined,
  originalCurrency: string | null | undefined,
  displayCurrency: string = 'USD',
  conversionRate?: number
): string {
  if (amount == null || originalCurrency == null) return '—';

  const original = formatCurrency(amount, originalCurrency);

  if (
    originalCurrency === displayCurrency ||
    !conversionRate ||
    displayCurrency === 'local'
  ) {
    return original;
  }

  const converted = Math.round(amount * conversionRate);
  const convertedFormatted = formatCurrency(converted, displayCurrency);

  return `${convertedFormatted} (${original})`;
}

// Get conversion rate for UI components
export function getDisplayRate(
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>
): number | null {
  if (fromCurrency === toCurrency) return 1;

  const directKey = `${fromCurrency}_${toCurrency}`;
  if (rates[directKey]) return rates[directKey];

  // Try via USD
  const toUsdKey = `${fromCurrency}_USD`;
  const fromUsdKey = `USD_${toCurrency}`;

  if (rates[toUsdKey] && rates[fromUsdKey]) {
    return rates[toUsdKey] * rates[fromUsdKey];
  }

  return null;
}

// Weather utilities (added to currency file for now, could be separate)
export interface WeatherInfo {
  month: number;
  temperature: number;
  windSpeed: number;
  jumpableDays: number;
  conditions: string;
}

export function getSeasonalityText(jumpableDaysPct: number[]): string {
  const avg =
    jumpableDaysPct.reduce((a, b) => a + b, 0) / jumpableDaysPct.length;
  const variation = Math.max(...jumpableDaysPct) - Math.min(...jumpableDaysPct);

  if (avg > 80) {
    return variation < 20
      ? 'Excellent year-round'
      : 'Great, some seasonal variation';
  } else if (avg > 60) {
    return variation < 30 ? 'Good year-round' : 'Moderate seasonal variation';
  } else {
    return 'Highly seasonal';
  }
}

export function getBestMonths(weatherData: WeatherInfo[]): string[] {
  return weatherData
    .filter(w => w.jumpableDays > 70)
    .map(w =>
      new Date(2000, w.month - 1).toLocaleDateString('en', { month: 'short' })
    );
}

// API Key Management (added to currency file for convenience)
import crypto from 'crypto';

const ENCRYPTION_KEY =
  process.env.API_KEY_ENCRYPTION_SECRET || 'fallback-key-dev-only-32-chars!!';
const ALGORITHM = 'aes-256-cbc';

function encryptApiKey(apiKey: string): string {
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(apiKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decryptApiKey(encryptedKey: string): string {
  try {
    const [ivHex, encrypted] = encryptedKey.split(':');
    if (!ivHex || !encrypted) return encryptedKey;

    const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return encryptedKey; // Return as-is if decryption fails (for dev/fallback)
  }
}

export async function getApiKey(name: string): Promise<string | null> {
  const apiKeyRecord = await prisma.apiKey.findUnique({
    where: { name, isActive: true },
  });

  if (!apiKeyRecord) return null;

  // Check daily limit
  if (
    apiKeyRecord.dailyLimit &&
    apiKeyRecord.usageCount >= apiKeyRecord.dailyLimit
  ) {
    const today = new Date();
    const lastUsed = apiKeyRecord.lastUsed;

    if (lastUsed && lastUsed.toDateString() === today.toDateString()) {
      return null; // Rate limited
    }

    // Reset counter for new day
    await prisma.apiKey.update({
      where: { id: apiKeyRecord.id },
      data: { usageCount: 0 },
    });
  }

  // Increment usage counter
  await prisma.apiKey.update({
    where: { id: apiKeyRecord.id },
    data: {
      usageCount: { increment: 1 },
      lastUsed: new Date(),
    },
  });

  return decryptApiKey(apiKeyRecord.keyValue);
}

export async function setApiKey(
  name: string,
  keyValue: string,
  provider: string,
  dailyLimit?: number
): Promise<void> {
  const encrypted = encryptApiKey(keyValue);

  await prisma.apiKey.upsert({
    where: { name },
    create: {
      name,
      keyValue: encrypted,
      provider,
      dailyLimit,
      isActive: true,
    },
    update: {
      keyValue: encrypted,
      provider,
      dailyLimit,
      isActive: true,
      usageCount: 0, // Reset usage on key update
    },
  });
}

// Enhanced fetch function with API key management
export async function secureApiFetch(
  name: string,
  url: string,
  options?: RequestInit
): Promise<Response> {
  const apiKey = await getApiKey(name);
  if (!apiKey) {
    throw new Error(`API key '${name}' not available or rate limited`);
  }

  // Add API key to headers or URL as needed
  const enhancedOptions = {
    ...options,
    headers: {
      ...options?.headers,
      'X-API-Key': apiKey,
      Authorization: `Bearer ${apiKey}`, // Common patterns
    },
  };

  return fetch(url, enhancedOptions);
}
