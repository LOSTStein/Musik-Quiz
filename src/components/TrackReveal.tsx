import React from 'react';
import { Track } from '../types/spotify';
import { formatReleaseDate, getReleaseYear, parseReleaseYearNumber } from '../utils/date';

const RevealField: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="text-center max-w-[16rem]">
    <div className="text-white text-sm font-medium mb-1">{label}</div>
    <div className="text-[#18d860] text-lg font-medium">{children}</div>
  </div>
);

/**
 * The revealed track facts. A wrapping flex row: with plenty of space all
 * fields sit on one line; as the viewport (or browser zoom) tightens they
 * flow below each other — 4 → 2×2 → 1 per row — without any breakpoints.
 */
const TrackReveal: React.FC<{
  track: Track;
  revealed: boolean;
  /** Oldest year of an older release of the same song — the year that scored. */
  originalYear: number | null;
  /** A year the players entered themselves — it overrules both of the above. */
  customYear?: number | null;
}> = ({ track, revealed, originalYear, customYear = null }) => {
  if (!revealed) {
    return (
      <div className="flex justify-center w-full mt-8">
        <p className="text-gray-500 italic text-lg">Track information is hidden</p>
      </div>
    );
  }

  const showAlbum = track.album.name !== track.name;
  const albumYear = parseReleaseYearNumber(track.album.release_date);
  const showOriginalYear = originalYear !== null && (albumYear === null || originalYear < albumYear);

  return (
    <div className="flex flex-wrap justify-center items-start gap-x-10 gap-y-4 px-4 w-full mt-8">
      <RevealField label="Artist:">{track.artists.map((artist) => artist.name).join(', ')}</RevealField>

      {/* Release year is the goal of the game — biggest of the fields */}
      <div className="text-center max-w-[16rem]">
        <div className="text-white text-sm font-medium mb-1">Release Year:</div>
        <div className="text-[#18d860] text-2xl font-bold">{getReleaseYear(track.album.release_date)}</div>
        <div className="text-[#18d860]/70 text-sm hidden md:block">
          {formatReleaseDate(track.album.release_date)}
        </div>
        {/* The album is a re-release — the original year is the one that scores */}
        {customYear !== null ? (
          <div className="text-amber-400 text-xl font-bold mt-1">Changed to: {customYear}</div>
        ) : (
          showOriginalYear && (
            <div className="text-amber-400 text-xl font-bold mt-1">
              Original release: {originalYear}
            </div>
          )
        )}
      </div>

      <RevealField label="Song:">{track.name}</RevealField>

      {showAlbum && <RevealField label="Album:">{track.album.name}</RevealField>}
    </div>
  );
};

export default TrackReveal;
