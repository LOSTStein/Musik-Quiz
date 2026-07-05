import React from 'react';
import HiddenCoverImage from '../pic/hidden-cover.png';

interface HiddenCoverProps {
  revealed: boolean;
  coverUrl?: string;
  onReveal: () => void;
  /** Card dimensions; game mode uses a smaller card to fit the board. */
  sizeClassName?: string;
}

/**
 * A flip card: the front shows the hidden-cover artwork, the back the real
 * album cover. Revealing rotates the card 180° around the Y axis. Both faces
 * stay mounted so the album image is fully loaded before the flip starts.
 */
const HiddenCover: React.FC<HiddenCoverProps> = ({
  revealed,
  coverUrl,
  onReveal,
  sizeClassName = 'w-80 h-80',
}) => (
  <div className="flex justify-center mb-6">
    <div
      className={`relative ${sizeClassName} [perspective:1000px] ${revealed ? '' : 'cursor-pointer'}`}
      onClick={onReveal}
    >
      <div
        className={`relative w-full h-full transition-transform duration-700 ease-in-out motion-reduce:transition-none [transform-style:preserve-3d] ${
          revealed ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        {/* Front face — the explicit rotateY(0) gives it its own 3D context,
            which WebKit needs to reliably hide the backface */}
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(0deg)]">
          <img
            src={HiddenCoverImage}
            alt="Hidden Album Cover"
            className="w-full h-full object-cover rounded-lg shadow-lg"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg">
            <span className="text-white text-lg font-medium">Click to reveal</span>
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

export default HiddenCover;
