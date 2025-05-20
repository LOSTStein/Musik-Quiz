import { getPlaylistDetails, getRandomTrackFromPlaylist } from '../services/spotify';
import { useParams, useNavigate } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import SpotifyIcon from '../pic/Spotify_icon.svg.png';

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
        console.error('Failed to fetch playlist details:', error);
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
      console.error('Failed to get next track:', error);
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
        <button onClick={() => navigate('/home')}>Back to Home</button>
      </div>
    );
  }

  const releaseYear = currentTrack.album.release_date 
    ? new Date(currentTrack.album.release_date).getFullYear() 
    : 'Unknown';

  return (
    <div className="playlist-view-container">
    {/* //   <header className="playlist-header bg-gradient-to-r from-[#18181b] to-[#18d862de] py-6 shadow-lg">
    //     <div className="max-w-6xl mx-auto px-4 flex justify-between items-center">
    //       <div className="flex items-center space-x-4">
    //         <img src={SpotifyIcon} alt="Spotify Icon" className="h-14 w-14 mr-2" />
    //         <h2 className="text-2xl font-bold text-white">
    //           Which Song Is It?
    //         </h2>
    //       </div>
    //       <button 
    //         className="back-button bg-white text-[#18d860] px-4 py-2 rounded-full font-medium hover:bg-gray-200 transition"
    //         onClick={() => navigate('./home')}
    //       >
    //         Back
    //       </button>
    //     </div>
    //   </header> */}
      <header className="playlist-header bg-gradient-to-r from-[#18181b] to-[#18d862de] py-6 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <img src={SpotifyIcon} alt="Spotify Icon" className="h-14 w-14 mr-2" />
            <h2 className="text-2xl font-bold text-white">
              Which Song Is It?
            </h2>
          </div>
          <h1 className='text-2xl font-bold text-white'>{playlist.name}</h1>
          <button className="back-button bg-white text-[#18d860] px-4 py-2 rounded-full font-medium hover:bg-gray-200 transition" onClick={() => navigate('/home')}>
            Back to Playlists
          </button>
        </div>
      </header>
      
      <div className="track-player">
        <div 
          className={`track-cover ${revealed ? 'revealed' : ''}`}
          onClick={revealTrack}
        >
          {currentTrack.album.images[0] && (
            <img 
              src={currentTrack.album.images[0].url} 
              alt="Album Cover" 
              className="album-cover"
            />
          )}
          {!revealed && (
            <div className="hidden-cover">
              <span>?</span>
              <p>Click to reveal</p>
            </div>
          )}
        </div>
        
        <div className="track-controls">
          <button 
            className={`play-button ${playing ? 'playing' : ''}`}
            onClick={togglePlay}
            disabled={!currentTrack.preview_url}
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          
          <button className="next-button" onClick={getNextTrack}>
            Next Track
          </button>
        </div>
        
        <div className={`track-info ${revealed ? 'revealed' : 'hidden'}`}>
          {revealed ? (
            <>
              <h2>{currentTrack.name}</h2>
              <p className="artist">{currentTrack.artists.map(a => a.name).join(', ')}</p>
              <p className="album">{currentTrack.album.name} ({releaseYear})</p>
            </>
          ) : (
            <p className="hidden-info">Track information is hidden</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlaylistView;