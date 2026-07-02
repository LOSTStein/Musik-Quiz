import React, { useState } from 'react';
import Button from '../components/Button';
import CategoryTabs, { CategorySelection } from '../components/CategoryTabs';
import LoadingScreen from '../components/LoadingScreen';
import PlaylistGrid from '../components/PlaylistGrid';
import SearchBar from '../components/SearchBar';
import SortControls from '../components/SortControls';
import { useAuth } from '../context/AuthContext';
import { usePlaylists } from '../hooks/usePlaylists';
import { SearchType, useSpotifySearch } from '../hooks/useSpotifySearch';
import { SortOrder, sortItems } from '../utils/sort';
import SpotifyIcon from '../pic/Spotify_icon.svg.png';

const Home: React.FC = () => {
  const { user, logout } = useAuth();
  const { categories, loading } = usePlaylists();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchType, setSearchType] = useState<SearchType>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('name');
  const [activeCategory, setActiveCategory] = useState<CategorySelection>('all');

  const { results, searching, isSearchMode } = useSpotifySearch(searchTerm, searchType);

  const handleCategoryChange = (category: CategorySelection) => {
    setActiveCategory(category);
    setSearchTerm('');
  };

  const items = isSearchMode
    ? results
    : activeCategory === 'all'
      ? [...categories.featured, ...categories.owned, ...categories.followed, ...categories.collaborative]
      : categories[activeCategory];
  const visibleItems = sortItems(items, sortOrder);

  if (loading) {
    return <LoadingScreen message="Loading your playlists..." />;
  }

  return (
    <div className="min-h-screen bg-spotify-black">
      <header className="bg-gradient-to-r from-[#18181b] to-[#18d862de] py-6 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <img src={SpotifyIcon} alt="Spotify Icon" className="h-14 w-14 mr-2" />
            {user?.images?.[0]?.url && (
              <img
                src={user.images[0].url}
                alt="Profile"
                className="w-12 h-12 rounded-full border-2 border-white"
              />
            )}
            <h2 className="text-2xl font-bold text-white">
              Welcome, {user?.display_name || 'Spotify User'}
            </h2>
          </div>
          <Button onClick={logout}>Logout</Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-white">Your Music Collection</h1>
          <p className="text-gray-300">Select a playlist or album to play the hidden track challenge</p>
        </div>

        {!isSearchMode && (
          <CategoryTabs categories={categories} active={activeCategory} onChange={handleCategoryChange} />
        )}

        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <SearchBar
            searchTerm={searchTerm}
            onSearchTermChange={setSearchTerm}
            searchType={searchType}
            onSearchTypeChange={setSearchType}
            searching={searching}
            isSearchMode={isSearchMode}
          />
          <SortControls
            sortOrder={sortOrder}
            onChange={setSortOrder}
            ownerLabel={searchType === 'albums' ? 'Artist' : 'Owner'}
          />
        </div>

        {isSearchMode && (
          <div className="mb-4 flex items-center justify-between">
            <p className="text-gray-400">
              {searching
                ? 'Searching...'
                : `Found ${visibleItems.length} result${visibleItems.length !== 1 ? 's' : ''}`}
            </p>
            <button
              onClick={() => setSearchTerm('')}
              className="text-[#18d860] hover:text-[#18d860]/80 text-sm"
            >
              ← Back to your playlists
            </button>
          </div>
        )}

        <PlaylistGrid items={visibleItems} />

        {visibleItems.length === 0 && !searching && (
          <div className="text-center py-12 bg-gray-800 rounded-lg">
            <p className="text-gray-400 text-lg mb-2">
              {isSearchMode ? 'No results found' : 'No playlists found'}
            </p>
            {searchTerm && <p className="text-gray-500">Try a different search term or search type</p>}
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;
