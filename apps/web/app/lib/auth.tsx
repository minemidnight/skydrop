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
 * It intelligently sources the user object from the nearest route loader data.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const rootData = useRouteLoaderData('root') as {
    session?: Promise<{ user: User | null }>;
    user?: User | null;
  };

  // The user object is resolved from the root loader's deferred `session` promise.
  // We can access it directly here as React Router's <Await> has already resolved it in root.tsx.
  const user = rootData?.user ?? null;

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
