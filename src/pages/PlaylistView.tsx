// Enhanced PlaylistView with Spotify Web Playback SDK for full song playback

import {
  getPlaylistDetails,
  getRandomTrackFromPlaylist,
  getRandomTrackFromSavedTracks,
} from "../services/spotify";
import { useParams, useNavigate } from "react-router-dom";
import React, { useEffect, useState, useRef } from "react";
import SpotifyIcon from "../pic/Spotify_icon.svg.png";
import SpotifyCoverIcon from "../pic/ChatGPT Image May 21, 2025, 11_04_35 AM.png";
import { defaultButtonClassName } from "../lib/ButtonClassName";

// Spotify Web Playback SDK access (typed declaration lives in useSpotifyPlayer;
// this legacy page is replaced by GameView and will be deleted)
const sdkWindow = window as any;

interface Track {
  id: string;
  name: string;
  album: {
    name: string;
    images: Array<{ url: string }>;
    release_date: string;
  };
  artists: Array<{ name: string }>;
  preview_url: string | null;
  uri: string; // Spotify URI for full playback
}

interface SpotifyPlayer {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  getCurrentState: () => Promise<any>;
  getVolume: () => Promise<number>;
  nextTrack: () => Promise<void>;
  pause: () => Promise<void>;
  previousTrack: () => Promise<void>;
  resume: () => Promise<void>;
  seek: (position_ms: number) => Promise<void>;
  setName: (name: string) => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  addListener: (event: string, callback: Function) => boolean;
  removeListener: (event: string, callback?: Function) => boolean;
}

