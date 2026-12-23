import { useEffect, useState } from 'react';
import { findOriginalReleaseYear } from '../services/spotifyApi';
import { Track } from '../types/spotify';

// A slow or hanging search must not block the reveal forever
const MAX_LOOKUP_MS = 5000;

/**
 * Oldest known release year of an older version of the current track (same
 * title + artist), fetched once per track. `year` is null while loading or
 * when no older version exists — callers fall back to the album year.
 * `pending` tells the two apart, so the reveal can wait for the answer.
 */
export const useOriginalYear = (track: Track | null): { year: number | null; pending: boolean } => {
  // Tied to its track: right after a track change the old answer must not count
  const [result, setResult] = useState<{ track: Track; year: number | null } | null>(null);

  useEffect(() => {
    if (!track) return;

    const controller = new AbortController();
    let done = false;

    const finish = (year: number | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      setResult({ track, year });
    };

    const timer = setTimeout(() => {
      finish(null);
      controller.abort();
    }, MAX_LOOKUP_MS);

    findOriginalReleaseYear(track, controller.signal).then(finish);

    return () => {
      done = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [track]);

  const current = result !== null && result.track === track ? result : null;

  return { year: current?.year ?? null, pending: track !== null && current === null };
};
