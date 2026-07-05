import React from 'react';
import Button from '../Button';
import { TeamState, scoreCount } from '../../game/gameReducer';

interface VictoryScreenProps {
  teams: [TeamState, TeamState];
  /** null = draw (e.g. the deck ran out with equal cards). */
  winner: 0 | 1 | null;
  /** Shown when the game ended because the deck was exhausted. */
  deckExhausted?: boolean;
  /** Omit when a rematch is impossible (e.g. no songs left in the deck). */
  onNewGame?: () => void;
  onExit: () => void;
}

const VictoryScreen: React.FC<VictoryScreenProps> = ({
  teams,
  winner,
  deckExhausted,
  onNewGame,
  onExit,
}) => (
  <div className="fixed inset-0 z-20 bg-black/85 flex items-center justify-center p-4">
    <div className="bg-[#181818] rounded-lg p-8 max-w-md w-full text-center">
      <h2 className="text-white text-3xl font-bold mb-2">
        {winner !== null ? `🏆 ${teams[winner].name} wins!` : "🤝 It's a draw!"}
      </h2>
      {deckExhausted && (
        <p className="text-gray-400 text-sm mb-2">The deck ran out of songs.</p>
      )}

      <div className="flex justify-center gap-8 my-6">
        {teams.map((team, index) => (
          <div key={team.name}>
            <p className={`font-bold ${winner === index ? 'text-[#18d860]' : 'text-white'}`}>
              {team.name}
            </p>
            <p className="text-gray-300 text-2xl font-bold">{scoreCount(team)}</p>
            <p className="text-gray-500 text-xs">cards · 🪙{team.coins}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-center gap-3">
        {onNewGame && (
          <Button variant="primary" onClick={onNewGame}>
            New game
          </Button>
        )}
        <Button onClick={onExit}>Exit game mode</Button>
      </div>
    </div>
  </div>
);

export default VictoryScreen;
