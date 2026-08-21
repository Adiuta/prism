import React from 'react';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const trendingVideos = [
  {
    title: 'RT DE Live-TV',
    channelName: 'RT DE',
    isLive: true,
    isVerified: true,
    timeAgo: '8 hours ago',
    views: '52.2K',
  },
  {
    title: 'Breaking News: Global Markets React to Policy Changes',
    channelName: 'NewsMax',
    duration: '45:21',
    isVerified: true,
    timeAgo: '2 hours ago',
    views: '128K',
  },
  {
    title: 'Top 10 Plays of the Week | Esports Highlights',
    channelName: 'ESL Gaming',
    duration: '12:33',
    timeAgo: '5 hours ago',
    views: '89.4K',
  },
  {
    title: 'The Science Behind Quantum Computing Explained',
    channelName: 'TechInsight',
    duration: '28:15',
    isVerified: true,
    timeAgo: '1 day ago',
    views: '234K',
  },
];

const TrendingPage: React.FC = () => {
  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '20px' }}>Trending</h1>

      <div className="trending-filters">
        <div className="trending-filter">
          <label>Sort by</label>
          <select defaultValue="views">
            <option value="recent">Most recent</option>
            <option value="views">Views ✓</option>
          </select>
        </div>
        <div className="trending-filter">
          <label>Video Date</label>
          <select defaultValue="today">
            <option value="today">Today ✓</option>
            <option value="week">Last week</option>
            <option value="month">Last month</option>
            <option value="all">All Time</option>
          </select>
        </div>
        <div className="trending-filter">
          <label>Duration</label>
          <select defaultValue="any">
            <option value="any">Any ✓</option>
            <option value="short">Short</option>
            <option value="long">Long</option>
          </select>
        </div>
      </div>

      <div className="video-grid">
        {trendingVideos.map((video, index) => (
          <VideoCard
            key={index}
            title={video.title}
            channelName={video.channelName}
            channelInitial={video.channelName.charAt(0)}
            duration={video.duration}
            isLive={video.isLive}
            timeAgo={video.timeAgo}
            views={video.views}
            isVerified={video.isVerified}
            style={{ animationDelay: `${index * 0.05}s` }}
          />
        ))}
      </div>
    </div>
  );
};

export default TrendingPage;
