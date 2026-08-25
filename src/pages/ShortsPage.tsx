import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import './Pages.css';

const ShortsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
      const [shorts, setShorts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});

  useEffect(() => {
    const fetchShorts = async () => {
      try {
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const res = await fetch('/api/content/mix?type=short', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          let data = await res.json();
          let target = null;
          if (id) {
            const index = data.findIndex((s: any) => s._id === id);
            if (index > -1) {
              [target] = data.splice(index, 1);
            }
          }
          // Shuffle shorts randomly (Fisher-Yates)
          for (let i = data.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [data[i], data[j]] = [data[j], data[i]];
          }
          if (target) {
            data.unshift(target);
          }
          setShorts(data);
        }
      } catch (err) {
        console.error('Failed to load shorts', err);
      } finally {
        setLoading(false);
      }
    };
    fetchShorts();
  }, [id]);

  useEffect(() => {
    const container = document.querySelector('.shorts-container');
    const observerOptions = {
      root: container,
      rootMargin: '0px',
      threshold: 0.5
    };

    const handleIntersect = (entries: IntersectionObserverEntry[]) => {
      entries.forEach(entry => {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          // Play the video when in view
          video.play().catch(() => {
            // Autoplay might be blocked if unmuted
            video.muted = true;
            setIsMuted(true);
            video.play().catch(e => console.log('Autoplay blocked:', e));
          });
        } else {
          video.pause();
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersect, observerOptions);

    Object.values(videoRefs.current).forEach(video => {
      if (video) observer.observe(video);
    });

    return () => {
      observer.disconnect();
    };
  }, [shorts]);
  
  // Sync global mute state to all video elements whenever it changes
  useEffect(() => {
    Object.values(videoRefs.current).forEach(video => {
      if (video) video.muted = isMuted;
    });
  }, [isMuted, shorts]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted(!isMuted);
  };
  
  const toggleFullscreen = (videoId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRefs.current[videoId];
    if (!video) return;
    
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      if (video.requestFullscreen) {
        video.requestFullscreen();
      } else if ((video as any).webkitRequestFullscreen) {
        (video as any).webkitRequestFullscreen();
      }
    }
  };
  
  const togglePlayPause = (videoId: string) => {
    const video = videoRefs.current[videoId];
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <div className="loading-spinner" style={{ margin: '0 auto 16px' }} />
        Loading Shorts...
      </div>
    );
  }

  if (shorts.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        No Shorts available.
      </div>
    );
  }

  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      <div className="shorts-container" style={{
         scrollSnapType: 'y mandatory', 
         overflowY: 'scroll', 
         height: 'calc(100vh - 64px)', 
         paddingBottom: '20px',
         scrollbarWidth: 'none',
         msOverflowStyle: 'none'
      }}>
        <style>{`.shorts-container::-webkit-scrollbar { display: none; }`}</style>
        {shorts.map((short) => (
          <div key={short._id} className="short-card"  style={{ 
            scrollSnapAlign: 'center', 
            scrollSnapStop: 'always', 
            flexShrink: 0, 
            height: '80vh', 
            marginBottom: '40px',
            position: 'relative',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            cursor: 'pointer'
          }}>
            <video 
              ref={el => videoRefs.current[short._id] = el}
              src={`/api/content/stream/${short._id}?token=${localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token')}`} 
              poster={short.thumbnailUrl}
              loop 
              playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover', background: 'black' }} 
            />
            
            

            <div className="short-card-overlay" style={{ pointerEvents: 'none', background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 40%)' }}>
              <div className="short-card-channel">
                {short.collectionName || 'Unknown Channel'} <span style={{ color: 'var(--accent-green)' }}>✓</span>
              </div>
              <div className="short-card-title">{short.title}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ShortsPage;
