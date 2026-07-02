import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

if (window.location.hostname === 'localhost') {
  // Spotify's registered redirect URI uses 127.0.0.1. localStorage is
  // per-origin, so running on localhost would strand the PKCE code_verifier
  // and the stored tokens on a different origin and break the login flow.
  window.location.replace(window.location.href.replace('//localhost', '//127.0.0.1'));
} else {
  const root = ReactDOM.createRoot(
    document.getElementById('root') as HTMLElement
  );
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

