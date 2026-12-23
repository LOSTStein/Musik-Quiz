import {
  BUY_CARD_COST,
  GameAction,
  GameState,
  STARTING_COINS,
  WINNING_CARDS,
  fits,
  gameReducer,
  initGame,
  scoreCount,
} from './gameReducer';
import { Track } from '../types/spotify';

const track = (releaseDate: string, id = 'x'): Track => ({
  id,
  name: `Song ${id}`,
  uri: `spotify:track:${id}`,
  duration_ms: 200_000,
  preview_url: null,
  artists: [{ name: 'Artist' }],
  album: { name: 'Album', images: [], release_date: releaseDate },
});

const run = (state: GameState, ...actions: GameAction[]): GameState =>
  actions.reduce(gameReducer, state);

/** Fresh game with deterministic anchor years. */
const game = (anchorA = 1950, anchorB = 1950): GameState => initGame([anchorA, anchorB]);

/** Replaces a team's timeline with n song cards (years 1950, 1951, …). */
const withCards = (state: GameState, team: 0 | 1, n: number): GameState => {
  const timeline = Array.from({ length: n }, (_, i) => ({
    track: track(`${1950 + i}`),
    year: 1950 + i,
  }));
  const teams = [...state.teams] as GameState['teams'];
  teams[team] = { ...teams[team], timeline };
  return { ...state, teams, placementIndex: team === state.activeTeam ? 0 : state.placementIndex };
};

describe('initGame', () => {
  it('starts with two coins each and one random anchor card per team', () => {
    const state = initGame([1975, 1988]);
    expect(state.teams[0].coins).toBe(STARTING_COINS);
    expect(state.teams[0].timeline).toEqual([{ track: null, year: 1975, kind: 'anchor' }]);
    expect(state.teams[1].timeline).toEqual([{ track: null, year: 1988, kind: 'anchor' }]);
    expect(state.activeTeam).toBe(0);
    expect(state.phase).toBe('placing');
    expect(state.placementIndex).toBe(1); // slot above the anchor
  });

  it('draws anchors from 1970 through the current year when not provided', () => {
    const state = initGame();
    for (const team of state.teams) {
      expect(team.timeline).toHaveLength(1);
      expect(team.timeline[0].track).toBeNull();
      expect(team.timeline[0].year).toBeGreaterThanOrEqual(1970);
      expect(team.timeline[0].year).toBeLessThanOrEqual(new Date().getFullYear());
    }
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
  it('correct placement against the anchor adds the card', () => {
    // anchor 1950, default slot above it → 1994 fits
    const state = run(game(), { type: 'reveal', track: track('1994') });
    expect(state.phase).toBe('revealed');
    expect(state.lastReveal?.activeCorrect).toBe(true);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950, 1994]);
    expect(scoreCount(state.teams[0])).toBe(1); // anchor doesn't count
  });

  it('wrong placement against the anchor discards the card', () => {
    // anchor 2000, slot above it → 1994 does not fit
    const state = run(game(2000), { type: 'reveal', track: track('1994') });
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.teams[0].timeline).toHaveLength(1);
  });

  it('moveCard moves and clamps the placement slot', () => {
    let state = withCards(game(), 0, 2); // song years 1950, 1951; slot reset to 0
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

  it('moveCardTo jumps straight to a slot and clamps out-of-range targets', () => {
    let state = withCards(game(), 0, 2); // 2 song cards, slots 0..2, slot at 0
    state = run(state, { type: 'moveCardTo', team: 0, index: 2 });
    expect(state.placementIndex).toBe(2);

    state = run(state, { type: 'moveCardTo', team: 0, index: -5 });
    expect(state.placementIndex).toBe(0);

    state = run(state, { type: 'moveCardTo', team: 0, index: 99 });
    expect(state.placementIndex).toBe(2);
  });

  it('moveCardTo moves the challenger blank, ignores bystanders and bad input', () => {
    let state = run(game(), { type: 'challenge' }); // team 1 challenges, index at end
    state = run(state, { type: 'moveCardTo', team: 1, index: 0 });
    expect(state.challenge?.index).toBe(0);

    // Non-integer indices (broken pointer math) must not corrupt the slot
    const nan = gameReducer(state, { type: 'moveCardTo', team: 0, index: NaN });
    expect(nan).toBe(state);

    // Outside the placing phase it's a no-op
    const revealed = run(state, { type: 'reveal', track: track('1994') });
    expect(gameReducer(revealed, { type: 'moveCardTo', team: 0, index: 1 })).toBe(revealed);
  });

  it('double reveal is a no-op', () => {
    const once = run(game(), { type: 'reveal', track: track('1994') });
    const twice = run(once, { type: 'reveal', track: track('1994') });
    expect(twice).toBe(once);
  });

  it('an older original release year overrides the album year for scoring', () => {
    // anchor 2000, slot above it → album year 2011 would fit, but the
    // original 1975 does not
    const state = run(game(2000), {
      type: 'reveal',
      track: track('2011'),
      originalYear: 1975,
    });
    expect(state.lastReveal?.year).toBe(1975);
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.teams[0].timeline).toHaveLength(1);
  });

  it('the timeline card carries the original year', () => {
    const state = run(game(1950), { type: 'reveal', track: track('2011'), originalYear: 1975 });
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950, 1975]);
  });

  it('a newer "original" year is ignored — the older year always scores', () => {
    const state = run(game(1950), { type: 'reveal', track: track('1994'), originalYear: 2005 });
    expect(state.lastReveal?.year).toBe(1994);
  });

  it('the original year rescues a track without an album release year', () => {
    const state = run(game(1950), { type: 'reveal', track: track(''), originalYear: 1980 });
    expect(state.lastReveal?.year).toBe(1980);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950, 1980]);
  });

  it('a track without a release year voids the round and refunds the challenge', () => {
    let state = run(game(), { type: 'betSong', team: 0 }, { type: 'challenge' });
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1);

    state = run(state, { type: 'reveal', track: track('') });
    expect(state.phase).toBe('revealed');
    expect(state.lastReveal?.year).toBeNull();
    expect(state.teams[0].timeline).toHaveLength(1); // anchor only
    expect(state.teams[1].coins).toBe(STARTING_COINS); // refunded
    expect(state.songBet).toBeNull(); // cancelled
    expect(state.songBetResolved).toBe(true);
  });
});

