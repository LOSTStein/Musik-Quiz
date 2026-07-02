import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { getUserProfile } from '../services/spotify';
import { refreshAccessToken } from '../services/auth';

interface AuthContextType {
  isAuthenticated: boolean;
  user: any | null;
  loading: boolean;
  logout: () => void;
  checkAuthStatus: () => Promise<void>; // Add manual check function
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  loading: true,
  logout: () => {},
  checkAuthStatus: async () => {},
});

export const useAuth = () => useContext(AuthContext);

const clearAllData = () => {
  localStorage.removeItem('spotify_access_token');
  localStorage.removeItem('spotify_refresh_token');
  localStorage.removeItem('spotify_token_expiry');
  localStorage.removeItem('user_consent');
  sessionStorage.clear();
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const checkAuthStatus = useCallback(async () => {
    const token = localStorage.getItem('spotify_access_token');
    const expiry = localStorage.getItem('spotify_token_expiry');

    if (!token) {
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }

    // An expired access token is normal — try to refresh it instead of
    // logging the user out. Only a failed refresh ends the session.
    if (expiry && Date.now() > parseInt(expiry, 10)) {
      const refreshed = await refreshAccessToken();

      if (!refreshed) {
        clearAllData();
        setIsAuthenticated(false);
        setUser(null);
        setLoading(false);
        return;
      }
    }

    try {
      const userProfile = await getUserProfile();
      setUser(userProfile);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Failed to get user profile:', error);
      clearAllData();
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const logout = () => {
    clearAllData();
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      isAuthenticated, 
      user, 
      loading, 
      logout, 
      checkAuthStatus 
    }}>
      {children}
    </AuthContext.Provider>
  );
};