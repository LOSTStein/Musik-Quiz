import React from 'react';
import { SearchType } from '../hooks/useSpotifySearch';

const SEARCH_TYPES: { key: SearchType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'playlists', label: 'Playlists' },
  { key: 'albums', label: 'Albums' },
];

interface SearchBarProps {
  searchTerm: string;
  onSearchTermChange: (term: string) => void;
  searchType: SearchType;
  onSearchTypeChange: (type: SearchType) => void;
  searching: boolean;
  isSearchMode: boolean;
}

const SearchBar: React.FC<SearchBarProps> = ({
  searchTerm,
  onSearchTermChange,
  searchType,
  onSearchTypeChange,
  searching,
  isSearchMode,
}) => {
  const placeholder = isSearchMode
    ? `Searching Spotify ${searchType === 'all' ? 'content' : searchType}...`
    : `Search ${searchType === 'all' ? 'everything' : searchType}...`;

  return (
    <div className="w-full md:w-1/2">
      <div className="flex mb-2">
        {SEARCH_TYPES.map(({ key, label }, index) => (
          <button
            key={key}
            className={`px-3 py-1 text-sm ${index === 0 ? 'rounded-l-lg' : ''} ${
              index === SEARCH_TYPES.length - 1 ? 'rounded-r-lg' : ''
            } ${searchType === key ? 'bg-[#18d860] text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            onClick={() => onSearchTypeChange(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="relative">
        <input
          type="text"
          placeholder={placeholder}
          className="w-full bg-gray-800 text-white py-2 px-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#18d860]"
          value={searchTerm}
          onChange={(e) => onSearchTermChange(e.target.value)}
        />
        {searchTerm && (
          <button
            onClick={() => onSearchTermChange('')}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
          >
            ✕
          </button>
        )}
        {searching && (
          <div className="absolute right-10 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#18d860]"></div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchBar;
