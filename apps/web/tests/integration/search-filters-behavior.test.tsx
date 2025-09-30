/**
 * Integration Tests for SearchFilters Component Behavior
 *
 * Tests the SearchFilters component's interaction with URL state,
 * debouncing, form submission, and user interactions
 */

import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { mockFetch, resetMocks } from '@/test-utils';
import { SearchFilters } from '~/components/SearchFilters';

// Mock react-router-dom
vi.mock('react-router-dom', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
    useSearchParams: () => {
      const [searchParams, setSearchParams] = useState(
        new URLSearchParams()
      );
      return [searchParams, setSearchParams];
    },
    useSubmit: () => (params: any) => {
      // Mock submit function
      // eslint-disable-next-line no-console
      console.log('Submitting:', params);
    },
  };
});

// Mock hooks
vi.mock('~/lib/hooks', () => ({
  useDebounce: (value: any) => value,
}));

// Create a test router with SearchFilters
const createTestRouter = (initialUrl = '/') => {
  return createMemoryRouter(
    [
      {
        path: '/',
        element: <SearchFilters />,
        loader: () => ({ data: [] }),
      },
    ],
    {
      initialEntries: [initialUrl],
    }
  );
};

describe('SearchFilters Component Behavior', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = userEvent.setup();
    resetMocks();
    mockFetch({ user: null });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetMocks();
  });

  describe('Search Input Behavior', () => {
    it('should debounce search input and update URL after 300ms', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Wait for the component to mount
      await waitFor(() => {
        expect(screen.getByText('Search')).toBeInTheDocument();
      });

      const searchInput = screen.getByLabelText(/search/i);

      // Type in search box
      await act(async () => {
        await user.type(searchInput, 'California');
      });

      // Should not update immediately
      expect(router.state.location.search).toBe('');

      // Fast-forward time to trigger debounce
      act(() => {
        vi.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('q=California');
      });
    });

    it('should not trigger multiple updates during typing', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const searchInput = screen.getByLabelText(/search/i);

      // Type quickly
      await act(async () => {
        await user.type(searchInput, 'Cal');
      });

      // Should not update yet
      expect(router.state.location.search).toBe('');

      // Continue typing before debounce period
      await act(async () => {
        await user.type(searchInput, 'ifornia');
      });

      // Still should not update
      expect(router.state.location.search).toBe('');

      // Fast-forward past debounce period
      act(() => {
        vi.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('q=California');
      });
    });

    it('should clear search when user deletes all text', async () => {
      const router = createTestRouter('/?q=existing');

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const searchInput = screen.getByLabelText(/search/i) as HTMLInputElement;

      // Verify initial value
      expect(searchInput.value).toBe('existing');

      // Clear the input
      await act(async () => {
        await user.clear(searchInput);
      });

      // Fast-forward time
      act(() => {
        vi.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(router.state.location.search).not.toContain('q=');
      });
    });

    it('should preserve existing URL parameters while updating search', async () => {
      const router = createTestRouter('/?maxPrice=300&hasAff=true');

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const searchInput = screen.getByLabelText(/search/i);

      await act(async () => {
        await user.type(searchInput, 'Florida');
      });

      act(() => {
        vi.advanceTimersByTime(300);
      });

      await waitFor(() => {
        const search = router.state.location.search;
        expect(search).toContain('q=Florida');
        expect(search).toContain('maxPrice=300');
        expect(search).toContain('hasAff=true');
      });
    });
  });

  describe('Price Filter Behavior', () => {
    it('should update price filter on blur', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const priceInput = screen.getByLabelText(/max tandem price/i);

      // Type in price
      await act(async () => {
        await user.type(priceInput, '250');
      });

      // Should not update on typing
      expect(router.state.location.search).toBe('');

      // Trigger blur event
      await act(async () => {
        fireEvent.blur(priceInput);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('maxPrice=250');
      });
    });

    it('should handle invalid price inputs gracefully', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const priceInput = screen.getByLabelText(/max tandem price/i);

      // Enter invalid price
      await act(async () => {
        await user.type(priceInput, 'abc');
        fireEvent.blur(priceInput);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('maxPrice=abc');
      });
    });

    it('should clear price when input is emptied', async () => {
      const router = createTestRouter('/?maxPrice=300');

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const priceInput = screen.getByLabelText(
        /max tandem price/i
      ) as HTMLInputElement;

      // Verify initial value
      expect(priceInput.value).toBe('300');

      // Clear the input
      await act(async () => {
        await user.clear(priceInput);
        fireEvent.blur(priceInput);
      });

      await waitFor(() => {
        expect(router.state.location.search).not.toContain('maxPrice');
      });
    });
  });

  describe('Switch Filter Behavior', () => {
    it('should toggle AFF filter immediately', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const affSwitch = screen.getByLabelText(/aff program/i);

      // Toggle switch on
      await act(async () => {
        await user.click(affSwitch);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('hasAff=true');
      });

      // Toggle switch off
      await act(async () => {
        await user.click(affSwitch);
      });

      await waitFor(() => {
        expect(router.state.location.search).not.toContain('hasAff');
      });
    });

    it('should toggle year-round filter immediately', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const yearRoundSwitch = screen.getByLabelText(/open year-round/i);

      await act(async () => {
        await user.click(yearRoundSwitch);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('isYearRound=true');
      });
    });

    it('should toggle indoor tunnel filter immediately', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const tunnelSwitch = screen.getByLabelText(/indoor tunnel/i);

      await act(async () => {
        await user.click(tunnelSwitch);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('indoorTunnel=true');
      });
    });

    it('should initialize switches from URL parameters', async () => {
      const router = createTestRouter(
        '/?hasAff=true&isYearRound=true&indoorTunnel=true'
      );

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // All switches should be checked
      expect(screen.getByLabelText(/aff program/i)).toBeChecked();
      expect(screen.getByLabelText(/open year-round/i)).toBeChecked();
      expect(screen.getByLabelText(/indoor tunnel/i)).toBeChecked();
    });

    it('should preserve other filters when toggling switches', async () => {
      const router = createTestRouter('/?q=California&maxPrice=300');

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const affSwitch = screen.getByLabelText(/aff program/i);

      await act(async () => {
        await user.click(affSwitch);
      });

      await waitFor(() => {
        const search = router.state.location.search;
        expect(search).toContain('hasAff=true');
        expect(search).toContain('q=California');
        expect(search).toContain('maxPrice=300');
      });
    });
  });

  describe('Clear Filters Behavior', () => {
    it('should show clear button when filters are active', async () => {
      const router = createTestRouter('/?q=test&maxPrice=300&hasAff=true');

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.getByText(/clear filters/i)).toBeInTheDocument();
    });

    it('should hide clear button when no filters are active', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      expect(screen.queryByText(/clear filters/i)).not.toBeInTheDocument();
    });

    it('should clear all filters when clear button is clicked', async () => {
      const router = createTestRouter(
        '/?q=test&maxPrice=300&hasAff=true&isYearRound=true&indoorTunnel=true'
      );

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const clearButton = screen.getByText(/clear filters/i);

      await act(async () => {
        await user.click(clearButton);
      });

      await waitFor(() => {
        expect(router.state.location.search).toBe('');
      });

      // All form elements should be reset
      expect((screen.getByLabelText(/search/i) as HTMLInputElement).value).toBe(
        ''
      );
      expect(
        (screen.getByLabelText(/max tandem price/i) as HTMLInputElement).value
      ).toBe('');
      expect(screen.getByLabelText(/aff program/i)).not.toBeChecked();
      expect(screen.getByLabelText(/open year-round/i)).not.toBeChecked();
      expect(screen.getByLabelText(/indoor tunnel/i)).not.toBeChecked();
    });

    it('should hide clear button after clearing filters', async () => {
      const router = createTestRouter('/?q=test&hasAff=true');

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const clearButton = screen.getByText(/clear filters/i);

      await act(async () => {
        await user.click(clearButton);
      });

      await waitFor(() => {
        expect(screen.queryByText(/clear filters/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Real User Interaction Scenarios', () => {
    it('should handle typical user search flow: type, filter, clear', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const searchInput = screen.getByLabelText(/search/i);
      const priceInput = screen.getByLabelText(/max tandem price/i);
      const affSwitch = screen.getByLabelText(/aff program/i);

      // 1. User types search query
      await act(async () => {
        await user.type(searchInput, 'California');
      });

      act(() => {
        vi.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('q=California');
      });

      // 2. User sets price filter
      await act(async () => {
        await user.type(priceInput, '300');
        fireEvent.blur(priceInput);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('maxPrice=300');
      });

      // 3. User enables AFF filter
      await act(async () => {
        await user.click(affSwitch);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('hasAff=true');
      });

      // 4. User clears all filters
      const clearButton = screen.getByText(/clear filters/i);
      await act(async () => {
        await user.click(clearButton);
      });

      await waitFor(() => {
        expect(router.state.location.search).toBe('');
      });
    });

    it('should handle rapid filter changes without conflicts', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const affSwitch = screen.getByLabelText(/aff program/i);
      const yearRoundSwitch = screen.getByLabelText(/open year-round/i);
      const tunnelSwitch = screen.getByLabelText(/indoor tunnel/i);

      // Rapidly toggle multiple switches
      await act(async () => {
        await user.click(affSwitch);
        await user.click(yearRoundSwitch);
        await user.click(tunnelSwitch);
      });

      await waitFor(() => {
        const search = router.state.location.search;
        expect(search).toContain('hasAff=true');
        expect(search).toContain('isYearRound=true');
        expect(search).toContain('indoorTunnel=true');
      });
    });

    it('should handle browser back/forward navigation correctly', async () => {
      const router = createTestRouter();

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      const searchInput = screen.getByLabelText(/search/i);
      const affSwitch = screen.getByLabelText(/aff program/i);

      // Apply first filter
      await act(async () => {
        await user.type(searchInput, 'Texas');
      });

      act(() => {
        vi.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('q=Texas');
      });

      // Apply second filter
      await act(async () => {
        await user.click(affSwitch);
      });

      await waitFor(() => {
        expect(router.state.location.search).toContain('hasAff=true');
      });

      // Simulate browser back
      act(() => {
        router.navigate(-1);
      });

      await waitFor(() => {
        expect(router.state.location.search).not.toContain('hasAff=true');
        expect(router.state.location.search).toContain('q=Texas');
      });

      // Form should reflect the URL state
      expect((searchInput as HTMLInputElement).value).toBe('Texas');
      expect(affSwitch).not.toBeChecked();
    });

    it('should maintain form state consistency with URL parameters', async () => {
      // Start with some filters in URL
      const router = createTestRouter('/?q=Florida&maxPrice=400&hasAff=true');

      await act(async () => {
        render(<RouterProvider router={router} />);
      });

      // Form should reflect URL state
      expect((screen.getByLabelText(/search/i) as HTMLInputElement).value).toBe(
        'Florida'
      );
      expect(
        (screen.getByLabelText(/max tandem price/i) as HTMLInputElement).value
      ).toBe('400');
      expect(screen.getByLabelText(/aff program/i)).toBeChecked();
      expect(screen.getByLabelText(/open year-round/i)).not.toBeChecked();
      expect(screen.getByLabelText(/indoor tunnel/i)).not.toBeChecked();
    });
  });
});
