import { Track } from '../types/spotify';
import { getReleaseYear } from '../utils/date';

// House rules (see HowToPlay): first team with 10 timeline cards wins (the
// default — adjustable per game), everyone starts with 2 coins.
export const WINNING_CARDS = 10;
export const STARTING_COINS = 2;
export const BUY_CARD_COST = 3;

export interface TimelineCard {
  /** null = a track-less year card (start anchor or bought bonus card). */
  track: Track | null;
  year: number;
  /** undefined = a won song. Anchors don't score; bonus cards do. */
  kind?: 'anchor' | 'bonus';
}

/** What the players choose before a game starts. */
export interface GameSettings {
  teamNames: [string, string];
  winningCards: number;
}

export const DEFAULT_SETTINGS: GameSettings = {
  teamNames: ['Team 1', 'Team 2'],
  winningCards: WINNING_CARDS,
};

export interface TeamState {
  name: string;
  coins: number;
  /** Sorted ascending by year (the UI renders it newest-first). */
  timeline: TimelineCard[];
}

export type TeamId = 0 | 1;
export type GamePhase = 'placing' | 'revealed' | 'gameover';

export interface GameState {
  teams: [TeamState, TeamState];
  /** Scoring cards needed to win this game. */
  winningCards: number;
  activeTeam: TeamId;
  phase: GamePhase;
  /** Active team's chosen slot for the blank card: 0..timeline.length. */
  placementIndex: number;
  /** Team that bet a coin on knowing title + artist this round. */
  songBet: TeamId | null;
  songBetResolved: boolean;
  /** Opponent's year challenge: their own blank-card slot. */
  challenge: { challenger: TeamId; index: number } | null;
  lastReveal: {
    year: number | null;
    activeCorrect: boolean;
    challengerWon: boolean;
    /** The players overruled the looked-up year with their own. */
    yearChanged?: boolean;
  } | null;
  winner: TeamId | null;
}

export type GameAction =
  /** Without settings (rematch) the current names and card goal are kept. */
  | { type: 'startGame'; settings?: GameSettings }
  | { type: 'moveCard'; team: TeamId; dir: -1 | 1 }
  | { type: 'moveCardTo'; team: TeamId; index: number }
  | { type: 'betSong'; team: TeamId }
  | { type: 'challenge' }
  | { type: 'buyCard'; team: TeamId; year: number }
  | { type: 'skipSong' }
  | { type: 'skipTurn' }
  /** originalYear: oldest year of an older release of the same song, if known. */
  | { type: 'reveal'; track: Track; originalYear?: number | null }
  /** The players know better: re-judge the revealed round with their year. */
  | { type: 'changeYear'; track: Track; year: number }
  | { type: 'resolveSongBet'; correct: boolean }
  | { type: 'nextRound' };

export const otherTeam = (team: TeamId): TeamId => (team === 0 ? 1 : 0);

/** Songs and bought bonus cards score; only the start anchor doesn't. */
export const scoreCount = (team: TeamState): number =>
  team.timeline.filter((card) => card.kind !== 'anchor').length;

/** True once a team has reached the card goal — the game ends after this round. */
export const hasWinner = (state: GameState): boolean =>
  state.teams.some((team) => scoreCount(team) >= state.winningCards);

/** Coins a team can still spend: an open song bet keeps its coin reserved. */
export const spendableCoins = (state: GameState, team: TeamId): number =>
  state.teams[team].coins - (state.songBet === team && !state.songBetResolved ? 1 : 0);

// 1970 through the current year — the range most deck songs come from, so
// anchor and bonus years land amid the action
const MIN_RANDOM_YEAR = 1970;

export const randomTimelineYear = (): number => {
  const currentYear = new Date().getFullYear();
  return MIN_RANDOM_YEAR + Math.floor(Math.random() * (currentYear - MIN_RANDOM_YEAR + 1));
};

export const initGame = (
  anchors: [number, number] = [randomTimelineYear(), randomTimelineYear()],
  settings: GameSettings = DEFAULT_SETTINGS
): GameState => ({
  teams: [
    {
      name: settings.teamNames[0],
      coins: STARTING_COINS,
      timeline: [{ track: null, year: anchors[0], kind: 'anchor' }],
    },
    {
      name: settings.teamNames[1],
      coins: STARTING_COINS,
      timeline: [{ track: null, year: anchors[1], kind: 'anchor' }],
    },
  ],
  winningCards: settings.winningCards,
  activeTeam: 0,
  phase: 'placing',
  placementIndex: 1,
  songBet: null,
  songBetResolved: false,
  challenge: null,
  lastReveal: null,
  winner: null,
});

/** A slot is valid when the year fits between both neighbors (ties allowed). */
export const fits = (timeline: TimelineCard[], index: number, year: number): boolean =>
  (index === 0 || timeline[index - 1].year <= year) &&
  (index === timeline.length || year <= timeline[index].year);

const insertCard = (timeline: TimelineCard[], index: number, card: TimelineCard): TimelineCard[] => [
  ...timeline.slice(0, index),
  card,
  ...timeline.slice(index),
];

