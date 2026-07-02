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

  // Redirect to Spotify login
  window.location.href = authUrl.toString();
};

const storeTokens = (data: { access_token: string; expires_in: number; refresh_token?: string }) => {
  const expiryTime = Date.now() + data.expires_in * 1000;

  localStorage.setItem('spotify_access_token', data.access_token);
  localStorage.setItem('spotify_token_expiry', expiryTime.toString());

  if (data.refresh_token) {
    localStorage.setItem('spotify_refresh_token', data.refresh_token);
  }
};

const requestTokens = async (params: Record<string, string>): Promise<boolean> => {
  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ client_id: CLIENT_ID, ...params }),
    });

    const data = await response.json();

    if (!response.ok || !data.access_token) {
      console.error('Token request failed:', data);
      return false;
    }

    storeTokens(data);
    return true;
  } catch (error) {
    console.error('Token request error:', error);
    return false;
  }
};

export const handleCallback = async (code: string): Promise<boolean> => {
  const codeVerifier = localStorage.getItem('code_verifier');

  if (!codeVerifier) {
    console.error('No code verifier found in localStorage');
    return false;
  }

  // The verifier is single-use: a failed exchange requires a fresh login anyway.
  localStorage.removeItem('code_verifier');

  return requestTokens({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: codeVerifier,
  });
};

// Spotify rotates refresh tokens, so concurrent refreshes with the same token
// would invalidate each other. Share one in-flight refresh between all callers.
let refreshPromise: Promise<boolean> | null = null;

export const refreshAccessToken = (): Promise<boolean> => {
  if (!refreshPromise) {
    const refreshToken = localStorage.getItem('spotify_refresh_token');

    if (!refreshToken) {
      return Promise.resolve(false);
    }

    refreshPromise = requestTokens({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }).finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};