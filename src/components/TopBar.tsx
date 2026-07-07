import React from 'react';
import Button from './Button';
import { useAuth } from '../context/AuthContext';
import SpotifyIcon from '../pic/Spotify_icon.svg.png';

interface TopBarProps {
  searchTerm: string;
  onSearchTermChange: (term: string) => void;
  searching: boolean;
}

const TopBar: React.FC<TopBarProps> = ({ searchTerm, onSearchTermChange, searching }) => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-10 bg-black h-16 flex items-center gap-4 px-4">
      <div className="flex items-center gap-2 shrink-0">
        <img src={SpotifyIcon} alt="Hitster" className="h-9 w-9" />
        <span className="text-white font-bold text-xl hidden sm:block">Hitster</span>
      </div>

      <div className="relative flex-1 max-w-xl mx-auto">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="2"
          stroke="currentColor"
          className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchTermChange(e.target.value)}
          placeholder="Search all of Spotify for playlists or albums…"
          className="w-full bg-[#242424] text-white rounded-full py-2 pl-10 pr-10 text-sm placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#18d860]"
        />
        {searching && (
          <div className="absolute right-9 top-1/2 -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#18d860]"></div>
          </div>
        )}
        {searchTerm && (
          <button
            onClick={() => onSearchTermChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
            title="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {user?.images?.[0]?.url && (
          <img src={user.images[0].url} alt="Profile" className="w-9 h-9 rounded-full border border-gray-700" />
        )}
        <span className="text-white text-sm hidden lg:block">{user?.display_name}</span>
        <Button className="text-sm" onClick={logout}>
          Logout
        </Button>
      </div>
    </header>
  );
};

export default TopBar;
