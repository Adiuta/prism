import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import AuthPage from './pages/AuthPage';
import HomePage from './pages/HomePage';
import ChannelPage from './pages/ChannelPage';
import PlayerPage from './pages/PlayerPage';
import BrowsePage from './pages/BrowsePage';
import TrendingPage from './pages/TrendingPage';
import LibraryPage from './pages/LibraryPage';
import ShortsPage from './pages/ShortsPage';
import MyFeedsPage from './pages/MyFeedsPage';
import WatchHistoryPage from './pages/WatchHistoryPage';
import WatchLaterPage from './pages/WatchLaterPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

interface User {
  _id?: string;
  username: string;
  email: string;
  role: string;
  avatar?: string;
}

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleLogout = () => {
    localStorage.removeItem('prism_token');
    setUser(null);
  };

  // Check for existing session on mount via JWT & Setup Interceptor
  useEffect(() => {
    // Global fetch interceptor to immediately kick out users with invalid/expired tokens
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      if (response.status === 401) {
        handleLogout();
      }
      return response;
    };

    const token = localStorage.getItem('prism_token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => {
        if (!res.ok) throw new Error('Invalid token');
        return res.json();
      })
      .then(data => {
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem('prism_token');
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  const handleLogin = (loggedInUser: User, token: string) => {
    localStorage.setItem('prism_token', token);
    setUser(loggedInUser);
  };


  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary, #0f0f0f)',
      }}>
        <div style={{
          fontSize: '28px',
          fontWeight: 800,
          background: 'linear-gradient(135deg, #00c853 0%, #00e676 50%, #69f0ae 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          animation: 'fadeIn 0.5s ease',
        }}>
          Prism
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {!user ? (
          <>
            <Route path="/auth" element={<AuthPage onLogin={handleLogin} />} />
            <Route path="*" element={<Navigate to="/auth" replace />} />
          </>
        ) : (
          <>
            <Route element={<MainLayout user={user} onLogout={handleLogout} />}>
              <Route path="/" element={user.role === 'admin' ? <Navigate to="/admin" replace /> : <HomePage />} />
              <Route path="/admin" element={user.role === 'admin' ? <AdminDashboardPage /> : <Navigate to="/" replace />} />
              <Route path="/channel-page" element={<ChannelPage />} />
              <Route path="/player-page" element={<PlayerPage />} />
              <Route path="/browse" element={<BrowsePage />} />
              <Route path="/trending" element={<TrendingPage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/short" element={<ShortsPage />} />
              <Route path="/my-feeds" element={<MyFeedsPage />} />
              <Route path="/watch-history" element={<WatchHistoryPage />} />
              <Route path="/watch-later" element={<WatchLaterPage />} />
            </Route>
            <Route path="/auth" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
};

export default App;
