import React from 'react';
import { TimelineCard } from '../../game/gameReducer';

export const RevealedCard: React.FC<{ card: TimelineCard }> = ({ card }) => (
  <div className="bg-[#242424] rounded p-1.5">
    <span className="text-[#18d860] font-bold text-sm">{card.year}</span>
    <p className="text-gray-300 text-xs truncate">
      {card.track.name} — {card.track.artists[0]?.name}
    </p>
  </div>
);

interface BlankCardProps {
  canUp: boolean;
  canDown: boolean;
  /** dir is in timeline order: +1 = toward Today (up), -1 = toward 1900 (down). */
  onMove: (dir: -1 | 1) => void;
}

export const BlankCard: React.FC<BlankCardProps> = ({ canUp, canDown, onMove }) => (
  <div className="border-2 border-dashed border-[#18d860] bg-[#18d860]/10 rounded p-1.5 flex items-center justify-between">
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
