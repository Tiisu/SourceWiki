import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi, api } from './api';
import { toast } from 'sonner';

export interface User {
  id: string;
  username: string;
  email: string;
  country: string;
  wikimediaUsername?: string | null;
  hasPassword: boolean;
  role: 'contributor' | 'verifier' | 'admin';
  points: number;
  badges: Array<{ name: string; icon: string; earnedAt: string }>;
  joinDate: string;
  isActive: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; user: User | null }>;
  logout: () => void;
  register: (username: string, email: string, password: string, country: string) => Promise<{ success: boolean; user: User | null }>;
  updateUser: (updates: Partial<User>) => void;
  loginWithWikimedia: () => void;

}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on mount
        const checkAuth = async () => {
      try {
        // Ask the backend who we are. This works for password logins (token in localStorage)
        // and Wikimedia logins (token only in cookies).
        const response = await authApi.getMe();
        setUser(response.user);
      } catch (error) {
        // Not logged in, or token invalid
        api.clearAuth();
      }
      setLoading(false);
    };
    
    checkAuth();
  }, []);

  const login = async (username: string, password: string): Promise<{ success: boolean; user: User | null }> => {
    try {
      const response = await authApi.login(username, password);
      
      if (response.success) {
        api.setTokens(response.accessToken, response.refreshToken);
        setUser(response.user);
        toast.success('Login successful!');
        return { success: true, user: response.user };
      }
      
      toast.error('Invalid credentials');
      return { success: false, user: null };
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Login failed');
      return { success: false, user: null };
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      // Ignore logout errors
    } finally {
      api.clearAuth();
      setUser(null);
      toast.success('Logged out successfully');
    }
  };

  const register = async (username: string, email: string, password: string, country: string): Promise<{ success: boolean; user: User | null }> => {
    try {
      const response = await authApi.register(username, email, password, country);
      
      if (response.success) {
        api.setTokens(response.accessToken, response.refreshToken);
        setUser(response.user);
        toast.success('Registration successful!');
        return { success: true, user: response.user };
      }
      
      toast.error('Registration failed');
      return { success: false, user: null };
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Registration failed');
      return { success: false, user: null };
    }
  };

  const updateUser = async (updates: Partial<User>) => {
    if (user) {
      try {
        if (updates.email || updates.country) {
          const response = await authApi.updateProfile(
            updates.email || user.email,
            updates.country || user.country
          );
          
          if (response.success) {
            setUser(response.user);
            toast.success('Profile updated successfully');
          }
        } else {
          // For other updates like points, badges (from backend events)
          const updatedUser = { ...user, ...updates };
          setUser(updatedUser);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Update failed');
      }
    }
  };

  const loginWithWikimedia = () => {
    // Clear old password-login tokens so they can't override the new cookies
    api.clearAuth();
    // Full-page navigation: the browser goes to Wikimedia and comes back to /auth
    window.location.href = authApi.wikimediaLoginUrl;
  };

   return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, updateUser, loginWithWikimedia }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