describe('changeYear', () => {
  it('a wrong placement becomes right and wins the card with the new year', () => {
    // anchor 2000, slot above it → 1994 is wrong, 2005 fits
    const song = track('1994');
    const state = run(game(2000), { type: 'reveal', track: song }, { type: 'changeYear', track: song, year: 2005 });
    expect(state.phase).toBe('revealed');
    expect(state.lastReveal).toEqual({ year: 2005, activeCorrect: true, challengerWon: false, yearChanged: true });
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([2000, 2005]);
    expect(state.teams[0].timeline[1].track).toBe(song);
  });

  it('a right placement becomes wrong and loses the card again', () => {
    // anchor 1950, slot above it → 1994 fits, 1940 does not
    const song = track('1994');
    const state = run(game(), { type: 'reveal', track: song }, { type: 'changeYear', track: song, year: 1940 });
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950]);
  });

  it('a placement that stays right keeps one card, with the new year', () => {
    const song = track('1994');
    const state = run(
      game(),
      { type: 'reveal', track: song },
      { type: 'changeYear', track: song, year: 1980 },
      { type: 'changeYear', track: song, year: 1985 } // can be corrected again
    );
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950, 1985]);
  });

  it('hands the song and the coin to the challenger when the active team turns wrong', () => {
    // Active anchor 1970, challenger anchor 1950, both slots above the anchor:
    // 1994 fits for the active team, 1960 only for the challenger
    const song = track('1994');
    let state = run(game(1970, 1950), { type: 'challenge' }, { type: 'reveal', track: song });
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1); // challenge lost

    state = run(state, { type: 'changeYear', track: song, year: 1960 });
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.lastReveal?.challengerWon).toBe(true);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1970]);
    expect(state.teams[1].timeline.map((c) => c.year)).toEqual([1950, 1960]);
    expect(state.teams[1].coins).toBe(STARTING_COINS); // coin back
  });

  it('takes the song and the coin from the challenger when the active team turns right', () => {
    const song = track('1960');
    let state = run(game(1970, 1950), { type: 'challenge' }, { type: 'reveal', track: song });
    expect(state.lastReveal?.challengerWon).toBe(true);

    state = run(state, { type: 'changeYear', track: song, year: 1994 });
    expect(state.lastReveal?.activeCorrect).toBe(true);
    expect(state.lastReveal?.challengerWon).toBe(false);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1970, 1994]);
    expect(state.teams[1].timeline.map((c) => c.year)).toEqual([1950]);
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1); // challenge lost after all
  });

  it('leaves the song bet alone, resolved or not', () => {
    const song = track('1994');
    const bet = run(game(), { type: 'betSong', team: 0 }, { type: 'reveal', track: song });

    const pending = run(bet, { type: 'changeYear', track: song, year: 1980 });
    expect(pending.songBetResolved).toBe(false);

    const resolved = run(
      bet,
      { type: 'resolveSongBet', correct: true },
      { type: 'changeYear', track: song, year: 1980 }
    );
    expect(resolved.songBetResolved).toBe(true);
    expect(resolved.teams[0].coins).toBe(STARTING_COINS + 1);
  });

  it('gives a round without a release year a year to score with', () => {
    const song = track('');
    const state = run(game(), { type: 'reveal', track: song }, { type: 'changeYear', track: song, year: 1980 });
    expect(state.lastReveal?.year).toBe(1980);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950, 1980]);
  });

  it('is a no-op before the reveal, for the same year and for bad input', () => {
    const song = track('1994');
    const placing = game();
    expect(gameReducer(placing, { type: 'changeYear', track: song, year: 1980 })).toBe(placing);

    const revealed = run(placing, { type: 'reveal', track: song });
    expect(gameReducer(revealed, { type: 'changeYear', track: song, year: 1994 })).toBe(revealed);
    expect(gameReducer(revealed, { type: 'changeYear', track: song, year: NaN })).toBe(revealed);
  });
});

