import React from 'react';
import { TeamState } from '../../game/gameReducer';
import { BlankCard, RevealedCard } from './TimelineCardView';

interface TimelineProps {
  team: TeamState;
  /** Whose turn it is — highlights the column. */
  isActive: boolean;
  /** Slot (in ascending timeline order) of this team's blank card, if any. */
  blankAt?: number;
  onMove?: (dir: -1 | 1) => void;
}

/**
 * One team's column. The timeline is stored ascending by year; rendered
 * newest-first ("Today" on top, "1900" at the bottom).
 */
const Timeline: React.FC<TimelineProps> = ({ team, isActive, blankAt, onMove }) => {
  // Build the display list top-down: walk slots from timeline.length down to 0
  const rows: React.ReactNode[] = [];

  for (let slot = team.timeline.length; slot >= 0; slot--) {
    if (blankAt === slot && onMove) {
      rows.push(
        <BlankCard
          key="blank"
          canUp={slot < team.timeline.length}
          canDown={slot > 0}
          onMove={onMove}
        />
      );
    }

    if (slot > 0) {
      const card = team.timeline[slot - 1];
      rows.push(<RevealedCard key={card.track.id + card.year} card={card} />);
    }
  }

  return (
    <div
      className={`bg-[#181818] rounded-lg p-2 flex flex-col gap-1.5 ${
        isActive ? 'ring-2 ring-[#18d860]' : ''
      }`}
    >
      <div className="flex items-center justify-between px-1">
        <span className={`font-bold text-sm ${isActive ? 'text-[#18d860]' : 'text-white'}`}>
          {team.name}
        </span>
        <span className="text-gray-300 text-xs">
          🪙{team.coins} · {team.timeline.length}/10
        </span>
      </div>

      <p className="text-gray-500 text-[10px] uppercase tracking-wider text-center">Today</p>
      <div className="flex flex-col gap-1.5 min-h-[6rem]">{rows}</div>
      <p className="text-gray-500 text-[10px] uppercase tracking-wider text-center mt-auto">1900</p>
    </div>
  );
};

export default Timeline;
