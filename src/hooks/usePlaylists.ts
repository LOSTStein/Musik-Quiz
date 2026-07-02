import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAllUserPlaylists, getSavedTracksCount } from '../services/spotifyApi';
import { CollectionItem } from '../types/spotify';
import { likedSongsCollectionItem, playlistToCollectionItem } from '../utils/mappers';

export interface PlaylistCategories {
  featured: CollectionItem[];
  owned: CollectionItem[];
  followed: CollectionItem[];
  collaborative: CollectionItem[];
}

export type CategoryKey = keyof PlaylistCategories;

const EMPTY_CATEGORIES: PlaylistCategories = {
  featured: [],
  owned: [],
  followed: [],
  collaborative: [],
};

/** Loads the user's playlists (plus Liked Songs) grouped into categories. */
export const usePlaylists = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<PlaylistCategories>(EMPTY_CATEGORIES);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const fetchData = async () => {
      try {
        const [playlists, savedCount] = await Promise.all([
          getAllUserPlaylists(),
          // Liked Songs are optional — don't fail the whole page over them
          getSavedTracksCount().catch(() => 0),
        ]);

        const next: PlaylistCategories = {
          featured: [],
          owned: [],
          followed: [],
          collaborative: [],
        };

        if (savedCount > 0) {
          next.featured.push(likedSongsCollectionItem(savedCount, user.display_name));
        }

        for (const playlist of playlists) {
          const item = playlistToCollectionItem(playlist, user.id);

          if (item.collaborative) {
            next.collaborative.push(item);
          } else if (item.isOwned) {
            next.owned.push(item);
          } else {
            next.followed.push(item);
          }
        }

        if (!cancelled) setCategories(next);
      } catch (error) {
        console.error('Failed to fetch playlists:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [user]);

  return { categories, loading };
};
