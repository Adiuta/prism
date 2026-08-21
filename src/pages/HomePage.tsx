import React, { useState } from 'react';
import VideoCard from '../components/VideoCard';
import './HomePage.css';

const chips = ['Picks', '• LIVE', 'Gaming', 'Technology', 'Music', 'News', 'Podcasts'];

const featuredVideos = [
  {
    title: 'Millennial Wishes to Own a Home',
    channelName: 'Ryan Long',
    duration: '2:43',
    isVerified: true,
    views: '245K',
    timeAgo: '6 hours ago',
  },
  {
    title: "Producer Destroys Player's Strategy",
    channelName: 'GameMaster',
    duration: '1:06:33',
    views: '89K',
    timeAgo: '12 hours ago',
  },
  {
    title: 'Bengali Bimbo Turns To…',
    channelName: 'StreamerTV',
    duration: '2:55:23',
    isLive: true,
    views: '3.2K',
    timeAgo: '',
  },
  {
    title: 'PIKABOO GAMING',
    channelName: 'Pikaboo',
    duration: '6:44:29',
    isLive: true,
    views: '1.8K',
    timeAgo: '',
  },
];

const recommendedVideos = [
  {
    title: "Ex-Wall Street Banker: You're Wrong About Strategy",
    channelName: 'robinseyr',
    duration: '1:29:37',
    views: '85',
    timeAgo: '22 hours ago',
  },
  {
    title: 'Whites Blamed After Fraudulent Black Professor Commits Suicide',
    channelName: 'TheSaltyCracker',
    duration: '8:45',
    views: '13.3K',
    timeAgo: '9 hours ago',
    isVerified: true,
  },
  {
    title: 'Andrew Wilson is ALREADY CRYING About the Candace Debate',
    channelName: "Jake Shields' Fight Back Podcast",
    duration: '16:19',
    timeAgo: '2 days ago',
  },
  {
    title: 'Live Reaction: Andrew Wilson vs. Candace Owens',
    channelName: 'Steven Crowder',
    duration: '5:24:15',
    views: '1.06M',
    timeAgo: '24 hours ago',
    isVerified: true,
  },
];

const HomePage: React.FC = () => {
  const [activeChip, setActiveChip] = useState('Picks');

  return (
    <div className="home-page">
      {/* Chips / Category Filters */}
      <div className="home-chips">
        {chips.map(chip => (
          <button
            key={chip}
            className={`home-chip ${activeChip === chip ? 'active' : ''}`}
            onClick={() => setActiveChip(chip)}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Featured Section */}
      <div className="home-section">
        <div className="home-featured">
          <div className="home-featured-main">
            <div className="thumbnail-placeholder" />
            <div className="home-featured-overlay">
              <div style={{ marginBottom: 8 }}>
                <span className="badge badge-live">LIVE</span>
              </div>
              <div className="home-featured-title">{featuredVideos[0].title}</div>
              <div className="home-featured-meta">
                <span>{featuredVideos[0].channelName}</span>
                {featuredVideos[0].isVerified && <span style={{ color: 'var(--accent-green)' }}>✓</span>}
                <span>•</span>
                <span>0:30 / {featuredVideos[0].duration}</span>
              </div>
            </div>
          </div>
          <div className="home-featured-sidebar">
            {featuredVideos.slice(1).map((video, i) => (
              <VideoCard
                key={i}
                title={video.title}
                channelName={video.channelName}
                duration={video.duration}
                isLive={video.isLive}
                showAvatar={false}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Videos You Might Like */}
      <div className="home-section">
        <div className="home-section-header">
          <h2 className="home-section-title">Videos You Might Like</h2>
          <span className="home-section-more">See more ›</span>
        </div>
        <div className="video-grid">
          {recommendedVideos.map((video, index) => (
            <VideoCard
              key={index}
              title={video.title}
              channelName={video.channelName}
              channelInitial={video.channelName.charAt(0)}
              duration={video.duration}
              timeAgo={video.timeAgo}
              views={video.views}
              isVerified={video.isVerified}
              style={{ animationDelay: `${index * 0.05}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default HomePage;
