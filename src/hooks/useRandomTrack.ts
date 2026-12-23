import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createTrackSourceClient } from '../services/spotifyApi';
import { Track, TrackSource } from '../types/spotify';

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Failed to load track';

/** Where a resumed game left off. */
export interface ResumePoint {
  track: Track | null;
  playedIds: string[];
}

/**
 * Drives a game session against any track source: loads the collection name
 * and the first random track, and hands out a new track per round. Each track
 * plays at most once per session; `exhausted` becomes true once the whole
 * collection has been played (a fresh session starts by re-entering the page).
 * After an error, `retry` repeats whatever failed.
 *
 * Source and resume point are read once — mount a new instance for another deck.
 */
export const useRandomTrack = (source: TrackSource, resume?: ResumePoint) => {
  const [initial] = useState(() => ({ source, resume }));
  const client = useMemo(
    () => createTrackSourceClient(initial.source, new Set(initial.resume?.playedIds)),
    [initial]
  );

  const [collectionName, setCollectionName] = useState<string>('');
  const [track, setTrack] = useState<Track | null>(null);
  const [playedIds, setPlayedIds] = useState<string[]>(initial.resume?.playedIds ?? []);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [exhausted, setExhausted] = useState<boolean>(false);
  const [loadAttempt, setLoadAttempt] = useState<number>(0);
  const loadedRef = useRef<boolean>(false);

  const showTrack = (next: Track) => {
    setTrack(next);
    setPlayedIds((ids) => (ids.includes(next.id) ? ids : [...ids, next.id]));
  };

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      setLoading(true);
      setError(null);

      try {
        const [name, firstTrack] = await Promise.all([
          client.getName(),
          initial.resume?.track ?? client.getRandomTrack(),
        ]);

        if (!cancelled) {
          setCollectionName(name);
          loadedRef.current = true;

          if (firstTrack) {
            showTrack(firstTrack);
          } else if (initial.resume) {
            setExhausted(true); // every song was heard before the reload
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
  }, [client, initial, loadAttempt]);

  const nextTrack = useCallback(async () => {
    setLoading(true);
    setError(null);
    // The old song is over, whatever happens next — if loading fails, a resumed
    // game must not bring back a song everybody already knows
    setTrack(null);

    try {
      const next = await client.getRandomTrack();

      if (next) {
        showTrack(next);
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

  const retry = useCallback(() => {
    if (loadedRef.current) {
      nextTrack();
    } else {
      setLoadAttempt((attempt) => attempt + 1);
    }
  }, [nextTrack]);

  return { collectionName, track, playedIds, loading, error, exhausted, nextTrack, retry };
};