describe('song bet', () => {
  it('correct resolution pays +1, incorrect costs -1', () => {
    const bet = run(game(), { type: 'betSong', team: 0 }, { type: 'reveal', track: track('1994') });
    expect(bet.songBetResolved).toBe(false);

    const won = run(bet, { type: 'resolveSongBet', correct: true });
    expect(won.teams[0].coins).toBe(STARTING_COINS + 1);

    const lost = run(bet, { type: 'resolveSongBet', correct: false });
    expect(lost.teams[0].coins).toBe(STARTING_COINS - 1);
  });

  it('only the active team may bet on the song', () => {
    const state = game(); // team 0 is active
    expect(gameReducer(state, { type: 'betSong', team: 1 })).toBe(state);
  });

  it('requires a coin, and only one bet per round', () => {
    let broke = game();
    broke = { ...broke, teams: [{ ...broke.teams[0], coins: 0 }, broke.teams[1]] };
    expect(gameReducer(broke, { type: 'betSong', team: 0 })).toBe(broke); // broke team

    const first = run(game(), { type: 'betSong', team: 0 });
    expect(run(first, { type: 'betSong', team: 0 }).songBet).toBe(0); // slot taken
  });

  it('blocks nextRound until resolved', () => {
    const state = run(game(), { type: 'betSong', team: 0 }, { type: 'reveal', track: track('1994') });
    expect(gameReducer(state, { type: 'nextRound' })).toBe(state);
    const resolved = run(state, { type: 'resolveSongBet', correct: true }, { type: 'nextRound' });
    expect(resolved.phase).toBe('placing');
  });
});

describe('challenge', () => {
  it('costs a coin and only the opponent can challenge once', () => {
    const state = run(game(), { type: 'challenge' });
    expect(state.challenge?.challenger).toBe(1);
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1);
    expect(run(state, { type: 'challenge' })).toEqual(state); // second challenge no-op

    let broke = game();
    broke = { ...broke, teams: [broke.teams[0], { ...broke.teams[1], coins: 0 }] };
    expect(gameReducer(broke, { type: 'challenge' })).toBe(broke);
  });

  it('active team correct → challenger coin stays lost, no card', () => {
    const state = run(game(), { type: 'challenge' }, { type: 'reveal', track: track('1994') });
    expect(state.lastReveal?.activeCorrect).toBe(true);
    expect(state.lastReveal?.challengerWon).toBe(false);
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1);
    expect(state.teams[1].timeline).toHaveLength(1); // anchor only
  });

  it('active wrong + challenger correct → challenger wins the song and the coin back', () => {
    // Active team: anchor 2000, slot above it → 1990 wrong.
    // Challenger: anchor 1950, default slot above it → 1990 fits.
    const state = run(game(2000, 1950), { type: 'challenge' }, { type: 'reveal', track: track('1990') });
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.lastReveal?.challengerWon).toBe(true);
    expect(state.teams[1].coins).toBe(STARTING_COINS);
    expect(state.teams[1].timeline.map((c) => c.year)).toEqual([1950, 1990]);
  });

  it('both wrong → coin refunded, no card', () => {
    // Active anchor 2000 (slot above → wrong for 1990); challenger anchor 1950,
    // moved below the anchor → also wrong for 1990.
    const state = run(
      game(2000, 1950),
      { type: 'challenge' },
      { type: 'moveCard', team: 1, dir: -1 },
      { type: 'reveal', track: track('1990') }
    );
    expect(state.lastReveal?.activeCorrect).toBe(false);
    expect(state.lastReveal?.challengerWon).toBe(false);
    expect(state.teams[1].coins).toBe(STARTING_COINS);
    expect(state.teams[1].timeline).toHaveLength(1);
  });
});

