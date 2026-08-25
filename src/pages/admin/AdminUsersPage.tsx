import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import './AdminPages.css';

interface User {
  _id: string;
  username: string;
  email: string;
  role: string;
  avatar: string;
  accessibleFolders?: string[];
  createdAt: string;
}

interface Folder {
  _id: string;
  name: string;
}

const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);

  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [selectedFolders, setSelectedFolders] = useState<string[]>([]);
  const [modalError, setModalError] = useState('');
  const { showConfirmModal, showToast } = useNotification();

  useEffect(() => {
    fetchUsers();
    fetchFolders();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch('/api/admin/users', { headers });
      if (res.ok) setUsers(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFolders = async () => {
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch('/api/admin/folders', { headers });
      if (res.ok) setFolders(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const deleteUser = async (id: string) => {
    showConfirmModal('Delete User', 'Are you sure you want to delete this user?', async () => {
      try {
        const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
        const res = await fetch(`/api/admin/users/${id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (res.ok) {
          fetchUsers();
          showToast('User deleted successfully!');
        }
      } catch (err) {
        console.error(err);
      }
    }, true);
    return;
    
  };

  const openFolderModal = (user: User) => {
    setActiveUser(user);
    setSelectedFolders(user.accessibleFolders || []);
    setModalError('');
    setIsFolderModalOpen(true);
  };

  const toggleFolderSelection = (folderId: string) => {
    setSelectedFolders(prev => 
      prev.includes(folderId) 
        ? prev.filter(id => id !== folderId)
        : [...prev, folderId]
    );
  };

  const saveFolderAccess = async () => {
    if (!activeUser) return;
    setModalError('');
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const res = await fetch(`/api/admin/users/${activeUser._id}/folders`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ accessibleFolders: selectedFolders })
      });
      if (res.ok) {
        setIsFolderModalOpen(false);
        fetchUsers();
        showToast('Changes saved successfully!');
      } else {
        const data = await res.json();
        setModalError(data.error || 'Failed to update access');
      }
    } catch (err) {
      console.error(err);
      setModalError('Network error');
    }
  };

  return (
    <div className="admin-dashboard fade-in">
      <div className="admin-header">
        <h1 className="admin-title" style={{ display: 'flex', alignItems: 'center' }}>
          Admin Dashboard 
          <span className="quarantine-badge">QUARANTINED ZONE</span>
        </h1>
        <h2 style={{ fontSize: '20px', marginTop: '24px', marginBottom: '8px' }}>User Management</h2>
        <p className="admin-subtitle" style={{ color: '#888', marginBottom: '24px' }}>Control access, assign roles, delete accounts, and manage folder permissions.</p>
      </div>

      <div className="admin-table-card">
        {loading ? (
          <div className="admin-loading" style={{ padding: '32px', textAlign: 'center', color: '#888' }}>Loading users...</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>USER</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>FOLDER ACCESS</th>
                <th>JOINED DATE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ background: '#2196f3', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 600, fontSize: '14px' }}>
                        {u.avatar || u.username.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600, color: '#fff' }}>{u.username}</span>
                    </div>
                  </td>
                  <td style={{ color: '#aaa' }}>{u.email}</td>
                  <td>
                    <span className={`admin-role-badge ${u.role}`}>
                      {u.role === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td>
                    {u.role === 'admin' ? (
                      <span style={{ color: '#666', fontSize: '13px' }}>Full access</span>
                    ) : (
                      <button className="folder-access-btn" onClick={() => openFolderModal(u)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                        {u.accessibleFolders && u.accessibleFolders.length > 0 
                          ? `${u.accessibleFolders.length} folder(s)` 
                          : 'Full access'}
                      </button>
                    )}
                  </td>
                  <td style={{ color: '#aaa' }}>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    {u.role === 'admin' ? (
                      <span style={{ color: '#666', fontSize: '12px' }}>No actions</span>
                    ) : (
                      <button className="admin-icon-btn" onClick={() => deleteUser(u._id)} title="Delete User">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isFolderModalOpen && activeUser && (
        <div className="admin-modal-overlay fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="admin-modal-custom">
            <div className="admin-modal-header-custom">
              <h3>Folder Access: {activeUser.username}</h3>
              <button className="admin-icon-btn" type="button" onClick={() => setIsFolderModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            
            <div className="admin-modal-body-custom">
              <p>Select which folders this user can access. If none are selected, the user can access all folders.</p>
              
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {folders.length === 0 ? (
                  <div style={{ padding: '16px', textAlign: 'center', color: '#888', fontStyle: 'italic', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', marginTop: '12px' }}>
                    No folders have been created yet. Please create folders in the Manage Content section first.
                  </div>
                ) : (
                  folders.map(folder => {
                    const isSelected = selectedFolders.includes(folder._id);
                    return (
                      <div 
                        key={folder._id}
                        className={`folder-checkbox-item ${isSelected ? 'selected' : 'unselected'}`}
                        onClick={() => toggleFolderSelection(folder._id)}
                      >
                        <div className={`custom-checkbox ${isSelected ? 'selected' : 'unselected'}`}>
                          {isSelected && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                        </div>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={isSelected ? '#00e676' : '#888'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                        <span style={{ fontWeight: 600, color: '#fff', fontSize: '14px' }}>{folder.name}</span>
                      </div>
                    );
                  })
                )}
              </div>
              
              {modalError && <div style={{ color: '#ff4444', fontSize: '13px', marginTop: '12px' }}>{modalError}</div>}
            </div>
            
            <div className="admin-modal-footer-custom">
              <button type="button" className="btn-cancel" onClick={() => setIsFolderModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn-save" onClick={saveFolderAccess}>
                Save Access
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsersPage;
