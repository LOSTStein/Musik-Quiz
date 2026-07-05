import React from 'react';
import { TimelineCard } from '../../game/gameReducer';

/** All timeline rows share one height so the board's 11 slots stay aligned. */
export const SLOT_CLASS = 'h-12';

export const RevealedCard: React.FC<{ card: TimelineCard }> = ({ card }) => (
  <div
    className={`${SLOT_CLASS} bg-[#242424] rounded-full px-4 flex flex-col justify-center overflow-hidden text-center`}
  >
    <span className="text-[#18d860] font-bold text-sm leading-tight">{card.year}</span>
    {card.track ? (
      <p className="text-gray-300 text-xs leading-tight truncate">
        {card.track.name} — {card.track.artists[0]?.name}
      </p>
    ) : (
      <p className="text-gray-500 text-xs leading-tight italic">
        {card.kind === 'anchor' ? 'Start card' : 'Bonus card'}
      </p>
    )}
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
}

export const BlankCard: React.FC<BlankCardProps> = ({ canUp, canDown, onMove }) => (
  <div
    className={`${SLOT_CLASS} border-2 border-dashed border-[#18d860] bg-[#18d860]/10 rounded-full px-3 flex items-center justify-between`}
  >
    <button
      onClick={() => onMove(1)}
      disabled={!canUp}
      title="Move toward Today"
      className="text-[#18d860] font-bold px-2 py-0.5 rounded hover:bg-[#18d860]/20 disabled:opacity-30"
    >
      ▲
    </button>
    <span className="text-lg">❓</span>
    <button
      onClick={() => onMove(-1)}
      disabled={!canDown}
      title="Move toward 1900"
      className="text-[#18d860] font-bold px-2 py-0.5 rounded hover:bg-[#18d860]/20 disabled:opacity-30"
    >
      ▼
    </button>
  </div>
);
