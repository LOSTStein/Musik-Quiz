import React from 'react';
import HiddenCoverImage from '../pic/hidden-cover.png';

interface HiddenCoverProps {
  revealed: boolean;
  coverUrl?: string;
  onReveal: () => void;
}

const HiddenCover: React.FC<HiddenCoverProps> = ({ revealed, coverUrl, onReveal }) => (
  <div className="flex justify-center cursor-pointer mb-6">
    <div className="relative w-80 h-80" onClick={onReveal}>
      {revealed ? (
        <img
          src={coverUrl || HiddenCoverImage}
          alt="Album Cover"
          className="w-full h-full object-cover rounded-lg shadow-lg hover:shadow-xl transition-shadow"
        />
      ) : (
        <>
          <img
            src={HiddenCoverImage}
            alt="Hidden Album Cover"
            className="w-full h-full object-cover rounded-lg shadow-lg"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg">
            <span className="text-white text-lg font-medium">Click to reveal</span>
          </div>
        </>
      )}
    </div>
  </div>
);

export default HiddenCover;
