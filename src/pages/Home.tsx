import React, { useState } from 'react';
import HowToPlay from '../components/HowToPlay';
import LibrarySidebar from '../components/LibrarySidebar';
import PlaylistGrid from '../components/PlaylistGrid';
import QuickPicks from '../components/QuickPicks';
import SuggestionShelf from '../components/SuggestionShelf';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { usePlaylists } from '../hooks/usePlaylists';
import { SearchType, useSpotifySearch } from '../hooks/useSpotifySearch';
import { getGreeting } from '../utils/greeting';
import { sortItems } from '../utils/sort';

const SEARCH_TYPES: { key: SearchType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'playlists', label: 'Playlists' },
  { key: 'albums', label: 'Albums' },
];

const Home: React.FC = () => {
  const { user } = useAuth();
  const { categories, loading } = usePlaylists();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchType, setSearchType] = useState<SearchType>('all');
  const [mobileTab, setMobileTab] = useState<'home' | 'library'>('home');

  const { results, searching, isSearchMode } = useSpotifySearch(searchTerm, searchType);

  // Liked Songs first, then the user's own playlists by size
  const quickPicks = [...categories.featured, ...sortItems(categories.owned, 'tracks')].slice(0, 6);

  const searchResults = (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex gap-2">
          {SEARCH_TYPES.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setSearchType(key)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                searchType === key ? 'bg-[#18d860] text-black' : 'bg-[#242424] text-white hover:bg-[#333]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <p className="text-gray-400 text-sm">
            {searching ? 'Searching…' : `${results.length} result${results.length !== 1 ? 's' : ''}`}
          </p>
          <button onClick={() => setSearchTerm('')} className="text-[#18d860] text-sm hover:underline">
            ✕ Clear search
          </button>
        </div>
      </div>

      <PlaylistGrid items={results} />

      {results.length === 0 && !searching && (
        <div className="text-center py-12 bg-[#181818] rounded-lg px-6">
          <p className="text-gray-400 text-lg">No results found</p>
          <p className="text-gray-500 text-sm mt-1">
            Try a different search term or type. Note: Spotify doesn't share its own editorial
            playlists with third-party apps — user-created playlists and albums work best.
          </p>
        </div>
      )}
    </div>
  );

  const feed = (
    <div className="flex flex-col gap-8">
      <h1 className="text-white text-3xl font-bold">
        {getGreeting()}, {user?.display_name?.split(' ')[0] ?? 'player'}
      </h1>
      {quickPicks.length > 0 && <QuickPicks items={quickPicks} />}
      <SuggestionShelf onPick={setSearchTerm} />
      <HowToPlay />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#121212]">
      <TopBar searchTerm={searchTerm} onSearchTermChange={setSearchTerm} searching={searching} />

      {/* Mobile: segmented Home / Library control */}
      <div className="md:hidden flex p-2 gap-2 bg-black">
        {(['home', 'library'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setMobileTab(tab)}
            className={`flex-1 py-1.5 rounded-full text-sm font-medium transition ${
              mobileTab === tab ? 'bg-[#18d860] text-black' : 'bg-[#242424] text-white'
            }`}
          >
            {tab === 'home' ? 'Home' : 'Your Library'}
          </button>
        ))}
      </div>

      <div className="flex">
        {/* Desktop sidebar with its own scroll area */}
        <div className="hidden md:block w-72 shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
          <LibrarySidebar categories={categories} loading={loading} />
        </div>

        <main className="flex-1 min-w-0 p-4 md:p-8 text-center">
          {isSearchMode ? (
            searchResults
          ) : (
            <>
              <div className="md:hidden">
                {mobileTab === 'home' ? feed : <LibrarySidebar categories={categories} loading={loading} />}
              </div>
              <div className="hidden md:block">{feed}</div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Home;
