import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './Pages.css';

const channelGradients = [
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #059669, #10b981)',
  'linear-gradient(135deg, #0891b2, #06b6d4)',
  'linear-gradient(135deg, #dc2626, #f97316)',
  'linear-gradient(135deg, #d97706, #f59e0b)',
  'linear-gradient(135deg, #7c3aed, #a855f7)',
  'linear-gradient(135deg, #1d4ed8, #3b82f6)',
  'linear-gradient(135deg, #e11d48, #f43f5e)',
];

import './admin/AdminPages.css';

const FolderPage: React.FC = () => {
  const { folderId } = useParams<{ folderId: string }>();
  const [folder, setFolder] = useState<any>(null);
  const [collections, setCollections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

        // Fetch folder info
        const foldersRes = await fetch('/api/content/folders', { headers });
        if (foldersRes.ok) {
          const foldersData = await foldersRes.json();
          const found = foldersData.find((f: any) => f._id === folderId);
          if (found) setFolder(found);
        }

        // Fetch collections in this folder
        const res = await fetch(`/api/content/collections?folderId=${folderId}`, { headers });
        if (res.ok) {
          const data = await res.json();
          setCollections(data);
        }
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    if (folderId) fetchData();
  }, [folderId]);

  if (loading) return <div className="browse-page"><h1 className="browse-title">Loading...</h1></div>;

  return (
    <div className="browse-page" style={{ animation: 'fadeIn 0.4s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
        <button onClick={() => navigate('/browse')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center' }} title="Back to Browse">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1 className="browse-title" style={{ margin: 0 }}>{folder?.name || 'Folder'}</h1>
      </div>
      {folder?.description && <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px', paddingLeft: '44px' }}>{folder.description}</p>}

      {collections.length === 0 ? (
        <div style={{ color: 'var(--text-muted)', padding: '60px 20px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)', border: '1px dashed var(--border-medium)' }}>
          <p>No channels in this folder.</p>
        </div>
      ) : (
        <div className="channel-grid">
          {collections.map((col, i) => (
            <div key={col._id} className="channel-card" onClick={() => navigate(`/channel/${col._id}`)}>
              <div 
                className={`channel-card-banner ${!col.bannerImageUrl ? 'default-bg' : ''}`}
                style={col.bannerImageUrl ? { backgroundImage: `url(${col.bannerImageUrl})` } : {}}
              >
                <div className={`channel-card-profile ${!col.profileImageUrl ? 'default-profile' : ''}`}>
                  {col.profileImageUrl ? (
                    <img src={col.profileImageUrl} alt={col.name} />
                  ) : (
                    <>{col.name ? col.name.charAt(0).toUpperCase() : '?'}</>
                  )}
                </div>
              </div>
              <div className="channel-card-content">
                <div className="channel-header-row">
                  <h3>{col.name}</h3>
                  <span className="channel-folder-badge">CHANNEL</span>
                </div>
                <p className="channel-description">
                  {col.description ? col.description : 'Channel \u2022 Click to open'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FolderPage;