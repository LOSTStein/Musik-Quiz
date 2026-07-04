import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button';
import ErrorScreen from '../components/ErrorScreen';
import GameHeader from '../components/GameHeader';
import HiddenCover from '../components/HiddenCover';
import LoadingScreen from '../components/LoadingScreen';
import PlayButton from '../components/PlayButton';
import RoundIconButton from '../components/RoundIconButton';
import { RestartIcon } from '../components/icons';
import TrackReveal from '../components/TrackReveal';
import { useRandomTrack } from '../hooks/useRandomTrack';
import { useSpotifyPlayer } from '../hooks/useSpotifyPlayer';
import { TrackSource } from '../types/spotify';

interface GameViewProps {
  sourceKind: TrackSource['kind'];
}

/** The guessing game itself — one page for playlists, albums and Liked Songs. */
const GameView: React.FC<GameViewProps> = ({ sourceKind }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const source = useMemo<TrackSource>(
    () => (sourceKind === 'liked' ? { kind: 'liked' } : { kind: sourceKind, id: id ?? '' }),
    [sourceKind, id]
  );

  const { collectionName, track, loading, error, exhausted, nextTrack } = useRandomTrack(source);
  const { playing, paused, canPlay, usingPreview, playbackError, play, pause, resume, restart, stop } =
    useSpotifyPlayer(track);
  const [revealed, setRevealed] = useState<boolean>(false);

  const handleNextTrack = async () => {
    setRevealed(false);
    await stop();
    await nextTrack();
  };

  if (loading) {
    return <LoadingScreen message={`Loading ${sourceKind === 'liked' ? 'Liked Songs' : sourceKind}...`} />;
  }

  if (exhausted) {
    return (
      <ErrorScreen
        title="All tracks played! 🎉"
        message={`You have heard every track from "${collectionName}". Go back home and open it again for a new round.`}
        actionLabel="Back to Home"
        onAction={() => navigate('/home')}
      />
    );
  }

  if (error || !track) {
    return (
      <ErrorScreen
        title="Failed to load content"
        message={error}
        actionLabel="Back to Home"
        onAction={() => navigate('/home')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900">
      <GameHeader title={collectionName} />

      <main className="py-8">
        {/* key: a new track remounts the card so it never animates backwards */}
        <HiddenCover
          key={track.id}
          revealed={revealed}
          coverUrl={track.album.images[0]?.url}
          onReveal={() => setRevealed(true)}
        />

        <div className="flex justify-center items-center space-x-6 mt-6">
          {/* Play / Pause / Continue */}
          <PlayButton
            playing={playing}
            disabled={!canPlay}
            title={
              playing
                ? 'Pause'
                : paused
                  ? 'Continue'
                  : usingPreview
                    ? 'Play Preview'
                    : 'Play Full Song'
            }
            onClick={playing ? pause : paused ? resume : play}
          />

          {/* From the beginning — only useful once the song is paused */}
          {paused && (
            <RoundIconButton
              colorClassName="bg-white hover:bg-gray-200 text-[#18d860]"
              title="From Beginning"
              onClick={restart}
            >
              <RestartIcon />
            </RoundIconButton>
          )}

          <Button className="px-6 py-3 text-lg disabled:opacity-50" onClick={handleNextTrack}>
            Next Track
          </Button>
        </div>

        {usingPreview && !track.preview_url && (
          <div className="flex justify-center mt-4">
            <div className="bg-yellow-500 text-black px-4 py-2 rounded-lg text-sm max-w-md text-center">
              No 30-second preview available for this track
            </div>
          </div>
        )}

        {playbackError && (
          <div className="flex justify-center mt-4">
            <div className="bg-red-500/80 text-white px-4 py-2 rounded-lg text-sm max-w-md text-center">
              {playbackError}
            </div>
          </div>
        )}

        <TrackReveal track={track} revealed={revealed} />
      </main>
    </div>
  );
};

export default GameView;
