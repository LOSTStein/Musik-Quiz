// Single owner of all auth-related browser storage. No other module should
// touch these localStorage keys directly.

const ACCESS_TOKEN_KEY = 'spotify_access_token';
const REFRESH_TOKEN_KEY = 'spotify_refresh_token';
const TOKEN_EXPIRY_KEY = 'spotify_token_expiry';
const CODE_VERIFIER_KEY = 'code_verifier';

export interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
}

export const getAccessToken = (): string | null => localStorage.getItem(ACCESS_TOKEN_KEY);

export const getRefreshToken = (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY);

export const hasAccessToken = (): boolean => getAccessToken() !== null;

export const isAccessTokenExpired = (bufferMs = 0): boolean => {
  const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
  return expiry !== null && Number(expiry) < Date.now() + bufferMs;
};

export const storeTokens = ({ access_token, expires_in, refresh_token }: TokenResponse): void => {
  localStorage.setItem(ACCESS_TOKEN_KEY, access_token);
  localStorage.setItem(TOKEN_EXPIRY_KEY, (Date.now() + expires_in * 1000).toString());

  if (refresh_token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh_token);
  }
};

export const storeCodeVerifier = (verifier: string): void => {
  localStorage.setItem(CODE_VERIFIER_KEY, verifier);
};

/** Returns the PKCE code verifier and deletes it — it is strictly single-use. */
export const takeCodeVerifier = (): string | null => {
  const verifier = localStorage.getItem(CODE_VERIFIER_KEY);
  localStorage.removeItem(CODE_VERIFIER_KEY);
  return verifier;
};

export const clearTokens = (): void => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
  localStorage.removeItem(CODE_VERIFIER_KEY);
};
