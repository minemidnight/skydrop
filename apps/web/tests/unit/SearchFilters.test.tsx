// apps/web/tests/unit/SearchFilters.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { SearchFilters } from '~/components/SearchFilters';

describe('SearchFilters Component', () => {
  const renderWithRouter = (initialRoute: string = '/') => {
    const routes = [
      {
        path: '/',
        element: <SearchFilters />,
      },
    ];
    const router = createMemoryRouter(routes, {
      initialEntries: [initialRoute],
    });
    return {
      user: userEvent.setup(),
      ...render(<RouterProvider router={router} />),
      router,
    };
  };

  it('should render search input and filter switches', () => {
    renderWithRouter();
    expect(
      screen.getByPlaceholderText(/name, city, or region/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/aff program/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/open year-round/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/indoor tunnel/i)).toBeInTheDocument();
  });

  it('should update search params when user types in search input', async () => {
    const { user, router } = renderWithRouter();
    const searchInput = screen.getByPlaceholderText(/name, city, or region/i);
    await user.type(searchInput, 'test');

    await waitFor(() => {
      expect(router.state.location.search).toContain('q=test');
    });
  });

  it('should update search params when a switch is toggled', async () => {
    const { user, router } = renderWithRouter();
    const affSwitch = screen.getByLabelText(/aff program/i);
    await user.click(affSwitch);
    await waitFor(() => {
      expect(router.state.location.search).toContain('hasAff=true');
    });
  });

  it('should clear all filters when "Clear Filters" is clicked', async () => {
    const { user, router } = renderWithRouter('/?q=test&hasAff=true');

    const clearButton = screen.getByRole('button', { name: /clear filters/i });
    await user.click(clearButton);

    await waitFor(() => {
      expect(router.state.location.search).toBe('');
    });

    // Check that search input is cleared
    expect(
      (
        screen.getByPlaceholderText(
          /name, city, or region/i
        ) as HTMLInputElement
      ).value
    ).toBe('');

    // Check that switch is unchecked by verifying the URL params are cleared
    expect(router.state.location.search).not.toContain('hasAff');
  });
});
