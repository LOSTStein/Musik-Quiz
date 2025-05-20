// src/services/spotify.ts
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
  const response = await api.get(`/playlists/${playlistId}/tracks`);
  const tracks = response.data.items;
  
  const randomIndex = Math.floor(Math.random() * tracks.length);
  return tracks[randomIndex].track;
};

export const getSavedTracks = async (limit = 50, offset = 0) => {
  const response = await api.get(`/me/tracks?limit=${limit}&offset=${offset}`);
  return response.data;
};
