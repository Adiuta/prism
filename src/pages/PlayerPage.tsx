import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import './PlayerPage.css';

const PlayerPage: React.FC = () => {
  const { videoId } = useParams<{ videoId: string }>();
  
  
  
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { showConfirmModal, showToast } = useNotification();
  const [error, setError] = useState('');
  const [upNext, setUpNext] = useState<any[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(() => {
    const saved = localStorage.getItem('prism_autoplay');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const handleVideoEnded = () => {
    if (autoPlayEnabled && upNext.length > 0) {
      navigate('/watch/' + upNext[0]._id);
    }
  };


  const handleChannelClick = () => {
    if (video?.collectionId) navigate(`/channel/${video.collectionId}`);
  };

  const handleSubscribe = async () => {
    if (!video?.collectionId) return;
    try {
      const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
      if (!token) return;
      const endpoint = isFollowing ? 'unfollow' : 'follow';
      const res = await fetch(`/api/content/collections/${video.collectionId}/${endpoint}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setIsFollowing(!isFollowing);
        // Dispatch custom event so Sidebar updates in real-time
        window.dispatchEvent(new Event('prism-follow-changed'));
      }
    } catch (err) {
      console.error('Follow/unfollow error:', err);
    }
  };

  const toggleAutoPlay = () => {
    const newVal = !autoPlayEnabled;
    setAutoPlayEnabled(newVal);
    localStorage.setItem('prism_autoplay', JSON.stringify(newVal));
  };

  useEffect(() => {
    const fetchVideoData = async () => {
      if (!videoId) return;
      try {
        setLoading(true);
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        
        // Fetch specific video
        const res = await fetch(`/api/content/videos/${videoId}`, { headers });
        if (!res.ok) throw new Error('Video not found');
        const data = await res.json();
        setVideo(data);

          // Check if user follows this collection
          if (data.collectionId) {
            const followedRes = await fetch('/api/content/followed-collections', { headers });
            if (followedRes.ok) {
              const followedData = await followedRes.json();
              setIsFollowing(followedData.some((c: any) => c._id === data.collectionId));
            }
          }

        // Fetch videos from the same collection for "Up Next" sidebar
        if (data.collectionId) {
          const upNextRes = await fetch(`/api/content/videos?collectionId=${data.collectionId}`, { headers });
          if (upNextRes.ok) {
            const upNextData = await upNextRes.json();
            // Filter out current video and shuffle randomly
            const filtered = upNextData
              .filter((v: any) => v._id !== videoId)
              .sort(() => 0.5 - Math.random());
            setUpNext(filtered);
          }
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchVideoData();
  }, [videoId]);

  if (loading) {
    return <div className="player-loading">Loading...</div>;
  }

  if (error || !video) {
    return <div className="player-error">Error: {error || 'Video not found'}</div>;
  }

  return (
    <div className="player-page">
      <div className="player-main">
        {/* Real Video Player connecting to server */}
        <div className="player-video-container">
          <video
            onEnded={handleVideoEnded}
            ref={videoRef}
            className="player-video-element"
            controls
            autoPlay
            src={`/api/content/stream/${videoId}?token=${localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token')}`}
            poster={video.thumbnailUrl}
          >
            Your browser does not support the video tag.
          </video>
        </div>

        {/* Video Info */}
        <div className="player-info">
          <h1 className="player-title">{video.title}</h1>
          <div className="player-channel-row">
            <div className="player-channel-left">
              <div className="player-channel-avatar" onClick={handleChannelClick} style={{ cursor: 'pointer' }}>
                {video.collectionName ? video.collectionName.charAt(0) : 'U'}
              </div>
              <div className="player-channel-info">
                <h3 className="player-channel-name-link" onClick={handleChannelClick}>{video.collectionName || 'Unknown Channel'}</h3>
                <div className="follower-count">Unknown followers</div>
              </div>
            </div>
            <div className="player-actions">
              <button className={`btn-follow ${isFollowing ? "btn-following" : ""}`} onClick={handleSubscribe}>{isFollowing ? "Subscribed" : "Subscribe"}</button>
              <button className="btn-like">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>
                Like
              </button>
            </div>
          </div>
          
          <div className="player-description">
            <div className="player-description-views">
              {Math.floor(Math.random() * 1000)}K views • Just now
            </div>
            <p>No description provided for this video.</p>
          </div>
        </div>
      </div>

      {/* Sidebar - Up Next */}
      <div className="player-sidebar">
        <div className="autoplay-header">
          <h3>Up Next</h3>
          <div className="autoplay-toggle-container">
            <span className="autoplay-label">Autoplay</span>
            <label className="switch">
              <input type="checkbox" checked={autoPlayEnabled} onChange={toggleAutoPlay} />
              <span className="slider round"></span>
            </label>
          </div>
        </div>
        
        <div className="upnext-list">

        {upNext.map((v, index) => (
          <VideoCard
            key={v._id || index}
            id={v._id}
            title={v.title}
            channelId={v.collectionId}
            channelName={v.collectionName || 'Unknown Channel'}
            duration={v.metadata?.duration ? `${Math.floor(v.metadata.duration / 60)}:${Math.floor(v.metadata.duration % 60).toString().padStart(2, '0')}` : ''}
            thumbnailUrl={v.thumbnailUrl}
            timeAgo="Just now"
            horizontal={true}
            showAvatar={false}
          />
        ))}
        </div>
      </div>
    </div>
  );
};

export default PlayerPage;
