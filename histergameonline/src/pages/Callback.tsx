import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { handleCallback } from '../services/auth';

const Callback: React.FC = () => {
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const processCallback = async () => {
      // Get the authorization code from URL
      const urlParams = new URLSearchParams(location.search);
      const code = urlParams.get('code');
      
      if (code) {
        try {
          const success = await handleCallback(code);
          if (success) {
            navigate('/home');
          } else {
            setError('Failed to authenticate with Spotify.');
          }
        } catch (error) {
          console.error('Authentication error:', error);
          setError('An error occurred during authentication.');
        }
      } else {
        setError('No authorization code found in the callback URL.');
      }
    };

    processCallback();
  }, [location, navigate]);

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#18d860] to-[#18181b]">
        <div className="bg-black/80 rounded-lg p-10 text-center text-white shadow-lg max-w-md w-11/12">
          <h1 className="text-4xl font-bold mb-5">Authentication Error</h1>
          <p className="text-lg opacity-80 mb-8">{error}</p>
          <button 
            className="bg-[#18d860] hover:bg-[rgba(24,216,98,0.82)] text-white font-semibold py-3 px-8 rounded-full transition transform hover:scale-105"
            onClick={() => navigate('/login')}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="callback-loading">
      <h2>Authenticating with Spotify...</h2>
      <div className="spinner"></div>
    </div>
  );
};

export default Callback;