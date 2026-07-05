import React from 'react';
import { GameState } from '../../game/gameReducer';

interface RoundResultProps {
  state: GameState;
}

const RoundResult: React.FC<RoundResultProps> = ({ state }) => {
  const { lastReveal, teams, activeTeam, challenge } = state;

  if (!lastReveal) return null;

  if (lastReveal.year === null) {
    return (
      <p className="text-yellow-400 text-sm font-medium text-center mt-4">
        No release year available — round skipped, bets returned.
      </p>
    );
  }

  return (
    <div className="text-center mt-4 space-y-1">
      {lastReveal.activeCorrect ? (
        <p className="text-[#18d860] font-semibold">
          ✓ {teams[activeTeam].name} placed it right — {lastReveal.year} joins the timeline!
        </p>
      ) : (
        <p className="text-red-400 font-semibold">
          ✗ Wrong spot — it was {lastReveal.year}. The card is discarded.
        </p>
      )}
      {lastReveal.challengerWon && challenge && (
        <p className="text-[#18d860] text-sm font-medium">
          ⚔️ {teams[challenge.challenger].name} placed it right and wins the song!
        </p>
      )}
    </div>
  );
};

export default RoundResult;
