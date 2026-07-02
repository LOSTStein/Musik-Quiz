import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserPlaylists, getSavedTracks, searchPlaylists, searchAlbums } from '../services/spotify';
import { useAuth } from '../context/AuthContext';
import SpotifyIcon from '../pic/Spotify_icon.svg.png';

interface Playlist {
  id: string;
  name: string;
  images: Array<{ url: string }>;
  owner: { display_name: string };
  tracks: { total: number };
  type: 'playlist' | 'liked' | 'album';
  collaborative?: boolean;
  isOwned?: boolean;
  artists?: Array<{ name: string }>; // For albums
  description?: string; // For playlists
}

interface PlaylistCategories {
  featured: Playlist[];
  owned: Playlist[];
  followed: Playlist[];
  collaborative: Playlist[];
}

const Home: React.FC = () => {
  const { user, logout } = useAuth();
  const [categorizedPlaylists, setCategorizedPlaylists] = useState<PlaylistCategories>({
    featured: [],
    owned: [],
    followed: [],
    collaborative: []
  });
  const [searchResults, setSearchResults] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searching, setSearching] = useState<boolean>(false);
  const [sortOrder, setSortOrder] = useState<string>('name');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchType, setSearchType] = useState<string>('all'); // 'all', 'playlists', or 'albums'
  const [isSearchMode, setIsSearchMode] = useState<boolean>(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Initialize categories
        const categories: PlaylistCategories = {
          featured: [],
          owned: [],
          followed: [],
          collaborative: []
        };
        
        // Fetch all playlists
        let allPlaylists: Playlist[] = [];
        let offset = 0;
        const limit = 50;
        let hasMore = true;
        
        while (hasMore) {
          const response = await getUserPlaylists(limit, offset);
          const fetchedPlaylists = response.items;
          
          if (fetchedPlaylists.length === 0) {
            hasMore = false;
          } else {
            // Process playlists and categorize them
            fetchedPlaylists.forEach((playlist: any) => {
              const formattedPlaylist: Playlist = {
                ...playlist,
                type: 'playlist' as const,
                isOwned: playlist.owner.id === user?.id
              };
              
              allPlaylists.push(formattedPlaylist);
              
              // Categorize each playlist
              if (playlist.collaborative) {
                categories.collaborative.push(formattedPlaylist);
              } else if (playlist.owner.id === user?.id) {
                categories.owned.push(formattedPlaylist);
              } else {
                categories.followed.push(formattedPlaylist);
              }
            });
            
            offset += limit;
            if (offset > 1000) hasMore = false;
          }
        }
        
        // Fetch saved tracks info for Liked Songs
        try {
          const savedTracksResponse = await getSavedTracks(1, 0);
          
          if (savedTracksResponse.total > 0) {
            const likedSongsPlaylist: Playlist = {
              id: 'liked-songs',
              name: 'Liked Songs',
              images: [{ url: 'https://t.scdn.co/images/3099b3803ad9496896c43f22fe9be8c4.png' }],
              owner: { display_name: user?.display_name || 'You' },
              tracks: { total: savedTracksResponse.total },
              type: 'liked',
              isOwned: true
            };
            
            // Add to featured category
            categories.featured.push(likedSongsPlaylist);
          }
        } catch (error) {
          console.error('Failed to fetch saved tracks:', error);
        }
        
        // Sort each category
        Object.keys(categories).forEach(key => {
          categories[key as keyof PlaylistCategories].sort((a, b) => a.name.localeCompare(b.name));
        });
        
        setCategorizedPlaylists(categories);
      } catch (error) {
        console.error('Failed to fetch playlists:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // Debounced search function with performSearch moved inside
  useEffect(() => {
    const performSearch = async (query: string) => {
      console.log(`Starting search for "${query}" with type "${searchType}"`);
      setSearching(true);
      setIsSearchMode(true);
      
      try {
        let formattedResults: Playlist[] = [];

        if (searchType === 'all') {
          console.log('Performing "all" search...');
          // Search both playlists and albums separately for better control
          const [playlistResponse, albumResponse] = await Promise.allSettled([
            searchPlaylists(query, 25, 0),
            searchAlbums(query, 25, 0)
          ]);
          
          // Handle playlist results
          if (playlistResponse.status === 'fulfilled' && playlistResponse.value?.items) {
            console.log('Playlist results:', playlistResponse.value.items.length);
            const formattedPlaylists = playlistResponse.value.items.map((playlist: any) => ({
              id: playlist.id,
              name: playlist.name,
              images: playlist.images || [],
              owner: { display_name: playlist.owner?.display_name || 'Unknown' },
              tracks: { total: playlist.tracks?.total || 0 },
              type: 'playlist' as const,
              isOwned: playlist.owner?.id === user?.id,
              collaborative: playlist.collaborative || false,
              description: playlist.description
            }));
            formattedResults = [...formattedResults, ...formattedPlaylists];
          } else {
            console.log('Playlist search failed or no results:', playlistResponse);
          }
          
          // Handle album results
          if (albumResponse.status === 'fulfilled' && albumResponse.value?.items) {
            console.log('Album results:', albumResponse.value.items.length);
            const formattedAlbums = albumResponse.value.items.map((album: any) => ({
              id: album.id,
              name: album.name,
              images: album.images || [],
              owner: { display_name: album.artists?.map((artist: any) => artist.name).join(', ') || 'Unknown Artist' },
              tracks: { total: album.total_tracks || 0 },
              type: 'album' as const,
              isOwned: false,
              artists: album.artists
            }));
            formattedResults = [...formattedResults, ...formattedAlbums];
          } else {
            console.log('Album search failed or no results:', albumResponse);
          }
          
        } else if (searchType === 'albums') {
          console.log('Performing album search...');
          const searchResponse = await searchAlbums(query, 50, 0);
          
          if (searchResponse?.items) {
            console.log('Album search results:', searchResponse.items.length);
            formattedResults = searchResponse.items.map((album: any) => ({
              id: album.id,
              name: album.name,
              images: album.images || [],
              owner: { display_name: album.artists?.map((artist: any) => artist.name).join(', ') || 'Unknown Artist' },
              tracks: { total: album.total_tracks || 0 },
              type: 'album' as const,
              isOwned: false,
              artists: album.artists
            }));
          }
        } else if (searchType === 'playlists') {
          console.log('Performing playlist search...');
          const searchResponse = await searchPlaylists(query, 50, 0);
          
          if (searchResponse?.items) {
            console.log('Playlist search results:', searchResponse.items.length);
            formattedResults = searchResponse.items.map((playlist: any) => ({
              id: playlist.id,
              name: playlist.name,
              images: playlist.images || [],
              owner: { display_name: playlist.owner?.display_name || 'Unknown' },
              tracks: { total: playlist.tracks?.total || 0 },
              type: 'playlist' as const,
              isOwned: playlist.owner?.id === user?.id,
              collaborative: playlist.collaborative || false,
              description: playlist.description
            }));
          }
        }
        
        console.log('Final formatted results:', formattedResults.length, formattedResults);
        setSearchResults(formattedResults);
      } catch (error) {
        console.error('Search failed:', error);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    };

    const timeoutId = setTimeout(() => {
      if (searchTerm.trim() && searchTerm.length > 2) {
        performSearch(searchTerm);
      } else if (searchTerm.trim() === '') {
        setIsSearchMode(false);
        setSearchResults([]);
      }
    }, 500); // Wait 500ms after user stops typing

    return () => clearTimeout(timeoutId);
  }, [searchTerm, searchType, user?.id]);

  // Get the currently visible playlists based on search mode, active category and search term
  const getVisiblePlaylists = () => {
    if (isSearchMode) {
      // Return search results sorted according to current sort order
      return searchResults.sort((a, b) => {
        switch (sortOrder) {
          case 'name':
            return a.name.localeCompare(b.name);
          case 'tracks':
            return b.tracks.total - a.tracks.total;
          case 'owner':
            return a.owner.display_name.localeCompare(b.owner.display_name);
          default:
            return 0;
        }
      });
    }

    let visiblePlaylists: Playlist[] = [];
    
    // Select playlists based on active category (for local playlists)
    if (activeCategory === 'all') {
      visiblePlaylists = [
        ...categorizedPlaylists.featured,
        ...categorizedPlaylists.owned,
        ...categorizedPlaylists.followed,
        ...categorizedPlaylists.collaborative
      ];
    } else if (activeCategory in categorizedPlaylists) {
      visiblePlaylists = categorizedPlaylists[activeCategory as keyof PlaylistCategories];
    }
    
    // Sort according to current sort order
    return visiblePlaylists.sort((a, b) => {
      switch (sortOrder) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'tracks':
          return b.tracks.total - a.tracks.total;
        case 'owner':
          return a.owner.display_name.localeCompare(b.owner.display_name);
        default:
          return 0;
      }
    });
  };

  const visiblePlaylists = getVisiblePlaylists();
  
  // Helper to count playlists in each category
  const getCategoryCount = (category: string) => {
    if (category === 'all') {
      return categorizedPlaylists.featured.length + 
        categorizedPlaylists.owned.length + 
        categorizedPlaylists.followed.length + 
        categorizedPlaylists.collaborative.length;
    } else if (category in categorizedPlaylists) {
      return categorizedPlaylists[category as keyof PlaylistCategories].length;
    }
    return 0;
  };

  // Category handling
  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    setIsSearchMode(false);
    setSearchTerm('');
    setSearchResults([]);
  };

  // Sort handling
  const handleSortChange = (order: string) => {
    setSortOrder(order);
  };

  // Search handling
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  // Search type handling
  const handleSearchTypeChange = (type: string) => {
    setSearchType(type);
    if (searchTerm.trim() && searchTerm.length > 2) {
      // The search will be triggered by the useEffect when searchType changes
    }
  };

  // Clear search
  const clearSearch = () => {
    setSearchTerm('');
    setIsSearchMode(false);
    setSearchResults([]);
  };

  // Get the appropriate route for each item
  const getItemRoute = (item: Playlist) => {
    switch (item.type) {
      case 'liked':
        return '/liked-songs';
      case 'album':
        return `/album/${item.id}`;
      default:
        return `/playlist/${item.id}`;
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen">Loading your playlists...</div>;
  }

  return (
    <div className="min-h-screen bg-spotify-black">
      {/* Banner-style header */}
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
          <button 
            className="bg-white text-[#18d860] px-4 py-2 rounded-full font-medium hover:bg-gray-200 transition"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </header>
      
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-white">Your Music Collection</h1>
          <p className="text-gray-300">Select a playlist or album to play the hidden track challenge</p>
        </div>
        
        {/* Category tabs - Hide when in search mode */}
        {!isSearchMode && (
          <div className="mb-6 border-b border-gray-700">
            <div className="flex overflow-x-auto">
              <button
                className={`px-4 py-2 font-medium whitespace-nowrap ${
                  activeCategory === 'all' 
                    ? 'text-[#18d860] border-b-2 border-[#18d860]' 
                    : 'text-gray-400 hover:text-white'
                }`}
                onClick={() => handleCategoryChange('all')}
              >
                All Playlists ({getCategoryCount('all')})
              </button>
              
              {categorizedPlaylists.featured.length > 0 && (
                <button
                  className={`px-4 py-2 font-medium whitespace-nowrap ${
                    activeCategory === 'featured' 
                      ? 'text-[#18d860] border-b-2 border-[#18d860]' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                  onClick={() => handleCategoryChange('featured')}
                >
                  Featured ({getCategoryCount('featured')})
                </button>
              )}
              
              {categorizedPlaylists.owned.length > 0 && (
                <button
                  className={`px-4 py-2 font-medium whitespace-nowrap ${
                    activeCategory === 'owned' 
                      ? 'text-[#18d860] border-b-2 border-[#18d860]' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                  onClick={() => handleCategoryChange('owned')}
                >
                  Your Playlists ({getCategoryCount('owned')})
                </button>
              )}
              
              {categorizedPlaylists.followed.length > 0 && (
                <button
                  className={`px-4 py-2 font-medium whitespace-nowrap ${
                    activeCategory === 'followed' 
                      ? 'text-[#18d860] border-b-2 border-[#18d860]' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                  onClick={() => handleCategoryChange('followed')}
                >
                  Followed ({getCategoryCount('followed')})
                </button>
              )}
              
              {categorizedPlaylists.collaborative.length > 0 && (
                <button
                  className={`px-4 py-2 font-medium whitespace-nowrap ${
                    activeCategory === 'collaborative' 
                      ? 'text-[#18d860] border-b-2 border-[#18d860]' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                  onClick={() => handleCategoryChange('collaborative')}
                >
                  Collaborative ({getCategoryCount('collaborative')})
                </button>
              )}
            </div>
          </div>
        )}
        
        {/* Search controls */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          {/* Search section */}
          <div className="w-full md:w-1/2">
            {/* Search type buttons */}
            <div className="flex mb-2">
              <button
                className={`px-3 py-1 rounded-l-lg text-sm ${
                  searchType === 'all' 
                    ? 'bg-[#18d860] text-white' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
                onClick={() => handleSearchTypeChange('all')}
              >
                All
              </button>
              <button
                className={`px-3 py-1 text-sm ${
                  searchType === 'playlists' 
                    ? 'bg-[#18d860] text-white' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
                onClick={() => handleSearchTypeChange('playlists')}
              >
                Playlists
              </button>
              <button
                className={`px-3 py-1 rounded-r-lg text-sm ${
                  searchType === 'albums' 
                    ? 'bg-[#18d860] text-white' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
                onClick={() => handleSearchTypeChange('albums')}
              >
                Albums
              </button>
            </div>
            
            {/* Search input */}
            <div className="relative">
              <input
                type="text"
                placeholder={
                  isSearchMode 
                    ? `Searching Spotify ${searchType === 'all' ? 'content' : searchType}...` 
                    : `Search ${searchType === 'all' ? 'everything' : searchType === 'albums' ? 'albums' : 'playlists'}...`
                }
                className="w-full bg-gray-800 text-white py-2 px-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#18d860]"
                value={searchTerm}
                onChange={handleSearch}
              />
              {searchTerm && (
                <button
                  onClick={clearSearch}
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
          
          {/* Sorting controls */}
          <div className="flex items-center space-x-2">
            <span className="text-white whitespace-nowrap">Sort by:</span>
            <div className="bg-gray-800 rounded-lg p-1">
              <button 
                className={`px-3 py-1 rounded-md transition ${sortOrder === 'name' ? 'bg-[#18d860] text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                onClick={() => handleSortChange('name')}
              >
                Name
              </button>
              <button 
                className={`px-3 py-1 rounded-md transition ${sortOrder === 'tracks' ? 'bg-[#18d860] text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                onClick={() => handleSortChange('tracks')}
              >
                Tracks
              </button>
              <button 
                className={`px-3 py-1 rounded-md transition ${sortOrder === 'owner' ? 'bg-[#18d860] text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                onClick={() => handleSortChange('owner')}
              >
                {searchType === 'albums' ? 'Artist' : 'Owner'}
              </button>
            </div>
          </div>
        </div>
        
        {/* Search mode indicator */}
        {isSearchMode && (
          <div className="mb-4 flex items-center justify-between">
            <p className="text-gray-400">
              {searching ? 'Searching...' : `Found ${visiblePlaylists.length} result${visiblePlaylists.length !== 1 ? 's' : ''}`}
            </p>
            <button
              onClick={clearSearch}
              className="text-[#18d860] hover:text-[#18d860]/80 text-sm"
            >
              ← Back to your playlists
            </button>
          </div>
        )}
        
        {/* Debug info for search */}
        {isSearchMode && (
          <div className="mb-4 p-4 bg-gray-800 rounded-lg text-sm text-gray-300">
            <p>Debug: Search type: {searchType}, Term: "{searchTerm}", Results: {searchResults.length}</p>
            <p>Types found: {Array.from(new Set(searchResults.map(r => r.type))).join(', ')}</p>
          </div>
        )}
        
        {/* Items grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {visiblePlaylists.map((item) => (
            <Link 
              to={getItemRoute(item)} 
              key={`${item.type}-${item.id}`}
              className="bg-gray-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition duration-200 shadow-lg"
            >
              <div className="aspect-w-1 aspect-h-1">
                {item.images && item.images[0] ? (
                  <img src={item.images[0].url} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-700 flex items-center justify-center text-4xl">
                    {item.type === 'album' ? '💿' : '🎵'}
                  </div>
                )}
                {item.type === 'album' && (
                  <div className="absolute top-2 left-2 bg-blue-500 text-white rounded-full p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 2a8 8 0 100 16 8 8 0 000-16zM8 8a1 1 0 112 0v4a1 1 0 11-2 0V8zm4-1a1 1 0 100 2v3a1 1 0 100 2 3 3 0 003-3V9a5 5 0 00-3-4.6z" />
                    </svg>
                  </div>
                )}
                {item.collaborative && (
                  <div className="absolute top-2 right-2 bg-purple-500 text-white rounded-full p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-bold text-white truncate">{item.name}</h3>
                <p className="text-gray-400 text-sm">{item.tracks.total} tracks</p>
                <p className="text-gray-500 text-xs mt-1">
                  {item.type === 'album' 
                    ? `By ${item.owner.display_name}` 
                    : item.isOwned 
                      ? 'Your playlist' 
                      : `By ${item.owner.display_name}`
                  }
                </p>
              </div>
            </Link>
          ))}
        </div>
        
        {/* Show message if no items */}
        {visiblePlaylists.length === 0 && !searching && (
          <div className="text-center py-12 bg-gray-800 rounded-lg">
            <p className="text-gray-400 text-lg mb-2">
              {isSearchMode ? `No results found` : 'No playlists found'}
            </p>
            {searchTerm && (
              <p className="text-gray-500">
                Try a different search term or search type
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;