const PlaylistView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState<any | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [playing, setPlaying] = useState<boolean>(false);
  const [nameEqAlbum, setNameEqAlbum] = useState<boolean>(false);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [playerReady, setPlayerReady] = useState<boolean>(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState<boolean>(false);
  const [usePreviewFallback, setUsePreviewFallback] = useState<boolean>(false);
  
  const playerRef = useRef<SpotifyPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null); // Fallback for preview

  // Initialize Spotify Web Playback SDK
  useEffect(() => {
    const initializePlayer = async () => {
      // Check if user has Spotify Premium
      try {
        const token = localStorage.getItem('spotify_access_token');
        const response = await fetch('https://api.spotify.com/v1/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const user = await response.json();
        
        if (user.product === 'premium') {
          setIsPremium(true);
          await loadSpotifySDK();
        } else {
          console.log('User does not have Spotify Premium, using preview fallback');
          setIsPremium(false);
          setUsePreviewFallback(true);
        }
      } catch (error) {
        console.error('Error checking user premium status:', error);
        setUsePreviewFallback(true);
      }
    };

    const loadSpotifySDK = () => {
      return new Promise<void>((resolve) => {
        // Check if SDK is already loaded
        if (sdkWindow.Spotify) {
          initPlayer();
          resolve();
          return;
        }

        // Load Spotify Web Playback SDK
        sdkWindow.onSpotifyWebPlaybackSDKReady = () => {
          initPlayer();
          resolve();
        };

        const script = document.createElement('script');
        script.src = 'https://sdk.scdn.co/spotify-player.js';
        script.async = true;
        document.body.appendChild(script);
      });
    };

    const initPlayer = () => {
      const token = localStorage.getItem('spotify_access_token');
      
      if (!token) {
        setPlaybackError('No Spotify access token found');
        return;
      }

      const player = new sdkWindow.Spotify.Player({
        name: 'Hitster Game Player',
        getOAuthToken: (cb: (token: string) => void) => {
          cb(token);
        },
        volume: 0.7
      });

      // Error handling
      player.addListener('initialization_error', ({ message }: any) => {
        console.error('Spotify Player initialization error:', message);
        setPlaybackError(`Player initialization failed: ${message}`);
        setUsePreviewFallback(true);
      });

      player.addListener('authentication_error', ({ message }: any) => {
        console.error('Spotify Player authentication error:', message);
        setPlaybackError(`Authentication failed: ${message}`);
        setUsePreviewFallback(true);
      });

      player.addListener('account_error', ({ message }: any) => {
        console.error('Spotify Player account error:', message);
        setPlaybackError(`Account error: ${message}. Spotify Premium required for full playback.`);
        setUsePreviewFallback(true);
      });

      player.addListener('playback_error', ({ message }: any) => {
        console.error('Spotify Player playback error:', message);
        setPlaybackError(`Playback error: ${message}`);
      });

      // Playback status updates
      player.addListener('player_state_changed', (state: any) => {
        if (!state) return;
        
        setPlaying(!state.paused);
        console.log('Player state changed:', state);
      });

      // Ready
      player.addListener('ready', ({ device_id }: any) => {
        console.log('Spotify Player ready with Device ID:', device_id);
        setDeviceId(device_id);
        setPlayerReady(true);
        setPlaybackError(null);
      });

      // Not Ready
      player.addListener('not_ready', ({ device_id }: any) => {
        console.log('Spotify Player not ready with Device ID:', device_id);
        setPlayerReady(false);
      });

      // Connect to the player
      player.connect().then((success: boolean) => {
        if (success) {
          console.log('Spotify Player connected successfully');
        } else {
          console.error('Failed to connect Spotify Player');
          setPlaybackError('Failed to connect to Spotify Player');
          setUsePreviewFallback(true);
        }
      });

      playerRef.current = player;
    };

    initializePlayer();

    // Cleanup
    return () => {
      if (playerRef.current) {
        playerRef.current.disconnect();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Load playlist and tracks
  useEffect(() => {
    const fetchPlaylistDetails = async () => {
      if (!id) return;

      try {
        setLoading(true);
        
        if (id === 'liked-songs') {
          setPlaylist({ name: 'Liked Songs', id: 'liked-songs' });
          const randomTrack = await getRandomTrackFromSavedTracks();
          setCurrentTrack(randomTrack);
        } else {
          const playlistData = await getPlaylistDetails(id);
          setPlaylist(playlistData);
          const randomTrack = await getRandomTrackFromPlaylist(id);
          setCurrentTrack(randomTrack);
        }
      } catch (error) {
        console.error("Failed to fetch playlist details:", error);
        setPlaybackError('Failed to load playlist');
      } finally {
        setLoading(false);
      }
    };

    fetchPlaylistDetails();
  }, [id]);

  // Setup preview audio fallback
  useEffect(() => {
    if (usePreviewFallback && currentTrack?.preview_url) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      
      const audio = new Audio(currentTrack.preview_url);
      audio.volume = 0.7;
      audio.addEventListener('ended', () => setPlaying(false));
      audioRef.current = audio;
    }
  }, [currentTrack, usePreviewFallback]);

  const playFullTrack = async () => {
    if (!currentTrack || !playerReady || !deviceId) {
      setPlaybackError('Player not ready or no track selected');
      return;
    }

    try {
      const token = localStorage.getItem('spotify_access_token');
      
      // Start playback using Spotify Web API
      const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uris: [currentTrack.uri],
          position_ms: 0 // Start from beginning
        })
      });

      if (response.status === 204) {
        console.log('Full track playback started');
        setPlaying(true);
        setPlaybackError(null);
      } else if (response.status === 404) {
        setPlaybackError('No active Spotify device found. Please open Spotify on another device first.');
      } else {
        const errorData = await response.json();
        setPlaybackError(`Playback failed: ${errorData.error?.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error starting playback:', error);
      setPlaybackError('Failed to start playback');
    }
  };

  const playPreview = async () => {
    if (!audioRef.current || !currentTrack?.preview_url) {
      setPlaybackError('No preview available');
      return;
    }

    try {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        await audioRef.current.play();
        setPlaying(true);
        setPlaybackError(null);
      }
    } catch (error) {
      console.error('Preview playback error:', error);
      setPlaybackError('Failed to play preview');
    }
  };

  const togglePlay = async () => {
    if (usePreviewFallback || !isPremium) {
      await playPreview();
    } else {
      if (playing && playerRef.current) {
        await playerRef.current.pause();
        setPlaying(false);
      } else {
        await playFullTrack();
      }
    }
  };

  const pausePlayback = async () => {
    if (usePreviewFallback && audioRef.current) {
      audioRef.current.pause();
    } else if (playerRef.current) {
      await playerRef.current.pause();
    }
    setPlaying(false);
  };

  const getNextTrack = async () => {
    if (!id) return;

    setLoading(true);
    setRevealed(false);
    await pausePlayback();

    try {
      let randomTrack;
      if (id === 'liked-songs') {
        randomTrack = await getRandomTrackFromSavedTracks();
      } else {
        randomTrack = await getRandomTrackFromPlaylist(id);
      }
      setCurrentTrack(randomTrack);
    } catch (error) {
      console.error("Failed to get next track:", error);
      setPlaybackError('Failed to load next track');
    } finally {
      setLoading(false);
    }
  };

  const revealTrack = () => {
    setRevealed(true);
  };

  const getYear = (dateString: string): string => {
    if (!dateString) return "Unknown";
    return new Date(dateString).getFullYear().toString();
  };

  useEffect(() => {
    if (currentTrack) {
      setNameEqAlbum(currentTrack.album.name !== currentTrack.name);
    }
  }, [currentTrack]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-zinc-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#18d860] mx-auto mb-4"></div>
          <div className="text-white text-xl">Loading {id === 'liked-songs' ? 'Liked Songs' : 'playlist'}...</div>
        </div>
      </div>
    );
  }

  if (!playlist || !currentTrack) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-zinc-900">
        <div className="text-center text-white">
          <h2 className="text-2xl mb-4">Failed to load content</h2>
          <button className={defaultButtonClassName} onClick={() => navigate("/home")}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="playlist-view-container min-h-screen bg-zinc-900">
      <header className="playlist-header bg-gradient-to-r from-[#18181b] to-[#18d862de] py-6 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <img
              src={SpotifyIcon}
              alt="Spotify Icon"
              className="h-14 w-14 mr-2"
            />
            {/* Hide "Which Song Is It?" on mobile devices */}
            <h2 className="text-2xl font-bold text-white hidden md:block">Which Song Is It?</h2>
          </div>
          <h1 className="text-2xl font-bold text-white text-center flex-1 md:flex-initial">{playlist.name}</h1>
          <button
            className={`back-button ${defaultButtonClassName} hidden sm:block`}
            onClick={() => navigate("/home")}
          >
            Back to Home
          </button>
          {/* Mobile back button - just an icon */}
          <button
            className={`back-button-mobile ${defaultButtonClassName} sm:hidden w-12 h-12 p-0 flex items-center justify-center`}
            onClick={() => navigate("/home")}
            title="Back to Home"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
        </div>
      </header>

      <div className="track-player py-8">
        <div className="track-cover flex justify-center cursor-pointer mb-6">
          <div className="relative w-80 h-80" onClick={revealTrack}>
            {revealed ? (
              <img
                src={currentTrack.album.images[0]?.url || SpotifyCoverIcon}
                alt="Album Cover"
                className="w-full h-full object-cover rounded-lg shadow-lg hover:shadow-xl transition-shadow"
              />
            ) : (
              <>
                <img
                  src={SpotifyCoverIcon}
                  alt="Hidden Album Cover"
                  className="w-full h-full object-cover rounded-lg shadow-lg"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg">
                  <span className="text-white text-lg font-medium">Click to reveal</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="track-controls flex justify-center items-center space-x-6 mt-6">
          <button
            className={`play-button ${
              playing ? "bg-red-500 hover:bg-red-600" : "bg-[#18d860] hover:bg-[#18d860]/80"
            } text-white h-14 w-14 flex items-center justify-center rounded-full transition-all transform hover:scale-105`}
            onClick={togglePlay}
            disabled={loading || (!currentTrack.preview_url && usePreviewFallback)}
            title={playing ? "Pause" : (isPremium && playerReady) ? "Play Full Song" : "Play Preview"}
          >
            {playing ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-7 h-7">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
              </svg>
            )}
          </button>

          <button
            className={`next-button ${defaultButtonClassName} px-6 py-3 text-lg disabled:opacity-50`}
            onClick={getNextTrack}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Next Track'}
          </button>
        </div>

        {/* Track info display */}
        <div className={`track-info ${revealed ? "revealed" : "hidden"} flex justify-center w-full mt-8`}>
          {revealed ? (
            <div className="flex items-center justify-center w-full max-w-6xl">
              {/* Artist */}
              <div className="flex-1 text-center px-4">
                <div className="text-white text-sm font-medium mb-1">Artist:</div>
                <div className="text-[#18d860] text-lg font-medium">
                  {currentTrack.artists.map((artist, index) => (
                    <span key={index}>
                      {artist.name}
                      {index < currentTrack.artists.length - 1 && ", "}
                    </span>
                  ))}
                </div>
              </div>
              
              {/* Separator */}
              <div className="w-px h-16 bg-[#18d860] mx-2"></div>
              
              {/* Release Year - Bigger and in the middle */}
              <div className="flex-1 text-center px-4">
                <div className="text-white text-sm font-medium mb-1">Release Year:</div>
                <div className="text-[#18d860] text-2xl font-bold">
                  {getYear(currentTrack.album.release_date)}
                </div>
              </div>
              
              {/* Separator */}
              <div className="w-px h-16 bg-[#18d860] mx-2"></div>
              
              {/* Song */}
              <div className="flex-1 text-center px-4">
                <div className="text-white text-sm font-medium mb-1">Song:</div>
                <div className="text-[#18d860] text-lg font-medium">
                  {currentTrack.name}
                </div>
              </div>
              
              {/* Album (Hidden on mobile - only show on desktop when different from song name) */}
              {nameEqAlbum && (
                <>
                  {/* Separator - Hidden on mobile */}
                  <div className="w-px h-16 bg-[#18d860] mx-2 hidden md:block"></div>
                  
                  {/* Album info - Hidden on mobile */}
                  <div className="flex-1 text-center px-4 hidden md:block">
                    <div className="text-white text-sm font-medium mb-1">Album:</div>
                    <div className="text-[#18d860] text-lg font-medium">
                      {currentTrack.album.name}
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <p className="hidden-info text-gray-500 italic text-lg">Track information is hidden</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlaylistView;