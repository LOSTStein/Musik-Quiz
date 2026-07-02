import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { searchAlbums, searchPlaylists } from '../services/spotifyApi';
import { CollectionItem } from '../types/spotify';
import { albumToCollectionItem, playlistToCollectionItem } from '../utils/mappers';

export type SearchType = 'all' | 'playlists' | 'albums';

const DEBOUNCE_MS = 500;
const MIN_QUERY_LENGTH = 3;

/** Debounced Spotify search for playlists and/or albums. */
export const useSpotifySearch = (searchTerm: string, searchType: SearchType) => {
  const { user } = useAuth();
  const [results, setResults] = useState<CollectionItem[]>([]);
  const [searching, setSearching] = useState<boolean>(false);

  const query = searchTerm.trim();
  const isSearchMode = query.length >= MIN_QUERY_LENGTH;
  const userId = user?.id;

  useEffect(() => {
    if (!isSearchMode) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;

    const timeoutId = setTimeout(async () => {
      setSearching(true);

      const limit = searchType === 'all' ? 25 : 50;

      // allSettled: one failing search shouldn't hide the other's results
      const [playlistsResult, albumsResult] = await Promise.allSettled([
        searchType !== 'albums' ? searchPlaylists(query, limit) : Promise.resolve([]),
        searchType !== 'playlists' ? searchAlbums(query, limit) : Promise.resolve([]),
      ]);

      if (cancelled) return;

      const playlists = playlistsResult.status === 'fulfilled' ? playlistsResult.value : [];
      const albums = albumsResult.status === 'fulfilled' ? albumsResult.value : [];

      if (playlistsResult.status === 'rejected') console.error('Playlist search failed:', playlistsResult.reason);
      if (albumsResult.status === 'rejected') console.error('Album search failed:', albumsResult.reason);

      setResults([
        ...playlists
          .filter((playlist): playlist is NonNullable<typeof playlist> => playlist !== null)
          .map((playlist) => playlistToCollectionItem(playlist, userId)),
        ...albums
          .filter((album): album is NonNullable<typeof album> => album !== null)
          .map(albumToCollectionItem),
      ]);
      setSearching(false);
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [query, searchType, userId, isSearchMode]);

  return { results, searching, isSearchMode };
};
