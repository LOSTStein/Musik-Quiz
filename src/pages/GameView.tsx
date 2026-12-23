import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button';
import ErrorScreen from '../components/ErrorScreen';
import GameHeader from '../components/GameHeader';
import HiddenCover from '../components/HiddenCover';
import LoadingScreen from '../components/LoadingScreen';
import PlayButton from '../components/PlayButton';
import ProgressBar from '../components/ProgressBar';
import RoundIconButton from '../components/RoundIconButton';
import { RestartIcon } from '../components/icons';
import TrackReveal from '../components/TrackReveal';
import ChangeYear from '../components/game/ChangeYear';
import GameSetup from '../components/game/GameSetup';
import RoundResult from '../components/game/RoundResult';
import SongBetPrompt from '../components/game/SongBetPrompt';
import TeamActions, { teamActionClass } from '../components/game/TeamActions';
import Timeline from '../components/game/Timeline';
import VictoryScreen from '../components/game/VictoryScreen';
import { BUY_CARD_COST, GameSettings, TeamId, hasWinner, scoreCount } from '../game/gameReducer';
import {
  clearGame,
  getSourceKey,
  loadGame,
  loadSettings,
  saveGame,
  saveSettings,
} from '../game/gameStorage';
import { useTeamGame } from '../game/useTeamGame';
import { useOriginalYear } from '../hooks/useOriginalYear';
import { useRandomTrack } from '../hooks/useRandomTrack';
import { useSpotifyPlayer } from '../hooks/useSpotifyPlayer';
import { TrackSource } from '../types/spotify';

interface GameViewProps {
  sourceKind: TrackSource['kind'];
}

/** One page for playlists, albums and Liked Songs; every deck gets its own board. */
const GameView: React.FC<GameViewProps> = ({ sourceKind }) => {
  const { id } = useParams<{ id: string }>();
  const source: TrackSource =
    sourceKind === 'liked' ? { kind: 'liked' } : { kind: sourceKind, id: id ?? '' };

  return <GameBoard key={getSourceKey(source)} source={source} />;
};

