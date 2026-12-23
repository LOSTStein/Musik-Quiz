import React, { useEffect, useState } from 'react';
import HiddenCoverImage from '../pic/hidden-cover.png';

interface HiddenCoverProps {
  revealed: boolean;
  /** Clicked, but the release year is still being looked up. */
  waiting?: boolean;
  coverUrl?: string;
  onReveal: () => void;
  /** Card dimensions; game mode uses a smaller card to fit the board. */
  sizeClassName?: string;
}

/**
 * A flip card: the front shows the hidden-cover artwork, the back the real
 * album cover. Revealing rotates the card 180° around the Y axis. Both faces
 * stay mounted so the album image is fully loaded before the flip starts.
 *
 * Once the flip has settled, the 3D stack is swapped for a plain <img>:
 * WebKit paints settled perspective-transformed layers slightly scaled down,
 * which made the revealed cover a few pixels smaller than the hidden card.
 */
const HiddenCover: React.FC<HiddenCoverProps> = ({
  revealed,
  waiting = false,
  coverUrl,
  onReveal,
  sizeClassName = 'w-80 h-80',
}) => {
  // Mounting already revealed means no transition is coming — settle at once
  const [settled, setSettled] = useState<boolean>(revealed);

  useEffect(() => {
    if (!revealed) {
      setSettled(false);
      return;
    }

    // Fallback: prefers-reduced-motion uses transition-none, so transitionend
    // never fires; the timer (the transition runs 700ms) settles regardless.
    const id = setTimeout(() => setSettled(true), 750);
    return () => clearTimeout(id);
  }, [revealed]);

  if (revealed && settled) {
    return (
      <div className="flex justify-center mb-6">
        <div className={`relative ${sizeClassName}`}>
          <img
            src={coverUrl || HiddenCoverImage}
            alt="Album Cover"
            className="w-full h-full object-cover rounded-lg shadow-lg"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center mb-6">
      <div
        className={`relative ${sizeClassName} [perspective:1000px] ${revealed ? '' : 'cursor-pointer'}`}
        onClick={onReveal}
      >
        <div
          className={`relative w-full h-full transition-transform duration-700 ease-in-out motion-reduce:transition-none [transform-style:preserve-3d] ${
            revealed ? '[transform:rotateY(180deg)]' : ''
          }`}
          onTransitionEnd={(e) => {
            // transitionend bubbles — only the rotator's own transform counts
            if (e.target === e.currentTarget && e.propertyName === 'transform') setSettled(true);
          }}
        >
          {/* Front face — the explicit rotateY(0) gives it its own 3D context,
              which WebKit needs to reliably hide the backface */}
          <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(0deg)]">
            <img
              src={HiddenCoverImage}
              alt="Hidden Album Cover"
              className="w-full h-full object-cover rounded-lg shadow-lg"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
              <span className="text-white text-lg font-medium">
                {waiting ? 'Checking the year…' : 'Click to reveal'}
              </span>
            </div>
          </div>

          {/* Back face — pre-rotated so it faces forward once the card flips */}
          <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <img
              src={coverUrl || HiddenCoverImage}
              alt="Album Cover"
              className="w-full h-full object-cover rounded-lg shadow-lg"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HiddenCover;
