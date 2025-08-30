import { renderHook } from '@testing-library/react';
import {
  createMemoryRouter,
  RouterProvider,
  useRouteLoaderData,
} from 'react-router-dom';
import { vi } from 'vitest';

import { AuthProvider, useAuth } from '~/lib/auth';

// Mock useRouteLoaderData to provide context to our hook
vi.mock('react-router-dom', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useRouteLoaderData: vi.fn(),
  };
});

const mockUseRouteLoaderData = useRouteLoaderData as vi.Mock;

// A wrapper component that includes the necessary Router and AuthProvider context
const createWrapper = () => {
  // A minimal router setup is needed for context providers to function
  const router = createMemoryRouter([{ path: '/', element: <AuthProvider /> }]);
  return ({ children }: { children: React.ReactNode }) => (
    <RouterProvider router={router}>
      <AuthProvider>{children}</AuthProvider>
    </RouterProvider>
  );
};

describe('useAuth Hook', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return a user object when authenticated', () => {
    const mockUser = {
      id: '123',
      name: 'Test User',
      email: 'test@example.com',
      role: 'USER',
    };
    // Mock the loader data that AuthProvider will consume
    mockUseRouteLoaderData.mockReturnValue({ user: mockUser });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    expect(result.current.user).toEqual(mockUser);
  });

  it('should return null for the user when unauthenticated', () => {
    // Mock the loader data for a logged-out user
    mockUseRouteLoaderData.mockReturnValue({ user: null });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    expect(result.current.user).toBeNull();
  });

  it('should throw an error if used outside of an AuthProvider', () => {
    // Suppress console.error for this specific test to keep output clean
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    mockUseRouteLoaderData.mockReturnValue({ user: null });

    // Render without the wrapper
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider'
    );

    consoleErrorSpy.mockRestore();
  });
});
