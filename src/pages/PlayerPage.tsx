import React from 'react';
import VideoCard from '../components/VideoCard';
import './PlayerPage.css';

const upNextVideos = [
  {
    title: 'BREAKING: MORGAN STANLEY WANTS TO…',
    channelName: 'Simply Bitcoin',
    duration: '1:14:50',
    timeAgo: '22 hours ago',
    isVerified: true,
  },
  {
    title: "Ex-Wall Street Banker: You're Wrong About Strategy",
    channelName: 'robinseyr',
    duration: '1:29:37',
    timeAgo: '22 hours ago',
  },
  {
    title: 'The Bitcoin Standard Explained in 10 Minutes',
    channelName: 'CryptoDaily',
    duration: '10:24',
    timeAgo: '3 days ago',
    isVerified: true,
  },
];

const PlayerPage: React.FC = () => {
  return (
    <div className="player-page">
      <div className="player-main">
        {/* Video Player */}
        <div className="player-video-container">
          <div className="player-video-placeholder">
            <div className="player-play-btn">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="player-progress">
          <span>7:38</span>
          <div className="player-progress-bar">
            <div className="player-progress-fill" />
          </div>
          <span>16:32</span>
          <button style={{ background: 'var(--bg-elevated)', padding: '2px 8px', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: 'var(--text-secondary)' }}>15s</button>
        </div>

        {/* Video Info */}
        <div className="player-info">
          <h1 className="player-title">Did JP Morgan Just Buy $650M Bitcoin? | Two Bullish Signals the Bitcoin Bottom Is In!</h1>
          <div className="player-channel-row">
            <div className="player-channel-left">
              <div className="player-channel-avatar">SB</div>
              <div className="player-channel-info">
                <h3>Simply Bitcoin <span style={{ color: 'var(--accent-green)', fontSize: '14px' }}>✓</span></h3>
                <div className="follower-count">45.2K followers</div>
              </div>
            </div>
            <div className="player-actions">
              <button className="btn-follow" style={{ padding: '8px 20px', fontSize: '13px' }}>Follow</button>
              <button className="btn-tip" style={{ padding: '8px 16px', fontSize: '13px' }}>Tip</button>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar - Up Next */}
      <div className="player-sidebar">
        <h2 className="player-sidebar-title">Up Next</h2>
        {upNextVideos.map((video, index) => (
          <VideoCard
            key={index}
            title={video.title}
            channelName={video.channelName}
            duration={video.duration}
            timeAgo={video.timeAgo}
            isVerified={video.isVerified}
            showAvatar={false}
          />
        ))}
      </div>
    </div>
  );
};

export default PlayerPage;
