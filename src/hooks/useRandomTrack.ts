import { useCallback, useEffect, useMemo, useState } from 'react';
import { createTrackSourceClient } from '../services/spotifyApi';
import { Track, TrackSource } from '../types/spotify';

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Failed to load track';

/**
 * Drives a game session against any track source: loads the collection name
 * and the first random track, and hands out a new track per round.
 */
export const useRandomTrack = (source: TrackSource) => {
  const sourceId = 'id' in source ? source.id : null;
  const client = useMemo(
    () => createTrackSourceClient(source),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source.kind, sourceId]
  );

  const [collectionName, setCollectionName] = useState<string>('');
  const [track, setTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      setLoading(true);
      setError(null);
      setTrack(null);

      try {
        const [name, firstTrack] = await Promise.all([client.getName(), client.getRandomTrack()]);

        if (!cancelled) {
          setCollectionName(name);
          setTrack(firstTrack);
        }
      } catch (err) {
        console.error('Failed to load track source:', err);
        if (!cancelled) setError(toErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInitial();

    return () => {
      cancelled = true;
    };
  }, [client]);

  const nextTrack = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setTrack(await client.getRandomTrack());
    } catch (err) {
      console.error('Failed to load next track:', err);
      setError(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [client]);

  return { collectionName, track, loading, error, nextTrack };
};
