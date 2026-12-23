import React, { useEffect, useRef, useState } from 'react';
import { TeamState, WINNING_CARDS, scoreCount } from '../../game/gameReducer';
import { BlankCard, CardSide, EmptySlot, RevealedCard } from './TimelineCardView';

// Fallback row pitch when layout can't be measured (jsdom): h-12 + gap-1.5
const FALLBACK_ROW_PITCH = 54;

interface TimelineProps {
  team: TeamState;
  /** Scoring cards needed to win — the column's full height. */
  winningCards?: number;
  /** Whose turn it is — highlights the column. */
  isActive: boolean;
  /** Which card edge carries the year — this column's outer board edge. */
  side: CardSide;
  /** Slot (in ascending timeline order) of this team's blank card, if any. */
  blankAt?: number;
  onMove?: (dir: -1 | 1) => void;
  /** Absolute-slot placement — enables dragging the blank card. */
  onMoveTo?: (index: number) => void;
}

/**
 * One team's column, always rendered at its full final size: fixed slots
 * for the anchor plus every card needed to win. Cards are stored ascending by year and rendered
 * newest-first ("Today" on top, "1900" at the bottom); slots not yet won
 * show as faint placeholders above the cards.
 */
const Timeline: React.FC<TimelineProps> = ({
  team,
  winningCards = WINNING_CARDS,
  isActive,
  side,
  blankAt,
  onMove,
  onMoveTo,
}) => {
  const rowsRef = useRef<HTMLDivElement>(null);
  // The active drag's teardown; null = no drag. Idempotent, called from
  // pointerup/cancel, the blankAt-gone effect, and unmount.
  const cleanupRef = useRef<(() => void) | null>(null);
  const [dragging, setDragging] = useState(false);

  // State-driven drag: the blank snaps slot-to-slot via onMoveTo, so the DOM
  // always mirrors the reducer. Listeners live on window — React reorders the
  // blank's own DOM node mid-drag, which would silently clear pointer capture.
  const handleDragStart = (e: React.PointerEvent) => {
    if (cleanupRef.current || !onMoveTo || blankAt === undefined) return;
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); // no text selection on mouse drags

    const kids = rowsRef.current ? (Array.from(rowsRef.current.children) as HTMLElement[]) : [];
    const delta = kids.length >= 2 ? kids[1].offsetTop - kids[0].offsetTop : 0;
    const pitch = delta > 0 ? delta : FALLBACK_ROW_PITCH; // 0 would divide to NaN
    const { pointerId, clientY: startY } = e;
    const startIndex = blankAt;
    const max = team.timeline.length;
    let last = startIndex;

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      // Visual up = toward Today = higher timeline index
      const target = Math.min(max, Math.max(0, startIndex + Math.round((startY - ev.clientY) / pitch)));
      if (target !== last) {
        last = target;
        onMoveTo(target);
      }
    };
    const stop = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) cleanup();
    };
    // After React moves the blank's DOM node, retargeted touch events land on
    // neighbors without touch-none — keep iOS from scrolling mid-drag
    const prevent = (ev: TouchEvent) => ev.preventDefault();

    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('touchmove', prevent);
      cleanupRef.current = null;
      setDragging(false);
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('touchmove', prevent, { passive: false });
    cleanupRef.current = cleanup;
    setDragging(true);
  };

  useEffect(() => () => cleanupRef.current?.(), []); // unmount mid-drag
  useEffect(() => {
    // Reveal happened mid-drag: the blank is gone, end the drag eagerly
    if (blankAt === undefined) cleanupRef.current?.();
  }, [blankAt]);

  const rows: React.ReactNode[] = [];

  // One faint placeholder per card still needed to win (songs and bonus
  // cards both consume placeholders; only the anchor sits outside the goal)
  const blankShown = blankAt !== undefined && onMove ? 1 : 0;
  const placeholders = Math.max(0, winningCards - scoreCount(team) - blankShown);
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
          onHandlePointerDown={handleDragStart}
          dragging={dragging}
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
      <div className="flex items-center justify-between gap-2 px-1">
        <span className={`truncate font-bold text-sm ${isActive ? 'text-[#18d860]' : 'text-white'}`}>
          {team.name}
        </span>
        <span className="text-gray-300 text-xs shrink-0">
          🪙{team.coins} · {scoreCount(team)}/{winningCards}
        </span>
      </div>

      <p className="text-gray-500 text-[10px] uppercase tracking-wider text-center">Today</p>
      <div ref={rowsRef} className="flex flex-col gap-1.5">
        {rows}
      </div>
      <p className="text-gray-500 text-[10px] uppercase tracking-wider text-center">1900</p>
    </div>
  );
};

export default Timeline;
