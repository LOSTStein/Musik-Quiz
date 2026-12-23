import { useReducer } from 'react';
import { Track } from '../types/spotify';
import {
  BUY_CARD_COST,
  GameSettings,
  GameState,
  TeamId,
  gameReducer,
  initGame,
  otherTeam,
  randomTimelineYear,
  spendableCoins,
} from './gameReducer';

/** Typed action facade over the pure game reducer; can resume a saved game. */
export const useTeamGame = (savedState?: GameState) => {
  const [state, dispatch] = useReducer(gameReducer, savedState, (saved) => saved ?? initGame());

  return {
    state,
    startGame: (settings?: GameSettings) => dispatch({ type: 'startGame', settings }),
    moveCard: (team: TeamId, dir: -1 | 1) => dispatch({ type: 'moveCard', team, dir }),
    moveCardTo: (team: TeamId, index: number) => dispatch({ type: 'moveCardTo', team, index }),
    betSong: (team: TeamId) => dispatch({ type: 'betSong', team }),
    challenge: () => dispatch({ type: 'challenge' }),
    buyCard: (team: TeamId) => dispatch({ type: 'buyCard', team, year: randomTimelineYear() }),
    skipSong: () => dispatch({ type: 'skipSong' }),
    skipTurn: () => dispatch({ type: 'skipTurn' }),
    reveal: (track: Track, originalYear?: number | null) =>
      dispatch({ type: 'reveal', track, originalYear }),
    changeYear: (track: Track, year: number) => dispatch({ type: 'changeYear', track, year }),
    resolveSongBet: (correct: boolean) => dispatch({ type: 'resolveSongBet', correct }),
    nextRound: () => dispatch({ type: 'nextRound' }),

    canBetSong: (team: TeamId) =>
      state.phase === 'placing' &&
      state.activeTeam === team &&
      state.songBet === null &&
      state.teams[team].coins >= 1,
    canChallenge:
      state.phase === 'placing' &&
      state.challenge === null &&
      state.teams[otherTeam(state.activeTeam)].coins >= 1,
    canBuyCard: (team: TeamId) =>
      state.phase === 'placing' && spendableCoins(state, team) >= BUY_CARD_COST,
  };
};
