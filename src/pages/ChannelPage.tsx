import React, { useState } from 'react';
import VideoCard from '../components/VideoCard';
import './ChannelPage.css';

const channelVideos = [
  {
    title: 'BREAKING: MORGAN STANLEY WANTS TO KICK STRATEGY OUT…',
    duration: '1:14:50',
    timeAgo: '22 hours ago',
    views: '1.03K',
  },
  {
    title: 'Did JP Morgan Just Buy $650M Bitcoin? | Two Bullish Signals the Bitcoin Bottom Is In!',
    duration: '16:32',
    timeAgo: '1 day ago',
    views: '8.5K',
  },
  {
    title: 'BITCOIN ALERT: This Pattern Has Only Happened 3 Times in History',
    duration: '45:21',
    timeAgo: '2 days ago',
    views: '12.3K',
  },
  {
    title: 'Why BlackRock Is Buying EVERYTHING — The Great Reset Explained',
    duration: '1:02:15',
    timeAgo: '3 days ago',
    views: '25.1K',
  },
  {
    title: 'LIVE: Bitcoin Price Analysis & Market Breakdown | Simply Bitcoin Show',
    duration: '2:31:45',
    timeAgo: '4 days ago',
    views: '5.7K',
  },
  {
    title: 'The Bitcoin Standard: Why No Other Crypto Matters',
    duration: '58:30',
    timeAgo: '5 days ago',
    views: '18.9K',
  },
  {
    title: 'EXCLUSIVE: Inside the Bitcoin Mining Revolution in El Salvador',
    duration: '34:12',
    timeAgo: '1 week ago',
    views: '31.2K',
  },
  {
    title: 'Bitcoin vs Gold: The Ultimate Store of Value Debate',
    duration: '1:22:08',
    timeAgo: '1 week ago',
    views: '14.6K',
  },
];

const tabs = ['All', 'Videos', 'Live', 'Shorts', 'Playlists', 'About'];

const ChannelPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('All');

  return (
    <div className="channel-page">
      {/* Banner */}
      <div className="channel-banner">
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(135deg, #0a1628 0%, #1a0a2e 30%, #2d1b69 60%, #1e3a5f 100%)',
        }} />
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(249, 115, 22, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)',
        }} />
        <div className="channel-banner-overlay">
          <div className="channel-banner-text">
            DOCUMENTING THE PEACEFUL<br />BITCOIN REVOLUTION.
          </div>
        </div>
      </div>

      {/* Channel Header */}
      <div className="channel-header">
        <div className="channel-header-left">
          <div className="channel-avatar-large">SB</div>
          <div className="channel-info-text">
            <h1>
              Simply Bitcoin
              <span className="verified-badge">✓</span>
            </h1>
            <div className="followers">45.2K Followers</div>
          </div>
        </div>
        <div className="channel-header-actions">
          <button className="btn-follow">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
            Follow
          </button>
          <button className="btn-tip">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            Tip
          </button>
          <button className="btn-more">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="channel-tabs">
        {tabs.map(tab => (
          <button
            key={tab}
            className={`channel-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Videos Grid */}
      <div className="channel-videos-section">
        <div className="video-grid">
          {channelVideos.map((video, index) => (
            <VideoCard
              key={index}
              title={video.title}
              channelName="Simply Bitcoin"
              channelInitial="SB"
              channelAvatarColor="linear-gradient(135deg, #f97316, #ef4444)"
              duration={video.duration}
              timeAgo={video.timeAgo}
              views={video.views}
              isVerified={true}
              showAvatar={false}
              style={{ animationDelay: `${index * 0.05}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ChannelPage;
