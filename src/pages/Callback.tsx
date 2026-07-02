import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { handleCallback } from '../services/auth';
import { useAuth } from '../context/AuthContext';

const Callback: React.FC = () => {
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<boolean>(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { checkAuthStatus } = useAuth();
  const hasRun = useRef(false);

  useEffect(() => {
    // The authorization code is single-use, so the token exchange must run
    // exactly once — even though React 18 StrictMode mounts effects twice.
    if (hasRun.current) return;
    hasRun.current = true;

    const processCallback = async () => {
      const urlParams = new URLSearchParams(location.search);
      const code = urlParams.get('code');
      const authError = urlParams.get('error');

      if (authError) {
        setError(`Authorization failed: ${authError}`);
        setProcessing(false);
        return;
      }

      if (!code) {
        setError('No authorization code found in the callback URL.');
        setProcessing(false);
        return;
      }

      try {
        const success = await handleCallback(code);

        if (success) {
          await checkAuthStatus();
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

    processCallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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