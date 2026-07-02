import React from 'react';

interface PlayButtonProps {
  playing: boolean;
  disabled: boolean;
  title: string;
  onClick: () => void;
}

const PlayButton: React.FC<PlayButtonProps> = ({ playing, disabled, title, onClick }) => (
  <button
    className={`${
      playing ? 'bg-red-500 hover:bg-red-600' : 'bg-[#18d860] hover:bg-[#18d860]/80'
    } text-white h-14 w-14 flex items-center justify-center rounded-full transition-all transform hover:scale-105 disabled:opacity-50`}
    onClick={onClick}
    disabled={disabled}
    title={title}
  >
    {playing ? (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
      </svg>
    ) : (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-7 h-7">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
      </svg>
    )}
  </button>
);

export default PlayButton;
