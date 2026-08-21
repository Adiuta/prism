import React from 'react';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const WatchHistoryPage: React.FC = () => {
  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '20px' }}>Watch History</h1>

      <div className="watch-list-header">
        <div className="watch-list-info">
          <span>🔒 Private</span>
          <span>adip9</span>
          <span>▣ 2 videos</span>
          <span>Updated just now</span>
        </div>
        <div className="watch-list-actions">
          <button className="watch-list-btn primary">▶  Play All</button>
          <button className="watch-list-btn">↗  Shuffle</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 600, minWidth: '24px', paddingTop: '4px' }}>1</span>
          <div style={{ flex: 1 }}>
            <VideoCard
              title="Ex-Wall Street Banker: You're Wrong About Strategy, Robin"
              channelName="robinseyr"
              channelInitial="R"
              channelAvatarColor="linear-gradient(135deg, #6366f1, #8b5cf6)"
              duration="1:29:37"
              timeAgo="22 hours ago"
              views="85"
              horizontal
              showAvatar={false}
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 600, minWidth: '24px', paddingTop: '4px' }}>2</span>
          <div style={{ flex: 1 }}>
            <VideoCard
              title="Wildgate episode 186 – Weapon Artifact Bounty Hunter Farming Strategy"
              channelName="Bad_Dragor_Dragon"
              channelInitial="B"
              channelAvatarColor="linear-gradient(135deg, #dc2626, #f87171)"
              duration="59:01"
              timeAgo="15 minutes ago"
              horizontal
              showAvatar={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default WatchHistoryPage;