/** The guessing game itself. */
const GameBoard: React.FC<{ source: TrackSource }> = ({ source }) => {
  const navigate = useNavigate();
  const sourceKey = getSourceKey(source);

  // An unfinished team game of this deck continues where it was left
  const [saved] = useState(() => loadGame(sourceKey));

  const { collectionName, track, playedIds, loading, error, exhausted, nextTrack, retry } =
    useRandomTrack(source, saved ?? undefined);
  const {
    playing,
    paused,
    canPlay,
    usingPreview,
    playbackError,
    positionMs,
    durationMs,
    play,
    pause,
    resume,
    restart,
    stop,
  } = useSpotifyPlayer(track);
  const [revealed, setRevealed] = useState<boolean>(saved?.revealed ?? false);
  // The card was clicked while the year lookup was still running
  const [revealRequested, setRevealRequested] = useState<boolean>(false);

  // Frozen at flip time so the reveal panel and the scoring always agree,
  // even if a timed-out lookup is repeated after a page reload
  const { year: originalYear, pending: yearPending } = useOriginalYear(track);
  const [revealedOriginalYear, setRevealedOriginalYear] = useState<number | null>(
    saved?.revealedOriginalYear ?? null
  );

  const hideReveal = () => {
    setRevealed(false);
    setRevealRequested(false);
    setRevealedOriginalYear(null);
  };

  const [gameMode, setGameMode] = useState<boolean>(saved !== null);
  const [showSetup, setShowSetup] = useState<boolean>(false);
  const game = useTeamGame(saved?.state);
  const { state: gameState } = game;

  // Keep the running game in the browser, so a reload doesn't end it. While
  // the next song loads there is no track — the resumed game then draws one.
  useEffect(() => {
    if (!gameMode) return;
    // Resuming: don't overwrite the saved round before its song is back (or
    // when loading it failed)
    if (!track && gameState === saved?.state) return;
    saveGame(sourceKey, { state: gameState, track, revealed, revealedOriginalYear, playedIds });
  }, [gameMode, gameState, track, revealed, revealedOriginalYear, playedIds, sourceKey, saved]);

  const leaveGameMode = () => {
    setGameMode(false);
    clearGame();
  };

  const toggleGameMode = () => {
    if (gameMode) {
      if (window.confirm('End the current game?')) leaveGameMode();
    } else {
      setShowSetup(true);
    }
  };

  const handleStartGame = async (settings: GameSettings) => {
    saveSettings(settings);
    setShowSetup(false);
    game.startGame(settings);
    setGameMode(true);

    // An already revealed song would be a gift for the first team
    const songKnown = revealed;
    hideReveal();
    if (songKnown) {
      await stop();
      await nextTrack();
    }
  };

  const { reveal: revealInGame } = game;
  const reveal = () => {
    setRevealRequested(false);
    setRevealedOriginalYear(originalYear);
    if (gameMode && track) revealInGame(track, originalYear);
    setRevealed(true);
  };

  // Flipping before the lookup has answered would score the album year, which
  // is wrong for compilations — so the flip waits for the answer.
  const handleReveal = () => {
    if (revealed || revealRequested) return;
    if (yearPending) setRevealRequested(true);
    else reveal();
  };

  useEffect(() => {
    if (revealRequested && !yearPending) reveal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealRequested, yearPending]);

  const handleNextTrack = async () => {
    if (gameMode) {
      game.nextRound();
      if (hasWinner(gameState)) return; // VictoryScreen takes over — don't burn a track
    }

    hideReveal();
    await stop();
    await nextTrack();
  };

  const handleNewGame = async () => {
    game.startGame();
    hideReveal();
    await stop();
    await nextTrack();
  };

  // Escape hatches: new song for the same team / pass the turn entirely
  const handleSkipSong = async () => {
    game.skipSong();
    hideReveal();
    await stop();
    await nextTrack();
  };

  const handleSkipTurn = async () => {
    game.skipTurn();
    hideReveal();
    await stop();
    await nextTrack();
  };

  // In game mode the round must be revealed (and a pending song bet resolved)
  // before moving on — skipping without a reveal would desync the board.
  const nextLocked =
    gameMode && (gameState.phase !== 'revealed' || !gameState.songBetResolved);

  const gameModeToggle = (
    <label className="flex items-center gap-2 cursor-pointer select-none shrink-0">
      <span className="text-white text-sm font-medium hidden sm:block">Game Mode</span>
      <button
        role="switch"
        aria-checked={gameMode}
        onClick={toggleGameMode}
        className={`w-11 h-6 rounded-full transition relative ${
          gameMode ? 'bg-[#18d860]' : 'bg-gray-600'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
            gameMode ? 'translate-x-5' : ''
          }`}
        ></span>
      </button>
    </label>
  );

  const teamColumn = (teamId: TeamId) => {
    const isPlacing = gameState.phase === 'placing';
    const blankAt = !isPlacing
      ? undefined
      : gameState.activeTeam === teamId
        ? gameState.placementIndex
        : gameState.challenge?.challenger === teamId
          ? gameState.challenge.index
          : undefined;

    return (
      <div
        className={`flex-1 min-w-0 max-w-[15rem] md:flex-none md:w-44 lg:w-56 xl:w-64 ${
          teamId === 0 ? 'md:order-1' : 'md:order-3'
        }`}
      >
        <button
          className={`${teamActionClass} mb-4`}
          onClick={() => game.buyCard(teamId)}
          disabled={!game.canBuyCard(teamId)}
          title={`Buy a random year card for ${BUY_CARD_COST} coins — it counts toward the cards you need to win`}
        >
          💳 Buy card ({BUY_CARD_COST}🪙)
        </button>
        <Timeline
          team={gameState.teams[teamId]}
          winningCards={gameState.winningCards}
          isActive={gameState.activeTeam === teamId}
          side={teamId === 0 ? 'left' : 'right'}
          blankAt={blankAt}
          onMove={(dir) => game.moveCard(teamId, dir)}
          onMoveTo={(index) => game.moveCardTo(teamId, index)}
        />
        <TeamActions
          canBetSong={game.canBetSong(teamId)}
          onBetSong={() => game.betSong(teamId)}
          hasBet={gameState.songBet === teamId}
          canChallenge={gameState.activeTeam !== teamId ? game.canChallenge : undefined}
          onChallenge={gameState.activeTeam !== teamId ? game.challenge : undefined}
          hasChallenged={gameState.challenge?.challenger === teamId}
        />
      </div>
    );
  };

  if (loading) {
    return <LoadingScreen message={`Loading ${source.kind === 'liked' ? 'Liked Songs' : source.kind}...`} />;
  }

  if (exhausted) {
    if (gameMode) {
      const [songsA, songsB] = [scoreCount(gameState.teams[0]), scoreCount(gameState.teams[1])];
      const winner = songsA === songsB ? null : songsA > songsB ? 0 : 1;

      return (
        <VictoryScreen
          teams={gameState.teams}
          winner={winner}
          deckExhausted
          onExit={() => {
            leaveGameMode();
            navigate('/home');
          }}
        />
      );
    }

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
        actionLabel="Try again"
        onAction={retry}
        secondaryLabel="Back to Home"
        onSecondary={() => navigate('/home')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900">
      <GameHeader title={collectionName} actions={gameModeToggle} />

      <main className="py-8 px-2 sm:px-4">
        {gameMode && gameState.phase === 'placing' && (
          <div className="text-center mb-4">
            <p className="text-white font-medium">
              {gameState.teams[gameState.activeTeam].name}&apos;s turn — place the card in your
              timeline
            </p>
            {gameState.challenge && (
              <p className="text-yellow-300 text-xs mt-1">
                ⚔️ {gameState.teams[gameState.challenge.challenger].name} is challenging — place
                your card too!
              </p>
            )}
          </div>
        )}

        {/* Below md the board stacks: cover + controls on top, both timelines
            side by side beneath (md:contents dissolves the mobile wrapper) */}
        <div
          className={
            gameMode ? 'flex flex-col md:flex-row md:justify-between md:items-start gap-4 md:gap-6 w-full' : ''
          }
        >
          <div className={gameMode ? 'order-1 md:order-2 w-full md:w-auto md:flex-1 md:min-w-0' : ''}>
            {/* key: a new track remounts the card so it never animates backwards */}
            <HiddenCover
              key={track.id}
              revealed={revealed}
              waiting={revealRequested}
              coverUrl={track.album.images[0]?.url}
              onReveal={handleReveal}
              sizeClassName={
                gameMode ? 'w-40 h-40 sm:w-56 sm:h-56 lg:w-72 lg:h-72' : 'w-64 h-64 sm:w-80 sm:h-80'
              }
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

              <Button
                className="px-6 py-3 text-lg disabled:opacity-50"
                onClick={handleNextTrack}
                disabled={nextLocked}
                title={nextLocked ? 'Flip the card (and resolve bets) first' : undefined}
              >
                Next Track
              </Button>
            </div>

            {positionMs !== null && durationMs !== null && (
              <ProgressBar positionMs={positionMs} durationMs={durationMs} />
            )}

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

            {gameMode && gameState.phase === 'revealed' && (
              <>
                <RoundResult state={gameState} />
                {gameState.songBet !== null && !gameState.songBetResolved && (
                  <SongBetPrompt
                    teamName={gameState.teams[gameState.songBet].name}
                    onResolve={game.resolveSongBet}
                  />
                )}
              </>
            )}

            {/* Inside the center column so it sits right below the cover,
                not below the tall timelines */}
            <TrackReveal
              track={track}
              revealed={revealed}
              originalYear={revealedOriginalYear}
              customYear={gameMode && gameState.lastReveal?.yearChanged ? gameState.lastReveal.year : null}
            />

            {gameMode && gameState.phase === 'placing' && (
              <div className="flex justify-center gap-6 mt-6">
                <button
                  className="text-gray-500 hover:text-gray-300 text-xs underline"
                  onClick={handleSkipSong}
                  title="Draw a different song for the same team"
                >
                  ⏭ Skip song
                </button>
                <button
                  className="text-gray-500 hover:text-gray-300 text-xs underline"
                  onClick={handleSkipTurn}
                  title="Pass the turn to the other team (bets are returned)"
                >
                  ↷ Skip to next team
                </button>
              </div>
            )}

            {/* Takes the skip row's place once the card is flipped */}
            {gameMode && gameState.phase === 'revealed' && (
              <ChangeYear onChange={(year) => game.changeYear(track, year)} />
            )}
          </div>

          {gameMode && (
            <div className="order-2 flex justify-center items-start gap-3 w-full md:contents">
              {teamColumn(0)}
              {teamColumn(1)}
            </div>
          )}
        </div>
      </main>

      {showSetup && (
        <GameSetup
          initial={loadSettings()}
          onStart={handleStartGame}
          onCancel={() => setShowSetup(false)}
        />
      )}

      {gameMode && gameState.phase === 'gameover' && (
        <VictoryScreen
          teams={gameState.teams}
          winner={gameState.winner}
          onNewGame={handleNewGame}
          onExit={leaveGameMode}
        />
      )}
    </div>
  );
};

export default GameView;
