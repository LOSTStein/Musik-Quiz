import { useCallback, useEffect, useMemo, useState } from 'react';
import { createTrackSourceClient } from '../services/spotifyApi';
import { Track, TrackSource } from '../types/spotify';

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Failed to load track';

/**
 * Drives a game session against any track source: loads the collection name
 * and the first random track, and hands out a new track per round. Each track
 * plays at most once per session; `exhausted` becomes true once the whole
 * collection has been played (a fresh session starts by re-entering the page).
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
  const [exhausted, setExhausted] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      setLoading(true);
      setError(null);
      setTrack(null);
      setExhausted(false);

      try {
        const [name, firstTrack] = await Promise.all([client.getName(), client.getRandomTrack()]);

        if (!cancelled) {
          setCollectionName(name);

          if (firstTrack) {
            setTrack(firstTrack);
          } else {
            setError('No playable tracks found in this collection.');
          }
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
      const next = await client.getRandomTrack();

      if (next) {
        setTrack(next);
      } else {
        setExhausted(true);
      }
    } catch (err) {
      console.error('Failed to load next track:', err);
      setError(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [client]);

  return { collectionName, track, loading, error, exhausted, nextTrack };
};
