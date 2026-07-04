import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { searchAlbums, searchPlaylists } from '../services/spotifyApi';
import { CollectionItem } from '../types/spotify';
import { albumToCollectionItem, playlistToCollectionItem } from '../utils/mappers';

export type SearchType = 'all' | 'playlists' | 'albums';

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

/**
 * Live Spotify search: results update as the user types. Previous results
 * stay visible while the next query loads (no flicker), and superseded
 * requests are aborted.
 */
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
    const controller = new AbortController();

    // Spinner on immediately — the search should feel live while debouncing
    setSearching(true);

    const timeoutId = setTimeout(async () => {
      const wanted = searchType === 'all' ? 20 : 40;

      // allSettled: one failing search shouldn't hide the other's results
      const [playlistsResult, albumsResult] = await Promise.allSettled([
        searchType !== 'albums'
          ? searchPlaylists(query, wanted, controller.signal)
          : Promise.resolve([]),
        searchType !== 'playlists'
          ? searchAlbums(query, wanted, controller.signal)
          : Promise.resolve([]),
      ]);

      if (cancelled) return;

      const playlists = playlistsResult.status === 'fulfilled' ? playlistsResult.value : [];
      const albums = albumsResult.status === 'fulfilled' ? albumsResult.value : [];

      if (playlistsResult.status === 'rejected') console.error('Playlist search failed:', playlistsResult.reason);
      if (albumsResult.status === 'rejected') console.error('Album search failed:', albumsResult.reason);

      setResults([
        ...playlists.map((playlist) => playlistToCollectionItem(playlist, userId)),
        ...albums.map(albumToCollectionItem),
      ]);
      setSearching(false);
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [query, searchType, userId, isSearchMode]);

  return { results, searching, isSearchMode };
};
