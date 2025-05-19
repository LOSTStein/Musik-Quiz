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
      <div className="callback-error">
        <h2>Authentication Error</h2>
        <p>{error}</p>
        <button onClick={() => navigate('/login')}>Try Again</button>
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