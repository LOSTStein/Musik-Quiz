import React from 'react';

interface TeamActionsProps {
  canBetSong: boolean;
  onBetSong: () => void;
  hasBet: boolean;
  /** Only the non-active team may challenge; undefined hides the button. */
  canChallenge?: boolean;
  onChallenge?: () => void;
  hasChallenged?: boolean;
}

export const teamActionClass =
  'w-full text-sm font-semibold py-2.5 px-3 rounded-full transition disabled:opacity-40 ' +
  'bg-[#242424] text-white hover:bg-[#333] disabled:hover:bg-[#242424]';

const TeamActions: React.FC<TeamActionsProps> = ({
  canBetSong,
  onBetSong,
  hasBet,
  canChallenge,
  onChallenge,
  hasChallenged,
}) => (
  <div className="flex flex-col gap-1.5 mt-4">
    <button className={teamActionClass} onClick={onBetSong} disabled={!canBetSong} title="Bet a coin that you know title and artist — only on your turn, say it out loud!">
      {hasBet ? '🪙 Bet placed!' : '🪙 Bet song'}
    </button>
    {onChallenge && (
      <button className={teamActionClass} onClick={onChallenge} disabled={!canChallenge} title="Bet a coin that the other team placed the card wrong — place it yourself!">
        {hasChallenged ? '⚔️ Challenging!' : '⚔️ Challenge'}
      </button>
    )}
  </div>
);

export default TeamActions;