const removeCard = (timeline: TimelineCard[], index: number): TimelineCard[] => [
  ...timeline.slice(0, index),
  ...timeline.slice(index + 1),
];

/**
 * Judges both placements against the year: a fitting active placement wins
 * the card; otherwise a challenger gets the coin back, plus the card if their
 * own placement fits.
 */
const scorePlacements = (
  state: GameState,
  track: Track,
  year: number
): { teams: GameState['teams']; lastReveal: NonNullable<GameState['lastReveal']> } => {
  const card: TimelineCard = { track, year };
  const teams: [TeamState, TeamState] = [...state.teams];

  const active = teams[state.activeTeam];
  const activeCorrect = fits(active.timeline, state.placementIndex, year);

  if (activeCorrect) {
    teams[state.activeTeam] = {
      ...active,
      timeline: insertCard(active.timeline, state.placementIndex, card),
    };
  }

  let challengerWon = false;

  if (state.challenge && !activeCorrect) {
    // Active team was wrong: the challenger gets the coin back, and wins
    // the song too if their own placement fits. (If the active team was
    // right, the challenge coin stays lost — house rule.)
    const { challenger, index } = state.challenge;
    const challengerTeam = teams[challenger];

    if (fits(challengerTeam.timeline, index, year)) {
      challengerWon = true;
      teams[challenger] = {
        ...challengerTeam,
        coins: challengerTeam.coins + 1,
        timeline: insertCard(challengerTeam.timeline, index, card),
      };
    } else {
      teams[challenger] = { ...challengerTeam, coins: challengerTeam.coins + 1 };
    }
  }

  return { teams, lastReveal: { year, activeCorrect, challengerWon } };
};

/** First slot whose successor is younger — keeps the timeline sorted. */
const sortedInsertIndex = (timeline: TimelineCard[], year: number): number => {
  const index = timeline.findIndex((card) => card.year > year);
  return index === -1 ? timeline.length : index;
};

const clamp = (value: number, max: number): number => Math.min(Math.max(value, 0), max);

const parseYear = (track: Track): number | null => {
  const year = Number(getReleaseYear(track.album.release_date));
  return Number.isFinite(year) ? year : null;
};

