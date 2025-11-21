import { renderHook } from '@testing-library/react';
import React from 'react';
import { vi } from 'vitest';

import { AuthProvider, useAuth } from '~/lib/auth';

// A wrapper component that provides AuthProvider context
const AuthWrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('useAuth Hook', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // AuthProvider in SPA mode always returns null - this tests the current implementation
  it('should return null for user in SPA mode', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthWrapper,
    });

    // SPA mode always returns null - this is expected behavior
    expect(result.current.user).toBeNull();
  });

  it('should provide consistent auth context value', () => {
    const { result, rerender } = renderHook(() => useAuth(), {
      wrapper: AuthWrapper,
    });

    const firstValue = result.current;
    rerender();
    const secondValue = result.current;

    // Context value should be memoized - both should have null user
    expect(secondValue.user).toEqual(firstValue.user);
    expect(firstValue.user).toBeNull();
    expect(secondValue.user).toBeNull();
  });

  it('should throw an error if used outside of an AuthProvider', () => {
    // Suppress console.error for this specific test to keep output clean
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    // Render without the wrapper
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider'
    );

    consoleErrorSpy.mockRestore();
  });
});
