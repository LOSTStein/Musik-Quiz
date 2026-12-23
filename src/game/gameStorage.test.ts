import { DEFAULT_SETTINGS, initGame } from './gameReducer';
import { SavedGame, clearGame, loadGame, loadSettings, saveGame, saveSettings } from './gameStorage';

const saved: SavedGame = {
  state: initGame([1980, 1990]),
  track: null,
  revealed: false,
  revealedOriginalYear: null,
  playedIds: ['a', 'b'],
};

describe('gameStorage', () => {
  beforeEach(() => localStorage.clear());

  it('restores a saved game for the same deck only', () => {
    saveGame('playlist:1', saved);
    expect(loadGame('playlist:1')).toMatchObject(saved);
    expect(loadGame('playlist:2')).toBeNull();

    clearGame();
    expect(loadGame('playlist:1')).toBeNull();
  });

  it('ignores broken, outdated and old saves', () => {
    localStorage.setItem('hitster_game', '{broken');
    expect(loadGame('liked')).toBeNull();

    const change = (fields: object) => {
      saveGame('liked', saved);
      const raw = JSON.parse(localStorage.getItem('hitster_game')!);
      localStorage.setItem('hitster_game', JSON.stringify({ ...raw, ...fields }));
    };
    change({ version: 0 });
    expect(loadGame('liked')).toBeNull();
    change({ savedAt: Date.now() - 13 * 60 * 60 * 1000 });
    expect(loadGame('liked')).toBeNull();
  });

  it('remembers the settings and falls back to the defaults', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    const settings = { teamNames: ['Rot', 'Blau'] as [string, string], winningCards: 5 };
    saveSettings(settings);
    expect(loadSettings()).toEqual(settings);
  });
});
