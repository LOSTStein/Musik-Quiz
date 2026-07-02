// src/pages/AlbumView.tsx - Fixed version with proper pause functionality
import {
  getAlbumDetails,
  getRandomTrackFromAlbum,
} from "../services/spotify";
import { useParams, useNavigate } from "react-router-dom";
import React, { useEffect, useState } from "react";
import SpotifyIcon from "../pic/Spotify_icon.svg.png";
import SpotifyCoverIcon from "../pic/ChatGPT Image May 21, 2025, 11_04_35 AM.png";
import { defaultButtonClassName } from "../lib/ButtonClassName";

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
}

const AlbumView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [album, setAlbum] = useState<any | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [playing, setPlaying] = useState<boolean>(false);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    const fetchAlbumDetails = async () => {
      if (!id) return;

      try {
        const albumData = await getAlbumDetails(id);
        setAlbum(albumData);

        // Get a random track
        const randomTrack = await getRandomTrackFromAlbum(id);
        // Add album info to track since album tracks don't include it
        const trackWithAlbum: Track = {
          ...randomTrack,
          album: {
            name: albumData.name,
            images: albumData.images,
            release_date: albumData.release_date
          }
        };
        setCurrentTrack(trackWithAlbum);
      } catch (error) {
        console.error("Failed to fetch album details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAlbumDetails();

    // Cleanup audio on unmount
    return () => {
      if (audio) {
        audio.pause();
        setPlaying(false);
      }
    };
  }, [id]); // Removed audio from dependency array to prevent infinite loop

  // Create audio element when track changes
  useEffect(() => {
    if (currentTrack?.preview_url) {
      // Clean up previous audio
      if (audio) {
        audio.pause();
        setPlaying(false);
      }

      const newAudio = new Audio(currentTrack.preview_url);
      newAudio.volume = 0.7;
      
      // Add event listeners
      newAudio.addEventListener('ended', () => {
        setPlaying(false);
      });
      
      newAudio.addEventListener('error', () => {
        console.error('Audio playback error');
        setPlaying(false);
      });

      setAudio(newAudio);
    }
  }, [currentTrack]);

  // FIXED: Proper toggle play function
  const togglePlay = async () => {
    if (!audio || !currentTrack?.preview_url) return;

    try {
      if (playing) {
        // Pause the current audio
        audio.pause();
        setPlaying(false);
      } else {
        // Play the audio
        await audio.play();
        setPlaying(true);
      }
    } catch (error) {
      console.error('Audio playback error:', error);
      setPlaying(false);
    }
  };

  const revealTrack = () => {
    setRevealed(true);
  };

  const getNextTrack = async () => {
    if (!id || !album) return;

    setLoading(true);
    setRevealed(false);

    // Stop current audio
    if (audio) {
      audio.pause();
      setPlaying(false);
    }

    try {
      const randomTrack = await getRandomTrackFromAlbum(id);
      const trackWithAlbum: Track = {
        ...randomTrack,
        album: {
          name: album.name,
          images: album.images,
          release_date: album.release_date
        }
      };
      setCurrentTrack(trackWithAlbum);
    } catch (error) {
      console.error("Failed to get next track:", error);
    } finally {
      setLoading(false);
    }
  };

  // Function to format date from YYYY-MM-DD to DD.MM.YYYY
  const formatDate = (dateString: string): string => {
    if (!dateString) return "Unknown";
    
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}.${month}.${year}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-zinc-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!album || !currentTrack) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-zinc-900">
        <div className="text-center text-white">
          <h2 className="text-2xl mb-4">Failed to load album or track</h2>
          <button 
            className={defaultButtonClassName}
            onClick={() => navigate("/home")}
          >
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
            <h2 className="text-2xl font-bold text-white">Which Song Is It?</h2>
          </div>
          <h1 className="text-2xl font-bold text-white">{album.name}</h1>
          <button
            className={defaultButtonClassName}
            onClick={() => navigate("/home")}
          >
            Back to Home
          </button>
        </div>
      </header>

      <main className="track-player py-8">
        {/* Album Cover */}
        <div className="flex justify-center mb-6">
          <div
            className={`track-cover cursor-pointer transition-all duration-300 ${
              revealed ? "opacity-100" : "opacity-90 hover:opacity-100"
            }`}
            onClick={revealTrack}
          >
            {revealed ? (
              <img
                src={currentTrack.album.images[0]?.url || SpotifyCoverIcon}
                alt="Album Cover"
                className="object-cover w-80 h-80 rounded-lg shadow-lg"
              />
            ) : (
              <img
                src={SpotifyCoverIcon}
                alt="Hidden Album Cover"
                className="object-cover w-80 h-80 rounded-lg shadow-lg"
              />
            )}
          </div>
        </div>

        {/* Game Controls */}
        <div className="track-controls flex justify-center items-center space-x-6 mt-6">
          <button
            className={`play-button ${
              playing ? "playing" : ""
            } ${defaultButtonClassName} h-12 w-12 flex items-center justify-center rounded-full`}
            onClick={togglePlay}
            disabled={!currentTrack.preview_url}
            title={playing ? "Pause" : "Play"}
          >
            {playing ? (
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                strokeWidth="2" 
                stroke="currentColor" 
                className="w-6 h-6"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
              </svg>
            ) : (
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                strokeWidth="2" 
                stroke="currentColor" 
                className="w-6 h-6"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
              </svg>
            )}
          </button>

          <button
            className={`next-button ${defaultButtonClassName}`}
            onClick={getNextTrack}
            disabled={loading}
          >
            {loading ? "Loading..." : "Next Track"}
          </button>
        </div>

        {/* No Preview Warning */}
        {!currentTrack.preview_url && (
          <div className="flex justify-center mt-4">
            <div className="bg-yellow-500 text-black px-4 py-2 rounded-lg text-sm max-w-md text-center">
              No 30-second preview available for this track
            </div>
          </div>
        )}

        {/* Track Information */}
        {revealed && (
          <div className="track-info flex justify-center w-full mt-8">
            <div className="bg-[#18181b] rounded-lg p-6 max-w-4xl w-full mx-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
                <div className="track-info-item">
                  <h3 className="text-[#18d860] font-semibold text-lg mb-2">Song</h3>
                  <p className="text-white text-base">{currentTrack.name}</p>
                </div>
                
                <div className="track-info-item">
                  <h3 className="text-[#18d860] font-semibold text-lg mb-2">Artist</h3>
                  <p className="text-white text-base">
                    {currentTrack.artists.map(artist => artist.name).join(", ")}
                  </p>
                </div>
                
                <div className="track-info-item">
                  <h3 className="text-[#18d860] font-semibold text-lg mb-2">Album</h3>
                  <p className="text-white text-base">{currentTrack.album.name}</p>
                </div>
                
                <div className="track-info-item">
                  <h3 className="text-[#18d860] font-semibold text-lg mb-2">Release Date</h3>
                  <p className="text-white text-xl font-bold">
                    {formatDate(currentTrack.album.release_date)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AlbumView;