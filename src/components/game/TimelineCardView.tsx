import React from 'react';
import { TimelineCard } from '../../game/gameReducer';

/** All timeline rows share one height so the board's 11 slots stay aligned. */
export const SLOT_CLASS = 'h-12';

/** Which edge of the card carries the year — each team's outer board edge. */
export type CardSide = 'left' | 'right';

export const RevealedCard: React.FC<{ card: TimelineCard; side: CardSide }> = ({ card, side }) => (
  <div
    className={`${SLOT_CLASS} bg-[#242424] rounded-full overflow-hidden px-4 flex items-center gap-2 ${
      side === 'right' ? 'flex-row-reverse' : ''
    }`}
  >
    <span className="text-[#18d860] font-bold text-2xl lg:text-3xl leading-none shrink-0">
      {card.year}
    </span>
    {/* min-w-0: without it the flex item refuses to shrink and truncate is inert */}
    <div className="flex-1 min-w-0 flex flex-col justify-center text-center">
      {card.track ? (
        <>
          <p className="text-gray-300 text-xs leading-tight truncate">
            {card.track.artists[0]?.name}
          </p>
          <p className="text-gray-300 text-xs leading-tight truncate">{card.track.name}</p>
        </>
      ) : (
        <p className="text-gray-500 text-xs leading-tight italic">
          {card.kind === 'anchor' ? 'Start card' : 'Bonus card'}
        </p>
      )}
    </div>
  </div>
);

/** Faint slot for a card yet to be won. */
export const EmptySlot: React.FC = () => (
  <div className={`${SLOT_CLASS} rounded-full border border-dashed border-[#2f2f2f]`}></div>
);

interface BlankCardProps {
  canUp: boolean;
  canDown: boolean;
  /** dir is in timeline order: +1 = toward Today (up), -1 = toward 1900 (down). */
  onMove: (dir: -1 | 1) => void;
  /** Starts a drag; the whole zone between the arrows is the handle. */
  onHandlePointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  dragging?: boolean;
}

export const BlankCard: React.FC<BlankCardProps> = ({
  canUp,
  canDown,
  onMove,
  onHandlePointerDown,
  dragging,
}) => (
  <div
    className={`${SLOT_CLASS} border-2 border-dashed border-[#18d860] bg-[#18d860]/10 rounded-full px-3 flex items-center ${
      dragging ? 'ring-2 ring-[#18d860]' : ''
    }`}
  >
    <button
      onClick={() => onMove(1)}
      disabled={!canUp}
      title="Move toward Today"
      className="shrink-0 text-[#18d860] font-bold px-2 py-0.5 rounded-sm hover:bg-[#18d860]/20 disabled:opacity-30"
    >
      ▲
    </button>
    {/* touch-none: a drag must move the card, never scroll the page */}
    <div
      className={`flex-1 self-stretch flex items-center justify-center touch-none select-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      onPointerDown={onHandlePointerDown}
      title="Drag to move"
    >
      <span className="text-lg">❓</span>
    </div>
    <button
      onClick={() => onMove(-1)}
      disabled={!canDown}
      title="Move toward 1900"
      className="shrink-0 text-[#18d860] font-bold px-2 py-0.5 rounded-sm hover:bg-[#18d860]/20 disabled:opacity-30"
    >
      ▼
    </button>
  </div>
);