describe('buyCard', () => {
  const richGame = (anchor = 1950): GameState => {
    const state = game(anchor);
    return { ...state, teams: [{ ...state.teams[0], coins: BUY_CARD_COST }, state.teams[1]] };
  };

  it('inserts a sorted bonus year card for 3 coins that counts toward the win', () => {
    const state = run(richGame(), { type: 'buyCard', team: 0, year: 1990 });
    expect(state.teams[0].coins).toBe(0);
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1950, 1990]);
    expect(state.teams[0].timeline[1].kind).toBe('bonus');
    expect(scoreCount(state.teams[0])).toBe(1); // bonus cards score
  });

  it('a bought tenth card wins the game at the next round change', () => {
    let state = withCards(richGame(), 0, WINNING_CARDS - 1); // 9 songs
    state = run(state, { type: 'buyCard', team: 0, year: 1990 });
    expect(scoreCount(state.teams[0])).toBe(WINNING_CARDS);

    state = run(state, { type: 'reveal', track: track('1800') }, { type: 'nextRound' });
    expect(state.phase).toBe('gameover');
    expect(state.winner).toBe(0);
  });

  it('requires 3 coins and the placing phase', () => {
    const poor = game(); // only 2 coins
    expect(gameReducer(poor, { type: 'buyCard', team: 0, year: 1990 })).toBe(poor);

    let revealed = run(richGame(), { type: 'reveal', track: track('1994') });
    expect(gameReducer(revealed, { type: 'buyCard', team: 0, year: 1990 })).toBe(revealed);
  });

  it('keeps the pending blank card between the same neighbors', () => {
    // Anchor 1980, blank at slot 1 (above the anchor); buying 1960 inserts
    // below the anchor, so the blank must shift to slot 2
    const state = run(richGame(1980), { type: 'buyCard', team: 0, year: 1960 });
    expect(state.teams[0].timeline.map((c) => c.year)).toEqual([1960, 1980]);
    expect(state.placementIndex).toBe(2);
  });
});

describe('skipping', () => {
  it('skipSong clears the bet claim but keeps the challenge and all coins', () => {
    let state = run(game(), { type: 'betSong', team: 0 }, { type: 'challenge' });
    state = run(state, { type: 'skipSong' });

    expect(state.phase).toBe('placing');
    expect(state.songBet).toBeNull();
    expect(state.challenge?.challenger).toBe(1); // stays staked
    expect(state.teams[0].coins).toBe(STARTING_COINS);
    expect(state.teams[1].coins).toBe(STARTING_COINS - 1);
  });

  it('skipTurn passes the turn and refunds a pending challenge coin', () => {
    let state = run(game(), { type: 'betSong', team: 0 }, { type: 'challenge' });
    state = run(state, { type: 'skipTurn' });

    expect(state.activeTeam).toBe(1);
    expect(state.phase).toBe('placing');
    expect(state.placementIndex).toBe(1); // above team 2's anchor
    expect(state.songBet).toBeNull();
    expect(state.challenge).toBeNull();
    expect(state.teams[1].coins).toBe(STARTING_COINS); // refunded
    expect(state.teams[0].timeline).toHaveLength(1); // nobody gained a card
  });

  it('both skips are no-ops outside the placing phase', () => {
    const revealed = run(game(), { type: 'reveal', track: track('1994') });
    expect(gameReducer(revealed, { type: 'skipSong' })).toBe(revealed);
    expect(gameReducer(revealed, { type: 'skipTurn' })).toBe(revealed);
  });
});

