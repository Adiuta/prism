import React from 'react';
import { useNavigate } from 'react-router-dom';
import './VideoCard.css';

interface VideoCardProps {
  channelId?: string;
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
  id,
  title,
  channelId,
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
  const navigate = useNavigate();

  const handleCardClick = () => {
    if (id) navigate(`/watch/${id}`);
  };

  const handleChannelClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (channelId) navigate(`/channel/${channelId}`);
  };

  return (
    <div onClick={handleCardClick} className={`video-card ${horizontal ? 'horizontal' : ''}`} style={{...style, cursor: 'pointer'}}>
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
          <div
            className={`video-card-channel-avatar ${channelId ? 'clickable' : ''}`}
            style={{ background: channelAvatarColor }}
            onClick={channelId ? handleChannelClick : undefined}
          >
            {channelAvatar ? <img src={channelAvatar} alt={channelName} /> : (channelInitial || channelName.charAt(0))}
          </div>
        )}
        <div className="video-card-details">
          <div className="video-card-title">{title}</div>
          <div className="video-card-meta">
            <span
              className={`video-card-channel-name ${channelId ? 'clickable' : ''}`}
              onClick={channelId ? handleChannelClick : undefined}
            >
              {channelName}
            </span>
            {isVerified && <span className="video-card-verified">{String.fromCodePoint(0x2713)}</span>}
          </div>
          {(views || timeAgo) && (
            <div className="video-card-stats">
              {timeAgo}{views && timeAgo ? ' \u2022 ' : ''}{views}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoCard;
