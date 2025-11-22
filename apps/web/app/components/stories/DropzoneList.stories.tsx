import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';
import { MemoryRouter } from 'react-router-dom';
import type { DropzonePreview } from '@skydrop/types';

// Mock dropzone data
const mockDropzones: DropzonePreview[] = [
  {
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
  },
  {
    id: 2,
    name: 'Blue Horizon Skydiving',
    country: 'United States',
    region: 'Texas',
    city: 'Austin',
    description: 'Jump over the Texas Hill Country with experienced instructors.',
    hasAff: true,
    isYearRound: false,
    indoorTunnel: false,
    latitude: 30.2672,
    longitude: -97.7431,
    priceTandem: 279,
  },
  {
    id: 3,
    name: 'Sky High Adventures',
    country: 'United States',
    region: 'Florida',
    city: 'Miami',
    description: 'Skydive over beautiful Miami beaches and the Atlantic Ocean.',
    hasAff: false,
    isYearRound: true,
    indoorTunnel: true,
    latitude: 25.7617,
    longitude: -80.1918,
    priceTandem: 249,
  },
];

// Mock DropzoneCard component
function MockDropzoneCard({ dropzone }: { dropzone: DropzonePreview }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <a href={`/dropzone/${dropzone.id}`} className="font-semibold text-lg">
        {dropzone.name}
      </a>
      <p className="text-sm text-gray-500">
        {dropzone.city}, {dropzone.region}, {dropzone.country}
      </p>
      <p className="text-sm text-gray-600 mt-2 line-clamp-2">{dropzone.description}</p>
      <div className="flex gap-2 mt-3">
        {dropzone.hasAff && (
          <span className="text-xs bg-secondary px-2 py-1 rounded">AFF Program</span>
        )}
        {dropzone.isYearRound && (
          <span className="text-xs bg-secondary px-2 py-1 rounded">Year-Round</span>
        )}
      </div>
    </div>
  );
}

// Mock DropzoneList component
function MockDropzoneList({
  dropzones = mockDropzones,
  isLoading = false,
  isEmpty = false,
  title = 'Dropzones',
}: {
  dropzones?: DropzonePreview[];
  isLoading?: boolean;
  isEmpty?: boolean;
  title?: string;
}) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-lg border bg-card p-4 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
              <div className="h-4 bg-gray-200 rounded w-full mb-2" />
              <div className="h-4 bg-gray-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isEmpty || dropzones.length === 0) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        <div className="text-center py-12 border rounded-lg bg-muted/50">
          <p className="text-muted-foreground">No dropzones found matching your criteria.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Try adjusting your filters or search terms.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">
        {title} - Found {dropzones.length} dropzones
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dropzones.map((dropzone) => (
          <MockDropzoneCard key={dropzone.id} dropzone={dropzone} />
        ))}
      </div>
    </div>
  );
}

const meta: Meta<typeof MockDropzoneList> = {
  title: 'Components/DropzoneList',
  component: MockDropzoneList,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/']}>
        <div className="max-w-6xl p-4">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    dropzones: mockDropzones,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Aurora Skydiving Center')).toBeInTheDocument();
    await expect(canvas.getByText('Blue Horizon Skydiving')).toBeInTheDocument();
    await expect(canvas.getByText('Sky High Adventures')).toBeInTheDocument();
  },
};

export const Loading: Story = {
  args: {
    isLoading: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Dropzones')).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: {
    isEmpty: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/no dropzones found/i)).toBeInTheDocument();
  },
};

export const SingleResult: Story = {
  args: {
    dropzones: [mockDropzones[0]],
    title: 'Search Results',
  },
};

export const ManyResults: Story = {
  args: {
    dropzones: [
      ...mockDropzones,
      { ...mockDropzones[0], id: 4, name: 'Pacific Skydive' },
      { ...mockDropzones[1], id: 5, name: 'Mountain Air DZ' },
      { ...mockDropzones[2], id: 6, name: 'Desert Drop Zone' },
    ],
  },
};

export const FilteredByAff: Story = {
  args: {
    dropzones: mockDropzones.filter((d) => d.hasAff),
    title: 'Dropzones with AFF Program',
  },
};

export const FilteredByYearRound: Story = {
  args: {
    dropzones: mockDropzones.filter((d) => d.isYearRound),
    title: 'Year-Round Dropzones',
  },
};

export const MobileView: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile' },
  },
};

export const TabletView: Story = {
  parameters: {
    viewport: { defaultViewport: 'tablet' },
  },
};
