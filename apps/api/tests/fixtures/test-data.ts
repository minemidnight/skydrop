/**
 * Centralized test data fixtures for API tests
 * Ensures consistent test data across all test suites
 */

import { nanoid } from 'nanoid';

export const TEST_USERS = {
  regular: {
    id: () => nanoid(),
    email: () => `test-user-${Date.now()}-${nanoid(6)}@example.com`,
    role: 'USER' as const,
  },
  moderator: {
    id: () => nanoid(),
    email: () => `test-mod-${Date.now()}-${nanoid(6)}@example.com`,
    role: 'MODERATOR' as const,
  },
  admin: {
    id: () => nanoid(),
    email: () => `test-admin-${Date.now()}-${nanoid(6)}@example.com`,
    role: 'ADMIN' as const,
  },
  superAdmin: {
    id: () => nanoid(),
    email: () => `test-superadmin-${Date.now()}-${nanoid(6)}@example.com`,
    role: 'SUPER_ADMIN' as const,
  },
};

export const TEST_DROPZONES = {
  california: {
    name: 'California Skydiving Center',
    city: 'Tracy',
    region: 'California',
    country: 'United States',
    latitude: 37.7395,
    longitude: -121.4252,
    website: 'https://californiaskydiving.com',
    email: 'info@californiaskydiving.com',
    phone: '+1-209-555-0100',
    price: 150,
    priceAff: 300,
    currency: 'USD',
    hasAff: true,
    yearRound: true,
    description: 'Premier skydiving center in Northern California',
  },
  texas: {
    name: 'Texas Skydiving',
    city: 'Dallas',
    region: 'Texas',
    country: 'United States',
    latitude: 32.7767,
    longitude: -96.7970,
    website: 'https://texasskydiving.com',
    email: 'info@texasskydiving.com',
    phone: '+1-214-555-0200',
    price: 175,
    priceAff: 350,
    currency: 'USD',
    hasAff: true,
    yearRound: true,
    description: 'Best skydiving in Texas',
  },
  florida: {
    name: 'Florida Drop Zone',
    city: 'Miami',
    region: 'Florida',
    country: 'United States',
    latitude: 25.7617,
    longitude: -80.1918,
    website: 'https://floridadz.com',
    email: 'info@floridadz.com',
    phone: '+1-305-555-0300',
    price: 200,
    priceAff: 400,
    currency: 'USD',
    hasAff: true,
    yearRound: true,
    description: 'Year-round skydiving in beautiful Florida',
  },
};

export const TEST_REVIEWS = {
  positive: {
    rating: 5,
    title: 'Amazing Experience!',
    content: 'Had the best time of my life! The instructors were professional and the views were breathtaking.',
    approved: false,
  },
  moderate: {
    rating: 3,
    title: 'Good but could be better',
    content: 'Overall a good experience but the wait time was a bit long. Staff was friendly though.',
    approved: false,
  },
  negative: {
    rating: 2,
    title: 'Disappointed',
    content: 'The equipment seemed old and the staff wasn\'t very welcoming. Expected more for the price.',
    approved: false,
  },
};

export const TEST_WEATHER = {
  california: [
    { month: 1, avgTempF: 55, avgWindMph: 10, avgRainInches: 3.5 },
    { month: 2, avgTempF: 58, avgWindMph: 12, avgRainInches: 3.0 },
    { month: 3, avgTempF: 62, avgWindMph: 11, avgRainInches: 2.5 },
    { month: 4, avgTempF: 68, avgWindMph: 10, avgRainInches: 1.0 },
    { month: 5, avgTempF: 75, avgWindMph: 9, avgRainInches: 0.5 },
    { month: 6, avgTempF: 82, avgWindMph: 8, avgRainInches: 0.2 },
    { month: 7, avgTempF: 88, avgWindMph: 8, avgRainInches: 0.1 },
    { month: 8, avgTempF: 87, avgWindMph: 8, avgRainInches: 0.1 },
    { month: 9, avgTempF: 83, avgWindMph: 9, avgRainInches: 0.3 },
    { month: 10, avgTempF: 74, avgWindMph: 10, avgRainInches: 1.2 },
    { month: 11, avgTempF: 63, avgWindMph: 11, avgRainInches: 2.5 },
    { month: 12, avgTempF: 56, avgWindMph: 10, avgRainInches: 3.2 },
  ],
};

export const TEST_CURRENCY_RATES = {
  usdToEur: {
    fromCode: 'USD',
    toCode: 'EUR',
    rate: 0.92,
    timestamp: new Date('2025-01-01'),
  },
  usdToGbp: {
    fromCode: 'USD',
    toCode: 'GBP',
    rate: 0.79,
    timestamp: new Date('2025-01-01'),
  },
  usdToAud: {
    fromCode: 'USD',
    toCode: 'AUD',
    rate: 1.52,
    timestamp: new Date('2025-01-01'),
  },
};

export const TEST_SUBMISSIONS = {
  pending: {
    name: 'New Amazing DZ',
    city: 'Austin',
    region: 'Texas',
    country: 'United States',
    latitude: 30.2672,
    longitude: -97.7431,
    email: 'contact@newdz.com',
    phone: '+1-512-555-0400',
    status: 'PENDING' as const,
    submitterName: 'John Doe',
    submitterEmail: 'john@example.com',
  },
};
