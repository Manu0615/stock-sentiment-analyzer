/**
 * Sector Pulse — Personal Intelligence Tool
 * Main App Component
 * Frontend-only React application for sector sentiment analysis
 */

import { useState } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Watchlist from './components/Watchlist';
import './App.css';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [view, setView] = useState('dashboard'); // 'dashboard' | 'watchlist'

  const handleLogin = (user) => {
    setUsername(user);
    setIsLoggedIn(true);
    setView('dashboard');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername('');
    setView('dashboard');
  };

  return (
    <div className="App">
      {!isLoggedIn ? (
        <Login onLogin={handleLogin} />
      ) : view === 'watchlist' ? (
        <Watchlist
          username={username}
          onLogout={handleLogout}
          onBackToDashboard={() => setView('dashboard')}
        />
      ) : (
        <Dashboard
          username={username}
          onLogout={handleLogout}
          onNavigateToWatchlist={() => setView('watchlist')}
        />
      )}
    </div>
  );
}

export default App;
