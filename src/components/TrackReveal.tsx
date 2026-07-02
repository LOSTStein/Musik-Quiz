import React from 'react';
import { Track } from '../types/spotify';
import { formatReleaseDate, getReleaseYear } from '../utils/date';

const Separator: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-px h-16 bg-[#18d860] mx-2 ${className}`}></div>
);

const RevealField: React.FC<{ label: string; className?: string; children: React.ReactNode }> = ({
  label,
  className = '',
  children,
}) => (
  <div className={`flex-1 text-center px-4 ${className}`}>
    <div className="text-white text-sm font-medium mb-1">{label}</div>
    <div className="text-[#18d860] text-lg font-medium">{children}</div>
  </div>
);

const TrackReveal: React.FC<{ track: Track; revealed: boolean }> = ({ track, revealed }) => {
  if (!revealed) {
    return (
      <div className="flex justify-center w-full mt-8">
        <p className="text-gray-500 italic text-lg">Track information is hidden</p>
      </div>
    );
  }

  const showAlbum = track.album.name !== track.name;

  return (
    <div className="flex justify-center w-full mt-8">
      <div className="flex items-center justify-center w-full max-w-6xl">
        <RevealField label="Artist:">{track.artists.map((artist) => artist.name).join(', ')}</RevealField>

        <Separator />

        {/* Release year is the goal of the game — biggest and in the middle */}
        <div className="flex-1 text-center px-4">
          <div className="text-white text-sm font-medium mb-1">Release Year:</div>
          <div className="text-[#18d860] text-2xl font-bold">{getReleaseYear(track.album.release_date)}</div>
          <div className="text-[#18d860]/70 text-sm hidden md:block">
            {formatReleaseDate(track.album.release_date)}
          </div>
        </div>

        <Separator />

        <RevealField label="Song:">{track.name}</RevealField>

        {showAlbum && (
          <>
            <Separator className="hidden md:block" />
            <RevealField label="Album:" className="hidden md:block">
              {track.album.name}
            </RevealField>
          </>
        )}
      </div>
    </div>
  );
};

export default TrackReveal;
