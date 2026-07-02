import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { handleCallback } from '../services/auth';
import { useAuth } from '../context/AuthContext';

const Callback: React.FC = () => {
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<boolean>(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { checkAuthStatus } = useAuth();

  useEffect(() => {
    const processCallback = async () => {
      console.log('Processing Spotify callback...');
      
      // Get the authorization code from URL
      const urlParams = new URLSearchParams(location.search);
      const code = urlParams.get('code');
      const error = urlParams.get('error');
      
      // Check for authorization errors
      if (error) {
        console.error('Authorization error:', error);
        setError(`Authorization failed: ${error}`);
        setProcessing(false);
        return;
      }

      if (!code) {
        console.error('No authorization code found in callback URL');
        setError('No authorization code found in the callback URL.');
        setProcessing(false);
        return;
      }

      try {
        console.log('Exchanging authorization code for tokens...');
        const success = await handleCallback(code);
        
        if (success) {
          console.log('Token exchange successful, checking auth status...');
          
          // Wait a moment for tokens to be properly stored
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Manually trigger auth check
          await checkAuthStatus();
          
          console.log('Redirecting to home...');
          navigate('/home', { replace: true });
        } else {
          setError('Failed to authenticate with Spotify.');
        }
      } catch (error) {
        console.error('Authentication error:', error);
        setError('An error occurred during authentication.');
      } finally {
        setProcessing(false);
      }
    };

    // Only process if we haven't already processed this callback
    if (processing) {
      processCallback();
    }
  }, [location, navigate, checkAuthStatus, processing]);

  if (processing) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#18d860] to-[#18181b]">
        <div className="bg-black/80 rounded-lg p-10 text-center text-white shadow-lg max-w-md w-11/12">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#18d860] mx-auto mb-4"></div>
          <h1 className="text-2xl font-bold mb-4">Authenticating...</h1>
          <p className="text-gray-300">Connecting to your Spotify account</p>
        </div>
      </div>
    );
  }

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

  return null;
};

export default Callback;