import { Track } from '../types/spotify';
import { parseReleaseYearNumber } from './date';

// Spotify decorates re-releases with remaster suffixes: "Song - 2011 Remaster",
// "Song (Remastered 2003)", "Song - Mono / Remastered". Live/Acoustic/Radio
// Edit are NOT stripped — those are different recordings, not re-releases of
// the same one.
const DASH_REMASTER =
  /\s*[-–—]\s*(?:mono\s*\/\s*|stereo\s*\/\s*)?(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?(?:\s+version)?\s*$/i;
const PAREN_REMASTER =
  /\s*[([]\s*(?:mono\s*\/\s*|stereo\s*\/\s*)?(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?(?:\s+version)?\s*[)\]]\s*$/i;

/**
 * Comparison key for "same song": lowercased, whitespace collapsed, remaster
 * suffixes stripped (repeatedly — suffixes stack: "… - Remastered 2011 - Remaster").
 */
export const normalizeTitle = (name: string): string => {
  let title = name;

  for (;;) {
    const stripped = title.replace(DASH_REMASTER, '').replace(PAREN_REMASTER, '');
    if (stripped === title) break;
    title = stripped;
  }

  return title.toLowerCase().replace(/\s+/g, ' ').trim();
};

/** The slice of a Spotify search result that version matching needs. */
export interface VersionCandidate {
  name: string;
  artists: { name: string }[];
  album: { release_date: string };
}

// Guards against data-entry outliers (year 0, placeholder dates far in the future)
const MIN_PLAUSIBLE_YEAR = 1900;

/**
 * Oldest plausible release year among the candidates that are the same song:
 * equal normalized title and at least one artist in common. Null when nothing
 * matches — the caller falls back to the album year.
 */
export const earliestMatchingYear = (track: Track, candidates: VersionCandidate[]): number | null => {
  const title = normalizeTitle(track.name);
  const artistNames = new Set(track.artists.map((artist) => artist.name.toLowerCase()));
  const maxPlausibleYear = new Date().getFullYear() + 1;

  const years = candidates
    .filter(
      (candidate) =>
        normalizeTitle(candidate.name) === title &&
        candidate.artists.some((artist) => artistNames.has(artist.name.toLowerCase()))
    )
    .map((candidate) => parseReleaseYearNumber(candidate.album.release_date))
    .filter(
      (year): year is number =>
        year !== null && year >= MIN_PLAUSIBLE_YEAR && year <= maxPlausibleYear
    );

  return years.length > 0 ? Math.min(...years) : null;
};