export const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'startGame':
      return initGame(
        undefined,
        action.settings ?? {
          teamNames: [state.teams[0].name, state.teams[1].name],
          winningCards: state.winningCards,
        }
      );

    case 'moveCard': {
      if (state.phase !== 'placing') return state;

      if (action.team === state.activeTeam) {
        const max = state.teams[state.activeTeam].timeline.length;
        return { ...state, placementIndex: clamp(state.placementIndex + action.dir, max) };
      }

      if (state.challenge && action.team === state.challenge.challenger) {
        const max = state.teams[state.challenge.challenger].timeline.length;
        return {
          ...state,
          challenge: { ...state.challenge, index: clamp(state.challenge.index + action.dir, max) },
        };
      }

      return state;
    }

    case 'moveCardTo': {
      // Same rules as moveCard, but with an absolute slot (used by dragging).
      // The index comes from pointer math — reject non-integers defensively.
      if (state.phase !== 'placing' || !Number.isInteger(action.index)) return state;

      if (action.team === state.activeTeam) {
        const max = state.teams[state.activeTeam].timeline.length;
        return { ...state, placementIndex: clamp(action.index, max) };
      }

      if (state.challenge && action.team === state.challenge.challenger) {
        const max = state.teams[state.challenge.challenger].timeline.length;
        return { ...state, challenge: { ...state.challenge, index: clamp(action.index, max) } };
      }

      return state;
    }

    case 'betSong': {
      if (state.phase !== 'placing' || state.songBet !== null) return state;
      // Only the team whose turn it is may bet on the song
      if (action.team !== state.activeTeam) return state;
      if (state.teams[action.team].coins < 1) return state;

      return { ...state, songBet: action.team };
    }

    case 'challenge': {
      if (state.phase !== 'placing' || state.challenge !== null) return state;

      const challenger = otherTeam(state.activeTeam);
      if (state.teams[challenger].coins < 1) return state;

      const teams: [TeamState, TeamState] = [...state.teams];
      teams[challenger] = { ...teams[challenger], coins: teams[challenger].coins - 1 };

      return {
        ...state,
        teams,
        challenge: { challenger, index: teams[challenger].timeline.length },
      };
    }

    case 'buyCard': {
      if (state.phase !== 'placing') return state;
      if (spendableCoins(state, action.team) < BUY_CARD_COST) return state;

      const team = state.teams[action.team];
      const index = sortedInsertIndex(team.timeline, action.year);

      const teams: [TeamState, TeamState] = [...state.teams];
      teams[action.team] = {
        ...team,
        coins: team.coins - BUY_CARD_COST,
        timeline: insertCard(team.timeline, index, {
          track: null,
          year: action.year,
          kind: 'bonus',
        }),
      };

      // Keep a pending blank card between the same neighbors
      let placementIndex = state.placementIndex;
      if (action.team === state.activeTeam && index <= placementIndex) {
        placementIndex += 1;
      }

      let challenge = state.challenge;
      if (challenge && action.team === challenge.challenger && index <= challenge.index) {
        challenge = { ...challenge, index: challenge.index + 1 };
      }

      return { ...state, teams, placementIndex, challenge };
    }

    case 'skipSong': {
      // The song is unusable — a new one gets drawn for the same round.
      // A song-bet claim referred to the discarded song, so it's cleared
      // (no coins had moved); a challenge bets on the placement, not the
      // song, so it (and its staked coin) stays.
      if (state.phase !== 'placing') return state;

      return { ...state, songBet: null };
    }

    case 'skipTurn': {
      // Escape hatch when something goes wrong mid-round: nobody gains or
      // loses anything, the turn simply passes.
      if (state.phase !== 'placing') return state;

      const teams: [TeamState, TeamState] = [...state.teams];

      if (state.challenge) {
        const { challenger } = state.challenge;
        teams[challenger] = { ...teams[challenger], coins: teams[challenger].coins + 1 };
      }

      const nextTeam = otherTeam(state.activeTeam);

      return {
        ...state,
        teams,
        activeTeam: nextTeam,
        placementIndex: teams[nextTeam].timeline.length,
        songBet: null,
        songBetResolved: false,
        challenge: null,
        lastReveal: null,
      };
    }

    case 'reveal': {
      if (state.phase !== 'placing') return state;

      // Songs re-released on newer albums carry the wrong (newer) album year —
      // the original release year is the one the game is about, so the older
      // of the two scores and lands on the timeline card.
      const albumYear = parseYear(action.track);
      const originalYear = action.originalYear ?? null;
      const year =
        albumYear === null
          ? originalYear
          : originalYear === null
            ? albumYear
            : Math.min(albumYear, originalYear);

      // Void round: no usable release year — refund the challenge coin,
      // cancel the song bet, nothing else changes.
      if (year === null) {
        const teams: [TeamState, TeamState] = [...state.teams];

        if (state.challenge) {
          const { challenger } = state.challenge;
          teams[challenger] = { ...teams[challenger], coins: teams[challenger].coins + 1 };
        }

        return {
          ...state,
          teams,
          phase: 'revealed',
          songBet: null,
          songBetResolved: true,
          challenge: null,
          lastReveal: { year: null, activeCorrect: false, challengerWon: false },
        };
      }

      return {
        ...state,
        ...scorePlacements(state, action.track, year),
        phase: 'revealed',
        songBetResolved: state.songBet === null,
      };
    }

    case 'changeYear': {
      // The players overrule the looked-up year: take back what the reveal
      // handed out, then judge both placements again with their year. The
      // song bet is about title and artist, so it stays untouched.
      if (state.phase !== 'revealed' || !state.lastReveal) return state;
      if (!Number.isInteger(action.year) || action.year === state.lastReveal.year) return state;

      const { activeCorrect, challengerWon } = state.lastReveal;
      const teams: [TeamState, TeamState] = [...state.teams];

      if (activeCorrect) {
        const active = teams[state.activeTeam];
        teams[state.activeTeam] = {
          ...active,
          timeline: removeCard(active.timeline, state.placementIndex),
        };
      } else if (state.challenge) {
        const { challenger, index } = state.challenge;
        const challengerTeam = teams[challenger];
        teams[challenger] = {
          ...challengerTeam,
          coins: challengerTeam.coins - 1,
          timeline: challengerWon
            ? removeCard(challengerTeam.timeline, index)
            : challengerTeam.timeline,
        };
      }

      const rescored = scorePlacements({ ...state, teams }, action.track, action.year);

      return {
        ...state,
        teams: rescored.teams,
        lastReveal: { ...rescored.lastReveal, yearChanged: true },
      };
    }

    case 'resolveSongBet': {
      if (state.phase !== 'revealed' || state.songBet === null || state.songBetResolved) return state;

      const teams: [TeamState, TeamState] = [...state.teams];
      teams[state.songBet] = {
        ...teams[state.songBet],
        coins: teams[state.songBet].coins + (action.correct ? 1 : -1),
      };

      return { ...state, teams, songBetResolved: true };
    }

    case 'nextRound': {
      if (state.phase !== 'revealed' || !state.songBetResolved) return state;

      if (hasWinner(state)) {
        // Both teams can cross the line in one round (a win plus a bought
        // card): more cards win, and a tie goes to the team whose turn it was.
        const other = otherTeam(state.activeTeam);
        const winner =
          scoreCount(state.teams[other]) > scoreCount(state.teams[state.activeTeam])
            ? other
            : state.activeTeam;

        return { ...state, phase: 'gameover', winner };
      }

      const nextTeam = otherTeam(state.activeTeam);

      return {
        ...state,
        activeTeam: nextTeam,
        phase: 'placing',
        placementIndex: state.teams[nextTeam].timeline.length,
        songBet: null,
        songBetResolved: false,
        challenge: null,
        lastReveal: null,
      };
    }

    default:
      return state;
  }
};
