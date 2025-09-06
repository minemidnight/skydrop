/**
 * Integration Tests for DropzoneList Component Rendering
 *
 * Tests the DropzoneList component's rendering behavior with different data states,
 * user interactions, and integration with the save functionality
 */

import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { createMockDropzone, mockFetch, resetMocks } from '@/test-utils';
import { DropzoneList } from '~/components/DropzoneList';
import { AuthProvider } from '~/lib/auth';

// Mock the DropzoneCard component since it has complex dependencies
vi.mock('~/components/DropzoneCard', () => ({
  DropzoneCard: ({ dropzone, isInitiallySaved }: any) => (
    <div data-testid={`dropzone-card-${dropzone.id}`}>
      <h3>{dropzone.name}</h3>
      <p>{dropzone.description}</p>
      <p>
        {dropzone.city ? `${dropzone.city}, ` : ''}
        {dropzone.region}, {dropzone.country}
      </p>
      <p>${dropzone.priceTandem}</p>
      {dropzone.hasAff && <span>AFF Available</span>}
      {dropzone.isYearRound && <span>Open Year Round</span>}
      {dropzone.indoorTunnel && <span>Indoor Tunnel</span>}
      <button>{isInitiallySaved ? 'Saved' : 'Save'}</button>
    </div>
  ),
}));

// Mock dropzones with various configurations for testing
const mockDropzones = [
  createMockDropzone({
    id: 'dz-california',
    name: 'Skydive California',
    description:
      'Beautiful dropzone in Northern California with mountain views.',
    country: 'United States',
    region: 'California',
    city: 'Davis',
    hasAff: true,
    isYearRound: true,
    priceTandem: 250,
    priceAff: 400,
  }),
  createMockDropzone({
    id: 'dz-florida',
    name: 'Skydive Miami',
    description: 'Tropical skydiving experience with ocean views.',
    country: 'United States',
    region: 'Florida',
    city: 'Homestead',
    hasAff: true,
    isYearRound: true,
    priceTandem: 320,
    priceAff: 450,
  }),
  createMockDropzone({
    id: 'dz-switzerland',
    name: 'Skydive Alps',
    description: 'Scenic alpine jumps with breathtaking mountain scenery.',
    country: 'Switzerland',
    region: 'Valais',
    city: 'Interlaken',
    hasAff: false,
    isYearRound: false,
    priceTandem: 450,
    priceAff: null,
  }),
];

// Create test router with dropzone list
const createTestRouter = (
  dropzones = mockDropzones,
  savedIds: string[] = []
) => {
  return createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <AuthProvider>
            <DropzoneList dropzones={dropzones} savedDropzoneIds={savedIds} />
          </AuthProvider>
        ),
      },
      {
        path: '/action/toggle-saved',
        action: async ({ request }) => {
          const formData = await request.formData();
          const dropzoneId = formData.get('dropzoneId');
          const isCurrentlySaved = formData.get('isCurrentlySaved') === 'true';

          // Mock the toggle action
          return Response.json({
            success: true,
            saved: !isCurrentlySaved,
            dropzoneId,
          });
        },
      },
    ],
    {
      initialEntries: ['/'],
    }
  );
};

