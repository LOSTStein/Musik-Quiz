import './App.css';
import { AuthProvider } from './context/AuthContext';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AlbumView from './pages/AlbumView';
import Callback from './pages/Callback';
import Home from './pages/Home';
import Login from './pages/Login';
import Privacy from './pages/Privacy';
import PlaylistView from './pages/PlaylistView';
import PrivateRoute from './components/PrivateRoute';
import React from 'react';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/callback" element={<Callback />} />
            <Route 
              path="/home" 
              element={
                <PrivateRoute>
                  <Home />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/playlist/:id" 
              element={
                <PrivateRoute>
                  <PlaylistView />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/album/:id" 
              element={
                <PrivateRoute>
                  <AlbumView />
                </PrivateRoute>
              } 
            />
            {/* Add route for Liked Songs */}
            <Route 
              path="/liked-songs" 
              element={
                <PrivateRoute>
                  <PlaylistView />
                </PrivateRoute>
              } 
            />
            <Route path="/" element={<Navigate to="/home" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
};

export default App;