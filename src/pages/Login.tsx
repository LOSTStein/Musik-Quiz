import React, { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { loginWithSpotify } from '../services/auth';
import { useAuth } from '../context/AuthContext';
import { SPOTIFY_CLIENT_ID } from '../config';

const Login: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();
  const [consentGiven, setConsentGiven] = useState<boolean>(false);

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
        
        {!SPOTIFY_CLIENT_ID ? (
          <div className="bg-red-900/40 border border-red-500/50 rounded-lg p-6 text-left text-sm">
            <h2 className="text-lg font-semibold mb-2 text-red-300">Spotify Client ID missing</h2>
            <p className="mb-2">
              Create a <code>.env</code> file in the project root with your own Spotify app's client ID:
            </p>
            <pre className="bg-black/60 rounded-sm p-2 mb-2 overflow-x-auto">BUN_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id</pre>
            <p>Then restart the dev server. See the README for setup details.</p>
          </div>
        ) : !consentGiven ? (
          <div className="consent-screen">
            <div className="bg-gray-800 rounded-lg p-6 mb-6 text-left">
              <h2 className="text-xl font-semibold mb-4 text-center text-[#18d860]">Privacy Notice</h2>
              
              <p className="text-sm mb-4">This app will access the following from your Spotify account:</p>
              
              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2">
                  <span className="text-green-400">✓</span>
                  <span className="text-sm">Your Spotify playlists</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-400">✓</span>
                  <span className="text-sm">Your profile name and picture</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-400">✓</span>
                  <span className="text-sm">Song metadata (names, artists, albums)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-400">✓</span>
                  <span className="text-sm">Your liked songs</span>
                </div>
              </div>

              <div className="bg-green-900/30 border border-green-500/50 rounded-sm p-3 mb-4">
                <p className="text-xs text-green-300">
                  <strong>Your privacy:</strong> We don't store any personal data on our servers. 
                  All data stays in your browser and is used only for the game.
                </p>
              </div>

              <div className="text-xs text-gray-400 space-y-1">
                <p>• We don't track your listening habits</p>
                <p>• We don't share your information with anyone</p>
                <p>• You can revoke access anytime</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <button 
                className="bg-[#18d860] hover:bg-[rgba(24,216,98,0.82)] text-white font-semibold py-3 px-8 rounded-full transition transform hover:scale-105 w-full"
                onClick={() => setConsentGiven(true)}
              >
                I Understand & Continue
              </button>
              
              <Link 
                to="/privacy" 
                className="text-[#18d860] hover:underline text-sm block"
              >
                Read Full Privacy Policy
              </Link>
            </div>
          </div>
        ) : (
          <div className="login-section">
            <div className="mb-6">
              <div className="flex items-center justify-center space-x-2 text-sm text-gray-300 mb-4">
                <span className="text-green-400">🔒</span>
                <span>Secure login with Spotify</span>
              </div>
            </div>
            
            <button 
              className="bg-[#18d860] hover:bg-[rgba(24,216,98,0.82)] text-white font-semibold py-3 px-8 rounded-full transition transform hover:scale-105 w-full mb-4"
              onClick={() => loginWithSpotify()}
            >
              Login with Spotify
            </button>
            
            <button 
              className="text-gray-400 hover:text-white text-sm underline"
              onClick={() => setConsentGiven(false)}
            >
              ← Back to Privacy Notice
            </button>
          </div>
        )}
        
        <div className="mt-6 text-xs text-gray-500">
          <p>Personal project • Not affiliated with Spotify</p>
        </div>
      </div>
    </div>
  );
};

export default Login;