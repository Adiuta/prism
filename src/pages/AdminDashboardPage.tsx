import React, { useState, useEffect } from 'react';
import './AdminDashboardPage.css';

interface AdminStats {
  totalUsers: number;
  admins: number;
  regularUsers: number;
  systemStatus: string;
  database: string;
}

interface User {
  _id: string;
  username: string;
  email: string;
  role: string;
  avatar: string;
  createdAt: string;
}

interface Folder {
  _id: string;
  name: string;
  createdAt: string;
}

interface Collection {
  _id: string;
  folderId: string;
  name: string;
  createdAt: string;
}

interface Season {
  _id: string;
  collectionId: string;
  name: string;
  createdAt: string;
}

interface Video {
  _id: string;
  collectionId: string;
  title: string;
  filename: string;
  duration: string;
  createdAt: string;
}

const AdminDashboardPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'content'>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sub-view state
  const [activeFolder, setActiveFolder] = useState<Folder | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(false);
  
  const [activeCollection, setActiveCollection] = useState<Collection | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(false);

  const [activeSeason, setActiveSeason] = useState<Season | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loadingSeasons, setLoadingSeasons] = useState(false);

  // Folder Create Modal State
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderError, setFolderError] = useState('');

  // Collection Create Modal State
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [collectionError, setCollectionError] = useState('');

  // Season Create Modal State
  const [isSeasonModalOpen, setIsSeasonModalOpen] = useState(false);
  const [newSeasonName, setNewSeasonName] = useState('');
  const [seasonError, setSeasonError] = useState('');

  // Rename Modal State
  const [renameModal, setRenameModal] = useState<{ isOpen: boolean; id: string; type: 'folder' | 'collection' | 'season' | 'video'; currentName: string; newName: string; error: string }>({
    isOpen: false, id: '', type: 'folder', currentName: '', newName: '', error: ''
  });

  // Upload Video Modal State (File Upload)
  const [uploadModal, setUploadModal] = useState<{ 
    isOpen: boolean; 
    mode: 'single' | 'folder';
    title: string; 
    file: File | null; 
    folderFiles: File[];
    error: string; 
    isUploading: boolean;
    uploadProgress: { current: number; total: number; currentFilename: string } | null;
  }>({
    isOpen: false, mode: 'single', title: '', file: null, folderFiles: [], error: '', isUploading: false, uploadProgress: null
  });

  // Global Alert/Confirm Modal State
  const [alertModal, setAlertModal] = useState<{isOpen: boolean, title: string, message: string, type: 'error' | 'info'}>({isOpen: false, title: '', message: '', type: 'info'});
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean, 
    title: string, 
    message: string, 
    requireInput?: string,
    onConfirm: () => void
  }>({isOpen: false, title: '', message: '', onConfirm: () => {}});
  const [confirmInputValue, setConfirmInputValue] = useState('');

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const token = localStorage.getItem('prism_token');
        if (!token) throw new Error('No token found');

        const headers = { Authorization: `Bearer ${token}` };

        const [statsRes, usersRes, foldersRes] = await Promise.all([
          fetch('/api/admin/stats', { headers }),
          fetch('/api/admin/users', { headers }),
          fetch('/api/admin/folders', { headers })
        ]);

        if (!statsRes.ok || !usersRes.ok || !foldersRes.ok) {
          throw new Error('Failed to fetch admin data');
        }

        const statsData = await statsRes.json();
        const usersData = await usersRes.json();
        const foldersData = await foldersRes.json();

        setStats(statsData);
        setUsers(usersData);
        setFolders(foldersData);
      } catch (err: any) {
        setError(err.message || 'Access denied or server error');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, [activeTab]); // Refetch when tab changes to keep data fresh

  const handleOpenFolderModal = () => {
    setNewFolderName('');
    setFolderError('');
    setIsFolderModalOpen(true);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName || !newFolderName.trim()) {
      setFolderError('Folder name is required.');
      return;
    }

    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch('/api/admin/folders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newFolderName.trim() })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create folder');
      }

      const newFolder = await res.json();
      setFolders([newFolder, ...folders]);
      setIsFolderModalOpen(false);
      setNewFolderName('');
    } catch (err: any) {
      if (err.message.includes('fetch')) {
        setAlertModal({ isOpen: true, title: 'Network Error', message: err.message, type: 'error' });
      } else {
        setFolderError(err.message);
      }
    }
  };

  const triggerDeleteFolder = (id: string, name: string) => {
    setConfirmInputValue('');
    setConfirmModal({
      isOpen: true,
      title: 'Delete Folder',
      message: `Are you sure you want to delete the "${name}" folder? This action cannot be undone.`,
      requireInput: name,
      onConfirm: () => executeDeleteFolder(id)
    });
  };

  const executeDeleteFolder = async (id: string) => {
    setConfirmModal({ ...confirmModal, isOpen: false });
    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch(`/api/admin/folders/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to delete folder');
      
      setFolders(folders.filter(f => f._id !== id));
      if (activeFolder && activeFolder._id === id) {
        setActiveFolder(null);
      }
    } catch (err: any) {
      setAlertModal({ isOpen: true, title: 'Error', message: err.message, type: 'error' });
    }
  };

  const handleOpenFolder = async (folder: Folder) => {
    setActiveFolder(folder);
    setActiveCollection(null);
    setLoadingCollections(true);
    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch(`/api/admin/collections?folderId=${folder._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch collections');
      const data = await res.json();
      setCollections(data);
    } catch (err: any) {
      setAlertModal({ isOpen: true, title: 'Error', message: err.message, type: 'error' });
    } finally {
      setLoadingCollections(false);
    }
  };

  const handleOpenCollection = async (collection: Collection) => {
    setActiveCollection(collection);
    setActiveSeason(null);
    setLoadingSeasons(true);
    setLoadingVideos(true);
    try {
      const token = localStorage.getItem('prism_token');
      // Fetch seasons
      const resSeasons = await fetch(`/api/admin/seasons?collectionId=${collection._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!resSeasons.ok) throw new Error('Failed to fetch seasons');
      const dataSeasons = await resSeasons.json();
      setSeasons(dataSeasons);

      // Fetch standalone videos (seasonId=null)
      const resVideos = await fetch(`/api/admin/videos?collectionId=${collection._id}&seasonId=null`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!resVideos.ok) throw new Error('Failed to fetch videos');
      const dataVideos = await resVideos.json();
      setVideos(dataVideos);
    } catch (err: any) {
      setAlertModal({ isOpen: true, title: 'Error', message: err.message, type: 'error' });
    } finally {
      setLoadingSeasons(false);
      setLoadingVideos(false);
    }
  };

  const handleOpenSeason = async (season: Season) => {
    setActiveSeason(season);
    setLoadingVideos(true);
    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch(`/api/admin/videos?collectionId=${season.collectionId}&seasonId=${season._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch videos');
      const data = await res.json();
      setVideos(data);
    } catch (err: any) {
      setAlertModal({ isOpen: true, title: 'Error', message: err.message, type: 'error' });
    } finally {
      setLoadingVideos(false);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFolder) return;
    if (!newCollectionName || !newCollectionName.trim()) {
      setCollectionError('Collection name is required.');
      return;
    }

    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch('/api/admin/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newCollectionName.trim(), folderId: activeFolder._id })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create collection');
      }

      const newColl = await res.json();
      setCollections([newColl, ...collections]);
      setIsCollectionModalOpen(false);
      setNewCollectionName('');
    } catch (err: any) {
      if (err.message.includes('fetch')) {
        setAlertModal({ isOpen: true, title: 'Network Error', message: err.message, type: 'error' });
      } else {
        setCollectionError(err.message);
      }
    }
  };

  const triggerDeleteCollection = (e: React.MouseEvent, id: string, name: string) => {
    e.stopPropagation();
    setConfirmInputValue('');
    setConfirmModal({
      isOpen: true,
      title: 'Delete Collection',
      message: `Are you sure you want to delete the "${name}" collection?`,
      requireInput: name,
      onConfirm: () => executeDeleteCollection(id)
    });
  };

  const executeDeleteCollection = async (id: string) => {
    setConfirmModal({ ...confirmModal, isOpen: false });
    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch(`/api/admin/collections/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete collection');
      setCollections(collections.filter(c => c._id !== id));
      if (activeCollection && activeCollection._id === id) {
        setActiveCollection(null);
      }
    } catch (err: any) {
      setAlertModal({ isOpen: true, title: 'Error', message: err.message, type: 'error' });
    }
  };

  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection) return;
    if (!newSeasonName || !newSeasonName.trim()) {
      setSeasonError('Season name is required.');
      return;
    }

    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch('/api/admin/seasons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newSeasonName.trim(), collectionId: activeCollection._id })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create season');
      }

      const newSea = await res.json();
      setSeasons([newSea, ...seasons]);
      setIsSeasonModalOpen(false);
      setNewSeasonName('');
    } catch (err: any) {
      if (err.message.includes('fetch')) {
        setAlertModal({ isOpen: true, title: 'Network Error', message: err.message, type: 'error' });
      } else {
        setSeasonError(err.message);
      }
    }
  };

  const triggerDeleteSeason = (e: React.MouseEvent, id: string, name: string) => {
    e.stopPropagation();
    setConfirmInputValue('');
    setConfirmModal({
      isOpen: true,
      title: 'Delete Season',
      message: `Are you sure you want to delete the "${name}" season?`,
      requireInput: name,
      onConfirm: () => executeDeleteSeason(id)
    });
  };

  const executeDeleteSeason = async (id: string) => {
    setConfirmModal({ ...confirmModal, isOpen: false });
    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch(`/api/admin/seasons/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete season');
      setSeasons(seasons.filter(s => s._id !== id));
      if (activeSeason && activeSeason._id === id) {
        setActiveSeason(null);
      }
    } catch (err: any) {
      setAlertModal({ isOpen: true, title: 'Error', message: err.message, type: 'error' });
    }
  };

  const handleUploadVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection) return;

    if (uploadModal.mode === 'single') {
      if (!uploadModal.title.trim()) {
        setUploadModal({ ...uploadModal, error: 'Video title is required.' });
        return;
      }
      if (!uploadModal.file) {
        setUploadModal({ ...uploadModal, error: 'Video file is required.' });
        return;
      }

      setUploadModal({ ...uploadModal, isUploading: true, error: '' });

      try {
        const token = localStorage.getItem('prism_token');
        const formData = new FormData();
        formData.append('title', uploadModal.title.trim());
        formData.append('collectionId', activeCollection._id);
        if (activeSeason) {
          formData.append('seasonId', activeSeason._id);
        }
        formData.append('file', uploadModal.file);

        const res = await fetch('/api/admin/videos', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }, // Do NOT set Content-Type, browser sets it with boundary for FormData
          body: formData
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Failed to upload video');
        }

        const newVid = await res.json();
        setVideos([newVid, ...videos]);
        setUploadModal({ isOpen: false, mode: 'single', title: '', file: null, folderFiles: [], error: '', isUploading: false, uploadProgress: null });
      } catch (err: any) {
        setUploadModal({ ...uploadModal, error: err.message, isUploading: false });
      }
    } else {
      // Folder Upload Mode
      if (uploadModal.folderFiles.length === 0) {
        setUploadModal({ ...uploadModal, error: 'No video files selected.' });
        return;
      }

      const total = uploadModal.folderFiles.length;
      setUploadModal({ 
        ...uploadModal, 
        isUploading: true, 
        error: '', 
        uploadProgress: { current: 1, total, currentFilename: uploadModal.folderFiles[0].name } 
      });

      let uploadedVideos = [];
      const token = localStorage.getItem('prism_token');

      try {
        for (let i = 0; i < total; i++) {
          const file = uploadModal.folderFiles[i];
          
          setUploadModal(prev => ({ 
            ...prev, 
            uploadProgress: { current: i + 1, total, currentFilename: file.name } 
          }));

          const formData = new FormData();
          // Use filename without extension as default title
          const defaultTitle = file.name.replace(/\.[^/.]+$/, "");
          formData.append('title', defaultTitle);
          formData.append('collectionId', activeCollection._id);
          if (activeSeason) {
            formData.append('seasonId', activeSeason._id);
          }
          formData.append('file', file);

          const res = await fetch('/api/admin/videos', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: formData
          });

          if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.error || `Failed to upload ${file.name}`);
          }

          const newVid = await res.json();
          uploadedVideos.push(newVid);
        }

        setVideos([...uploadedVideos.reverse(), ...videos]);
        setUploadModal({ isOpen: false, mode: 'single', title: '', file: null, folderFiles: [], error: '', isUploading: false, uploadProgress: null });
      } catch (err: any) {
        // If error happens mid-way, we should still update the video list with what we managed to upload so far
        if (uploadedVideos.length > 0) {
          setVideos([...uploadedVideos.reverse(), ...videos]);
        }
        setUploadModal(prev => ({ ...prev, error: err.message, isUploading: false }));
      }
    }
  };

  const triggerDeleteVideo = (e: React.MouseEvent, id: string, title: string) => {
    e.stopPropagation();
    setConfirmInputValue('');
    setConfirmModal({
      isOpen: true,
      title: 'Delete Video',
      message: `Are you sure you want to delete the video "${title}"?`,
      requireInput: title,
      onConfirm: () => executeDeleteVideo(id)
    });
  };

  const executeDeleteVideo = async (id: string) => {
    setConfirmModal({ ...confirmModal, isOpen: false });
    try {
      const token = localStorage.getItem('prism_token');
      const res = await fetch(`/api/admin/videos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete video');
      setVideos(videos.filter(v => v._id !== id));
    } catch (err: any) {
      setAlertModal({ isOpen: true, title: 'Error', message: err.message, type: 'error' });
    }
  };

  const triggerRename = (e: React.MouseEvent, id: string, type: 'folder' | 'collection' | 'season' | 'video', currentName: string) => {
    e.stopPropagation();
    setRenameModal({ isOpen: true, id, type, currentName, newName: currentName, error: '' });
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, type, newName } = renameModal;
    if (!newName.trim() || newName === renameModal.currentName) {
      setRenameModal({ ...renameModal, isOpen: false });
      return;
    }

    try {
      const token = localStorage.getItem('prism_token');
      let endpoint = '';
      if (type === 'folder') endpoint = `/api/admin/folders/${id}`;
      else if (type === 'collection') endpoint = `/api/admin/collections/${id}`;
      else if (type === 'season') endpoint = `/api/admin/seasons/${id}`;
      else if (type === 'video') endpoint = `/api/admin/videos/${id}`;

      const payloadKey = type === 'video' ? 'title' : 'name';
      
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [payloadKey]: newName.trim() })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || `Failed to rename ${type}`);
      }

      const updated = await res.json();
      
      if (type === 'folder') {
        setFolders(folders.map(f => f._id === id ? updated : f));
        if (activeFolder?._id === id) setActiveFolder(updated);
      } else if (type === 'collection') {
        setCollections(collections.map(c => c._id === id ? updated : c));
        if (activeCollection?._id === id) setActiveCollection(updated);
      } else if (type === 'season') {
        setSeasons(seasons.map(s => s._id === id ? updated : s));
        if (activeSeason?._id === id) setActiveSeason(updated);
      } else if (type === 'video') {
        setVideos(videos.map(v => v._id === id ? updated : v));
      }
      
      setRenameModal({ ...renameModal, isOpen: false });
    } catch (err: any) {
      setRenameModal({ ...renameModal, error: err.message });
    }
  };

  if (loading) {
    return <div style={{ padding: '32px', color: 'var(--text-secondary)' }}>Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div style={{ padding: '32px' }}>
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          color: '#f87171',
          padding: '16px',
          borderRadius: 'var(--radius-md)'
        }}>
          <h2>Error Accessing Dashboard</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1 className="admin-title">
          Admin Dashboard
          <span className="admin-badge">Quarantined Zone</span>
        </h1>
        <div className="admin-actions">
          <button 
            className={`admin-action-btn ${activeTab === 'users' ? 'primary' : ''}`}
            onClick={() => setActiveTab(activeTab === 'users' ? 'overview' : 'users')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Manage Users
          </button>
          <button 
            className={`admin-action-btn ${activeTab === 'content' ? 'primary' : ''}`}
            onClick={() => setActiveTab(activeTab === 'content' ? 'overview' : 'content')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            Manage Content
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div>
            <div className="admin-stat-label">Total Users</div>
            <div className="admin-stat-value">{stats?.totalUsers}</div>
          </div>
        </div>
        
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(0, 200, 83, 0.15)', color: 'var(--accent-green)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
          </div>
          <div>
            <div className="admin-stat-label">System Status</div>
            <div className="admin-stat-value" style={{ fontSize: '24px' }}>{stats?.systemStatus}</div>
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
          </div>
          <div>
            <div className="admin-stat-label">Database</div>
            <div className="admin-stat-value" style={{ fontSize: '20px' }}>{stats?.database}</div>
          </div>
        </div>
      </div>

      <h2 className="admin-section-title">Registered Users</h2>
      <div className="admin-users-table-container">
        <table className="admin-users-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined Date</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id}>
                <td>
                  <div className="admin-user-cell">
                    <div className="admin-user-avatar">{u.avatar}</div>
                    <span style={{ fontWeight: 600 }}>{u.username}</span>
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                <td>
                  <span className={`admin-role-badge admin-role-${u.role}`}>
                    {u.role}
                  </span>
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>
                  {new Date(u.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        </>
      )}

      {activeTab === 'users' && (
        <div className="admin-tab-content fade-in">
          <h2 className="admin-section-title">User Management</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Control access, assign roles, and manage registered users.</p>
          <div className="admin-users-table-container">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-user-avatar">{u.avatar}</div>
                        <span style={{ fontWeight: 600 }}>{u.username}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td>
                      <span className={`admin-role-badge admin-role-${u.role}`}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {u.role !== 'admin' && (
                          <>
                            <button className="admin-icon-btn promote" title="Promote to Admin">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                            </button>
                            <button className="admin-icon-btn delete" title="Delete User">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                            </button>
                          </>
                        )}
                        {u.role === 'admin' && (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No actions available</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'content' && (
        <div className="admin-tab-content fade-in">
          {activeSeason && activeCollection && activeFolder ? (
            /* ========================================================
               LEVEL 4: VIDEOS VIEW (Inside a Season)
               ======================================================== */
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                <button 
                  className="admin-icon-btn" 
                  onClick={() => setActiveSeason(null)}
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-medium)' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                </button>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    {activeFolder.name} / {activeCollection.name} / {activeSeason.name}
                  </div>
                  <h2 className="admin-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ec4899" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
                    Videos
                  </h2>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Manage Videos</h3>
                <button className="admin-action-btn primary" onClick={() => setUploadModal({ isOpen: true, mode: 'single', title: '', file: null, folderFiles: [], error: '', isUploading: false, uploadProgress: null })}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  Upload Video
                </button>
              </div>

              {loadingVideos ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading videos...</div>
              ) : videos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--bg-card)', border: '1px dashed var(--border-medium)', borderRadius: 'var(--radius-xl)' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>No videos found in this season.</p>
                </div>
              ) : (
                <div className="admin-stats-grid">
                  {videos.map(vid => (
                    <div key={vid._id} className="admin-content-card">
                      <div className="content-card-header" style={{ marginBottom: '12px', background: 'rgba(236, 72, 153, 0.1)', color: '#ec4899', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-md)' }}>
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h3 className="content-card-title">{vid.title}</h3>
                          <p className="content-card-meta">{vid.duration || '0:00'} • {vid.filename}</p>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="admin-icon-btn promote" onClick={(e) => triggerRename(e, vid._id, 'video', vid.title)} title="Rename Video">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button className="admin-icon-btn delete" onClick={(e) => triggerDeleteVideo(e, vid._id, vid.title)} title="Delete Video">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeCollection && activeFolder ? (
            /* ========================================================
               LEVEL 3: SEASONS & STANDALONE VIDEOS VIEW (Inside a Collection)
               ======================================================== */
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                <button 
                  className="admin-icon-btn" 
                  onClick={() => setActiveCollection(null)}
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-medium)' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                </button>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    {activeFolder.name}
                  </div>
                  <h2 className="admin-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                    {activeCollection.name}
                  </h2>
                </div>
              </div>

              {/* SEASONS SECTION */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Seasons / Groups (Optional)</h3>
                <button className="admin-action-btn primary" onClick={() => { setNewSeasonName(''); setSeasonError(''); setIsSeasonModalOpen(true); }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  New Season
                </button>
              </div>

              {loadingSeasons ? (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading seasons...</div>
              ) : seasons.length === 0 ? (
                <div style={{ marginBottom: '40px', padding: '30px', background: 'var(--bg-card)', border: '1px dashed var(--border-medium)', borderRadius: 'var(--radius-xl)', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No seasons created. Standalone videos will appear below.
                </div>
              ) : (
                <div className="admin-stats-grid" style={{ marginBottom: '40px' }}>
                  {seasons.map(season => (
                    <div key={season._id} className="admin-content-card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => handleOpenSeason(season)}>
                      <div className="content-card-header" style={{ marginBottom: '12px' }}>
                        <div style={{ fontWeight: 600, fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                          {season.name}
                        </div>
                        <div className="content-card-actions" style={{ opacity: 1 }} onClick={e => e.stopPropagation()}>
                          <button className="admin-icon-btn promote" onClick={(e) => triggerRename(e, season._id, 'season', season.name)} title="Rename Season">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button className="admin-icon-btn delete" onClick={(e) => triggerDeleteSeason(e, season._id, season.name)} title="Delete Season">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </div>
                      <p className="content-card-meta">Click to view videos in this season</p>
                    </div>
                  ))}
                </div>
              )}

              {/* STANDALONE VIDEOS SECTION */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingTop: '20px', borderTop: '1px solid var(--border-medium)' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Standalone Videos</h3>
                <button className="admin-action-btn primary" onClick={() => setUploadModal({ isOpen: true, mode: 'single', title: '', file: null, folderFiles: [], error: '', isUploading: false, uploadProgress: null })}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  Upload Video
                </button>
              </div>

              {loadingVideos ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading standalone videos...</div>
              ) : videos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--bg-card)', border: '1px dashed var(--border-medium)', borderRadius: 'var(--radius-xl)' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>No standalone videos found in this collection.</p>
                </div>
              ) : (
                <div className="admin-stats-grid">
                  {videos.map(vid => (
                    <div key={vid._id} className="admin-content-card">
                      <div className="content-card-header" style={{ marginBottom: '12px', background: 'rgba(236, 72, 153, 0.1)', color: '#ec4899', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-md)' }}>
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h3 className="content-card-title">{vid.title}</h3>
                          <p className="content-card-meta">{vid.duration || '0:00'} • {vid.filename}</p>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="admin-icon-btn promote" onClick={(e) => triggerRename(e, vid._id, 'video', vid.title)} title="Rename Video">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button className="admin-icon-btn delete" onClick={(e) => triggerDeleteVideo(e, vid._id, vid.title)} title="Delete Video">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeFolder ? (
            /* ========================================================
               LEVEL 2: COLLECTIONS VIEW (Inside a Folder)
               ======================================================== */
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                <button 
                  className="admin-icon-btn" 
                  onClick={() => setActiveFolder(null)}
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-medium)' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                </button>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Folders</div>
                  <h2 className="admin-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                    {activeFolder.name}
                  </h2>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Manage Collections</h3>
                <button className="admin-action-btn primary" onClick={() => { setNewCollectionName(''); setCollectionError(''); setIsCollectionModalOpen(true); }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  New Collection
                </button>
              </div>

              {loadingCollections ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading collections...</div>
              ) : collections.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--bg-card)', border: '1px dashed var(--border-medium)', borderRadius: 'var(--radius-xl)' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>No collections found in this folder.</p>
                </div>
              ) : (
                <div className="admin-stats-grid" style={{ marginBottom: '40px' }}>
                  {collections.map((coll, i) => (
                    <div key={coll._id} className="admin-content-card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => handleOpenCollection(coll)}>
                      <div className="content-card-header" style={{ marginBottom: '12px' }}>
                        <div style={{ fontWeight: 600, fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                          {coll.name}
                        </div>
                        <div className="content-card-actions" style={{ opacity: 1 }} onClick={e => e.stopPropagation()}>
                          <button className="admin-icon-btn promote" onClick={(e) => triggerRename(e, coll._id, 'collection', coll.name)} title="Rename Collection">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button className="admin-icon-btn delete" onClick={(e) => triggerDeleteCollection(e, coll._id, coll.name)} title="Delete Collection">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </div>
                      <p className="content-card-meta">Click to view seasons & videos</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ========================================================
               LEVEL 1: FOLDERS VIEW (Root)
               ======================================================== */
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h2 className="admin-section-title" style={{ marginBottom: '8px' }}>Content Management</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Manage folders, nested collections, seasons, and videos.</p>
                </div>
                <button className="admin-action-btn primary" onClick={handleOpenFolderModal}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  New Folder
                </button>
              </div>

              {folders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-xl)' }}>
                  <svg style={{ margin: '0 auto 16px', color: 'var(--text-muted)' }} width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No Folders Yet</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Create your first content folder to start organizing videos.</p>
                  <button className="admin-action-btn primary" onClick={handleOpenFolderModal} style={{ margin: '0 auto' }}>
                    Create Folder
                  </button>
                </div>
              ) : (
                <div className="admin-stats-grid" style={{ marginBottom: '24px' }}>
                  {folders.map((folder, i) => {
                    const colors = [
                      { bg: 'rgba(59, 130, 246, 0.15)', fg: '#3b82f6' },
                      { bg: 'rgba(139, 92, 246, 0.15)', fg: '#8b5cf6' },
                      { bg: 'rgba(236, 72, 153, 0.15)', fg: '#ec4899' },
                      { bg: 'rgba(16, 185, 129, 0.15)', fg: '#10b981' }
                    ];
                    const color = colors[i % colors.length];

                    return (
                      <div key={folder._id} className="admin-content-card" style={{ cursor: 'pointer' }} onClick={() => handleOpenFolder(folder)}>
                        <div className="content-card-header">
                          <div className="content-card-icon" style={{ background: color.bg, color: color.fg }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                          </div>
                          <div className="content-card-actions" onClick={e => e.stopPropagation()}>
                            <button className="admin-icon-btn promote" onClick={(e) => triggerRename(e, folder._id, 'folder', folder.name)} title="Rename Folder">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                            </button>
                            <button className="admin-icon-btn delete" onClick={() => triggerDeleteFolder(folder._id, folder.name)} title="Delete Folder">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            </button>
                          </div>
                        </div>
                        <h3 className="content-card-title">{folder.name}</h3>
                        <p className="content-card-meta">Click to view collections</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* New Folder Modal */}
      {isFolderModalOpen && (
        <div className="admin-modal-overlay fade-in">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Create Content Folder</h3>
              <button className="admin-modal-close" type="button" onClick={() => setIsFolderModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            
            <form onSubmit={handleCreateFolder}>
              <div className="admin-modal-body">
                <label className="admin-form-label">Folder Name</label>
                <input 
                  type="text" 
                  className="admin-form-input" 
                  placeholder="e.g. Movies, K-Drama, Anime" 
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  autoFocus
                />
                {folderError && <div className="admin-form-error">{folderError}</div>}
                <p className="admin-form-hint">Folder name must be unique and descriptive.</p>
              </div>
              
              <div className="admin-modal-footer">
                <button type="button" className="admin-action-btn" onClick={() => setIsFolderModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-action-btn primary">
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal.isOpen && (
        <div className="admin-modal-overlay fade-in">
          <div className="admin-modal confirm-modal">
            <div className="admin-modal-header" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                </div>
                <h3>{confirmModal.title}</h3>
              </div>
            </div>
            
            <div className="admin-modal-body" style={{ color: 'var(--text-secondary)', paddingTop: '16px' }}>
              <p style={{ marginBottom: confirmModal.requireInput ? '16px' : '0' }}>{confirmModal.message}</p>
              
              {confirmModal.requireInput && (
                <div>
                  <label className="admin-form-label">
                    Type <strong>{confirmModal.requireInput}</strong> to confirm
                  </label>
                  <input 
                    type="text" 
                    className="admin-form-input" 
                    placeholder={confirmModal.requireInput}
                    value={confirmInputValue}
                    onChange={(e) => setConfirmInputValue(e.target.value)}
                    autoFocus
                  />
                </div>
              )}
            </div>
            
            <div className="admin-modal-footer">
              <button type="button" className="admin-action-btn" onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}>
                Cancel
              </button>
              <button 
                type="button" 
                className="admin-action-btn" 
                style={{ 
                  background: (confirmModal.requireInput && confirmInputValue !== confirmModal.requireInput) ? 'var(--bg-elevated)' : '#ef4444', 
                  color: (confirmModal.requireInput && confirmInputValue !== confirmModal.requireInput) ? 'var(--text-muted)' : 'white', 
                  borderColor: (confirmModal.requireInput && confirmInputValue !== confirmModal.requireInput) ? 'var(--border-medium)' : '#ef4444',
                  cursor: (confirmModal.requireInput && confirmInputValue !== confirmModal.requireInput) ? 'not-allowed' : 'pointer'
                }} 
                onClick={confirmModal.onConfirm}
                disabled={!!(confirmModal.requireInput && confirmInputValue !== confirmModal.requireInput)}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alert Modal */}
      {alertModal.isOpen && (
        <div className="admin-modal-overlay fade-in">
          <div className="admin-modal alert-modal">
            <div className="admin-modal-header" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {alertModal.type === 'error' ? (
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  </div>
                ) : (
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  </div>
                )}
                <h3>{alertModal.title}</h3>
              </div>
            </div>
            
            <div className="admin-modal-body" style={{ color: 'var(--text-secondary)', paddingTop: '16px' }}>
              {alertModal.message}
            </div>
            
            <div className="admin-modal-footer">
              <button type="button" className="admin-action-btn primary" onClick={() => setAlertModal({ ...alertModal, isOpen: false })}>
                Okay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Collection Modal */}
      {isCollectionModalOpen && (
        <div className="admin-modal-overlay fade-in">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Create Collection</h3>
              <button className="admin-modal-close" type="button" onClick={() => setIsCollectionModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            
            <form onSubmit={handleCreateCollection}>
              <div className="admin-modal-body">
                <label className="admin-form-label">Collection Name</label>
                <input 
                  type="text" 
                  className="admin-form-input" 
                  placeholder="e.g. Action Movies, Season 1" 
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  autoFocus
                />
                {collectionError && <div className="admin-form-error">{collectionError}</div>}
              </div>
              
              <div className="admin-modal-footer">
                <button type="button" className="admin-action-btn" onClick={() => setIsCollectionModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-action-btn primary">
                  Create Collection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Season Modal */}
      {isSeasonModalOpen && (
        <div className="admin-modal-overlay fade-in">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Create Season / Group</h3>
              <button className="admin-modal-close" type="button" onClick={() => setIsSeasonModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            
            <form onSubmit={handleCreateSeason}>
              <div className="admin-modal-body">
                <label className="admin-form-label">Season Name</label>
                <input 
                  type="text" 
                  className="admin-form-input" 
                  placeholder="e.g. Season 1" 
                  value={newSeasonName}
                  onChange={(e) => setNewSeasonName(e.target.value)}
                  autoFocus
                />
                {seasonError && <div className="admin-form-error">{seasonError}</div>}
              </div>
              
              <div className="admin-modal-footer">
                <button type="button" className="admin-action-btn" onClick={() => setIsSeasonModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-action-btn primary">
                  Create Season
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameModal.isOpen && (
        <div className="admin-modal-overlay fade-in">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Rename {renameModal.type.charAt(0).toUpperCase() + renameModal.type.slice(1)}</h3>
              <button className="admin-modal-close" type="button" onClick={() => setRenameModal({ ...renameModal, isOpen: false })}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            
            <form onSubmit={handleRenameSubmit}>
              <div className="admin-modal-body">
                <label className="admin-form-label">New Name</label>
                <input 
                  type="text" 
                  className="admin-form-input" 
                  value={renameModal.newName}
                  onChange={(e) => setRenameModal({ ...renameModal, newName: e.target.value })}
                  autoFocus
                />
                {renameModal.error && <div className="admin-form-error">{renameModal.error}</div>}
              </div>
              
              <div className="admin-modal-footer">
                <button type="button" className="admin-action-btn" onClick={() => setRenameModal({ ...renameModal, isOpen: false })}>
                  Cancel
                </button>
                <button type="submit" className="admin-action-btn primary" disabled={renameModal.newName === renameModal.currentName}>
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Video Modal */}
      {uploadModal.isOpen && (
        <div className="admin-modal-overlay fade-in">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Upload Video</h3>
              {!uploadModal.isUploading && (
                <button className="admin-modal-close" type="button" onClick={() => setUploadModal({ ...uploadModal, isOpen: false })}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
            
            <form onSubmit={handleUploadVideo}>
              <div className="admin-modal-body">
                
                <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                  <button 
                    type="button" 
                    className="admin-action-btn" 
                    style={{ flex: 1, justifyContent: 'center', background: uploadModal.mode === 'single' ? 'var(--accent-primary)' : 'var(--bg-elevated)', color: uploadModal.mode === 'single' ? '#fff' : 'var(--text-primary)', borderColor: uploadModal.mode === 'single' ? 'var(--accent-primary)' : 'var(--border-medium)' }}
                    onClick={() => setUploadModal({ ...uploadModal, mode: 'single', error: '' })}
                    disabled={uploadModal.isUploading}
                  >
                    Single File
                  </button>
                  <button 
                    type="button" 
                    className="admin-action-btn" 
                    style={{ flex: 1, justifyContent: 'center', background: uploadModal.mode === 'folder' ? 'var(--accent-primary)' : 'var(--bg-elevated)', color: uploadModal.mode === 'folder' ? '#fff' : 'var(--text-primary)', borderColor: uploadModal.mode === 'folder' ? 'var(--accent-primary)' : 'var(--border-medium)' }}
                    onClick={() => setUploadModal({ ...uploadModal, mode: 'folder', error: '' })}
                    disabled={uploadModal.isUploading}
                  >
                    Folder Upload
                  </button>
                </div>

                {uploadModal.mode === 'single' ? (
                  <>
                    <div style={{ marginBottom: '16px' }}>
                      <label className="admin-form-label">Video Title</label>
                      <input 
                        type="text" 
                        className="admin-form-input" 
                        placeholder="e.g. Episode 1" 
                        value={uploadModal.title}
                        onChange={(e) => setUploadModal({ ...uploadModal, title: e.target.value })}
                        autoFocus
                        disabled={uploadModal.isUploading}
                      />
                    </div>
                    <div style={{ marginBottom: '16px' }}>
                      <label className="admin-form-label">Video File (.mp4)</label>
                      <input 
                        type="file" 
                        accept="video/mp4,video/x-m4v,video/*"
                        className="admin-form-input" 
                        onChange={(e) => setUploadModal({ ...uploadModal, file: e.target.files ? e.target.files[0] : null })}
                        disabled={uploadModal.isUploading}
                        style={{ padding: '8px' }}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ marginBottom: '16px' }}>
                      <label className="admin-form-label">Select Folder (Contains Video Files)</label>
                      <input 
                        type="file" 
                        className="admin-form-input" 
                        // @ts-ignore - webkitdirectory is a non-standard but widely supported attribute
                        webkitdirectory="true" 
                        directory=""
                        multiple
                        onChange={(e) => {
                          if (e.target.files) {
                            // Filter only video files
                            const filesArray = Array.from(e.target.files);
                            const videoFiles = filesArray.filter(f => f.type.startsWith('video/') || f.name.endsWith('.mp4') || f.name.endsWith('.mkv'));
                            setUploadModal({ ...uploadModal, folderFiles: videoFiles });
                          }
                        }}
                        disabled={uploadModal.isUploading}
                        style={{ padding: '8px' }}
                      />
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                        {uploadModal.folderFiles.length > 0 ? `Selected ${uploadModal.folderFiles.length} video files. Titles will be automatically set to the filenames.` : 'Select a folder. Only video files will be processed.'}
                      </p>
                    </div>
                  </>
                )}

                {uploadModal.isUploading && (
                  <div style={{ textAlign: 'center', margin: '20px 0', padding: '16px', background: 'rgba(236, 72, 153, 0.05)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(236, 72, 153, 0.2)' }}>
                    <div style={{ color: 'var(--accent-primary)', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg style={{ animation: 'spin 1s linear infinite', marginRight: '8px' }} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                      {uploadModal.mode === 'single' ? 'Uploading, please wait...' : `Uploading ${uploadModal.uploadProgress?.current} of ${uploadModal.uploadProgress?.total} videos...`}
                    </div>
                    {uploadModal.mode === 'folder' && uploadModal.uploadProgress && (
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Currently uploading: {uploadModal.uploadProgress.currentFilename}
                      </div>
                    )}
                  </div>
                )}
                {uploadModal.error && <div className="admin-form-error">{uploadModal.error}</div>}
              </div>
              
              <div className="admin-modal-footer">
                <button type="button" className="admin-action-btn" onClick={() => setUploadModal({ ...uploadModal, isOpen: false })} disabled={uploadModal.isUploading}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="admin-action-btn primary" 
                  disabled={uploadModal.isUploading || (uploadModal.mode === 'single' ? (!uploadModal.title || !uploadModal.file) : uploadModal.folderFiles.length === 0)}
                >
                  {uploadModal.isUploading ? 'Uploading...' : uploadModal.mode === 'single' ? 'Upload Video' : `Upload ${uploadModal.folderFiles.length} Videos`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboardPage;
