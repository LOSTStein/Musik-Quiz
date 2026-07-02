import axios from 'axios';
import { refreshAccessToken } from './auth';

const api = axios.create({
  baseURL: 'https://api.spotify.com/v1',
});

// Request interceptor: refresh first (60s early so requests never go out with
// a token about to expire), then attach the *current* token from storage.
api.interceptors.request.use(async (config) => {
  const expiry = localStorage.getItem('spotify_token_expiry');

  if (expiry && Number(expiry) < Date.now() + 60_000) {
    await refreshAccessToken();
  }

  const token = localStorage.getItem('spotify_access_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Response interceptor: on 401, refresh once and retry the request once.
api.interceptors.response.use(undefined, async (error) => {
  const original = error.config as (typeof error.config & { _retried?: boolean }) | undefined;

  if (error.response?.status === 401 && original && !original._retried) {
    original._retried = true;

    if (await refreshAccessToken()) {
      const token = localStorage.getItem('spotify_access_token');

      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
      }

      return api.request(original);
    }
  }

  return Promise.reject(error);
});

export const getUserProfile = async () => {
  const response = await api.get('/me');
  return response.data;
};

export const getUserPlaylists = async (limit = 20, offset = 0) => {
  const response = await api.get(`/me/playlists?limit=${limit}&offset=${offset}`);
  return response.data;
};

export const getPlaylistDetails = async (playlistId: string) => {
  const response = await api.get(`/playlists/${playlistId}`);
  return response.data;
};

export const getRandomTrackFromPlaylist = async (playlistId: string) => {
  console.log('Getting tracks from playlist:', playlistId);
  
  // Get all tracks from the playlist with multiple pages if needed
  let allTracks: any[] = [];
  let offset = 0;
  const limit = 100; // Max allowed by Spotify
  let hasMore = true;
  
  while (hasMore && offset < 1000) { // Limit to prevent infinite loops
    const response = await api.get(`/playlists/${playlistId}/tracks?limit=${limit}&offset=${offset}`);
    const tracks = response.data.items;
    
    console.log(`Fetched ${tracks.length} tracks at offset ${offset}`);
    
    if (tracks.length === 0) {
      hasMore = false;
    } else {
      allTracks = [...allTracks, ...tracks];
      offset += limit;
      hasMore = response.data.next !== null;
    }
  }
  
  console.log(`Total tracks fetched: ${allTracks.length}`);
  
  // Filter out tracks that are null/undefined or don't have proper track data
  const validTracks = allTracks.filter(item => {
    const track = item?.track;
    if (!track) {
      console.log('Found null/undefined track');
      return false;
    }
    
    if (!track.id || !track.name) {
      console.log('Found track with missing id or name');
      return false;
    }
    
    return true;
  });
  
  console.log(`Valid tracks: ${validTracks.length} out of ${allTracks.length}`);
  
  if (validTracks.length === 0) {
    throw new Error('No valid tracks found in playlist');
  }
  
  // Generate a truly random index
  const randomIndex = Math.floor(Math.random() * validTracks.length);
  const selectedItem = validTracks[randomIndex];
  const selectedTrack = selectedItem.track;
  
  console.log(`🎲 Random index: ${randomIndex} out of ${validTracks.length} tracks`);
  console.log(`🎵 Selected track: "${selectedTrack.name}" by ${selectedTrack.artists?.[0]?.name}`);
  console.log('Preview URL:', selectedTrack.preview_url);
  console.log('Track URI:', selectedTrack.uri);
  
  return selectedTrack;
};

export const getSavedTracks = async (limit = 50, offset = 0) => {
  const response = await api.get(`/me/tracks?limit=${limit}&offset=${offset}`);
  return response.data;
};

// Get random track with preview from user's saved tracks (Liked Songs)
export const getRandomTrackFromSavedTracks = async () => {
  console.log('Getting tracks from saved tracks (Liked Songs/Lieblingssongs)');
  
  try {
    // First check if user has any saved tracks
    const initialResponse = await api.get('/me/tracks?limit=1&offset=0');
    if (initialResponse.data.total === 0) {
      throw new Error('No saved tracks found. Please add some songs to your Liked Songs first.');
    }
    
    console.log(`User has ${initialResponse.data.total} saved tracks`);
    
    let allTracks: any[] = [];
    let offset = 0;
    const limit = 50;
    let hasMore = true;
    
    // Fetch up to 500 tracks to get a good sample
    while (hasMore && offset < 500) {
      const response = await api.get(`/me/tracks?limit=${limit}&offset=${offset}`);
      const tracks = response.data.items;
      
      if (tracks.length === 0) {
        hasMore = false;
      } else {
        allTracks = [...allTracks, ...tracks];
        offset += limit;
        hasMore = response.data.next !== null;
      }
    }
    
    console.log(`Fetched ${allTracks.length} saved tracks`);
    
    // Filter valid tracks
    const validTracks = allTracks.filter(item => {
      const track = item?.track;
      if (!track) {
        console.log('Found null/undefined track in saved tracks');
        return false;
      }
      
      if (!track.id || !track.name) {
        console.log('Found track with missing data in saved tracks');
        return false;
      }
      
      return true;
    });
    
    console.log(`Valid saved tracks: ${validTracks.length} out of ${allTracks.length}`);
    
    if (validTracks.length === 0) {
      throw new Error('No valid saved tracks found');
    }
    
    // Generate truly random index
    const randomIndex = Math.floor(Math.random() * validTracks.length);
    const selectedTrack = validTracks[randomIndex].track;
    
    console.log(`🎲 Random saved track index: ${randomIndex} out of ${validTracks.length} tracks`);
    console.log(`🎵 Selected saved track: "${selectedTrack.name}" by ${selectedTrack.artists?.[0]?.name}`);
    console.log('Preview URL:', selectedTrack.preview_url);
    
    return selectedTrack;
    
  } catch (error: any) {
    console.error('Error fetching saved tracks:', error);
    
    // If it's a 403 or scope error, provide helpful message
    if (error.response?.status === 403) {
      throw new Error('Cannot access your Liked Songs. Please make sure you granted the required permissions.');
    }
    
    throw error;
  }
};

// Enhanced search functions
export const searchPlaylists = async (query: string, limit = 20, offset = 0) => {
  try {
    console.log('Searching playlists for:', query);
    const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=playlist&limit=${limit}&offset=${offset}`);
    console.log('Playlist search response:', response.data);
    return response.data.playlists;
  } catch (error) {
    console.error('Playlist search error:', error);
    throw error;
  }
};

export const searchAlbums = async (query: string, limit = 20, offset = 0) => {
  try {
    console.log('Searching albums for:', query);
    const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=album&limit=${limit}&offset=${offset}`);
    console.log('Album search response:', response.data);
    return response.data.albums;
  } catch (error) {
    console.error('Album search error:', error);
    throw error;
  }
};

export const searchAll = async (query: string, limit = 20, offset = 0) => {
  try {
    console.log('Searching all for:', query);
    const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=album,playlist&limit=${limit}&offset=${offset}`);
    console.log('All search response:', response.data);
    return response.data;
  } catch (error) {
    console.error('All search error:', error);
    throw error;
  }
};

export const searchTracks = async (query: string, limit = 20, offset = 0) => {
  try {
    console.log('Searching tracks for:', query);
    const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}&offset=${offset}`);
    console.log('Track search response:', response.data);
    return response.data.tracks;
  } catch (error) {
    console.error('Track search error:', error);
    throw error;
  }
};

