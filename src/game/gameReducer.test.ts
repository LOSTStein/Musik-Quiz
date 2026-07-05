import {
  GameAction,
  GameState,
  STARTING_COINS,
  WINNING_CARDS,
  fits,
  gameReducer,
  initGame,
} from './gameReducer';
import { Track } from '../types/spotify';

const track = (releaseDate: string, id = 'x'): Track => ({
  id,
  name: `Song ${id}`,
  uri: `spotify:track:${id}`,
  preview_url: null,
  artists: [{ name: 'Artist' }],
  album: { name: 'Album', images: [], release_date: releaseDate },
});

const run = (state: GameState, ...actions: GameAction[]): GameState =>
  actions.reduce(gameReducer, state);

/** Puts n cards (years 1950, 1951, …) on a team's timeline. */
const withCards = (state: GameState, team: 0 | 1, n: number): GameState => ({
  ...state,
  teams: [
    team === 0
      ? {
          ...state.teams[0],
          timeline: Array.from({ length: n }, (_, i) => ({ track: track(`${1950 + i}`), year: 1950 + i })),
        }
      : state.teams[0],
    team === 1
      ? {
          ...state.teams[1],
          timeline: Array.from({ length: n }, (_, i) => ({ track: track(`${1950 + i}`), year: 1950 + i })),
        }
      : state.teams[1],
  ] as GameState['teams'],
});

describe('initGame', () => {
  it('starts with two teams, two coins, empty timelines, team 1 active', () => {
    const state = initGame();
    expect(state.teams).toHaveLength(2);
    expect(state.teams[0].coins).toBe(STARTING_COINS);
    expect(state.teams[1].coins).toBe(STARTING_COINS);
    expect(state.teams[0].timeline).toHaveLength(0);
    expect(state.activeTeam).toBe(0);
    expect(state.phase).toBe('placing');
  });
});

describe('fits', () => {
  const timeline = [
    { track: track('1980'), year: 1980 },
    { track: track('2000'), year: 2000 },
  ];

  it('always fits on an empty timeline', () => {
    expect(fits([], 0, 1994)).toBe(true);
  });

  it('validates middle and end slots', () => {
    expect(fits(timeline, 1, 1990)).toBe(true); // between 1980 and 2000
    expect(fits(timeline, 0, 1990)).toBe(false); // before 1980
    expect(fits(timeline, 2, 1990)).toBe(false); // after 2000
    expect(fits(timeline, 0, 1970)).toBe(true);
    expect(fits(timeline, 2, 2010)).toBe(true);
  });

  it('allows ties on both sides', () => {
    const one = [{ track: track('1990'), year: 1990 }];
    expect(fits(one, 0, 1990)).toBe(true);
    expect(fits(one, 1, 1990)).toBe(true);
  });
});

describe('placing and reveal', () => {
  it('first card on an empty timeline is always correct', () => {
    const state = run(initGame(), { type: 'reveal', track: track('1994') });
    expect(state.phase).toBe('revealed');
    expect(state.lastReveal?.activeCorrect).toBe(true);
    expect(state.teams[0].timeline).toEqual([{ track: track('1994'), year: 1994 }]);
  });

  it('wrong placement discards the card', () => {
    let state = withCards(initGame(), 0, 2); // years 1950, 1951
    state = run(state, { type: 'reveal', track: track('1940') }); // placementIndex 0? default is 0 → before 1950 → 1940 fits!
    // placementIndex 0 with year 1940 fits (before 1950); use a year that doesn't fit instead
    expect(state.lastReveal?.activeCorrect).toBe(true);

    let wrong = withCards(initGame(), 0, 2);
    wrong = run(wrong, { type: 'reveal', track: track('1990') }); // index 0, before 1950 → wrong
    expect(wrong.lastReveal?.activeCorrect).toBe(false);
    expect(wrong.teams[0].timeline).toHaveLength(2);
  });

  it('moveCard moves and clamps the placement slot', () => {
    let state = withCards(initGame(), 0, 2);
    state = run(
      state,
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 }, // clamped at 2
      { type: 'moveCard', team: 1, dir: 1 } // not their card → no-op
    );
    expect(state.placementIndex).toBe(2);

    state = run(state, { type: 'reveal', track: track('1990') }); // after 1951 → correct
    expect(state.lastReveal?.activeCorrect).toBe(true);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950, 1951, 1990]);
  });

  it('double reveal is a no-op', () => {
    const once = run(initGame(), { type: 'reveal', track: track('1994') });
    const twice = run(once, { type: 'reveal', track: track('1994') });
    expect(twice).toBe(once);
  });

  it('a track without a release year voids the round and refunds the challenge', () => {
    let state = run(initGame(), { type: 'betSong', team: 1 }, { type: 'challenge' });
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1);

    state = run(state, { type: 'reveal', track: track('') });
    expect(state.phase).toBe('revealed');
    expect(state.lastReveal?.year).toBeNull();
    expect(state.teams[0].timeline).toHaveLength(0);
    expect(state.teams[1].coins).toBe(STARTING_COINS); // refunded
    expect(state.songBet).toBeNull(); // cancelled
    expect(state.songBetResolved).toBe(true);
  });
});

describe('song bet', () => {
  it('correct resolution pays +1, incorrect costs -1', () => {
    const bet = run(initGame(), { type: 'betSong', team: 1 }, { type: 'reveal', track: track('1994') });
    expect(bet.songBetResolved).toBe(false);

    const won = run(bet, { type: 'resolveSongBet', correct: true });
    expect(won.teams[1].coins).toBe(STARTING_COINS + 1);

    const lost = run(bet, { type: 'resolveSongBet', correct: false });
    expect(lost.teams[1].coins).toBe(STARTING_COINS - 1);
  });

  it('requires a coin, and only one bet per round', () => {
    let state = initGame();
    state = { ...state, teams: [state.teams[0], { ...state.teams[1], coins: 0 }] };

    expect(gameReducer(state, { type: 'betSong', team: 1 })).toBe(state); // broke team

    const first = run(state, { type: 'betSong', team: 0 });
    expect(run(first, { type: 'betSong', team: 0 }).songBet).toBe(0); // slot taken
  });

  it('blocks nextRound until resolved', () => {
    const state = run(initGame(), { type: 'betSong', team: 0 }, { type: 'reveal', track: track('1994') });
    expect(gameReducer(state, { type: 'nextRound' })).toBe(state);
    const resolved = run(state, { type: 'resolveSongBet', correct: true }, { type: 'nextRound' });
    expect(resolved.phase).toBe('placing');
  });
});

describe('challenge', () => {
  const setup = () => run(initGame(), { type: 'challenge' }); // team 2 challenges team 1

  it('costs a coin and only the opponent can challenge once', () => {
    const state = setup();
    expect(state.challenge?.challenger).toBe(1);
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1);
    expect(run(state, { type: 'challenge' })).toEqual(state); // second challenge no-op

    let broke = initGame();
    broke = { ...broke, teams: [broke.teams[0], { ...broke.teams[1], coins: 0 }] };
    expect(gameReducer(broke, { type: 'challenge' })).toBe(broke);
  });

  it('active team correct → challenger coin stays lost, no card', () => {
    const state = run(setup(), { type: 'reveal', track: track('1994') }); // empty timeline → active correct
    expect(state.lastReveal?.activeCorrect).toBe(true);
    expect(state.lastReveal?.challengerWon).toBe(false);
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1);
    expect(state.teams[1].timeline).toHaveLength(0);
  });

  it('active wrong + challenger correct → challenger wins the song and the coin back', () => {
    let state = withCards(initGame(), 0, 2); // active team has 1950, 1951; placementIndex 0
    state = run(state, { type: 'challenge' }, { type: 'reveal', track: track('1990') });
    // active placed 1990 before 1950 → wrong; challenger's empty timeline → correct
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.lastReveal?.challengerWon).toBe(true);
    expect(state.teams[1].coins).toBe(STARTING_COINS);
    expect(state.teams[1].timeline.map((c) => c.year)).toEqual([1990]);
  });

  it('both wrong → coin refunded, no card', () => {
    let state = withCards(initGame(), 0, 2);
    state = withCards(state, 1, 2); // challenger also has 1950, 1951
    state = run(
      state,
      { type: 'challenge' },
      { type: 'moveCard', team: 1, dir: -1 },
      { type: 'moveCard', team: 1, dir: -1 } // challenger slot 0 → before 1950 → wrong for 1990
    );
    state = run(state, { type: 'reveal', track: track('1990') });
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.lastReveal?.challengerWon).toBe(false);
    expect(state.teams[1].coins).toBe(STARTING_COINS);
    expect(state.teams[1].timeline).toHaveLength(2);
  });
});

describe('rounds and winning', () => {
  it('nextRound passes the turn and resets the slot to the top', () => {
    let state = run(initGame(), { type: 'reveal', track: track('1994') }, { type: 'nextRound' });
    expect(state.activeTeam).toBe(1);
    expect(state.phase).toBe('placing');
    expect(state.placementIndex).toBe(0); // team 2's empty timeline
    expect(state.challenge).toBeNull();
    expect(state.lastReveal).toBeNull();
  });

  it('reaching 10 cards wins the game on nextRound', () => {
    let state = withCards(initGame(), 0, WINNING_CARDS - 1);
    state = run(
      state,
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 },
      { type: 'moveCard', team: 0, dir: 1 } // slot 9 = the very top
    );
    state = run(state, { type: 'reveal', track: track('2020') }, { type: 'nextRound' });
    expect(state.phase).toBe('gameover');
    expect(state.winner).toBe(0);
  });

  it('startGame resets everything', () => {
    const dirty = run(initGame(), { type: 'reveal', track: track('1994') });
    expect(run(dirty, { type: 'startGame' })).toEqual(initGame());
  });
});
