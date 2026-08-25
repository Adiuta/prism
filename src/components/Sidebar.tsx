import React, { useState, useEffect } from 'react';

import { NavLink } from 'react-router-dom';
import './Sidebar.css';

interface FollowedCollection {
  _id: string;
  name: string;
}

interface SidebarProps {
  collapsed?: boolean;
  user?: { role?: string; [key: string]: any };
}

const Sidebar: React.FC<SidebarProps> = ({ user, collapsed = false }) => {
  const [followedChannels, setFollowedChannels] = useState<FollowedCollection[]>([]);
  const [showAllFollowed, setShowAllFollowed] = useState(false);

  const fetchFollowed = async () => {
    try {
      const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
      if (!token) return;
      const res = await fetch('/api/content/followed-collections', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFollowedChannels(data);
      }
    } catch (err) {
      console.error('Failed to fetch followed collections', err);
    }
  };

  useEffect(() => {
    if (user?.role !== 'admin') {
      fetchFollowed();
      const handler = () => fetchFollowed();
      window.addEventListener('prism-follow-changed', handler);
      return () => window.removeEventListener('prism-follow-changed', handler);
    }
  }, [user]);

  const avatarColors = ['orange', 'blue', 'purple', 'green', 'red', 'pink'];
  const displayedChannels = showAllFollowed ? followedChannels : followedChannels.slice(0, 3);

  // If user is ADMIN, render COMPLETELY DIFFERENT sidebar
  if (user?.role === 'admin') {
    return (
      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <div style={{ padding: '24px 16px', fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Admin Controls
        </div>
        <nav className="sidebar-section">
          <NavLink to="/admin/overview" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            <span className="sidebar-label">Overview</span>
          </NavLink>
          
          <NavLink to="/admin/users" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            <span className="sidebar-label">Manage Users</span>
          </NavLink>

          <NavLink to="/admin/content" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
            <span className="sidebar-label">Manage Content</span>
          </NavLink>

          <NavLink to="/admin/channels" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>
            <span className="sidebar-label">Manage Channels</span>
          </NavLink>
        </nav>
      </aside>
    );
  }

  // NORMAL USER SIDEBAR
  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <nav className="sidebar-section">
        <NavLink to="/" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`} end>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span className="sidebar-label">Home</span>
        </NavLink>
        <NavLink to="/my-feeds" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg>
          <span className="sidebar-label">My Feed</span>
        </NavLink>
        <NavLink to="/short" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="3" width="12" height="18" rx="2"/><line x1="12" y1="17" x2="12" y2="17.01"/></svg>
          <span className="sidebar-label">Shorts</span>
        </NavLink>
        <NavLink to="/browse" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
          <span className="sidebar-label">Browse</span>
        </NavLink>
        <NavLink to="/trending" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
          <span className="sidebar-label">Trending</span>
        </NavLink>
      </nav>

      <div className="sidebar-divider" />

      <nav className="sidebar-section">
        <div className="sidebar-section-title">Library</div>
        <NavLink to="/watch-history" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span className="sidebar-label">Watch History</span>
        </NavLink>
        <NavLink to="/watch-later" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          <span className="sidebar-label">Watch Later</span>
        </NavLink>
        <NavLink to="/library" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
          <span className="sidebar-label">Library</span>
        </NavLink>
      </nav>

      <div className="sidebar-divider" />

      <div className="sidebar-section">
        <div className="sidebar-section-title">Following</div>
        {followedChannels.length === 0 ? (
          <div className="sidebar-nav-item" style={{ fontSize: '12px', color: 'var(--text-muted)', cursor: 'default' }}>
            No subscriptions yet
          </div>
        ) : (
          <>
            {displayedChannels.map((ch, i) => (
              <NavLink key={ch._id} to={`/channel/${ch._id}`} className="sidebar-channel-item">
                <div className={`sidebar-channel-avatar ${avatarColors[i % avatarColors.length]}`}>{ch.name.charAt(0)}</div>
                <span className="sidebar-label">{ch.name}</span>
              </NavLink>
            ))}
            {followedChannels.length > 3 && (
              <div className="sidebar-section" style={{ cursor: 'pointer' }} onClick={() => setShowAllFollowed(!showAllFollowed)}>
                <span className="sidebar-view-all">
                  {showAllFollowed ? 'Show less' : `View All ${followedChannels.length} ›`}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      <div className="sidebar-bottom-spacer" />

      <div className="sidebar-section" style={{ paddingBottom: '16px' }}>
        <div className="sidebar-nav-item" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          Manage
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
