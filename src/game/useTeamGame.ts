import { useReducer } from 'react';
import { Track } from '../types/spotify';
import { TeamId, gameReducer, initGame, otherTeam } from './gameReducer';

/** Typed action facade over the pure game reducer. */
export const useTeamGame = () => {
  const [state, dispatch] = useReducer(gameReducer, undefined, initGame);

  return {
    state,
    startGame: () => dispatch({ type: 'startGame' }),
    moveCard: (team: TeamId, dir: -1 | 1) => dispatch({ type: 'moveCard', team, dir }),
    betSong: (team: TeamId) => dispatch({ type: 'betSong', team }),
    challenge: () => dispatch({ type: 'challenge' }),
    reveal: (track: Track) => dispatch({ type: 'reveal', track }),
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
  };
};
