import React, { useState, useEffect } from 'react';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const TrendingPage: React.FC = () => {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/content/trending', { headers: { Authorization: `Bearer ${localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token')}` } })
      .then(res => res.json())
      .then(data => setVideos(data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      <div className="page-header">
        <div className="page-header-icon" style={{ background: 'var(--accent-primary)', color: 'white' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
        <div>
          <h1 className="page-title">Trending</h1>
          <p className="page-subtitle">What's popular right now</p>
        </div>
      </div>
      
      <div className="video-grid">
        {loading ? (
          <div>Loading trending videos...</div>
        ) : videos.length > 0 ? (
          videos.map((video: any, index: number) => (
            <VideoCard
              key={video._id || index}
              id={video._id}
              title={video.title}
              channelId={video.collectionId}
              channelName={video.collectionName ? video.collectionName : "Unknown Channel"}
              channelInitial={video.collectionName ? video.collectionName.charAt(0) : "U"}
              duration={video.metadata?.duration ? `${Math.floor(video.metadata.duration / 60)}:${Math.floor(video.metadata.duration % 60).toString().padStart(2, '0')}` : ''}
              timeAgo="Just now"
              views="Unknown views"
              isVerified={false}
              thumbnailUrl={video.thumbnailUrl}
            />
          ))
        ) : (
          <div style={{ color: 'var(--text-muted)' }}>No trending videos found.</div>
        )}
      </div>
    </div>
  );
};

export default TrendingPage;