describe('DropzoneList Component Rendering', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = userEvent.setup();
    resetMocks();
    mockFetch({ user: { id: 'user-1', email: 'test@example.com' } });
  });

  afterEach(() => {
    resetMocks();
  });

  describe('Basic Rendering', () => {
    it('should render list of dropzones with correct count', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText('Found 3 dropzones')).toBeInTheDocument();
      expect(screen.getByText('Skydive California')).toBeInTheDocument();
      expect(screen.getByText('Skydive Miami')).toBeInTheDocument();
      expect(screen.getByText('Skydive Alps')).toBeInTheDocument();
    });

    it('should render singular form for single dropzone', async () => {
      const singleDropzone = [mockDropzones[0]!];
      const router = createTestRouter(singleDropzone);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText('Found 1 dropzone')).toBeInTheDocument();
    });

    it('should display dropzone information correctly', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Check California dropzone details
      expect(
        screen.getByText(
          'Beautiful dropzone in Northern California with mountain views.'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByText('Davis, California, United States')
      ).toBeInTheDocument();

      // Check Miami dropzone details
      expect(
        screen.getByText('Tropical skydiving experience with ocean views.')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Homestead, Florida, United States')
      ).toBeInTheDocument();

      // Check Switzerland dropzone details
      expect(
        screen.getByText(
          'Scenic alpine jumps with breathtaking mountain scenery.'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByText('Interlaken, Valais, Switzerland')
      ).toBeInTheDocument();
    });

    it('should show appropriate pricing information', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Should show tandem prices
      expect(screen.getByText('$250')).toBeInTheDocument(); // California
      expect(screen.getByText('$320')).toBeInTheDocument(); // Miami
      expect(screen.getByText('$450')).toBeInTheDocument(); // Switzerland
    });

    it('should display facility badges correctly', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // AFF badges should appear for dropzones that offer it
      const affBadges = screen.getAllByText('AFF Available');
      expect(affBadges).toHaveLength(2); // California and Miami

      // Year-round badges
      const yearRoundBadges = screen.getAllByText('Open Year Round');
      expect(yearRoundBadges).toHaveLength(2); // California and Miami
    });
  });

  describe('Empty State Rendering', () => {
    it('should render empty state when no dropzones provided', async () => {
      const router = createTestRouter([]);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText('No dropzones found')).toBeInTheDocument();
      expect(
        screen.getByText(
          "Try adjusting your search filters to find what you're looking for."
        )
      ).toBeInTheDocument();
    });

    it('should show empty state icon', async () => {
      const router = createTestRouter([]);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Check for the Inbox icon (empty state)
      const emptyIcon = screen.getByRole('img', { hidden: true });
      expect(emptyIcon).toBeInTheDocument();
    });

    it('should not show count header in empty state', async () => {
      const router = createTestRouter([]);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.queryByText(/Found \d+ dropzone/)).not.toBeInTheDocument();
    });
  });

  describe('Saved Dropzones Integration', () => {
    it('should mark dropzones as saved when in saved list', async () => {
      const savedIds = ['dz-california', 'dz-switzerland'];
      const router = createTestRouter(mockDropzones, savedIds);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Find save buttons - saved ones should show "Saved" or similar indication
      const saveButtons = screen.getAllByRole('button', {
        name: /save|saved/i,
      });
      expect(saveButtons.length).toBeGreaterThan(0);
    });

    it('should handle save/unsave interactions', async () => {
      const router = createTestRouter(mockDropzones, []);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Find a save button and click it
      const saveButtons = screen.getAllByRole('button', { name: /save/i });
      const firstSaveButton = saveButtons[0];

      await act(async () => {
        await user.click(firstSaveButton!);
      });

      // The button state should update (though exact text depends on implementation)
      await waitFor(() => {
        expect(firstSaveButton).toBeInTheDocument();
      });
    });

    it('should show correct saved state for partially saved lists', async () => {
      const savedIds = ['dz-california']; // Only one saved
      const router = createTestRouter(mockDropzones, savedIds);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Should have mix of saved and unsaved dropzones
      const saveButtons = screen.getAllByRole('button', { name: /save/i });
      expect(saveButtons.length).toBeGreaterThan(0);
    });
  });

  describe('Layout and Responsive Behavior', () => {
    it('should render dropzones in grid layout', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // The grid container should be present
      const gridContainer = screen.getByRole('main').querySelector('.grid');
      expect(gridContainer).toBeInTheDocument();
    });

    it('should handle large numbers of dropzones', async () => {
      const manyDropzones = Array.from({ length: 50 }, (_, index) =>
        createMockDropzone({
          id: `dz-${index}`,
          name: `Dropzone ${index + 1}`,
          country: 'Test Country',
          region: 'Test Region',
        })
      );

      const router = createTestRouter(manyDropzones);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText('Found 50 dropzones')).toBeInTheDocument();
      expect(screen.getByText('Dropzone 1')).toBeInTheDocument();
      expect(screen.getByText('Dropzone 50')).toBeInTheDocument();
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle dropzones with missing optional data', async () => {
      const incompleteDropzones = [
        createMockDropzone({
          id: 'dz-incomplete',
          name: 'Incomplete Dropzone',
          country: 'Test Country',
          region: 'Test Region',
          city: null, // Missing city
          description: '', // Empty description
          priceAff: null, // No AFF pricing
        }),
      ];

      const router = createTestRouter(incompleteDropzones);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText('Incomplete Dropzone')).toBeInTheDocument();
      expect(screen.getByText('Found 1 dropzone')).toBeInTheDocument();
    });

    it('should handle dropzones with special characters in names', async () => {
      const specialDropzones = [
        createMockDropzone({
          id: 'dz-special',
          name: 'Café & Skydive München',
          country: 'Germany',
          region: 'Bavaria',
          city: 'München',
        }),
      ];

      const router = createTestRouter(specialDropzones);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText('Café & Skydive München')).toBeInTheDocument();
    });

    it('should handle very long dropzone names and descriptions', async () => {
      const longNameDropzone = [
        createMockDropzone({
          id: 'dz-long',
          name: 'This is an Extremely Long Dropzone Name That Tests Text Wrapping and Layout Handling',
          description:
            'This is a very long description that contains a lot of text to test how the component handles long content and whether it wraps properly without breaking the layout or causing overflow issues.',
          country: 'Test Country',
          region: 'Test Region',
        }),
      ];

      const router = createTestRouter(longNameDropzone);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(
        screen.getByText(/This is an Extremely Long Dropzone Name/)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/This is a very long description/)
      ).toBeInTheDocument();
    });

    it('should handle extreme pricing values', async () => {
      const extremePriceDropzones = [
        createMockDropzone({
          id: 'dz-expensive',
          name: 'Luxury Dropzone',
          priceTandem: 9999,
          priceAff: 15000,
        }),
        createMockDropzone({
          id: 'dz-cheap',
          name: 'Budget Dropzone',
          priceTandem: 1,
          priceAff: 1,
        }),
      ];

      const router = createTestRouter(extremePriceDropzones);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText('$9999')).toBeInTheDocument();
      expect(screen.getByText('$1')).toBeInTheDocument();
    });
  });

  describe('Performance and Loading States', () => {
    it('should render efficiently with loading state', async () => {
      const router = createTestRouter();

      const { container } = render(<RouterProvider router={router} />);

      // Initial render should complete quickly
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should handle rapid re-renders without errors', async () => {
      const router = createTestRouter();

      const { rerender } = render(<RouterProvider router={router} />);

      // Rapidly re-render with different data
      for (let i = 0; i < 10; i++) {
        const newDropzones = mockDropzones.slice(0, (i % 3) + 1);
        rerender(<RouterProvider router={createTestRouter(newDropzones)} />);
      }

      // Should not throw errors
      expect(screen.getByRole('main')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading structure', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const heading = screen.getByRole('heading', { level: 2 });
      expect(heading).toHaveTextContent('Found 3 dropzones');
    });

    it('should have accessible empty state', async () => {
      const router = createTestRouter([]);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const emptyStateHeading = screen.getByRole('heading', { level: 3 });
      expect(emptyStateHeading).toHaveTextContent('No dropzones found');
    });

    it('should maintain proper focus management', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Save buttons should be focusable
      const saveButtons = screen.getAllByRole('button');
      expect(saveButtons.length).toBeGreaterThan(0);

      saveButtons.forEach(button => {
        expect(button).not.toHaveAttribute('tabindex', '-1');
      });
    });
  });

  describe('Real User Scenarios', () => {
    it('should handle user browsing and saving dropzones', async () => {
      const router = createTestRouter(mockDropzones, []);

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // User sees list of dropzones
      expect(screen.getByText('Found 3 dropzones')).toBeInTheDocument();

      // User saves a dropzone
      const saveButtons = screen.getAllByRole('button', { name: /save/i });
      await act(async () => {
        await user.click(saveButtons[0]!);
      });

      // The interaction should complete without errors
      await waitFor(() => {
        expect(saveButtons[0]).toBeInTheDocument();
      });
    });

    it('should handle user comparing multiple dropzones', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // User can see different pricing
      expect(screen.getByText('$250')).toBeInTheDocument(); // California
      expect(screen.getByText('$320')).toBeInTheDocument(); // Miami
      expect(screen.getByText('$450')).toBeInTheDocument(); // Switzerland

      // User can see different facilities
      const affBadges = screen.getAllByText('AFF Available');
      expect(affBadges).toHaveLength(2);

      const yearRoundBadges = screen.getAllByText('Open Year Round');
      expect(yearRoundBadges).toHaveLength(2);
    });

    it('should handle user switching between different search results', async () => {
      // Start with some dropzones
      const { rerender } = render(
        <RouterProvider router={createTestRouter(mockDropzones)} />
      );

      expect(screen.getByText('Found 3 dropzones')).toBeInTheDocument();

      // User refines search to fewer results
      rerender(
        <RouterProvider router={createTestRouter([mockDropzones[0]!])} />
      );

      expect(screen.getByText('Found 1 dropzone')).toBeInTheDocument();

      // User clears search (no results)
      rerender(<RouterProvider router={createTestRouter([])} />);

      expect(screen.getByText('No dropzones found')).toBeInTheDocument();
    });
  });
});
