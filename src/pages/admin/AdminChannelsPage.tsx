import React, { useState, useEffect } from 'react';
import './AdminPages.css';

const AdminChannelsPage: React.FC = () => {
  const [collections, setCollections] = useState<any[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      
      const foldersRes = await fetch('/api/content/folders', { headers });
      if (foldersRes.ok) setFolders(await foldersRes.json());

      const res = await fetch('/api/content/all-collections', { headers });
      if (res.ok) setCollections(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getFolderName = (folderId: string) => {
    return folders.find(f => f._id === folderId)?.name || 'Unknown Folder';
  };

  return (
    <div className="admin-dashboard fade-in">
      <div className="admin-header">
        <h1 className="admin-title">Manage Channels</h1>
        <p className="admin-subtitle">View all channels / collections across folders</p>
      </div>

      <div className="admin-card">
        {loading ? (
          <div className="admin-loading">Loading channels...</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Channel Name</th>
                <th>Parent Folder</th>
                <th>Created At</th>
              </tr>
            </thead>
            <tbody>
              {collections.map(c => (
                <tr key={c._id}>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>
                    <span className="admin-badge" style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                      {getFolderName(c.folderId)}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminChannelsPage;
