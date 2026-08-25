import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import './Pages.css';

const LibraryPage: React.FC = () => {
  const [history, setHistory] = useState<any[]>([]);
  const [watchLater, setWatchLater] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLibrary = async () => {
      try {
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        
        const [historyRes, watchLaterRes] = await Promise.all([
          fetch('/api/content/history', { headers }),
          fetch('/api/content/watch-later', { headers })
        ]);

        if (historyRes.ok) {
          const data = await historyRes.json();
          setHistory(data.slice(0, 4)); // Get top 4
        }
        if (watchLaterRes.ok) {
          const data = await watchLaterRes.json();
          setWatchLater(data.slice(0, 4)); // Get top 4
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLibrary();
  }, []);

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
          {loading ? <div>Loading...</div> : history.length > 0 ? history.map((video, i) => (
            <VideoCard
              key={video._id || i}
              id={video._id}
              title={video.title}
              channelName={video.collectionName || 'Unknown Channel'}
              duration={video.metadata?.duration ? `${Math.floor(video.metadata.duration / 60)}:${Math.floor(video.metadata.duration % 60).toString().padStart(2, '0')}` : ''}
              thumbnailUrl={video.thumbnailUrl}
              timeAgo="Recently"
            />
          )) : <div style={{ color: 'var(--text-muted)' }}>No watch history found.</div>}
        </div>
      </div>

      {/* Watch Later Section */}
      <div className="library-section">
        <div className="library-section-header">
          <h2 className="library-section-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Watch Later
          </h2>
          <Link to="/watch-later" className="library-section-link">View all</Link>
        </div>
        <div className="video-grid">
          {loading ? <div>Loading...</div> : watchLater.length > 0 ? watchLater.map((video, i) => (
            <VideoCard
              key={video._id || i}
              id={video._id}
              title={video.title}
              channelName={video.collectionName || 'Unknown Channel'}
              duration={video.metadata?.duration ? `${Math.floor(video.metadata.duration / 60)}:${Math.floor(video.metadata.duration % 60).toString().padStart(2, '0')}` : ''}
              thumbnailUrl={video.thumbnailUrl}
              timeAgo="Added recently"
            />
          )) : <div style={{ color: 'var(--text-muted)' }}>No videos saved to watch later.</div>}
        </div>
      </div>
    </div>
  );
};

export default LibraryPage;
