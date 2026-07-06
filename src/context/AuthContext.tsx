import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { getUserProfile } from '../services/spotifyApi';
import { refreshAccessToken } from '../services/auth';
import { clearTokens, hasAccessToken, hasGrantedScopes, isAccessTokenExpired } from '../services/tokenStorage';
import { SPOTIFY_SCOPES } from '../config';
import { UserProfile } from '../types/spotify';

interface AuthContextType {
  isAuthenticated: boolean;
  user: UserProfile | null;
  loading: boolean;
  logout: () => void;
  checkAuthStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const checkAuthStatus = useCallback(async () => {
    if (!hasAccessToken()) {
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }

    // A token granted fewer scopes than the app now needs can't be widened by
    // refreshing — end the session so the next login re-prompts for consent.
    if (!hasGrantedScopes(SPOTIFY_SCOPES)) {
      clearTokens();
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }

    // An expired access token is normal — try to refresh it instead of
    // logging the user out. Only a failed refresh ends the session.
    if (isAccessTokenExpired()) {
      const refreshed = await refreshAccessToken();

      if (!refreshed) {
        clearTokens();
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
      clearTokens();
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
    clearTokens();
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, loading, logout, checkAuthStatus }}>
      {children}
    </AuthContext.Provider>
  );
};
