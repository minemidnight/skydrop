import type { Meta, StoryObj } from '@storybook/react';
import { DropzoneDetail } from './DropzoneDetail';
import type { DropzoneWithReviews } from '@skydrop/types';

const meta: Meta<typeof DropzoneDetail> = {
  title: 'Components/DropzoneDetail',
  component: DropzoneDetail,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DropzoneDetail>;

const baseDropzone: DropzoneWithReviews = {
  id: 'uspa_12345',
  name: 'Skydive Los Angeles',
  country: 'US',
  region: 'California',
  city: 'Los Angeles',
  latitude: 34.0522,
  longitude: -118.2437,
  currency: 'USD',
  priceTandem: 299,
  priceAff: 3500,
  pricing: {
    currency: 'USD',
    tandem: { amount: 299, currency: 'USD', formatted: '$299.00' },
    aff: { amount: 3500, currency: 'USD', formatted: '$3,500.00' },
    minimum: { amount: 299, currency: 'USD', formatted: '$299.00' },
    maximum: { amount: 3500, currency: 'USD', formatted: '$3,500.00' },
  },
  website: 'https://skydivela.com',
  phone: '(555) 123-4567',
  email: 'info@skydivela.com',
  description: 'Experience the thrill of skydiving over beautiful Los Angeles! We offer tandem jumps, AFF training, and experienced jumper services.',
  altitudeMeters: 4200,
  aircraft: [
    { type: 'Cessna 182', capacity: 4 },
    { type: 'Twin Otter', capacity: 22 },
  ],
  facilities: {
    gearRental: true,
    onSiteRigging: true,
    restaurant: true,
    lodging: false,
  },
  isYearRound: true,
  indoorTunnel: false,
  hasAff: true,
  rating: 4.7,
  openingMonths: null,
  logoUrl: null,
  photos: null,
  hasAccommodation: false,
  hasRestaurant: true,
  hasEquipmentRental: true,
  isClaimed: false,
  claimedBy: null,
  claimedAt: null,
  verifiedPrice: false,
  lastPriceUpdate: null,
  outboundClicks: 0,
  isFeatured: false,
  featuredUntil: null,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-15T00:00:00Z',
  reviews: [
    {
      id: 'review_1',
      rating: 5,
      title: 'Amazing experience!',
      content: 'Best skydive of my life. The instructors were professional and made me feel safe the entire time.',
      createdAt: '2024-01-10T00:00:00Z',
      isAnonymous: false,
      user: { name: 'John Doe' },
    },
    {
      id: 'review_2',
      rating: 4,
      title: 'Great facility',
      content: 'Well-organized dropzone with friendly staff. Would definitely come back!',
      createdAt: '2024-01-12T00:00:00Z',
      isAnonymous: false,
      user: { name: 'Jane Smith' },
    },
  ],
};

export const Default: Story = {
  args: {
    dropzone: baseDropzone,
  },
};

export const UnclaimedListing: Story = {
  args: {
    dropzone: {
      ...baseDropzone,
      isClaimed: false,
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows the "Claim This Listing" banner for unclaimed dropzones',
      },
    },
  },
};

export const ClaimedListing: Story = {
  args: {
    dropzone: {
      ...baseDropzone,
      isClaimed: true,
      claimedBy: 'user_123',
      claimedAt: '2024-01-15T00:00:00Z',
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Claimed listing - no "Claim This Listing" banner shown',
      },
    },
  },
};

export const FeaturedListing: Story = {
  args: {
    dropzone: {
      ...baseDropzone,
      isFeatured: true,
      featuredUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Featured listing with premium placement (paid)',
      },
    },
  },
};

export const VerifiedPricing: Story = {
  args: {
    dropzone: {
      ...baseDropzone,
      verifiedPrice: true,
      lastPriceUpdate: '2024-01-15T00:00:00Z',
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Dropzone with manually verified pricing',
      },
    },
  },
};

export const HighTraffic: Story = {
  args: {
    dropzone: {
      ...baseDropzone,
      outboundClicks: 1247,
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Dropzone with high outbound click count (popular listing)',
      },
    },
  },
};

export const NoWebsite: Story = {
  args: {
    dropzone: {
      ...baseDropzone,
      website: null,
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Dropzone without a website - no "Book Now" button shown',
      },
    },
  },
};

export const NoReviews: Story = {
  args: {
    dropzone: {
      ...baseDropzone,
      reviews: [],
      rating: null,
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Dropzone with no reviews yet',
      },
    },
  },
};
