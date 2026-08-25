import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Pages.css';

const gradients = [
  'linear-gradient(135deg, #dc2626, #f97316)',
  'linear-gradient(135deg, #1d4ed8, #3b82f6)',
  'linear-gradient(135deg, #7c3aed, #a855f7)',
  'linear-gradient(135deg, #059669, #10b981)',
  'linear-gradient(135deg, #d97706, #f59e0b)',
  'linear-gradient(135deg, #0891b2, #06b6d4)',
  'linear-gradient(135deg, #e11d48, #f43f5e)',
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
];

import './admin/AdminPages.css';

const BrowsePage: React.FC = () => {
  const [folders, setFolders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchFolders = async () => {
      try {
        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch('/api/content/folders', { headers });
        if (res.ok) { const data = await res.json(); setFolders(data); }
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchFolders();
  }, []);

  if (loading) return <div className="browse-page"><h1 className="browse-title">Browse</h1><div style={{ color: 'var(--text-muted)', padding: '40px', textAlign: 'center' }}>Loading...</div></div>;

  return (
    <div className="browse-page" style={{ animation: 'fadeIn 0.4s ease' }}>
      <h1 className="browse-title">Browse</h1>
      {folders.length === 0 ? (
        <div style={{ color: 'var(--text-muted)', padding: '60px 20px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)', border: '1px dashed var(--border-medium)' }}>
          <p>No folders available. Ask your admin for access.</p>
        </div>
      ) : (
        <div className="channel-grid">
          {folders.map((folder, i) => (
            <div key={folder._id} className="channel-card" onClick={() => navigate(`/folder/${folder._id}`)}>
              <div 
                className={`channel-card-banner ${!folder.bannerImageUrl ? 'default-bg' : ''}`}
                style={folder.bannerImageUrl ? { backgroundImage: `url(${folder.bannerImageUrl})` } : {}}
              />
              <div className="channel-card-content" style={{ textAlign: 'center', paddingTop: '24px', paddingBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80px', boxSizing: 'border-box' }}>
                <h3 style={{ margin: 0, fontSize: '18px' }}>{folder.name}</h3>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BrowsePage;