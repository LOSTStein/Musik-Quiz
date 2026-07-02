import {
  SPOTIFY_AUTH_ENDPOINT,
  SPOTIFY_CLIENT_ID,
  SPOTIFY_REDIRECT_URI,
  SPOTIFY_SCOPES,
  SPOTIFY_TOKEN_ENDPOINT,
} from '../config';
import {
  clearTokens,
  getRefreshToken,
  storeCodeVerifier,
  storeTokens,
  takeCodeVerifier,
} from './tokenStorage';
import { generateRandomString, hashString } from '../utils/crypto';

/** Starts the PKCE authorization flow by redirecting to Spotify. */
export const loginWithSpotify = async (): Promise<void> => {
  // Start from a clean slate — a login attempt invalidates any previous session
  clearTokens();

  const codeVerifier = generateRandomString(64);
  const codeChallenge = await hashString(codeVerifier);
  storeCodeVerifier(codeVerifier);

  const authUrl = new URL(SPOTIFY_AUTH_ENDPOINT);
  authUrl.searchParams.append('client_id', SPOTIFY_CLIENT_ID);
  authUrl.searchParams.append('response_type', 'code');
  authUrl.searchParams.append('redirect_uri', SPOTIFY_REDIRECT_URI);
  authUrl.searchParams.append('scope', SPOTIFY_SCOPES.join(' '));
  authUrl.searchParams.append('code_challenge_method', 'S256');
  authUrl.searchParams.append('code_challenge', codeChallenge);

  window.location.href = authUrl.toString();
};

const requestTokens = async (params: Record<string, string>): Promise<boolean> => {
  try {
    const response = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ client_id: SPOTIFY_CLIENT_ID, ...params }),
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

/** Exchanges the authorization code for tokens. The code is single-use. */
export const handleCallback = (code: string): Promise<boolean> => {
  const codeVerifier = takeCodeVerifier();

  if (!codeVerifier) {
    console.error('No PKCE code verifier found — login must be restarted');
    return Promise.resolve(false);
  }

  return requestTokens({
    grant_type: 'authorization_code',
    code,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    code_verifier: codeVerifier,
  });
};

// Spotify rotates refresh tokens, so concurrent refreshes with the same token
// would invalidate each other. Share one in-flight refresh between all callers.
let refreshPromise: Promise<boolean> | null = null;

export const refreshAccessToken = (): Promise<boolean> => {
  if (!refreshPromise) {
    const refreshToken = getRefreshToken();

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
