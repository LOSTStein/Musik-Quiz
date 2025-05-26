// src/pages/AlbumView.tsx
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

  const revealTrack = () => {
    setRevealed(true);
  };

  const getNextTrack = async () => {
    if (!id || !album) return;

    setLoading(true);
    setRevealed(false);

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
    return <div className="loading">Loading...</div>;
  }

  if (!album || !currentTrack) {
    return (
      <div className="error-container">
        <h2>Failed to load album or track</h2>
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
          <h1 className="text-2xl font-bold text-white">{album.name}</h1>
          <button
            className={`back-button ${defaultButtonClassName}`}
            onClick={() => navigate("/home")}
          >
            Back to Home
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
              alt="Album Cover"className="object-cover w-4/12 h-4/12"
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

       <div className={`track-info ${revealed ? "revealed" : "hidden"} flex flex-col items-center w-full mt-4`}>
         {revealed ? (
           <div className="flex flex-col items-center space-y-4 w-full max-w-6xl">
             {/* Release Date Card - Same styling as PlaylistView */}
             <div className="bg-[#18d860] text-[#18181b] rounded-md w-4/12 p-4 h-24 flex flex-col justify-center shadow-lg z-10 relative">
               <span className="font-medium flex justify-center text-lg">Release Date:</span>
               <span className="flex justify-center text-lg font-bold">{formatDate(currentTrack.album.release_date)}</span>
             </div>
             
             {/* Other cards arranged around - with consistent height and width */}
             <div className="flex justify-center w-full space-x-4">
               <div className="bg-[#18d860] text-[#18181b] rounded-md w-4/12 p-4 m-1 h-24 flex flex-col justify-center">
                 <span className="font-medium flex justify-center">Artist:</span>
                 <div className="flex flex-col items-center">
                   {currentTrack.artists.map((artist, index) => (
                     <span key={index} className="text-center">{artist.name}</span>
                   ))}
                 </div>
               </div>

               <div className="bg-[#18d860] text-[#18181b] rounded-md w-4/12 p-4 m-1 h-24 flex flex-col justify-center">
                 <span className="font-medium flex justify-center">Song:</span>
                 <span className="flex justify-center">{currentTrack.name}</span>
               </div>
               
               <div className="bg-[#18d860] text-[#18181b] rounded-md w-4/12 p-4 m-1 h-24 flex flex-col justify-center">
                 <span className="font-medium flex justify-center">Album:</span>
                 <span className="flex justify-center">{currentTrack.album.name}</span>
               </div>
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

export default AlbumView;