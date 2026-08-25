import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import './AdminPages.css';

interface Collection {
  _id: string;
  folderId: string;
  name: string;
  description?: string;
  profileImageUrl?: string;
  bannerImageUrl?: string;
  createdAt: string;
}

interface Folder {
  _id: string;
  name: string;
}

const AdminChannelsPage: React.FC = () => {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [editModal, setEditModal] = useState<{
    isOpen: boolean;
    id: string;
    name: string;
    description: string;
    profileFile: File | null;
    bannerFile: File | null;
    existingProfile?: string;
    existingBanner?: string;
  }>({
    isOpen: false, id: '', name: '', description: '', profileFile: null, bannerFile: null
  });

  const { showToast } = useNotification();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      
      const foldersRes = await fetch('/api/admin/folders', { headers }); // Using admin endpoint to ensure we get all folders
      if (foldersRes.ok) setFolders(await foldersRes.json());

      const res = await fetch('/api/admin/all-collections', { headers });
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

  const openEdit = (c: Collection) => {
    setEditModal({
      isOpen: true,
      id: c._id,
      name: c.name,
      description: c.description || '',
      profileFile: null,
      bannerFile: null,
      existingProfile: c.profileImageUrl,
      existingBanner: c.bannerImageUrl
    });
  };

  const saveEdit = async () => {
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      
      // Update name and description
      const res = await fetch(`/api/admin/collections/${editModal.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({ name: editModal.name, description: editModal.description })
      });

      if (!res.ok) {
        showToast('Failed to update channel info', 'error');
        return;
      }

      // Profile image upload
      if (editModal.profileFile) {
        const fd = new FormData();
        fd.append('profile', editModal.profileFile);
        await fetch(`/api/admin/collections/${editModal.id}/profile`, {
          method: 'POST',
          headers: authHeaders,
          body: fd
        });
      }

      // Banner image upload
      if (editModal.bannerFile) {
        const fd = new FormData();
        fd.append('banner', editModal.bannerFile);
        await fetch(`/api/admin/collections/${editModal.id}/banner`, {
          method: 'POST',
          headers: authHeaders,
          body: fd
        });
      }

      showToast('Channel updated successfully!', 'success');
      setEditModal({ ...editModal, isOpen: false });
      fetchData(); // Refresh data
    } catch (err) {
      console.error(err);
      showToast('Error updating channel', 'error');
    }
  };

  return (
    <>
      <div className="admin-dashboard fade-in">
        <div className="admin-header">
          <h1 className="admin-title">Manage Channels</h1>
          <p className="admin-subtitle">Customize channel profiles, banners, and descriptions</p>
        </div>

        {loading ? (
          <div className="admin-loading">Loading channels...</div>
        ) : (
          <div className="channel-grid">
            {collections.map(c => (
              <div key={c._id} className="channel-card" onClick={() => openEdit(c)}>
                <div 
                  className={`channel-card-banner ${!c.bannerImageUrl ? 'default-bg' : ''}`}
                  style={c.bannerImageUrl ? { backgroundImage: `url(${c.bannerImageUrl})` } : {}}
                >
                  <div className={`channel-card-profile ${!c.profileImageUrl ? 'default-profile' : ''}`}>
                    {c.profileImageUrl ? (
                      <img src={c.profileImageUrl} alt={c.name} />
                    ) : (
                      <>{c.name ? c.name.charAt(0).toUpperCase() : '?'}</>
                    )}
                  </div>
                </div>
                <div className="channel-card-content">
                  <div className="channel-header-row">
                    <h3>{c.name}</h3>
                    <span className="channel-folder-badge">{getFolderName(c.folderId)}</span>
                  </div>
                  <p className="channel-description">
                    {c.description ? c.description : 'No description provided. Click to edit.'}
                  </p>
                </div>
              </div>
            ))}
            {collections.length === 0 && (
              <div className="admin-empty-dashed" style={{ gridColumn: '1 / -1' }}>No channels found.</div>
            )}
          </div>
        )}
      </div>

      {editModal.isOpen && (
        <div className="admin-modal-overlay fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="admin-modal-custom" style={{ maxWidth: '500px' }}>
            <div className="admin-modal-header-custom">
              <h3>Edit Channel: {editModal.name}</h3>
              <button className="admin-icon-btn" onClick={() => setEditModal({ ...editModal, isOpen: false })}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            
            <div className="admin-modal-body-custom" style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxHeight: '70vh', overflowY: 'auto' }}>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#ccc', fontSize: '12px' }}>Banner Image (Click to upload)</label>
                <div style={{ position: 'relative', cursor: 'pointer' }}>
                  <img 
                    src={editModal.bannerFile ? URL.createObjectURL(editModal.bannerFile) : (editModal.existingBanner || 'https://via.placeholder.com/600x200?text=Upload+Banner')} 
                    style={{ width: '100%', height: '140px', borderRadius: '8px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)' }}
                  />
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', opacity: 0, transition: 'opacity 0.2s', borderRadius: '8px' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0'}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                  </div>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={e => setEditModal({...editModal, bannerFile: e.target.files?.[0] || null})}
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                    title="Upload Banner Image"
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#ccc', fontSize: '12px' }}>Profile Photo (Click to upload)</label>
                <div style={{ position: 'relative', width: '70px', height: '70px', cursor: 'pointer', borderRadius: '50%', overflow: 'hidden', border: '2px solid rgba(255,255,255,0.1)' }}>
                  {editModal.profileFile ? (
                    <img src={URL.createObjectURL(editModal.profileFile)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : editModal.existingProfile ? (
                    <img src={editModal.existingProfile} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2196f3', color: '#fff', fontSize: '28px', fontWeight: 600 }}>
                      {editModal.name ? editModal.name.charAt(0).toUpperCase() : '?'}
                    </div>
                  )}
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', opacity: 0, transition: 'opacity 0.2s' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0'}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                  </div>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={e => setEditModal({...editModal, profileFile: e.target.files?.[0] || null})}
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                    title="Upload Profile Photo"
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#ccc', fontSize: '12px' }}>About (Description)</label>
                <textarea 
                  className="admin-form-input" 
                  rows={4}
                  value={editModal.description}
                  onChange={e => setEditModal({...editModal, description: e.target.value})}
                  style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical' }}
                  placeholder="Tell viewers about this channel..."
                />
              </div>
            </div>
            
            <div className="admin-modal-footer-custom">
              <button className="btn-cancel" onClick={() => setEditModal({ ...editModal, isOpen: false })}>Cancel</button>
              <button className="btn-save" onClick={saveEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminChannelsPage;
