// Bun inlines a process.env.BUN_PUBLIC_* reference only when that variable is
// set at bundle time; unset ones reach the browser as-is, where bare `process`
// doesn't exist. Give those an empty env so they fall through to the defaults.
(globalThis as { process?: unknown }).process ??= { env: {} };

// Client ID of your own Spotify app (see README). Not a secret under PKCE, but
// every deployment should use its own app, so there is deliberately no default.
export const SPOTIFY_CLIENT_ID = process.env.BUN_PUBLIC_SPOTIFY_CLIENT_ID ?? '';

// Must exactly match a redirect URI registered in the Spotify developer
// dashboard. Derived from the current origin (canonicalized to 127.0.0.1 in
// index.tsx) so deployed environments work without code changes.
export const SPOTIFY_REDIRECT_URI =
  process.env.BUN_PUBLIC_SPOTIFY_REDIRECT_URI ?? `${window.location.origin}/callback`;

export const SPOTIFY_AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize';
export const SPOTIFY_TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
export const SPOTIFY_API_BASE_URL = 'https://api.spotify.com/v1';

export const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'playlist-read-private',
  'playlist-read-collaborative',
  'streaming',
  'user-library-read',
  // Required by PUT /me/player/play — without it full-song playback fails
  'user-modify-playback-state',
  // Required by GET /me/player — the progress bar reads the playback position
  'user-read-playback-state',
];
