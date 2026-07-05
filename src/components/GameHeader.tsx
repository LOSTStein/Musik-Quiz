import React from 'react';
import { useNavigate } from 'react-router-dom';
import SpotifyIcon from '../pic/Spotify_icon.svg.png';
import Button from './Button';

const GameHeader: React.FC<{ title: string; actions?: React.ReactNode }> = ({ title, actions }) => {
  const navigate = useNavigate();
  const goHome = () => navigate('/home');

  return (
    <header className="bg-gradient-to-r from-[#18181b] to-[#18d862de] py-6 shadow-lg">
      <div className="max-w-6xl mx-auto px-4 flex justify-between items-center gap-3">
        <div className="flex items-center space-x-4">
          <img src={SpotifyIcon} alt="Spotify Icon" className="h-14 w-14 mr-2" />
          <h2 className="text-2xl font-bold text-white hidden md:block">Which Song Is It?</h2>
        </div>
        <h1 className="text-2xl font-bold text-white text-center flex-1 md:flex-initial truncate">{title}</h1>
        {actions}
        <Button className="hidden sm:block" onClick={goHome}>
          Back to Home
        </Button>
        {/* Mobile back button — icon only */}
        <Button
          className="sm:hidden w-12 h-12 p-0 flex items-center justify-center"
          onClick={goHome}
          title="Back to Home"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </Button>
      </div>
    </header>
  );
};

export default GameHeader;
