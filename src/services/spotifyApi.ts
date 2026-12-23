import axios from 'axios';
import { refreshAccessToken } from './auth';
import { getAccessToken, isAccessTokenExpired } from './tokenStorage';
import { SPOTIFY_API_BASE_URL } from '../config';
import { earliestMatchingYear, normalizeTitle, VersionCandidate } from '../utils/trackTitle';
import {
  Album,
  AlbumTrack,
  PagingObject,
  Playlist,
  PlaylistTrackItem,
  Track,
  TrackSource,
  UserProfile,
} from '../types/spotify';

const api = axios.create({
  baseURL: SPOTIFY_API_BASE_URL,
});

// Request interceptor: refresh first (60s early so requests never go out with
// a token about to expire), then attach the *current* token from storage.
api.interceptors.request.use(async (config) => {
  if (isAccessTokenExpired(60_000)) {
    await refreshAccessToken();
  }

  const token = getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Response interceptor: on 401, refresh the token and retry once; on 429
// (rate limit), wait out Retry-After (capped) and retry once.
api.interceptors.response.use(undefined, async (error) => {
  const original = error.config as
    | (typeof error.config & { _retried?: boolean; _retried429?: boolean })
    | undefined;

  if (error.response?.status === 401 && original && !original._retried) {
    original._retried = true;

    if (await refreshAccessToken()) {
      const token = getAccessToken();

      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
      }

      return api.request(original);
    }
  }

  if (error.response?.status === 429 && original && !original._retried429) {
    original._retried429 = true;

    // Retry-After is often not CORS-exposed — fall back to 1s, cap at 5s
    const retryAfterSeconds = Math.min(Number(error.response.headers?.['retry-after']) || 1, 5);
    await new Promise((resolve) => setTimeout(resolve, retryAfterSeconds * 1000));

    return api.request(original);
  }

  return Promise.reject(error);
});

// ---------------------------------------------------------------------------
// Generic helpers
// ---------------------------------------------------------------------------

/** Fetches consecutive pages until the API is exhausted or maxItems is reached. */
const fetchAllPages = async <T>(
  fetchPage: (limit: number, offset: number) => Promise<PagingObject<T>>,
  { pageSize = 50, maxItems = 1000 }: { pageSize?: number; maxItems?: number } = {}
): Promise<T[]> => {
  const items: T[] = [];
  let offset = 0;

  while (offset < maxItems) {
    const page = await fetchPage(pageSize, offset);
    items.push(...page.items);

    if (!page.next || page.items.length === 0) break;
    offset += pageSize;
  }

  return items;
};

/**
 * Excludes entries that can't be played: null/incomplete objects (a known
 * Spotify quirk), local files, podcast episodes, and tracks Spotify marks as
 * not streamable in the user's market (removed or region-locked).
 */
const isPlayable = <
  T extends { id: string; name: string; is_local?: boolean; is_playable?: boolean; type?: string }
>(
  track: T | null | undefined
): track is T =>
  Boolean(
    track &&
      track.id &&
      track.name &&
      !track.is_local &&
      track.is_playable !== false &&
      (!track.type || track.type === 'track')
  );

// ---------------------------------------------------------------------------
// Profile & collections
// ---------------------------------------------------------------------------

export const getUserProfile = async (): Promise<UserProfile> => (await api.get('/me')).data;

export const getAllUserPlaylists = (): Promise<Playlist[]> =>
  fetchAllPages(
    async (limit, offset) =>
      (await api.get<PagingObject<Playlist>>('/me/playlists', { params: { limit, offset } })).data
  );

export const getPlaylistDetails = async (playlistId: string): Promise<Playlist> =>
  (await api.get(`/playlists/${playlistId}`)).data;

export const getAlbumDetails = async (albumId: string): Promise<Album> =>
  (await api.get(`/albums/${albumId}`)).data;

export const getSavedTracksCount = async (): Promise<number> =>
  (await api.get('/me/tracks', { params: { limit: 1 } })).data.total;

// ---------------------------------------------------------------------------
// Search. Since Nov 2024 Spotify hides its own editorial playlists from newer
// apps: matching result slots come back as null. Popular queries ("80s hits")
// can null out nearly a whole page, so we keep paging until enough real,
// user-created results are collected.
// ---------------------------------------------------------------------------

const SEARCH_MAX_PAGES = 3;
const SEARCH_REDUCED_PAGE_SIZE = 10;
// Starts at the classic maximum. Spotify caps some apps at 10 results per
// request and answers 400 above that — then the smaller size sticks.
let searchPageSize = 50;

const search = async (params: Record<string, string | number>, signal?: AbortSignal) => {
  const limit = searchPageSize;

  try {
    return await api.get('/search', { params: { ...params, limit }, signal });
  } catch (error) {
    const tooLarge = axios.isAxiosError(error) && error.response?.status === 400;
    if (!tooLarge || limit <= SEARCH_REDUCED_PAGE_SIZE) throw error;

    const response = await api.get('/search', {
      params: { ...params, limit: SEARCH_REDUCED_PAGE_SIZE },
      signal,
    });
    searchPageSize = SEARCH_REDUCED_PAGE_SIZE;
    return response;
  }
};

const searchPaged = async <T>(
  type: 'playlist' | 'album',
  key: 'playlists' | 'albums',
  query: string,
  wanted: number,
  signal?: AbortSignal
): Promise<T[]> => {
  const collected: T[] = [];
  let offset = 0;

  for (let page = 0; page < SEARCH_MAX_PAGES && collected.length < wanted; page++) {
    const response = await search({ q: query, type, offset }, signal);
    offset += searchPageSize;

    const paging = response.data[key];
    const items: (T | null)[] = paging?.items ?? [];
    collected.push(...items.filter((item): item is T => item !== null));

    if (!paging?.next) break;
  }

  return collected.slice(0, wanted);
};

export const searchPlaylists = (query: string, wanted = 24, signal?: AbortSignal): Promise<Playlist[]> =>
  searchPaged<Playlist>('playlist', 'playlists', query, wanted, signal);

export const searchAlbums = (query: string, wanted = 24, signal?: AbortSignal): Promise<Album[]> =>
  searchPaged<Album>('album', 'albums', query, wanted, signal);

/**
 * Oldest release year among other versions of the same song (same normalized
 * title + a shared artist). Re-releases and remaster albums carry a newer
 * album date than the song's true release — this finds the original. Null
 * when nothing older is found or the search fails; the caller then keeps the
 * album year.
 */
export const findOriginalReleaseYear = async (
  track: Track,
  signal?: AbortSignal
): Promise<number | null> => {
  const title = normalizeTitle(track.name) || track.name;
  const artist = track.artists[0]?.name ?? '';
  // Field-filter values break on embedded quotes — drop them
  const query = `track:"${title.replace(/"/g, '')}" artist:"${artist.replace(/"/g, '')}"`;

  try {
    const response = await search({ q: query, type: 'track', market: 'from_token' }, signal);

    const items: (VersionCandidate | null)[] = response.data.tracks?.items ?? [];

    // Deliberately no isPlayable filter: a region-locked or delisted original
    // is exactly the version whose year matters
    return earliestMatchingYear(
      track,
      items.filter((item): item is VersionCandidate => item !== null)
    );
  } catch (error) {
    if (!axios.isCancel(error)) console.error('Original release year lookup failed:', error);
    return null;
  }
};

// ---------------------------------------------------------------------------
// Random-track strategies per source (draw without replacement)
// ---------------------------------------------------------------------------

/** Fisher–Yates shuffle into a copy. */
const shuffle = <T>(items: T[]): T[] => {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

/** Runs the loader once and shares its result; a failure is not cached, so a retry works. */
const cacheUnlessFailed = <T>(load: () => Promise<T>): (() => Promise<T>) => {
  let promise: Promise<T> | null = null;

  return () =>
    (promise ??= load().catch((error) => {
      promise = null;
      throw error;
    }));
};

/**
 * Loads the tracks once, shuffles them, and deals them out one by one, so no
 * track repeats within one client (= one game session). Returns null once
 * every track has been played.
 */
const createShuffleBag = (loadTracks: () => Promise<Track[]>, playedIds: ReadonlySet<string>) => {
  const getBag = cacheUnlessFailed(async () =>
    shuffle((await loadTracks()).filter((track) => !playedIds.has(track.id)))
  );

  return async (): Promise<Track | null> => (await getBag()).pop() ?? null;
};

// market=from_token makes Spotify apply track relinking: playlist entries
// pointing at removed/region-locked versions come back either relinked to the
// streamable version or flagged is_playable: false (and are then filtered out).

const loadPlaylistTracks = async (playlistId: string): Promise<Track[]> => {
  const items = await fetchAllPages<PlaylistTrackItem>(
    async (limit, offset) =>
      (
        await api.get(`/playlists/${playlistId}/tracks`, {
          params: { limit, offset, market: 'from_token' },
        })
      ).data,
    { pageSize: 100, maxItems: 1000 }
  );

  return items.map((item) => item.track).filter(isPlayable);
};

const MAX_DRAW_ATTEMPTS = 25;

/**
 * Lazy sampler for Liked Songs: instead of downloading the whole (potentially
 * huge) library upfront, shuffle a deck of *offsets* and fetch one track per
 * round. Full-library coverage, no repeats, no request burst on page entry.
 */
const createLikedSongsSampler = (playedIds: ReadonlySet<string>) => {
  const getDeck = cacheUnlessFailed(async () =>
    shuffle(Array.from({ length: await getSavedTracksCount() }, (_, index) => index))
  );

  return async (): Promise<Track | null> => {
    const deck = await getDeck();

    for (let attempt = 0; deck.length > 0; ) {
      if (attempt >= MAX_DRAW_ATTEMPTS) {
        throw new Error('Could not find a playable track in your Liked Songs.');
      }

      const offset = deck.pop()!;
      const response = await api
        .get('/me/tracks', { params: { limit: 1, offset, market: 'from_token' } })
        .catch((error) => {
          deck.push(offset); // not heard yet — keep the song for a retry
          throw error;
        });
      const track = response.data.items?.[0]?.track;

      if (track && playedIds.has(track.id)) continue; // heard before the reload
      if (isPlayable(track)) return track;
      attempt++;
    }

    return null; // every liked song has been played
  };
};

const loadAlbumTracks = async (album: Album): Promise<Track[]> => {
  const response = await api.get(`/albums/${album.id}/tracks`, {
    params: { market: 'from_token' },
  });

  // Album track listings don't include the album object — attach it
  return (response.data.items as (AlbumTrack | null)[]).filter(isPlayable).map((track) => ({
    ...track,
    album: { name: album.name, images: album.images, release_date: album.release_date },
  }));
};

export interface TrackSourceClient {
  /** Display name for the game header. */
  getName: () => Promise<string>;
  /**
   * Draws the next track. Within one client instance every track is played
   * at most once; null means the whole collection has been played.
   */
  getRandomTrack: () => Promise<Track | null>;
}

/**
 * Strategy factory: one uniform interface for every place tracks can come
 * from. playedIds are left out of the deck (songs heard before a page reload).
 * New sources (e.g. artist top tracks) only need a new case here.
 */
export const createTrackSourceClient = (
  source: TrackSource,
  playedIds: ReadonlySet<string> = new Set()
): TrackSourceClient => {
  switch (source.kind) {
    case 'playlist':
      return {
        getName: async () => (await getPlaylistDetails(source.id)).name,
        getRandomTrack: createShuffleBag(() => loadPlaylistTracks(source.id), playedIds),
      };
    case 'album': {
      // Fetch album details once and reuse them for every round
      const getAlbum = cacheUnlessFailed(() => getAlbumDetails(source.id));

      return {
        getName: async () => (await getAlbum()).name,
        getRandomTrack: createShuffleBag(async () => loadAlbumTracks(await getAlbum()), playedIds),
      };
    }
    case 'liked':
      return {
        getName: async () => 'Liked Songs',
        getRandomTrack: createLikedSongsSampler(playedIds),
      };
  }
};

// ---------------------------------------------------------------------------
// Playback (Spotify Connect)
// ---------------------------------------------------------------------------

export const startPlayback = (deviceId: string, trackUri: string): Promise<unknown> =>
  api.put(
    '/me/player/play',
    { uris: [trackUri], position_ms: 0 },
    { params: { device_id: deviceId } }
  );

/** Makes the given device the user's active playback device. */
export const transferPlayback = (deviceId: string): Promise<unknown> =>
  api.put('/me/player', { device_ids: [deviceId], play: false });

export interface SpotifyDevice {
  id: string | null;
  name: string;
  type: string;
  is_active: boolean;
}

export const getAvailableDevices = async (): Promise<SpotifyDevice[]> =>
  (await api.get('/me/player/devices')).data.devices ?? [];

export const pausePlayback = (deviceId?: string): Promise<unknown> =>
  api.put('/me/player/pause', null, deviceId ? { params: { device_id: deviceId } } : undefined);

/** A play call without a track body resumes the device's current playback. */
export const resumePlayback = (deviceId: string): Promise<unknown> =>
  api.put('/me/player/play', {}, { params: { device_id: deviceId } });

export interface PlaybackState {
  progressMs: number;
  isPlaying: boolean;
  itemId: string | null;
}

/**
 * The user's current playback position, wherever it plays (needs the
 * user-read-playback-state scope). Null when no device is active — Spotify
 * answers 204 with an empty body then.
 */
export const getPlaybackState = async (): Promise<PlaybackState | null> => {
  const response = await api.get('/me/player');

  if (response.status === 204 || !response.data) return null;

  return {
    progressMs: response.data.progress_ms ?? 0,
    isPlaying: Boolean(response.data.is_playing),
    itemId: response.data.item?.id ?? null,
  };
};
