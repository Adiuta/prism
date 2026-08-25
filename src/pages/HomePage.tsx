import React, { useState, useEffect } from 'react';
import VideoCard from '../components/VideoCard';
import './HomePage.css';


const HomePage: React.FC = () => {
  const [videos, setVideos] = useState<any[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFolders = async () => {
      try {
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch('/api/content/folders', { headers });
        if (res.ok) {
          const data = await res.json();
          setFolders([{ _id: 'All', name: 'All' }, ...data]);
        }
      } catch (err) {
        console.error('Failed to fetch folders', err);
      }
    };
    fetchFolders();
  }, []);

  useEffect(() => {
    const fetchVideos = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        let url = '/api/content/mix';
        if (activeCategory !== 'All') {
            url += `?folderId=${activeCategory}`;
        }
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          setVideos(data);
        }
      } catch (err) {
        console.error('Failed to fetch mix videos', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, [activeCategory]);

  return (
    <div className="home-page">
      {/* Category Chips */}
      <div className="home-chips-container"><div className="home-chips">
        {folders.map((folder) => (
          <button
            key={folder._id}
            className={`home-chip ${activeCategory === folder._id ? 'active' : ''}`}
            onClick={() => setActiveCategory(folder._id)}
          >
            {folder.name}
          </button>
        ))}
      </div></div>

      {/* Video Grid */}
      <div className="home-grid">
        {loading ? (
          <div className="loading-state">Loading videos...</div>
        ) : videos.length > 0 ? (
          videos.map((video, index) => (
            <VideoCard
              key={video._id || index}
              id={video._id}
              title={video.title}
              channelId={video.collectionId}
              channelName={video.collectionName || 'Unknown Channel'}
              channelInitial={video.collectionName ? video.collectionName.charAt(0) : 'U'}
              views={video.viewCount ? `${video.viewCount} views` : '0 views'}
              timeAgo="Just now"
              duration={video.metadata?.duration ? `${Math.floor(video.metadata.duration / 60)}:${Math.floor(video.metadata.duration % 60).toString().padStart(2, '0')}` : ''}
              thumbnailUrl={video.thumbnailUrl}
            />
          ))
        ) : (
          <div className="empty-state">No videos found.</div>
        )}
      </div>
    </div>
  );
};

export default HomePage;
