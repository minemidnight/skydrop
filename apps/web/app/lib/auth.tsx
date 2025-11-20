import React, { createContext, useContext, ReactNode, useMemo } from 'react';
import { useRouteLoaderData } from 'react-router-dom';

import { env } from './env';

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

interface AuthContextType {
  user: User | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Provides user authentication context to the application.
 * For SPA mode (no SSR), auth is handled client-side.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // In SPA mode, root loader doesn't exist - auth handled client-side
  // Individual routes can fetch user data as needed
  const user = null;

  const value = useMemo(() => ({ user }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to access the current user's authentication state.
 * This is now a simple, performant context consumer with no data fetching logic.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Server-side utility to fetch the current session from the API.
 * This should only be used within loaders.
 */
export async function getSession(
  request: Request
): Promise<{ user: User | null }> {
  try {
    const response = await fetch(`${env.VITE_API_URL}/api/auth/session`, {
      headers: {
        Cookie: request.headers.get('Cookie') ?? '',
      },
    });

    if (response.ok) {
      const data = await response.json();
      return { user: data.user ?? null };
    }
    return { user: null };
  } catch (error) {
    console.error('Failed to fetch session:', error);
    return { user: null };
  }
}
