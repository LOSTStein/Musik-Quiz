import { generateRandomString, hashString } from '../utils';

const CLIENT_ID = '19dbeb5d49504870a620a5f93c3c58f0';
const REDIRECT_URI = 'http://127.0.0.1:3000/callback';
const AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize';
const SCOPES = [
  'user-read-private',
  'user-read-email',
  'playlist-read-private',
  'playlist-read-collaborative',
  'streaming',
  'user-library-read',
];

export const loginWithSpotify = async () => {
  console.log('Initiating Spotify login...');
  
  // Clear any existing auth data before starting new login
  localStorage.removeItem('spotify_access_token');
  localStorage.removeItem('spotify_refresh_token');
  localStorage.removeItem('spotify_token_expiry');
  
  // PKCE Auth Flow
  const codeVerifier = generateRandomString(64);
  const codeChallenge = await hashString(codeVerifier);
  
  // Store code verifier in local storage to use later
  localStorage.setItem('code_verifier', codeVerifier);
  
  // Build authorization URL
  const authUrl = new URL(AUTH_ENDPOINT);
  authUrl.searchParams.append('client_id', CLIENT_ID);
  authUrl.searchParams.append('response_type', 'code');
  authUrl.searchParams.append('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.append('scope', SCOPES.join(' '));
  authUrl.searchParams.append('code_challenge_method', 'S256');
  authUrl.searchParams.append('code_challenge', codeChallenge);
  authUrl.searchParams.append('show_dialog', 'true'); // Force consent screen
  
  console.log('Redirecting to Spotify authorization...');
  
  // Redirect to Spotify login
  window.location.href = authUrl.toString();
};

export const handleCallback = async (code: string): Promise<boolean> => {
  console.log('Handling Spotify callback with code:', code.substring(0, 10) + '...');
  
  const codeVerifier = localStorage.getItem('code_verifier');
  
  if (!codeVerifier) {
    console.error('No code verifier found in localStorage');
    return false;
  }

  try {
    console.log('Exchanging code for tokens...');
    
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        code_verifier: codeVerifier,
      }),
    });
    
    const data = await response.json();
    
    if (data.access_token) {
      console.log('Tokens received successfully');
      
      // Store tokens with proper expiration time
      const expiryTime = Date.now() + (data.expires_in * 1000);
      
      localStorage.setItem('spotify_access_token', data.access_token);
      localStorage.setItem('spotify_token_expiry', expiryTime.toString());
      
      if (data.refresh_token) {
        localStorage.setItem('spotify_refresh_token', data.refresh_token);
      }
      
      // Clean up code verifier
      localStorage.removeItem('code_verifier');
      
      console.log('Tokens stored successfully, expires at:', new Date(expiryTime));
      return true;
    } else {
      console.error('No access token in response:', data);
      return false;
    }
  } catch (error) {
    console.error('Error during token exchange:', error);
    return false;
  }
};

export const refreshAccessToken = async (): Promise<boolean> => {
  const refreshToken = localStorage.getItem('spotify_refresh_token');
  
  if (!refreshToken) {
    console.log('No refresh token available');
    return false;
  }
  
  try {
    console.log('Refreshing access token...');
    
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });
    
    const data = await response.json();
    
    if (data.access_token) {
      console.log('Token refreshed successfully');
      
      const expiryTime = Date.now() + (data.expires_in * 1000);
      
      localStorage.setItem('spotify_access_token', data.access_token);
      localStorage.setItem('spotify_token_expiry', expiryTime.toString());
      
      if (data.refresh_token) {
        localStorage.setItem('spotify_refresh_token', data.refresh_token);
      }
      
      return true;
    } else {
      console.error('Failed to refresh token:', data);
      return false;
    }
  } catch (error) {
    console.error('Error refreshing token:', error);
    return false;
  }
};