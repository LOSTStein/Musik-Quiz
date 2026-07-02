export interface SpotifyImage {
  url: string;
}

export interface Artist {
  name: string;
}

export interface Album {
  id: string;
  name: string;
  images: SpotifyImage[];
  release_date: string;
  total_tracks: number;
  artists: Artist[];
}

export interface Track {
  id: string;
  name: string;
  uri: string;
  preview_url: string | null;
  artists: Artist[];
  album: Pick<Album, 'name' | 'images' | 'release_date'>;
  /** 'track' | 'episode' — playlists may also contain podcast episodes. */
  type?: string;
  /** Local files can't be played through the Web API. */
  is_local?: boolean;
  /** Present when fetched with a market; false = not streamable there. */
  is_playable?: boolean;
}

/** Album endpoints return tracks without the album object attached. */
export type AlbumTrack = Omit<Track, 'album'>;

export interface UserProfile {
  id: string;
  display_name: string;
  images?: SpotifyImage[];
  product?: 'premium' | 'free' | 'open';
}

export interface Playlist {
  id: string;
  name: string;
  images: SpotifyImage[] | null;
  owner: { id: string; display_name: string };
  tracks: { total: number };
  collaborative: boolean;
  description?: string;
}

export interface PlaylistTrackItem {
  track: Track | null;
}

export interface SavedTrackItem {
  track: Track | null;
}

export interface PagingObject<T> {
  items: T[];
  total: number;
  next: string | null;
}

/** Where a game round draws its random tracks from. */
export type TrackSource =
  | { kind: 'playlist'; id: string }
  | { kind: 'album'; id: string }
  | { kind: 'liked' };

/** Unified view model for the Home grid (playlists, albums, Liked Songs). */
export type CollectionItemType = 'playlist' | 'album' | 'liked';

export interface CollectionItem {
  id: string;
  type: CollectionItemType;
  name: string;
  images: SpotifyImage[];
  ownerName: string;
  trackCount: number;
  isOwned: boolean;
  collaborative: boolean;
}
