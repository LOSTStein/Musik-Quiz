import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserPlaylists } from '../services/spotify';
import { useAuth } from '../context/AuthContext';
import '../styles/Home.css';

interface Playlist {
  id: string;
  name: string;
  images: Array<{ url: string }>;
  owner: { display_name: string };
  tracks: { total: number };
}

const Home: React.FC = () => {
  const { user, logout } = useAuth();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchPlaylists = async () => {
      try {
        const response = await getUserPlaylists();
        setPlaylists(response.items);
      } catch (error) {
        console.error('Failed to fetch playlists:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlaylists();
  }, []);

  if (loading) {
    return <div className="loading">Loading your playlists...</div>;
  }

  return (
    <div className="home-container">
      <header className="home-header">
        <div className="user-info">
          {user?.images?.[0]?.url && (
            <img 
              src={user.images[0].url} 
              alt="Profile" 
              className="profile-image" 
            />
          )}
          <h2>Welcome, {user?.display_name || 'Spotify User'}</h2>
        </div>
        <button className="logout-button" onClick={logout}>Logout</button>
      </header>
      
      <main>
        <h1>Your Playlists</h1>
        <p>Select a playlist to play the hidden track challenge</p>
        
        <div className="playlists-grid">
          {playlists.map((playlist) => (
            <Link 
              to={`/playlist/${playlist.id}`} 
              key={playlist.id}
              className="playlist-card"
            >
              <div className="playlist-image">
                {playlist.images[0] ? (
                  <img src={playlist.images[0].url} alt={playlist.name} />
                ) : (
                  <div className="no-image">🎵</div>
                )}
              </div>
              <div className="playlist-info">
                <h3>{playlist.name}</h3>
                <p>{playlist.tracks.total} tracks</p>
                <p className="playlist-owner">By {playlist.owner.display_name}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Home;