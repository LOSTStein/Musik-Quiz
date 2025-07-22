import React, { createContext, useState, useEffect, useContext } from 'react';
import { getUserProfile } from '../services/spotify';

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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const checkAuthStatus = async () => {
    console.log('Checking authentication status...');
    const token = localStorage.getItem('spotify_access_token');
    const expiry = localStorage.getItem('spotify_token_expiry');
    
    // Check if token exists and is not expired
    if (!token) {
      console.log('No access token found');
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }

    // Check token expiration
    if (expiry && Date.now() > parseInt(expiry)) {
      console.log('Token expired, clearing auth data');
      clearAllData();
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      console.log('Fetching user profile with token...');
      const userProfile = await getUserProfile();
      console.log('User profile retrieved successfully:', userProfile.display_name);
      
      setUser(userProfile);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Failed to get user profile:', error);
      console.log('Clearing invalid tokens');
      clearAllData();
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Add a small delay to ensure tokens are saved before checking
    const timeoutId = setTimeout(() => {
      checkAuthStatus();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, []);

  const clearAllData = () => {
    console.log('Clearing all authentication data');
    localStorage.removeItem('spotify_access_token');
    localStorage.removeItem('spotify_refresh_token');
    localStorage.removeItem('spotify_token_expiry');
    localStorage.removeItem('user_consent');
    sessionStorage.clear();
  };

  const logout = () => {
    console.log('User logging out - clearing all data');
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