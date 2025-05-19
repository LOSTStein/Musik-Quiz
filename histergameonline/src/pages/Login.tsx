// src/pages/Login.tsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { loginWithSpotify } from '../services/auth';
import { useAuth } from '../context/AuthContext';

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #1DB954 0%, #191414 100%)',
  },
  card: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: '10px',
    padding: '40px',
    textAlign: 'center' as const,
    color: 'white',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
    maxWidth: '500px',
    width: '90%',
  },
  title: {
    marginBottom: '20px',
    fontSize: '2.5rem',
  },
  description: {
    marginBottom: '30px',
    fontSize: '1.1rem',
    opacity: 0.8,
  },
  button: {
    backgroundColor: '#1DB954',
    color: 'white',
    border: 'none',
    borderRadius: '30px',
    padding: '15px 30px',
    fontSize: '1.1rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'transform 0.2s, background-color 0.2s',
  },
};

const Login: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/home" />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Hidden Track Challenge</h1>
        <p style={styles.description}>Test your music knowledge with hidden tracks from your playlists</p>
        <button 
          style={styles.button}
          onClick={() => loginWithSpotify()}
        >
          Login with Spotify
        </button>
      </div>
    </div>
  );
};

export default Login;