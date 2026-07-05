import React from 'react';

interface SongBetPromptProps {
  teamName: string;
  onResolve: (correct: boolean) => void;
}

/** Honor-system resolution: the app can't hear the spoken answer. */
const SongBetPrompt: React.FC<SongBetPromptProps> = ({ teamName, onResolve }) => (
  <div className="bg-[#242424] rounded-lg p-4 max-w-md mx-auto mt-4 text-center">
    <p className="text-white text-sm mb-3">
      <span className="font-bold">{teamName}</span> bet on the song — were title &amp; artist
      correct?
    </p>
    <div className="flex justify-center gap-3">
      <button
        onClick={() => onResolve(true)}
        className="bg-[#18d860] text-black font-semibold text-sm py-1.5 px-5 rounded-full hover:bg-[#18d860]/80 transition"
      >
        ✓ Correct (+1 🪙)
      </button>
      <button
        onClick={() => onResolve(false)}
        className="bg-red-500 text-white font-semibold text-sm py-1.5 px-5 rounded-full hover:bg-red-600 transition"
      >
        ✗ Incorrect (−1 🪙)
      </button>
    </div>
  </div>
);

export default SongBetPrompt;
