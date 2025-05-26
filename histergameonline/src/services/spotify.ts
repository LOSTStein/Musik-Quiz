import axios from 'axios';
import { refreshAccessToken } from './auth';

const api = axios.create({
  baseURL: 'https://api.spotify.com/v1',
});

// Request interceptor to add token to every request
api.interceptors.request.use(async (config) => {
  const token = localStorage.getItem('spotify_access_token');
  const expiry = localStorage.getItem('spotify_token_expiry');
  
  // Check if token is expired
  if (expiry && Number(expiry) < Date.now()) {
    await refreshAccessToken();
  }
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  return config;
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
  // Get all tracks from the playlist
  const response = await api.get(`/playlists/${playlistId}/tracks`);
  const tracks = response.data.items;
  
  // Select a random track
  const randomIndex = Math.floor(Math.random() * tracks.length);
  return tracks[randomIndex].track;
};

export const getSavedTracks = async (limit = 50, offset = 0) => {
  const response = await api.get(`/me/tracks?limit=${limit}&offset=${offset}`);
  return response.data;
};

// Fixed search functions with better error handling and debugging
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

// Updated search all function with better debugging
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
  // Get all tracks from the album
  const tracks = await getAlbumTracks(albumId);
  
  // Select a random track
  const randomIndex = Math.floor(Math.random() * tracks.length);
  return tracks[randomIndex];
};