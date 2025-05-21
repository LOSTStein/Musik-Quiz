import {
  getPlaylistDetails,
  getRandomTrackFromPlaylist,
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

const PlaylistView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState<any | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [playing, setPlaying] = useState<boolean>(false);
  const [nameEqAlbum, setNameEqAlbum] = useState<boolean>(false);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    const fetchPlaylistDetails = async () => {
      if (!id) return;

      try {
        const playlistData = await getPlaylistDetails(id);
        setPlaylist(playlistData);

        // Get a random track
        const randomTrack = await getRandomTrackFromPlaylist(id);
        setCurrentTrack(randomTrack);
      } catch (error) {
        console.error("Failed to fetch playlist details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlaylistDetails();

    // Cleanup audio on unmount
    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, [audio, id]);

  useEffect(() => {
    if (currentTrack?.preview_url) {
      const newAudio = new Audio(currentTrack.preview_url);
      setAudio(newAudio);
    }
  }, [currentTrack]);

  const togglePlay = () => {
    if (!audio) return;

    if (playing) {
      audio.pause();
    } else {
      audio.play();
    }

    setPlaying(!playing);
  };

  useEffect(() => {
  if (currentTrack) {
    // If the album name is different from the track name, set to true
    setNameEqAlbum(currentTrack.album.name !== currentTrack.name);
  }
}, [currentTrack]);

  const revealTrack = () => {
    setRevealed(true);
  };

  const getNextTrack = async () => {
    if (!id) return;

    setLoading(true);
    setRevealed(false);

    if (audio) {
      audio.pause();
      setPlaying(false);
    }

    try {
      const randomTrack = await getRandomTrackFromPlaylist(id);
      setCurrentTrack(randomTrack);
    } catch (error) {
      console.error("Failed to get next track:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!playlist || !currentTrack) {
    return (
      <div className="error-container">
        <h2>Failed to load playlist or track</h2>
        <button onClick={() => navigate("/home")}>Back to Home</button>
      </div>
    );
  }

  return (
    <div className="playlist-view-container">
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
          <h1 className="text-2xl font-bold text-white">{playlist.name}</h1>
          <button
            className={`back-button ${defaultButtonClassName}`}
            onClick={() => navigate("/home")}
          >
            Back to Playlists
          </button>
        </div>
      </header>

      <div className="track-player">
        <div
          className={`track-cover flex justify-center ${
            revealed ? "revealed" : ""
          }`}
          onClick={revealTrack}
        >
          {revealed ? (
            <img
              src={currentTrack.album.images[0]?.url || SpotifyCoverIcon}
              alt="Album Cover"
              className="object-cover w-4/12 h-4/12"
            />
          ) : (
            <img
              src={SpotifyCoverIcon}
              alt="Hidden Album Cover"
              className="object-cover w-4/12 h-4/12"
            />
          )}
        </div>

        <div className="track-controls flex justify-center items-center space-x-4 mt-2">
          <button
            className={`play-button ${playing ? "playing" : ""} ${defaultButtonClassName} h-10 flex items-center justify-center`}
            onClick={togglePlay}
            disabled={!currentTrack.preview_url}
          >
            {playing ? 
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
              </svg>
            : 
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" className="size-6">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
              </svg>
            }
          </button>

          <button
            className={`next-button ${defaultButtonClassName}`}
            onClick={getNextTrack}
          >
            Next Track
          </button>
        </div>

        <div className={`track-info ${revealed ? "revealed" : "hidden"} flex justify-center w-full mt-4`}>
          {revealed ? (
            <div className="bg-[#222226] text-[#18d860] rounded-md w-4/12 p-4">
              <div className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-2 text-left">
                <span className="font-medium">Artist:</span>
                <span>{currentTrack.artists.map((a) => a.name).join(", ")}</span>
                
                <span className="font-medium">Song:</span>
                <span>{currentTrack.name}</span>
                
                {nameEqAlbum && (
                  <>
                    <span className="font-medium">Album:</span>
                    <span>{currentTrack.album.name}</span>
                  </>
                )}
                
                <span className="font-medium">Release Date:</span>
                <span>{currentTrack.album.release_date}</span>
              </div>
            </div>
          ) : (
            <p className="hidden-info">Track information is hidden</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlaylistView;
