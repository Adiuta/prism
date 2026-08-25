import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import './ChannelPage.css';

const ChannelPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState('Home');
  const [channel, setChannel] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChannelData = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        
        const [channelRes, videosRes] = await Promise.all([
          fetch(`/api/content/collections/${id}`, { headers }),
          fetch(`/api/content/collections/${id}/videos`, { headers })
        ]);

        if (channelRes.ok) {
          const data = await channelRes.json();
          setChannel(data);
        }
        if (videosRes.ok) {
          const data = await videosRes.json();
          setVideos(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchChannelData();
  }, [id]);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading channel...</div>;
  }

  if (!channel) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Channel not found</div>;
  }

  return (
    <div className="channel-page" style={{ animation: 'fadeIn 0.4s ease' }}>
      {/* Channel Header Banner */}
      <div className="channel-banner">
        {/* Placeholder banner */}
      </div>

      {/* Channel Info Section */}
      <div className="channel-info-section">
        <div className="channel-avatar">
          {channel.name ? channel.name.charAt(0) : 'U'}
        </div>
        <div className="channel-details">
          <div className="channel-title">{channel.name}</div>
          <div className="channel-handle">
            @{channel.name.replace(/\s+/g, "").toLowerCase()} • {videos.length} videos
          </div>
          <div className="channel-description">
            {channel.description || "No description provided."}
          </div>
        </div>
        <div className="channel-subscribe-btn">
          <button>Subscribe</button>
        </div>
      </div>

      {/* Channel Tabs */}
      <div className="channel-tabs">
        {['Home', 'Videos', 'Shorts', 'Live', 'Playlists', 'Community'].map(tab => (
          <div
            key={tab}
            className={`channel-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </div>
        ))}
      </div>

      {/* Tab Content */}
      <div className="channel-content">
        {activeTab === 'Home' || activeTab === 'Videos' ? (
          <div className="channel-section">
            <h2 className="channel-section-title">Videos</h2>
            <div className="video-grid">
              {videos.length > 0 ? videos.map((video, index) => (
                <VideoCard
                  key={video._id || index}
                  id={video._id}
                  title={video.title}
                  channelName={channel.name}
                  channelInitial={channel.name.charAt(0)}
                  duration={video.metadata?.duration ? `${Math.floor(video.metadata.duration / 60)}:${Math.floor(video.metadata.duration % 60).toString().padStart(2, '0')}` : ''}
                  timeAgo="Just now"
                  views="0 views"
                  thumbnailUrl={video.thumbnailUrl}
                  isVerified={false}
                />
              )) : (
                <div style={{ color: 'var(--text-muted)' }}>This channel has no videos.</div>
              )}
            </div>
          </div>
        ) : activeTab === 'Shorts' ? (
          <div className="channel-section">
            <h2 className="channel-section-title">Shorts</h2>
            <div className="shorts-grid">
              {videos.filter(v => v.metadata?.duration < 60).length > 0 ? videos.filter(v => v.metadata?.duration < 60).map((short, index) => (
                <div key={short._id || index} className="short-card" onClick={() => window.location.href = `/short/${short._id}`} style={{ cursor: 'pointer' }}>
                  <div className="short-thumbnail">
                    {short.thumbnailUrl ? <img src={short.thumbnailUrl} alt={short.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ background: 'var(--bg-elevated)', width: '100%', height: '100%' }} />}
                    <div className="short-views">Unknown views</div>
                  </div>
                  <div className="short-title">{short.title}</div>
                </div>
              )) : (
                <div style={{ color: 'var(--text-muted)' }}>This channel has no shorts.</div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ padding: '20px', color: 'var(--text-muted)' }}>
            This section is currently empty.
          </div>
        )}
      </div>
    </div>
  );
};

export default ChannelPage;
