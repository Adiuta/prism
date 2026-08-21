import React from 'react';
import { Link } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const LibraryPage: React.FC = () => {
  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      {/* Watch History Section */}
      <div className="library-section">
        <div className="library-section-header">
          <h2 className="library-section-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Watch History
          </h2>
          <Link to="/watch-history" className="library-section-link">View all</Link>
        </div>
        <div className="video-grid">
          <VideoCard
            title="Ex-Wall Street Banker: You're Wrong About Strategy"
            channelName="robinseyr"
            channelInitial="R"
            channelAvatarColor="linear-gradient(135deg, #6366f1, #8b5cf6)"
            duration="1:29:37"
            timeAgo="22 hours ago"
          />
        </div>
      </div>

      {/* Watch Later Section */}
      <div className="library-section">
        <div className="library-section-header">
          <h2 className="library-section-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            Watch Later
          </h2>
          <Link to="/watch-later" className="library-section-link">View all</Link>
        </div>
        <div className="video-grid">
          <VideoCard
            title="SUPER COMMUNITY WEEKEND BEGINS : IRL, GAMING and GENERAL…"
            channelName="LONEWOLFanCUB"
            channelInitial="L"
            channelAvatarColor="linear-gradient(135deg, #f97316, #fb923c)"
            duration="0:55"
            timeAgo="1 hour ago"
            isVerified
          />
        </div>
      </div>

      {/* Playlists Section */}
      <div className="library-section">
        <div className="library-section-header">
          <h2 className="library-section-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            Playlists
          </h2>
        </div>
        <div className="video-grid">
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px',
            border: '1px solid var(--border-subtle)',
          }}>
            <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '4px' }}>sample</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>adip9  •  Updated 1 minute ago</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LibraryPage;
