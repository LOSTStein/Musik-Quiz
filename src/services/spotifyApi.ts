import axios from 'axios';
import { refreshAccessToken } from './auth';
import { getAccessToken, isAccessTokenExpired } from './tokenStorage';
import { SPOTIFY_API_BASE_URL } from '../config';
import {
  Album,
  AlbumTrack,
  PagingObject,
  Playlist,
  PlaylistTrackItem,
  SavedTrackItem,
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

// Response interceptor: on 401, refresh once and retry the request once.
api.interceptors.response.use(undefined, async (error) => {
  const original = error.config as (typeof error.config & { _retried?: boolean }) | undefined;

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

const pickRandom = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** Spotify occasionally returns null or incomplete entries in track lists. */
const isPlayable = <T extends { id: string; name: string }>(
  track: T | null | undefined
): track is T => Boolean(track && track.id && track.name);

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
// Search (results may contain null entries — a known Spotify API quirk)
// ---------------------------------------------------------------------------

export const searchPlaylists = async (
  query: string,
  limit = 20
): Promise<(Playlist | null)[]> => {
  const response = await api.get('/search', { params: { q: query, type: 'playlist', limit } });
  return response.data.playlists?.items ?? [];
};

export const searchAlbums = async (query: string, limit = 20): Promise<(Album | null)[]> => {
  const response = await api.get('/search', { params: { q: query, type: 'album', limit } });
  return response.data.albums?.items ?? [];
};

// ---------------------------------------------------------------------------
// Random-track strategies per source
// ---------------------------------------------------------------------------

const getRandomPlaylistTrack = async (playlistId: string): Promise<Track> => {
  const items = await fetchAllPages<PlaylistTrackItem>(
    async (limit, offset) =>
      (await api.get(`/playlists/${playlistId}/tracks`, { params: { limit, offset } })).data,
    { pageSize: 100, maxItems: 1000 }
  );

  const tracks = items.map((item) => item.track).filter(isPlayable);

  if (tracks.length === 0) {
    throw new Error('No playable tracks found in this playlist');
  }

  return pickRandom(tracks);
};

const getRandomSavedTrack = async (): Promise<Track> => {
  const items = await fetchAllPages<SavedTrackItem>(
    async (limit, offset) =>
      (await api.get('/me/tracks', { params: { limit, offset } })).data,
    { pageSize: 50, maxItems: 500 }
  );

  const tracks = items.map((item) => item.track).filter(isPlayable);

  if (tracks.length === 0) {
    throw new Error('No saved tracks found. Please add some songs to your Liked Songs first.');
  }

  return pickRandom(tracks);
};

const getRandomAlbumTrack = async (album: Album): Promise<Track> => {
  const response = await api.get(`/albums/${album.id}/tracks`);
  const tracks = (response.data.items as (AlbumTrack | null)[]).filter(isPlayable);

  if (tracks.length === 0) {
    throw new Error('No playable tracks found in this album');
  }

  // Album track listings don't include the album object — attach it
  return {
    ...pickRandom(tracks),
    album: { name: album.name, images: album.images, release_date: album.release_date },
  };
};

export interface TrackSourceClient {
  /** Display name for the game header. */
  getName: () => Promise<string>;
  /** Draws a new random track for the next round. */
  getRandomTrack: () => Promise<Track>;
}

/**
 * Strategy factory: one uniform interface for every place tracks can come
 * from. New sources (e.g. artist top tracks) only need a new case here.
 */
export const createTrackSourceClient = (source: TrackSource): TrackSourceClient => {
  switch (source.kind) {
    case 'playlist':
      return {
        getName: async () => (await getPlaylistDetails(source.id)).name,
        getRandomTrack: () => getRandomPlaylistTrack(source.id),
      };
    case 'album': {
      // Fetch album details once and reuse them for every round
      let albumPromise: Promise<Album> | null = null;
      const getAlbum = () => (albumPromise ??= getAlbumDetails(source.id));

      return {
        getName: async () => (await getAlbum()).name,
        getRandomTrack: async () => getRandomAlbumTrack(await getAlbum()),
      };
    }
    case 'liked':
      return {
        getName: async () => 'Liked Songs',
        getRandomTrack: getRandomSavedTrack,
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
