import { SubmissionStatus } from '@skydrop/db';

export const MAGIC_LINK_LOG_MESSAGE = 'Magic link generated for development' as const;
export const SMOKE_USER_EMAIL = 'smoke-user@skydrop.test' as const;

export interface DropzoneSeedData {
  name: string;
  country: string;
  region: string;
  city: string;
  latitude: number;
  longitude: number;
  currency: string;
  priceTandem: number;
  priceAff: number;
  website: string;
  phone: string;
  email: string;
  description: string;
  altitudeMeters: number;
  aircraft: { fleet: { type: string; capacity: number }[] };
  facilities: {
    gearRental: boolean;
    indoorTunnel: boolean;
    onSiteRigging: boolean;
  };
  isYearRound: boolean;
  indoorTunnel: boolean;
  hasAff: boolean;
  rating: number;
  openingMonths: {
    spring: boolean;
    summer: boolean;
    fall: boolean;
    winter: boolean;
  };
  photos: { url: string; caption: string }[];
  hasAccommodation: boolean;
  hasRestaurant: boolean;
  hasEquipmentRental: boolean;
}

export const DROPZONE_FIXTURES: readonly DropzoneSeedData[] = [
  {
    name: 'Aurora Skydiving Center',
    country: 'United States',
    region: 'California',
    city: 'Los Angeles',
    latitude: 34.0522,
    longitude: -118.2437,
    currency: 'USD',
    priceTandem: 299,
    priceAff: 189,
    website: 'https://aurora-skydive.example.com',
    phone: '+1-555-0100',
    email: 'contact@aurora-skydive.example.com',
    description: 'Experience California skies with panoramic views of the Pacific and mountains.',
    altitudeMeters: 4000,
    aircraft: {
      fleet: [
        { type: 'Twin Otter', capacity: 18 },
        { type: 'Caravan', capacity: 15 },
      ],
    },
    facilities: {
      gearRental: true,
      indoorTunnel: true,
      onSiteRigging: true,
    },
    isYearRound: true,
    indoorTunnel: true,
    hasAff: true,
    rating: 4.8,
    openingMonths: {
      spring: true,
      summer: true,
      fall: true,
      winter: true,
    },
    photos: [{ url: 'https://images.example.com/dropzone.jpg', caption: 'Landing area' }],
    hasAccommodation: true,
    hasRestaurant: true,
    hasEquipmentRental: true,
  },
  {
    name: 'Blue Horizon Skydiving',
    country: 'United States',
    region: 'Texas',
    city: 'Austin',
    latitude: 30.2672,
    longitude: -97.7431,
    currency: 'USD',
    priceTandem: 279,
    priceAff: 199,
    website: 'https://blue-horizon.example.com',
    phone: '+1-555-0101',
    email: 'hello@blue-horizon.example.com',
    description: 'Jump over the Texas Hill Country with experienced instructors and modern aircraft.',
    altitudeMeters: 3800,
    aircraft: {
      fleet: [
        { type: 'Twin Otter', capacity: 18 },
        { type: 'Caravan', capacity: 15 },
      ],
    },
    facilities: {
      gearRental: true,
      indoorTunnel: false,
      onSiteRigging: true,
    },
    isYearRound: true,
    indoorTunnel: false,
    hasAff: true,
    rating: 4.6,
    openingMonths: {
      spring: true,
      summer: true,
      fall: true,
      winter: false,
    },
    photos: [{ url: 'https://images.example.com/dropzone.jpg', caption: 'Landing area' }],
    hasAccommodation: false,
    hasRestaurant: true,
    hasEquipmentRental: true,
  },
] as const;

export const REVIEWER_FIXTURE = {
  email: 'reviewer@skydrop.test',
  name: 'Review Pilot',
} as const;

export const REVIEW_FIXTURE = {
  rating: 5,
  title: 'Incredible staff and views',
  content: 'The team was welcoming and professional. Views over the coast are unreal.',
  isApproved: true,
  createdAt: new Date('2024-05-20T10:00:00Z'),
} as const;

export interface SubmissionPayload {
  name: string;
  country: string;
  city?: string;
  description?: string;
  website?: string;
  submitterEmail: string;
}

export const EXISTING_SUBMISSION_FIXTURE: SubmissionPayload = {
  name: 'Existing Submission',
  country: 'Canada',
  submitterEmail: 'submitter@skydrop.test',
};

export const NEW_SUBMISSION_FIXTURE: SubmissionPayload = {
  name: 'Smoke Test Dropzone',
  country: 'Spain',
  city: 'Madrid',
  description: 'A scenic dropzone used for smoke tests.',
  website: 'https://smoke-test-dropzone.example.com',
  submitterEmail: 'submitter+e2e@skydrop.test',
};

export const SEEDED_DROPZONE_COUNT = DROPZONE_FIXTURES.length;
export const SEEDED_SUBMISSION_STATUS = SubmissionStatus.PENDING;
