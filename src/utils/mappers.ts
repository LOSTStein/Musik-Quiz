import { Album, CollectionItem, Playlist } from '../types/spotify';

// The Spotify search API can return partially filled objects, so every field
// access is defensive.

export const playlistToCollectionItem = (
  playlist: Playlist,
  currentUserId?: string
): CollectionItem => ({
  id: playlist.id,
  type: 'playlist',
  name: playlist.name,
  images: playlist.images ?? [],
  ownerName: playlist.owner?.display_name ?? 'Unknown',
  trackCount: playlist.tracks?.total ?? 0,
  isOwned: Boolean(currentUserId && playlist.owner?.id === currentUserId),
  collaborative: playlist.collaborative ?? false,
});

export const albumToCollectionItem = (album: Album): CollectionItem => ({
  id: album.id,
  type: 'album',
  name: album.name,
  images: album.images ?? [],
  ownerName: album.artists?.map((artist) => artist.name).join(', ') || 'Unknown Artist',
  trackCount: album.total_tracks ?? 0,
  isOwned: false,
  collaborative: false,
});

export const likedSongsCollectionItem = (
  trackCount: number,
  ownerName: string
): CollectionItem => ({
  id: 'liked-songs',
  type: 'liked',
  name: 'Liked Songs',
  images: [{ url: 'https://t.scdn.co/images/3099b3803ad9496896c43f22fe9be8c4.png' }],
  ownerName,
  trackCount,
  isOwned: true,
  collaborative: false,
});
