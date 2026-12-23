// Single owner of the game-related browser storage: the running game (so a
// page reload doesn't end it) and the last used settings.
import { Track, TrackSource } from '../types/spotify';
import { DEFAULT_SETTINGS, GameSettings, GameState } from './gameReducer';

const GAME_KEY = 'hitster_game';
const SETTINGS_KEY = 'hitster_game_settings';

// Bump when GameState changes shape — older saves are then ignored
const VERSION = 1;
// A game left behind for longer than an evening is not resumed
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface SavedGame {
  state: GameState;
  /** The current round's song; null = draw a new one. */
  track: Track | null;
  revealed: boolean;
  revealedOriginalYear: number | null;
  /** Songs heard so far, including the current one. */
  playedIds: string[];
}

interface StoredGame extends SavedGame {
  version: number;
  savedAt: number;
  sourceKey: string;
}

export const getSourceKey = (source: TrackSource): string =>
  source.kind === 'liked' ? 'liked' : `${source.kind}:${source.id}`;

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

const write = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Storage full or blocked: the game goes on, it just can't be resumed
    console.error('Failed to save the game:', error);
  }
};

/** Only one game is kept: starting one in another deck replaces it. */
export const saveGame = (sourceKey: string, game: SavedGame): void =>
  write(GAME_KEY, { ...game, version: VERSION, savedAt: Date.now(), sourceKey });

/** The unfinished game of this deck, if there is a recent one. */
export const loadGame = (sourceKey: string): SavedGame | null => {
  const stored = read(GAME_KEY) as StoredGame | null;

  if (
    !stored ||
    stored.version !== VERSION ||
    stored.sourceKey !== sourceKey ||
    !(Date.now() - stored.savedAt < MAX_AGE_MS) ||
    stored.state?.teams?.length !== 2 ||
    !Array.isArray(stored.playedIds)
  ) {
    return null;
  }

  return stored;
};

export const clearGame = (): void => localStorage.removeItem(GAME_KEY);

export const saveSettings = (settings: GameSettings): void => write(SETTINGS_KEY, settings);

export const loadSettings = (): GameSettings => {
  const stored = read(SETTINGS_KEY) as GameSettings | null;
  const valid = stored?.teamNames?.length === 2 && Number.isInteger(stored.winningCards);
  return valid ? stored : DEFAULT_SETTINGS;
};
