import './App.css';
import { AuthProvider } from './context/AuthContext';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Callback from './pages/Callback';
import GameView from './pages/GameView';
import Home from './pages/Home';
import Login from './pages/Login';
import Privacy from './pages/Privacy';
import PrivateRoute from './components/PrivateRoute';
import React from 'react';

const App: React.FC = () => {
  return (
    <AuthProvider>
      {/* future flags: opt in to v7 behavior now and silence the upgrade warnings */}
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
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
                  <GameView sourceKind="playlist" />
                </PrivateRoute>
              }
            />
            <Route
              path="/album/:id"
              element={
                <PrivateRoute>
                  <GameView sourceKind="album" />
                </PrivateRoute>
              }
            />
            <Route
              path="/liked-songs"
              element={
                <PrivateRoute>
                  <GameView sourceKind="liked" />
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