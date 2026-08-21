import React from 'react';
import { Link } from 'react-router-dom';
import './VideoCard.css';

interface VideoCardProps {
  id?: string;
  title: string;
  channelName: string;
  channelAvatar?: string;
  channelInitial?: string;
  channelAvatarColor?: string;
  thumbnailUrl?: string;
  duration?: string;
  isLive?: boolean;
  views?: string;
  timeAgo?: string;
  isVerified?: boolean;
  horizontal?: boolean;
  showAvatar?: boolean;
  style?: React.CSSProperties;
}

const VideoCard: React.FC<VideoCardProps> = ({
  title,
  channelName,
  channelAvatar,
  channelInitial,
  channelAvatarColor = 'var(--bg-elevated)',
  thumbnailUrl,
  duration,
  isLive = false,
  views,
  timeAgo,
  isVerified = false,
  horizontal = false,
  showAvatar = true,
  style,
}) => {
  return (
    <Link to="/player-page" className={`video-card ${horizontal ? 'horizontal' : ''}`} style={style}>
      <div className="video-card-thumbnail">
        {thumbnailUrl ? (
          <img src={thumbnailUrl} alt={title} loading="lazy" />
        ) : (
          <div className="thumbnail-placeholder" style={{ width: '100%', height: '100%' }} />
        )}
        {isLive && <span className="video-card-live">LIVE</span>}
        {duration && !isLive && <span className="video-card-duration">{duration}</span>}
      </div>
      <div className="video-card-info">
        {showAvatar && !horizontal && (
          <div className="video-card-channel-avatar" style={{ background: channelAvatarColor }}>
            {channelAvatar ? <img src={channelAvatar} alt={channelName} /> : (channelInitial || channelName.charAt(0))}
          </div>
        )}
        <div className="video-card-details">
          <div className="video-card-title">{title}</div>
          <div className="video-card-meta">
            <span className="video-card-channel-name">{channelName}</span>
            {isVerified && <span className="video-card-verified">✓</span>}
          </div>
          {(views || timeAgo) && (
            <div className="video-card-stats">
              {timeAgo}{views && timeAgo ? '  •  ' : ''}{views && `${views} views`}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

export default VideoCard;
