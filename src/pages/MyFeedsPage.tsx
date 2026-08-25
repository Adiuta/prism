import React, { useState, useEffect } from 'react';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const MyFeedsPage: React.FC = () => {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchFeed = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const res = await fetch('/api/content/feed', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error('Failed to load feed');
        const data = await res.json();
        setVideos(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFeed();
  }, []);

  return (
    <div style={{ animation: 'fadeIn 0.4s ease', padding: '24px' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>My Feed</h1>

      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading your feed...</div>
      ) : error ? (
        <div style={{ color: 'var(--text-error)' }}>{error}</div>
      ) : videos.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px', 
          background: 'var(--bg-elevated)', 
          borderRadius: 'var(--radius-lg)',
          color: 'var(--text-secondary)'
        }}>
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>Your feed is empty</h2>
          <p>Follow some channels or collections to see their videos here.</p>
        </div>
      ) : (
        <div className="video-grid">
          {videos.map((video) => (
            <VideoCard
                    thumbnailUrl={video.thumbnailUrl}
              key={video._id}
              id={video._id}
              title={video.title}
              channelName={video.collectionName}
              channelInitial={video.collectionName.charAt(0)}
              channelAvatarColor="var(--accent-green)"
              duration="-"
              
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyFeedsPage;
