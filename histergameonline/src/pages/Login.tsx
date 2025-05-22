import React from 'react';
import { Navigate } from 'react-router-dom';
import { loginWithSpotify } from '../services/auth';
import { useAuth } from '../context/AuthContext';

const Login: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="text-center p-10">Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/home" />;
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#18d860] to-[#18181b]">
      <div className="bg-black/80 rounded-lg p-10 text-center text-white shadow-lg max-w-md w-11/12">
        <h1 className="text-4xl font-bold mb-5">Hitster-Online</h1>
        <p className="text-lg opacity-80 mb-8">Test your music knowledge with hidden tracks from your playlists</p>
        <button 
          className="bg-[#18d860] hover:bg-[rgba(24,216,98,0.82)] text-white font-semibold py-3 px-8 rounded-full transition transform hover:scale-105"
          onClick={() => loginWithSpotify()}
        >
          Login with Spotify
        </button>
      </div>
    </div>
  );
};

export default Login;