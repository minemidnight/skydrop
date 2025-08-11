import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useAuth } from '../useAuth';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize with loading state', () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ user: null, subscription: null }),
    });

    const { result } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.user).toBeNull();
    expect(result.current.subscription).toBeNull();
  });

  it('should fetch user and subscription data successfully', async () => {
    const mockUser = {
      id: 'user_123',
      email: 'test@example.com',
      createdAt: '2024-01-01T00:00:00Z',
    };

    const mockSubscription = {
      id: 'sub_123',
      plan: 'PRO',
      status: 'ACTIVE',
    };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          user: mockUser,
          subscription: mockSubscription,
        }),
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toEqual(mockUser);
    expect(result.current.subscription).toEqual(mockSubscription);
    expect(mockFetch).toHaveBeenCalledWith('/api/auth/me');
  });

  it('should handle unauthenticated user', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.subscription).toBeNull();
  });

  it('should handle network errors gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockFetch.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.subscription).toBeNull();
    expect(consoleSpy).toHaveBeenCalledWith(
      'Auth fetch error:',
      expect.any(Error)
    );

    consoleSpy.mockRestore();
  });

  it('should handle malformed JSON response', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.reject(new Error('Invalid JSON')),
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.subscription).toBeNull();
    expect(consoleSpy).toHaveBeenCalledWith(
      'Auth fetch error:',
      expect.any(Error)
    );

    consoleSpy.mockRestore();
  });

  it('should provide refreshAuth function', async () => {
    const mockUser = {
      id: 'user_123',
      email: 'test@example.com',
      createdAt: '2024-01-01T00:00:00Z',
    };

    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ user: null, subscription: null }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ user: mockUser, subscription: null }),
      });

    const { result } = renderHook(() => useAuth());

    // Wait for initial load
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();

    // Call refreshAuth
    await act(async () => {
      await result.current.refreshAuth();
    });

    // Wait for the state to update
    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser);
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('should handle server errors (500)', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.subscription).toBeNull();
  });

  it('should handle user with subscription', async () => {
    const mockUser = {
      id: 'user_123',
      email: 'test@example.com',
      createdAt: '2024-01-01T00:00:00Z',
    };

    const mockSubscription = {
      id: 'sub_123',
      plan: 'PLANNER',
      status: 'ACTIVE',
    };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          user: mockUser,
          subscription: mockSubscription,
        }),
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toEqual(mockUser);
    expect(result.current.subscription).toEqual(mockSubscription);
  });

  it('should handle user without subscription', async () => {
    const mockUser = {
      id: 'user_123',
      email: 'test@example.com',
      createdAt: '2024-01-01T00:00:00Z',
    };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          user: mockUser,
          subscription: null,
        }),
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toEqual(mockUser);
    expect(result.current.subscription).toBeNull();
  });

  it('should maintain loading state during refresh', async () => {
    mockFetch.mockImplementation(
      () =>
        new Promise(resolve =>
          setTimeout(
            () =>
              resolve({
                ok: true,
                json: () => Promise.resolve({ user: null, subscription: null }),
              }),
            100
          )
        )
    );

    const { result } = renderHook(() => useAuth());

    // Should be loading initially
    expect(result.current.isLoading).toBe(true);

    // Wait for initial load to complete
    await waitFor(
      () => {
        expect(result.current.isLoading).toBe(false);
      },
      { timeout: 200 }
    );

    // Call refresh - should not set loading to true again
    // (refreshAuth doesn't change loading state)
    result.current.refreshAuth();
    expect(result.current.isLoading).toBe(false);
  });
});
