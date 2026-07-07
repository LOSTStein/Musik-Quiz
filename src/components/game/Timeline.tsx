import React from 'react';
import { TeamState, WINNING_CARDS, scoreCount } from '../../game/gameReducer';
import { BlankCard, CardSide, EmptySlot, RevealedCard } from './TimelineCardView';


interface TimelineProps {
  team: TeamState;
  /** Whose turn it is — highlights the column. */
  isActive: boolean;
  /** Which card edge carries the year — this column's outer board edge. */
  side: CardSide;
  /** Slot (in ascending timeline order) of this team's blank card, if any. */
  blankAt?: number;
  onMove?: (dir: -1 | 1) => void;
}

/**
 * One team's column, always rendered at its full final size: 11 fixed slots
 * (anchor + 10 songs). Cards are stored ascending by year and rendered
 * newest-first ("Today" on top, "1900" at the bottom); slots not yet won
 * show as faint placeholders above the cards.
 */
const Timeline: React.FC<TimelineProps> = ({ team, isActive, side, blankAt, onMove }) => {
  const rows: React.ReactNode[] = [];

  // One faint placeholder per card still needed to win (songs and bonus
  // cards both consume placeholders; only the anchor sits outside the ten)
  const blankShown = blankAt !== undefined && onMove ? 1 : 0;
  const placeholders = Math.max(0, WINNING_CARDS - scoreCount(team) - blankShown);
  for (let i = 0; i < placeholders; i++) {
    rows.push(<EmptySlot key={`empty-${i}`} />);
  }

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
      rows.push(
        <RevealedCard key={`${card.track?.id ?? 'anchor'}-${card.year}`} card={card} side={side} />
      );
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
          🪙{team.coins} · {scoreCount(team)}/{WINNING_CARDS}
        </span>
      </div>

      <p className="text-gray-500 text-[10px] uppercase tracking-wider text-center">Today</p>
      <div className="flex flex-col gap-1.5">{rows}</div>
      <p className="text-gray-500 text-[10px] uppercase tracking-wider text-center">1900</p>
    </div>
  );
};

export default Timeline;
