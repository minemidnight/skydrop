import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';

import { env } from './env';

interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        // This endpoint needs to be created to verify the session cookie
        // and return the current user.
        const response = await fetch(`${env.VITE_API_URL}/api/auth/session`);
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export async function getSession(request: Request) {
  try {
    const response = await fetch(`${env.VITE_API_URL}/api/auth/session`, {
      headers: {
        Cookie: request.headers.get('Cookie') ?? '',
      },
    });
    if (response.ok) {
      return await response.json();
    }
    return { user: null, session: null };
  } catch {
    return { user: null, session: null };
  }
}
