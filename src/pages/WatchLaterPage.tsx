import React, { useState, useEffect } from 'react';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const WatchLaterPage: React.FC = () => {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWatchLater = async () => {
      try {
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch('/api/content/watch-later', { headers });
        if (res.ok) {
          const data = await res.json();
          setVideos(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchWatchLater();
  }, []);

  return (
    <div style={{ animation: 'fadeIn 0.4s ease', display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: '300px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, margin: '20px 0' }}>Watch Later</h1>
        <div className="watch-list-videos">
          {loading ? <div>Loading...</div> : videos.length > 0 ? videos.map((video, i) => (
            <VideoCard
              key={video._id || i}
              id={video._id}
              title={video.title}
              channelName={video.collectionName || 'Unknown Channel'}
              duration={video.metadata?.duration ? `${Math.floor(video.metadata.duration / 60)}:${Math.floor(video.metadata.duration % 60).toString().padStart(2, '0')}` : ''}
              thumbnailUrl={video.thumbnailUrl}
              timeAgo="Added recently"
              horizontal={true}
              style={{ marginBottom: '16px', maxWidth: '800px' }}
            />
          )) : <div style={{ color: 'var(--text-muted)' }}>No videos saved to watch later.</div>}
        </div>
      </div>
    </div>
  );
};

export default WatchLaterPage;
