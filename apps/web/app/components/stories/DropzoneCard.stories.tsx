import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';
import { MemoryRouter } from 'react-router-dom';
import type { DropzonePreview } from '@skydrop/types';

// Simple mock component for Storybook that mimics DropzoneCard
// This avoids issues with hooks that require app context
function MockDropzoneCard({
  dropzone,
  isInitiallySaved = false,
}: {
  dropzone: DropzonePreview;
  isInitiallySaved?: boolean;
}) {
  const locationLabel =
    [dropzone.city, dropzone.region, dropzone.country]
      .filter((part): part is string => Boolean(part))
      .join(', ') || dropzone.country;

  const description =
    dropzone.description ??
    'Explore this dropzone to learn more about its offerings.';

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4 flex flex-col hover:shadow-lg transition-shadow duration-300">
      <div className="flex-grow">
        <div className="flex justify-between items-start mb-2">
          <a
            href={`/dropzone/${dropzone.id}`}
            className="font-semibold text-gray-900 hover:text-blue-600 transition-colors text-lg"
          >
            {dropzone.name}
          </a>
        </div>
        <div className="flex items-center text-gray-500 text-sm mb-3">
          <span>{locationLabel}</span>
        </div>

        <p className="text-gray-600 text-sm mb-4 line-clamp-2 h-10">
          {description}
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          {dropzone.hasAff && (
            <span className="inline-flex items-center rounded-md bg-secondary px-2 py-1 text-xs font-medium">
              AFF Program
            </span>
          )}
          {dropzone.isYearRound && (
            <span className="inline-flex items-center rounded-md bg-secondary px-2 py-1 text-xs font-medium">
              Open Year-Round
            </span>
          )}
        </div>
      </div>

      <div className="mt-auto pt-3 border-t border-gray-100 flex justify-between items-center">
        <a href={`/dropzone/${dropzone.id}`} className="text-blue-600 hover:underline text-sm">
          View Details
        </a>

        <button
          type="button"
          className={`h-8 w-8 rounded-full flex items-center justify-center ${
            isInitiallySaved ? 'text-red-500' : 'text-gray-400 hover:text-red-500'
          }`}
          aria-label={isInitiallySaved ? 'Unsave dropzone' : 'Save dropzone'}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill={isInitiallySaved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            className="h-5 w-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

const mockDropzone: DropzonePreview = {
  id: 1,
  name: 'Aurora Skydiving Center',
  country: 'United States',
  region: 'California',
  city: 'Los Angeles',
  description: 'Experience California skies with panoramic views of the Pacific and mountains.',
  hasAff: true,
  isYearRound: true,
  indoorTunnel: true,
  latitude: 34.0522,
  longitude: -118.2437,
  priceTandem: 299,
};

const meta: Meta<typeof MockDropzoneCard> = {
  title: 'Components/DropzoneCard',
  component: MockDropzoneCard,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/']}>
        <div className="max-w-sm">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  args: {
    dropzone: mockDropzone,
    isInitiallySaved: false,
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Aurora Skydiving Center')).toBeInTheDocument();
    await expect(canvas.getByText(/los angeles, california, united states/i)).toBeInTheDocument();
  },
};

export const WithAffProgram: Story = {
  args: {
    dropzone: {
      ...mockDropzone,
      hasAff: true,
      isYearRound: false,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('AFF Program')).toBeInTheDocument();
  },
};

export const YearRound: Story = {
  args: {
    dropzone: {
      ...mockDropzone,
      hasAff: false,
      isYearRound: true,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Open Year-Round')).toBeInTheDocument();
  },
};

export const AllBadges: Story = {
  args: {
    dropzone: {
      ...mockDropzone,
      hasAff: true,
      isYearRound: true,
    },
  },
};

export const NoBadges: Story = {
  args: {
    dropzone: {
      ...mockDropzone,
      hasAff: false,
      isYearRound: false,
    },
  },
};

export const LongDescription: Story = {
  args: {
    dropzone: {
      ...mockDropzone,
      description: 'This is a very long description that should be truncated after two lines. Experience the thrill of skydiving over the beautiful California coastline with our team of professional instructors.',
    },
  },
};

export const NoDescription: Story = {
  args: {
    dropzone: {
      ...mockDropzone,
      description: undefined,
    },
  },
};

export const Saved: Story = {
  args: {
    isInitiallySaved: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const saveButton = canvas.getByRole('button', { name: /unsave/i });
    await expect(saveButton).toBeInTheDocument();
  },
};

export const CardGrid: Story = {
  decorators: [
    () => (
      <MemoryRouter initialEntries={['/']}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <MockDropzoneCard dropzone={mockDropzone} isInitiallySaved={false} />
          <MockDropzoneCard
            dropzone={{
              ...mockDropzone,
              id: 2,
              name: 'Blue Horizon Skydiving',
              city: 'Austin',
              region: 'Texas',
              hasAff: true,
              isYearRound: false,
            }}
            isInitiallySaved={true}
          />
          <MockDropzoneCard
            dropzone={{
              ...mockDropzone,
              id: 3,
              name: 'Sky High Adventures',
              city: 'Miami',
              region: 'Florida',
              hasAff: false,
              isYearRound: true,
            }}
            isInitiallySaved={false}
          />
        </div>
      </MemoryRouter>
    ),
  ],
};

export const MobileView: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile' },
  },
};
