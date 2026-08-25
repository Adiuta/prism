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
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = async () => {
    if (!id) return;
    
    const previousState = isSubscribed;
    setIsSubscribed(!isSubscribed);
    
    try {
      const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
      if (!token) {
        alert("Please login to subscribe.");
        setIsSubscribed(previousState);
        return;
      }

      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const endpoint = previousState ? `/api/content/collections/${id}/unfollow` : `/api/content/collections/${id}/follow`;
      
      const res = await fetch(endpoint, { method: 'POST', headers });
      if (res.ok) {
        window.dispatchEvent(new Event('prism-follow-changed'));
      } else {
        const errorMsg = await res.text();
        console.error("Subscribe failed:", errorMsg);
        alert(`Subscribe failed: ${res.statusText}`);
        setIsSubscribed(previousState);
      }
    } catch (err) {
      console.error('Failed to toggle subscription', err);
      alert("Network error. Could not subscribe.");
      setIsSubscribed(previousState);
    }
  };

  useEffect(() => {
    const fetchChannelData = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        
        const [channelRes, videosRes, followedRes] = await Promise.all([
          fetch(`/api/content/collections/${id}`, { headers }),
          fetch(`/api/content/collections/${id}/videos`, { headers }),
          fetch(`/api/content/followed-collections`, { headers })
        ]);

        if (channelRes.ok) {
          const data = await channelRes.json();
          setChannel(data);
        }
        if (videosRes.ok) {
          const data = await videosRes.json();
          setVideos(data);
        }
        if (followedRes.ok) {
          const data = await followedRes.json();
          setIsSubscribed(data.some((c: any) => c._id === id));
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
      <div className="channel-banner-container">
        {channel.bannerImageUrl ? (
          <img src={channel.bannerImageUrl} className="channel-banner-image" alt="Banner" />
        ) : (
          <div className="channel-banner-image" style={{ background: 'linear-gradient(135deg, #1e1e24 0%, #111114 100%)' }} />
        )}
      </div>

      {/* Channel Header */}
      <div className="channel-header-container">
        <div className="channel-avatar-container">
          {channel.profileImageUrl ? (
            <img src={channel.profileImageUrl} className="channel-profile-image" alt={channel.name} />
          ) : (
            <>{channel.name ? channel.name.charAt(0).toUpperCase() : '?'}</>
          )}
        </div>
        
        <div className="channel-info-container">
          <h1 className="channel-title-yt">{channel.name}</h1>
          <div className="channel-stats-yt">
            <span>@{channel.name.replace(/\s+/g, "").toLowerCase()}</span>
            <span>•</span>
            <span>{videos.length} videos</span>
          </div>
          <div className="channel-desc-yt">
            {channel.description || "No description provided."}
          </div>
          <div className="channel-actions-yt">
            <button 
              className={`btn-subscribe-yt ${isSubscribed ? 'subscribed' : ''}`}
              onClick={handleSubscribe}
            >
              {isSubscribed ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  Subscribed
                </>
              ) : (
                'Subscribe'
              )}
            </button>
          </div>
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
