import { useEffect, useState } from 'react';
import { findOriginalReleaseYear } from '../services/spotifyApi';
import { Track } from '../types/spotify';

/**
 * Oldest known release year of an older version of the current track (same
 * title + artist), fetched once per track. Null while loading or when no
 * older version exists — callers fall back to the album year.
 */
export const useOriginalYear = (track: Track | null): number | null => {
  const [originalYear, setOriginalYear] = useState<number | null>(null);

  useEffect(() => {
    setOriginalYear(null);
    if (!track) return;

    let cancelled = false;
    const controller = new AbortController();

    findOriginalReleaseYear(track, controller.signal).then((year) => {
      if (!cancelled) setOriginalYear(year);
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [track]);

  return originalYear;
};
