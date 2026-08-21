import React, { useState } from 'react';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const MyFeedsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('Following');
  const tabs = ['Following', 'Reposts'];

  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '20px' }}>My Feed</h1>

      <div className="feeds-tabs">
        {tabs.map(tab => (
          <button
            key={tab}
            className={`feeds-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="video-grid">
        <VideoCard
          title="SUPER COMMUNITY WEEKEND BEGINS : IRL, GAMING and…"
          channelName="LONEWOLFanCUB"
          channelInitial="L"
          channelAvatarColor="linear-gradient(135deg, #f97316, #fb923c)"
          duration="0:55"
          timeAgo="1 hour ago"
          isVerified
        />
        <VideoCard
          title="BREAKING: MORGAN STANLEY WANTS TO KICK STRATEGY OUT…"
          channelName="Simply Bitcoin"
          channelInitial="SB"
          channelAvatarColor="linear-gradient(135deg, #3b82f6, #60a5fa)"
          duration="1:14:50"
          timeAgo="22 hours ago"
          isVerified
        />
      </div>
    </div>
  );
};

export default MyFeedsPage;
