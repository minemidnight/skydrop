import { renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';

import { mockFetch } from '@/test-utils';

import { AuthProvider, useAuth } from '~/lib/auth';

// Wrapper component to provide the AuthProvider context to the hook
const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('useAuth Hook', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be in a loading state initially', () => {
    // Mock a pending promise
    mockFetch(new Promise(() => {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.isLoading).toBe(true);
    expect(result.current.user).toBeNull();
  });

  it('should return a user object when authenticated', async () => {
    const mockUser = {
      id: '123',
      name: 'Test User',
      email: 'test@example.com',
      role: 'USER',
    };
    mockFetch({ user: mockUser }, 200);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toEqual(mockUser);
  });

  it('should return null for the user when unauthenticated', async () => {
    mockFetch({ user: null }, 200);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
  });

  it('should handle API errors gracefully', async () => {
    mockFetch({ error: 'Internal Server Error' }, 500);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
  });
});