export const searchArtists = async (query: string, limit = 20, offset = 0) => {
  try {
    console.log('Searching artists for:', query);
    const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=artist&limit=${limit}&offset=${offset}`);
    console.log('Artist search response:', response.data);
    return response.data.artists;
  } catch (error) {
    console.error('Artist search error:', error);
    throw error;
  }
};

export const getAlbumTracks = async (albumId: string) => {
  const response = await api.get(`/albums/${albumId}/tracks`);
  return response.data.items;
};

export const getAlbumDetails = async (albumId: string) => {
  const response = await api.get(`/albums/${albumId}`);
  return response.data;
};

export const getRandomTrackFromAlbum = async (albumId: string) => {
  console.log('Getting tracks from album:', albumId);
  
  // Get all tracks from the album
  const tracks = await getAlbumTracks(albumId);
  console.log(`Album has ${tracks.length} tracks`);
  
  if (tracks.length === 0) {
    throw new Error('No tracks found in album');
  }
  
  // Filter out any invalid tracks
  const validTracks = tracks.filter((track: any) => {
    if (!track || !track.id || !track.name) {
      console.log('Found invalid track in album');
      return false;
    }
    return true;
  });
  
  console.log(`Valid album tracks: ${validTracks.length} out of ${tracks.length}`);
  
  if (validTracks.length === 0) {
    throw new Error('No valid tracks found in album');
  }
  
  // Generate truly random index
  const randomIndex = Math.floor(Math.random() * validTracks.length);
  const selectedTrack = validTracks[randomIndex];
  
  console.log(`🎲 Random album index: ${randomIndex} out of ${validTracks.length} tracks`);
  console.log(`🎵 Selected album track: "${selectedTrack.name}"`);
  console.log('Preview URL:', selectedTrack.preview_url);
  
  return selectedTrack;
};