describe('rounds and winning', () => {
  it('nextRound passes the turn and resets the slot to the top', () => {
    const state = run(game(), { type: 'reveal', track: track('1994') }, { type: 'nextRound' });
    expect(state.activeTeam).toBe(1);
    expect(state.phase).toBe('placing');
    expect(state.placementIndex).toBe(1); // above team 2's anchor
    expect(state.challenge).toBeNull();
    expect(state.lastReveal).toBeNull();
  });

  it('ten song cards win the game on nextRound', () => {
    let state = withCards(game(), 0, WINNING_CARDS - 1); // 9 songs, slot 0
    state = run(state, { type: 'reveal', track: track('1940') }); // before 1950 → correct → 10th song
    state = run(state, { type: 'nextRound' });
    expect(state.phase).toBe('gameover');
    expect(state.winner).toBe(0);
  });

  it('the anchor card does not count toward the ten', () => {
    // 9 songs + 1 anchor = timeline length 10, but only 9 songs → no win
    let state = withCards(game(), 0, WINNING_CARDS - 1);
    const teams = [...state.teams] as GameState['teams'];
    teams[0] = {
      ...teams[0],
      timeline: [{ track: null, year: 1900, kind: 'anchor' as const }, ...teams[0].timeline],
    };
    state = { ...state, teams };
    expect(state.teams[0].timeline).toHaveLength(WINNING_CARDS);
    expect(scoreCount(state.teams[0])).toBe(WINNING_CARDS - 1);

    // wrong placement (slot 0 = before the 1900 anchor) → no card gained
    state = run(state, { type: 'reveal', track: track('1990') }, { type: 'nextRound' });
    expect(state.phase).toBe('placing'); // no gameover
    expect(state.winner).toBeNull();
  });

  it('uses the chosen names and card goal, and keeps them for a rematch', () => {
    const settings = { teamNames: ['Rot', 'Blau'] as [string, string], winningCards: 5 };
    let state = run(game(), { type: 'startGame', settings });
    expect(state.teams.map((team) => team.name)).toEqual(['Rot', 'Blau']);

    state = withCards(state, 0, 4);
    state = run(state, { type: 'reveal', track: track('1950') }, { type: 'nextRound' });
    expect(state.phase).toBe('gameover');
    expect(state.winner).toBe(0);

    const rematch = run(state, { type: 'startGame' });
    expect(rematch.teams.map((team) => team.name)).toEqual(['Rot', 'Blau']);
    expect(rematch.winningCards).toBe(5);
    expect(rematch.phase).toBe('placing');
  });

  it('a tie at the finish goes to the team whose turn it was', () => {
    let state = withCards(withCards(game(), 0, WINNING_CARDS), 1, WINNING_CARDS);
    state = { ...state, activeTeam: 1, phase: 'revealed', songBetResolved: true };
    expect(run(state, { type: 'nextRound' }).winner).toBe(1);
  });

  it('more cards beat the active team when both cross the line', () => {
    let state = withCards(withCards(game(), 0, WINNING_CARDS + 1), 1, WINNING_CARDS);
    state = { ...state, activeTeam: 1, phase: 'revealed', songBetResolved: true };
    expect(run(state, { type: 'nextRound' }).winner).toBe(0);
  });

  it('an open song bet reserves its coin, so buying a card can not go negative', () => {
    const start = game();
    const withCoins = (coins: number): GameState => ({
      ...start,
      teams: [{ ...start.teams[0], coins }, start.teams[1]],
    });
    const actions: GameAction[] = [
      { type: 'betSong', team: 0 },
      { type: 'buyCard', team: 0, year: 1980 },
    ];

    const blocked = run(withCoins(BUY_CARD_COST), ...actions);
    expect(blocked.teams[0].coins).toBe(BUY_CARD_COST);
    expect(blocked.teams[0].timeline).toHaveLength(1);

    const lost = run(
      withCoins(BUY_CARD_COST + 1),
      ...actions,
      { type: 'reveal', track: track('2000') },
      { type: 'resolveSongBet', correct: false }
    );
    expect(lost.teams[0].coins).toBe(0);
  });

  it('startGame resets everything (with fresh anchors)', () => {
    const dirty = run(game(), { type: 'reveal', track: track('1994') });
    const fresh = run(dirty, { type: 'startGame' });
    expect(fresh.phase).toBe('placing');
    expect(fresh.activeTeam).toBe(0);
    expect(fresh.teams[0].coins).toBe(STARTING_COINS);
    expect(scoreCount(fresh.teams[0])).toBe(0);
    expect(fresh.teams[0].timeline).toHaveLength(1); // new anchor
  });
});
