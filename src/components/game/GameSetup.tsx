import React, { useState } from 'react';
import Button from '../Button';
import { DEFAULT_SETTINGS, GameSettings } from '../../game/gameReducer';

const CARD_GOALS = [5, 7, 10, 15];
const MAX_NAME_LENGTH = 16;

interface GameSetupProps {
  /** Prefills the form, usually with the last game's choices. */
  initial: GameSettings;
  onStart: (settings: GameSettings) => void;
  onCancel: () => void;
}

/** Asked before a team game starts: who plays, and how long. */
const GameSetup: React.FC<GameSetupProps> = ({ initial, onStart, onCancel }) => {
  const [names, setNames] = useState<[string, string]>(initial.teamNames);
  const [winningCards, setWinningCards] = useState<number>(initial.winningCards);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart({
      teamNames: [
        names[0].trim() || DEFAULT_SETTINGS.teamNames[0],
        names[1].trim() || DEFAULT_SETTINGS.teamNames[1],
      ],
      winningCards,
    });
  };

  return (
    <div className="fixed inset-0 z-20 bg-black/85 flex items-center justify-center p-4">
      <form
        role="dialog"
        aria-label="New game"
        onSubmit={handleSubmit}
        className="bg-[#181818] rounded-lg p-6 sm:p-8 max-w-md w-full text-center"
      >
        <h2 className="text-white text-2xl font-bold mb-6">New game</h2>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {([0, 1] as const).map((team) => (
            <input
              key={team}
              aria-label={`Name of team ${team + 1}`}
              value={names[team]}
              maxLength={MAX_NAME_LENGTH}
              placeholder={DEFAULT_SETTINGS.teamNames[team]}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                setNames(team === 0 ? [e.target.value, names[1]] : [names[0], e.target.value])
              }
              // 16px text: iOS Safari zooms into inputs with smaller fonts
              className="min-w-0 bg-[#242424] text-white text-base text-center rounded-full px-4 py-2 outline-none focus:ring-2 focus:ring-[#18d860]"
            />
          ))}
        </div>

        <p className="text-gray-300 text-sm mb-2">Cards needed to win</p>
        <div className="flex justify-center gap-2 mb-8">
          {CARD_GOALS.map((goal) => (
            <button
              key={goal}
              type="button"
              aria-pressed={winningCards === goal}
              onClick={() => setWinningCards(goal)}
              className={`w-12 py-1.5 rounded-full font-semibold transition ${
                winningCards === goal
                  ? 'bg-[#18d860] text-black'
                  : 'bg-[#242424] text-white hover:bg-[#333]'
              }`}
            >
              {goal}
            </button>
          ))}
        </div>

        <div className="flex justify-center gap-3">
          <Button type="submit" variant="primary">
            Start game
          </Button>
          <Button type="button" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
};

export default GameSetup;
