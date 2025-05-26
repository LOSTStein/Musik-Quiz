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

export const searchPlaylists = async (query: string, limit = 20, offset = 0) => {
  const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=playlist&limit=${limit}&offset=${offset}`);
  return response.data.playlists;
};

export const searchAlbums = async (query: string, limit = 20, offset = 0) => {
  const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=album&limit=${limit}&offset=${offset}`);
  return response.data.albums;
};

// Add a general search function that searches everything like Spotify
export const searchAll = async (query: string, limit = 20, offset = 0) => {
  const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=track,artist,album,playlist&limit=${limit}&offset=${offset}`);
  return response.data;
};

// Add specific search functions for better results
export const searchTracks = async (query: string, limit = 20, offset = 0) => {
  const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}&offset=${offset}`);
  return response.data.tracks;
};

export const searchArtists = async (query: string, limit = 20, offset = 0) => {
  const response = await api.get(`/search?q=${encodeURIComponent(query)}&type=artist&limit=${limit}&offset=${offset}`);
  return response.data.artists;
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