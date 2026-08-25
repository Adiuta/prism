import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import { io } from 'socket.io-client';
import './AdminPages.css';

interface Folder { _id: string; name: string; description?: string; profileImageUrl?: string; bannerImageUrl?: string; }
interface Collection { _id: string; folderId: string; name: string; description?: string; profileImageUrl?: string; bannerImageUrl?: string; }
interface Season { _id: string; collectionId: string; name: string; }
interface Video { _id: string; collectionId: string; seasonId?: string; title: string; filename: string; duration: string; }

const AdminContentPage: React.FC = () => {
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<{file: File, title: string, subtitle: File | null}[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [promptConfig, setPromptConfig] = useState<{
    isOpen: boolean;
    type: 'folder' | 'collection' | 'season';
    title: string;
    placeholder: string;
    value: string;
  } | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [level, setLevel] = useState<1 | 2 | 3 | 4>(1);
  
  const [folders, setFolders] = useState<Folder[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  
  const [activeFolder, setActiveFolder] = useState<Folder | null>(null);
  const [activeCollection, setActiveCollection] = useState<Collection | null>(null);

  const [activeSeason, setActiveSeason] = useState<Season | null>(null);
  const [editConfig, setEditConfig] = useState<{
    isOpen: boolean;
    type: 'folder' | 'collection' | 'season';
    id: string;
    name: string;
    description?: string;
    bannerFile?: File | null;
    profileFile?: File | null;
    existingBanner?: string;
    existingProfile?: string;
  } | null>(null);

  
  const [loading, setLoading] = useState(true);
  const [newFolderName, setNewFolderName] = useState('');
  const [newCollectionName, setNewCollectionName] = useState('');
  
  const { showConfirmModal, showToast } = useNotification();

  useEffect(() => {
    fetchFolders();
    
    // Connect to secure WebSocket gatekeeper
    const socket = io('http://localhost:3001', {
      withCredentials: true
    });
    
    socket.on('file_deleted', (payload: any) => {
      console.log('Received secure sync event:', payload);
      if (payload.status === 'DELETED') {
        setVideos(prev => prev.filter(v => v._id !== payload.fileId));
        showToast('System auto-synced: video removed from disk', 'info');
      }
    });
    
    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchFolders = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const res = await fetch('/api/admin/folders', {
        headers: token ? { Authorization: `Bearer ${token}` } as HeadersInit : undefined
      });
      if (res.ok) setFolders(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCollections = async (folderId: string) => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const res = await fetch('/api/admin/all-collections', {
        headers: token ? { Authorization: `Bearer ${token}` } as HeadersInit : undefined
      });
      if (res.ok) {
        const all = await res.json();
        setCollections(all.filter((c: Collection) => c.folderId === folderId));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDetails = async (collectionId: string) => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      
      const sRes = await fetch('/api/admin/seasons?collectionId=' + collectionId, { headers });
      if (sRes.ok) {
        const all = await sRes.json();
        setSeasons(all);
      }
      
      const vRes = await fetch('/api/admin/videos?collectionId=' + collectionId, { headers });
      if (vRes.ok) {
        const all = await vRes.json();
        setVideos(all);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFolderClick = (folder: Folder) => {
    setActiveFolder(folder);
    setLevel(2);
    fetchCollections(folder._id);
  };

  const handleCollectionClick = (collection: Collection) => {
    setActiveCollection(collection);
    setLevel(3);
    fetchDetails(collection._id);
  };
  const handleSeasonClick = (season: Season) => {
    setActiveSeason(season);
    setLevel(4);
  };


  const goBack = () => {
    if (level === 4) {
      setLevel(3);
      setActiveSeason(null);
      return;
    }
    if (level === 3) {
      setLevel(2);
      setActiveCollection(null);
      if (activeFolder) fetchCollections(activeFolder._id);
    } else if (level === 2) {
      setLevel(1);
      setActiveFolder(null);
      fetchFolders();
    }
  };

  
  const submitEdit = async () => {
    if (!editConfig) return;
    try {
      const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };
      const formDataHeaders = token ? { Authorization: `Bearer ${token}` } : {};

      let endpoint = '';
      if (editConfig.type === 'folder') endpoint = `/api/admin/folders/${editConfig.id}`;
      if (editConfig.type === 'collection') endpoint = `/api/admin/collections/${editConfig.id}`;
      if (editConfig.type === 'season') endpoint = `/api/admin/seasons/${editConfig.id}`;
      
      const bodyPayload: any = { name: editConfig.name.trim() };
      if (editConfig.type === 'folder' || editConfig.type === 'collection') {
        bodyPayload.description = editConfig.description;
      }

      await fetch(endpoint, {
        method: 'PUT',
        headers,
        body: JSON.stringify(bodyPayload)
      });

      // Upload Images
      if (editConfig.type === 'collection' || editConfig.type === 'folder') {
        const baseEndpoint = editConfig.type === 'collection' ? `/api/admin/collections/${editConfig.id}` : `/api/admin/folders/${editConfig.id}`;
        
        if (editConfig.profileFile) {
          const fd = new FormData();
          fd.append('profile', editConfig.profileFile);
          await fetch(`${baseEndpoint}/profile`, {
            method: 'POST',
            headers: formDataHeaders,
            body: fd
          });
        }
        if (editConfig.bannerFile) {
          const fd = new FormData();
          fd.append('banner', editConfig.bannerFile);
          await fetch(`${baseEndpoint}/banner`, {
            method: 'POST',
            headers: formDataHeaders,
            body: fd
          });
        }
      }

      showToast('Updates saved successfully!', 'success');
      
      // Refresh Data
      if (editConfig.type === 'folder') fetchFolders();
      if (editConfig.type === 'collection' && activeFolder) fetchCollections(activeFolder._id);
      if (editConfig.type === 'season' && activeCollection) fetchDetails(activeCollection._id);
      
      setEditConfig(null);
    } catch (err) {
      console.error(err);
      showToast('Failed to save updates', 'error');
    }
  };

  const renderEditModal = () => {
    if (!editConfig || !editConfig.isOpen) return null;
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="admin-modal-custom" style={{ maxWidth: '500px' }}>
          <div className="admin-modal-header-custom">
            <h3>Edit {editConfig.type.charAt(0).toUpperCase() + editConfig.type.slice(1)}: {editConfig.name}</h3>
            <button className="admin-icon-btn" onClick={() => setEditConfig(null)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div className="admin-modal-body-custom" style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxHeight: '70vh', overflowY: 'auto' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: '#ccc', fontSize: '12px' }}>Name</label>
              <input 
                type="text" 
                className="admin-form-input" 
                value={editConfig.name}
                onChange={e => setEditConfig({...editConfig, name: e.target.value})}
                style={{ width: '100%', boxSizing: 'border-box' }}
              />
            </div>
            
            {(editConfig.type === 'collection' || editConfig.type === 'folder') && (
              <>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: '#ccc', fontSize: '12px' }}>Banner Image (Click to upload)</label>
                  <div style={{ position: 'relative', cursor: 'pointer' }}>
                    <img 
                      src={editConfig.bannerFile ? URL.createObjectURL(editConfig.bannerFile) : (editConfig.existingBanner || 'https://via.placeholder.com/600x200?text=Upload+Banner')} 
                      style={{ width: '100%', height: '140px', borderRadius: '8px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)' }}
                    />
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', opacity: 0, transition: 'opacity 0.2s', borderRadius: '8px' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0'}>
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                    </div>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={e => setEditConfig({...editConfig, bannerFile: e.target.files?.[0] || null})}
                      style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                      title="Upload Banner Image"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: '#ccc', fontSize: '12px' }}>Profile Photo (Click to upload)</label>
                  <div className={`default-profile ${!editConfig.profileFile && !editConfig.existingProfile ? '' : ''}`} style={{ position: 'relative', width: '70px', height: '70px', cursor: 'pointer', borderRadius: '50%', overflow: 'hidden', border: '2px solid rgba(255,255,255,0.1)' }}>
                    {editConfig.profileFile ? (
                      <img src={URL.createObjectURL(editConfig.profileFile)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : editConfig.existingProfile ? (
                      <img src={editConfig.existingProfile} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2196f3', color: '#fff', fontSize: '28px', fontWeight: 600 }}>
                        {editConfig.name ? editConfig.name.charAt(0).toUpperCase() : '?'}
                      </div>
                    )}
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', opacity: 0, transition: 'opacity 0.2s' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0'}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                    </div>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={e => setEditConfig({...editConfig, profileFile: e.target.files?.[0] || null})}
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
                    value={editConfig.description || ''}
                    onChange={e => setEditConfig({...editConfig, description: e.target.value})}
                    style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical' }}
                    placeholder="Provide a description..."
                  />
                </div>
              </>
            )}
          </div>
          <div className="admin-modal-footer-custom">
            <button className="btn-cancel" onClick={() => setEditConfig(null)}>Cancel</button>
            <button className="btn-save" onClick={submitEdit}>Save Changes</button>
          </div>
        </div>
      </div>
    );
  };


  const submitPrompt = async () => {
    if (!promptConfig || !promptConfig.value.trim()) return;
    
    const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };

    try {
      if (promptConfig.type === 'folder') {
        const res = await fetch('/api/admin/folders', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: promptConfig.value.trim() })
        });
        if (res.ok) { fetchFolders(); showToast('Folder created successfully!', 'success'); } else { const err = await res.json(); showToast(err.error || 'Failed to create folder', 'error'); }
      } else if (promptConfig.type === 'collection') {
        if (!activeFolder) return;
        const res = await fetch('/api/admin/collections', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: promptConfig.value.trim(), folderId: activeFolder._id })
        });
        if (res.ok) { fetchCollections(activeFolder._id); showToast('Channel created successfully!', 'success'); } else { const err = await res.json(); showToast(err.error || 'Failed to create channel', 'error'); }
      } else if (promptConfig.type === 'season') {
        if (!activeCollection) return;
        const res = await fetch('/api/admin/seasons', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: promptConfig.value.trim(), collectionId: activeCollection._id })
        });
        if (res.ok) { fetchDetails(activeCollection._id); showToast('Playlist created successfully!', 'success'); } else { const err = await res.json(); showToast(err.error || 'Failed to create playlist', 'error'); }
      }
      setPromptConfig(null);
    } catch (err) {
      console.error(err);
      showToast('An error occurred.', 'error');
    }
  };

  const renderPromptModal = () => {
    if (!promptConfig || !promptConfig.isOpen) return null;
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="admin-modal-custom" style={{ maxWidth: '400px' }}>
          <div className="admin-modal-header-custom">
            <h3>{promptConfig.title}</h3>
            <button className="admin-icon-btn" onClick={() => setPromptConfig(null)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
          </div>
          <div className="admin-modal-body-custom">
            <input 
              type="text" 
              className="admin-form-input" 
              placeholder={promptConfig.placeholder} 
              value={promptConfig.value}
              onChange={e => setPromptConfig({...promptConfig, value: e.target.value})}
              style={{ width: '100%', boxSizing: 'border-box' }}
              autoFocus
              onKeyDown={e => e.key === 'Enter' && submitPrompt()}
            />
          </div>
          <div className="admin-modal-footer-custom">
            <button className="btn-cancel" onClick={() => setPromptConfig(null)}>Cancel</button>
            <button className="btn-save" onClick={submitPrompt}>Create</button>
          </div>
        </div>
      </div>
    );
  };



  
  const deleteFolder = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirmModal('Delete Folder', 'Are you sure you want to delete this folder?', async () => {
      try {
        const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
        const res = await fetch(`/api/admin/folders/${id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } as HeadersInit : undefined
        });
        if (res.ok) {
          fetchFolders();
          showToast('Folder deleted successfully!', 'success');
        }
      } catch (err) {
        console.error(err);
      }
    }, true);
  };
  
  const deleteCollection = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirmModal('Delete Channel', 'Are you sure you want to delete this channel?', async () => {
      try {
        const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
        const res = await fetch(`/api/admin/collections/${id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } as HeadersInit : undefined
        });
        if (res.ok && activeFolder) {
          fetchCollections(activeFolder._id);
          showToast('Channel deleted successfully!', 'success');
        }
      } catch (err) {
        console.error(err);
      }
    }, true);
  };

  const deleteSeason = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirmModal('Delete Playlist', 'Are you sure you want to delete this playlist?', async () => {
      try {
        const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
        const res = await fetch(`/api/admin/seasons/${id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } as HeadersInit : undefined
        });
        if (res.ok && activeCollection) {
          fetchDetails(activeCollection._id);
          showToast('Playlist deleted successfully!', 'success');
        }
      } catch (err) {
        console.error(err);
      }
    }, true);
  };

  const deleteVideo = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirmModal('Delete Video', 'Are you sure you want to delete this video?', async () => {
      try {
        const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
        const res = await fetch(`/api/content/videos/${id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } as HeadersInit : undefined
        });
        if (res.ok && activeCollection) {
          fetchDetails(activeCollection._id);
          showToast('Video deleted successfully!', 'success');
        }
      } catch (err) {
        console.error(err);
      }
    }, true);
  };

  const handleUploadVideo = () => {
    if (!activeCollection) return;
    fileInputRef.current?.click();
  };

  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!activeCollection) return;
    
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('video/'));
    if (files.length > 0) {
      setUploadFiles(prev => [...prev, ...files.map(f => ({
        file: f,
        title: f.name.replace(/\.[^/.]+$/, ""),
        subtitle: null
      }))]);
      setShowUploadModal(true);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setUploadFiles(prev => [...prev, ...files.map(f => ({
        file: f,
        title: f.name.replace(/\.[^/.]+$/, ""),
        subtitle: null
      }))]);
      setShowUploadModal(true);
    }
  };

  const removeUploadFile = (index: number) => {
    setUploadFiles(prev => prev.filter((_, i) => i !== index));
    if (uploadFiles.length <= 1) setShowUploadModal(false);
  };

  const updateUploadTitle = (index: number, title: string) => {
    setUploadFiles(prev => {
      const copy = [...prev];
      copy[index].title = title;
      return copy;
    });
  };

  const handleSubtitleSelect = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploadFiles(prev => {
      const copy = [...prev];
      copy[index].subtitle = file;
      return copy;
    });
  };

  
  const startUpload = () => {
    if (!activeCollection) return;
    
    uploadFiles.forEach(item => {
      window.dispatchEvent(new CustomEvent('START_BACKGROUND_UPLOAD', {
        detail: { 
          mode: 'single',
          file: item.file, 
          title: item.title,
          subtitleFile: item.subtitle,
          collectionId: activeCollection._id, 
          seasonId: level === 4 ? activeSeason?._id : null
        }
      }));
    });
    
    setShowUploadModal(false);
    setUploadFiles([]);
    showToast(`Started uploading ${uploadFiles.length} file(s)`, 'success');
  };


  const renderUploadModal = () => {
    if (!showUploadModal) return null;
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="admin-modal-custom" style={{ maxWidth: '600px' }}>
          <div className="admin-modal-header-custom">
            <h3>Upload Videos</h3>
            <button className="admin-icon-btn" onClick={() => setShowUploadModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
          </div>
          <div className="admin-modal-body-custom" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
            <div className="upload-dropzone" onClick={() => fileInputRef.current?.click()}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#00e676" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
              <h4 style={{ margin: '0', color: '#fff' }}>Click or Drag & Drop more videos</h4>
              <p style={{ margin: '0', color: '#888', fontSize: '12px' }}>Supports MP4, WebM, MKV</p>
            </div>
            {/* input moved */}
            
            <div style={{ marginTop: '24px' }}>
              {uploadFiles.map((item, index) => (
                <div key={index} className="upload-list-item">
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: '8px' }}>
                    <input type="text" value={item.title} onChange={e => updateUploadTitle(index, e.target.value)} placeholder="Video Title" />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '11px', color: '#888', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                        {item.file.name} ({(item.file.size / 1024 / 1024).toFixed(1)} MB)
                      </span>
                      
                      <label className={`subtitle-btn ${item.subtitle ? 'active' : ''}`}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                        {item.subtitle ? item.subtitle.name : '+ Subtitle'}
                        <input type="file" accept=".vtt,.srt" style={{ display: 'none' }} onChange={(e) => handleSubtitleSelect(index, e)} />
                      </label>
                    </div>
                  </div>
                  <button className="remove-file-btn" onClick={() => removeUploadFile(index)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="admin-modal-footer-custom">
            <button className="btn-cancel" onClick={() => { setShowUploadModal(false); setUploadFiles([]); }}>Cancel</button>
            <button className="btn-save" onClick={startUpload}>Start Upload ({uploadFiles.length})</button>
          </div>
        </div>
      </div>
    );
  };

  const renderLevel1 = () => (
    <div className="admin-card fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
        <button className="admin-btn-pill primary" onClick={() => setPromptConfig({ isOpen: true, type: 'folder', title: 'Create New Folder', placeholder: 'Folder Name', value: '' })}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          Create Folder
        </button>
      </div>

      {loading ? (
        <div className="admin-loading">Loading folders...</div>
      ) : (
        <>
          <div className="channel-grid">
            {folders.map(f => (
              <div key={f._id} className="channel-card" onClick={() => handleFolderClick(f)} style={{ position: 'relative' }}>
                <div className="admin-card-actions" style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 10 }}>
                  <button className="admin-btn-icon" onClick={(e) => { e.stopPropagation(); setEditConfig({ isOpen: true, type: 'folder', id: f._id, name: f.name, description: f.description, existingProfile: f.profileImageUrl, existingBanner: f.bannerImageUrl }); }} title="Edit Folder" style={{ background: 'rgba(0,0,0,0.6)', padding: '6px', borderRadius: '8px', marginRight: '8px', backdropFilter: 'blur(4px)' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                  </button>
                  <button className="admin-btn-icon danger" onClick={(e) => deleteFolder(f._id, e)} title="Delete Folder" style={{ background: 'rgba(255, 68, 68, 0.8)', padding: '6px', borderRadius: '8px', backdropFilter: 'blur(4px)' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  </button>
                </div>

                <div 
                  className={`channel-card-banner ${!f.bannerImageUrl ? 'default-bg' : ''}`}
                  style={f.bannerImageUrl ? { backgroundImage: `url(${f.bannerImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
                />
                <div className="channel-card-content" style={{ textAlign: 'center', paddingTop: '24px', paddingBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80px', boxSizing: 'border-box' }}>
                  <h3 style={{ margin: 0, fontSize: '18px' }}>{f.name}</h3>
                </div>
              </div>
            ))}
          </div>
          {folders.length === 0 && (
            <div className="admin-empty-dashed" style={{marginTop: '20px'}}>No folders found. Create one above.</div>
          )}
        </>
      )}
    </div>
  );

  const renderLevel2 = () => (
    <div className="admin-card fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <button className="admin-back-btn" onClick={goBack}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        </button>
        <h2 style={{ margin: 0, color: '#fff' }}>Folder: {activeFolder?.name}</h2>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
        <button className="admin-btn-pill primary" onClick={() => setPromptConfig({ isOpen: true, type: 'collection', title: 'Create New Channel', placeholder: 'Channel Name', value: '' })}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          Create Channel
        </button>
      </div>

      {loading ? (
        <div className="admin-loading">Loading channels...</div>
      ) : (
        <>
        <div className="channel-grid">
          {collections.map(c => (
            <div key={c._id} className="channel-card" onClick={() => handleCollectionClick(c)} style={{ position: 'relative' }}>
              <div className="admin-card-actions" style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 10 }}>
                <button className="admin-btn-icon" onClick={(e) => { e.stopPropagation(); setEditConfig({ isOpen: true, type: 'collection', id: c._id, name: c.name, description: c.description, existingProfile: c.profileImageUrl, existingBanner: c.bannerImageUrl }); }} title="Edit Channel" style={{ background: 'rgba(0,0,0,0.6)', padding: '6px', borderRadius: '8px', marginRight: '8px', backdropFilter: 'blur(4px)' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button className="admin-btn-icon danger" onClick={(e) => deleteCollection(c._id, e)} title="Delete Channel" style={{ background: 'rgba(255, 68, 68, 0.8)', padding: '6px', borderRadius: '8px', backdropFilter: 'blur(4px)' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
              </div>

              <div 
                className={`channel-card-banner ${!c.bannerImageUrl ? 'default-bg' : ''}`}
                style={c.bannerImageUrl ? { backgroundImage: `url(${c.bannerImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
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
                </div>
                <p className="channel-description">
                  {c.description ? c.description : 'Click to open channel contents'}
                </p>
              </div>
            </div>
          ))}
        </div>
        {collections.length === 0 && (
          <div className="admin-empty-dashed" style={{marginTop: '20px'}}>No channels found in this folder.</div>
        )}
        </>
      )}
    </div>
  );

  const renderLevel3 = () => (
    <div 
      className={`admin-drilldown fade-in ${isDragging ? 'drag-active' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        border: isDragging ? '2px dashed #00e676' : '2px dashed transparent',
        background: isDragging ? 'rgba(0, 230, 118, 0.05)' : 'transparent',
        borderRadius: '16px',
        padding: isDragging ? '20px' : '0',
        transition: 'all 0.2s',
        minHeight: '60vh'
      }}
    >
      {isDragging && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10, background: 'rgba(0,0,0,0.5)', borderRadius: '16px', pointerEvents: 'none' }}>
          <div style={{ textAlign: 'center' }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#00e676" strokeWidth="1.5" style={{ marginBottom: '16px' }}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
            <h2 style={{ color: '#00e676', margin: 0 }}>Drop Videos Here</h2>
          </div>
        </div>
      )}
      <div className="admin-drilldown-header">
        <button className="admin-back-btn" onClick={goBack}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        </button>
        <div className="admin-drilldown-title">
          <span className="folder-name">{activeFolder?.name}</span>
          <div className="collection-name">
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#b388ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect></svg>
             <h2>{activeCollection?.name}</h2>
          </div>
        </div>
      </div>

      <div className="admin-section-header">
        <h3>Playlists (Optional)</h3>
        <button className="admin-btn-pill primary" onClick={() => setPromptConfig({ isOpen: true, type: 'season', title: 'Create New Playlist', placeholder: 'Playlist Name (e.g. My Playlist)', value: '' })}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          New Playlist
        </button>
      </div>

      {seasons.length === 0 ? (
        <div className="admin-empty-dashed">
          No playlists created. Standalone videos will appear below.
        </div>
      ) : (
        <div className="channel-grid">
          {seasons.map(s => (
            <div key={s._id} className="channel-card" onClick={() => handleSeasonClick(s)}>
              <div className="admin-card-actions" style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 10 }}>
                <button className="admin-btn-icon" onClick={(e) => { e.stopPropagation(); setEditConfig({ isOpen: true, type: 'season', id: s._id, name: s.name }); }} title="Edit Playlist" style={{ background: 'rgba(0,0,0,0.6)', padding: '6px', borderRadius: '8px', marginRight: '8px', backdropFilter: 'blur(4px)' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button className="admin-btn-icon danger" onClick={(e) => deleteSeason(s._id, e)} title="Delete Playlist" style={{ background: 'rgba(255, 68, 68, 0.8)', padding: '6px', borderRadius: '8px', backdropFilter: 'blur(4px)' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
              </div>

              <div className="channel-card-banner default-bg">
                <div className="channel-card-profile default-profile">
                  <>{s.name ? s.name.charAt(0).toUpperCase() : '?'}</>
                </div>
              </div>
              <div className="channel-card-content">
                <div className="channel-header-row">
                  <h3>{s.name}</h3>
                </div>
                <p className="channel-description">
                  Playlist &bull; Click to open
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="admin-section-header" style={{ marginTop: '40px' }}>
        <h3>Standalone Videos</h3>
        <button className="admin-btn-pill primary" onClick={handleUploadVideo}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
          Upload Video
        </button>
      </div>

      <div className="admin-video-grid">
        {videos.filter(v => !v.seasonId).map(v => (
          <div className="admin-video-card" key={v._id}>
             <div className="admin-video-thumb">
                <div className="play-icon">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8" fill="currentColor"></polygon></svg>
                </div>
             </div>
             <div className="admin-video-info">
               <div className="admin-video-title-row">
                 <span className="admin-video-title">{v.title}</span>
                 <div className="admin-video-actions">
                   <button className="icon-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button>
                   <button className="icon-btn" onClick={(e) => deleteVideo(v._id, e)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
                 </div>
               </div>
               <div className="admin-video-meta">
                 {v.duration || '0:00'} &bull; {v.filename}
               </div>
             </div>
          </div>
        ))}
        {videos.length === 0 && !loading && (
          <div style={{ color: '#888', gridColumn: '1 / -1', padding: '20px 0' }}>No standalone videos uploaded yet.</div>
        )}
      </div>
    </div>
  );

  
  const renderLevel4 = () => (
    <div className="admin-drilldown fade-in">
      <div className="admin-drilldown-header">
        <button className="admin-back-btn" onClick={goBack}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        </button>
        <div className="admin-drilldown-title">
          <span className="folder-name">{activeCollection?.name}</span>
          <div className="collection-name">
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#00e676" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="14 2 18 6 7 17 3 17 3 13 14 2"></polygon><line x1="3" y1="22" x2="21" y2="22"></line></svg>
             <h2>Playlist: {activeSeason?.name}</h2>
          </div>
        </div>
      </div>

      <div className="admin-section-header" style={{ marginTop: '40px' }}>
        <h3>Videos in {activeSeason?.name}</h3>
        <button className="admin-btn-pill primary" onClick={() => fileInputRef.current?.click()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
          Upload Video
        </button>
      </div>

      <div className="admin-video-grid">
        {videos.filter(v => v.seasonId === activeSeason?._id).map(v => (
          <div className="admin-video-card" key={v._id}>
             <div className="admin-video-thumb">
                <div className="play-icon">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8" fill="currentColor"></polygon></svg>
                </div>
             </div>
             <div className="admin-video-info">
               <div className="admin-video-title-row">
                 <span className="admin-video-title">{v.title}</span>
                 <div className="admin-video-actions">
                   <button className="icon-btn" onClick={(e) => deleteVideo(v._id, e)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
                 </div>
               </div>
               <div className="admin-video-meta">
                 {v.duration || '0:00'} &bull; {v.filename}
               </div>
             </div>
          </div>
        ))}
        {videos.filter(v => v.seasonId === activeSeason?._id).length === 0 && !loading && (
          <div style={{ color: '#888', gridColumn: '1 / -1', padding: '20px 0' }}>No videos in this playlist yet.</div>
        )}
      </div>
    </div>
  );


  return (
    <>
      <div className="admin-dashboard fade-in">
        <div className="admin-header">
          <h1 className="admin-title" style={{ display: 'flex', alignItems: 'center' }}>
            Admin Dashboard 
            <span className="quarantine-badge">QUARANTINED ZONE</span>
          </h1>
          {level === 1 && <p className="admin-subtitle" style={{ marginTop: '24px' }}>Manage Content</p>}
        </div>

        {level === 1 && renderLevel1()}
        {level === 2 && renderLevel2()}
        {level === 3 && renderLevel3()}
        {level === 4 && renderLevel4()}
      </div>
      
      {renderUploadModal()}
      {renderPromptModal()}
      {renderEditModal()}
      <input type="file" ref={fileInputRef} onChange={handleFileSelect} multiple accept="video/*" style={{ display: 'none' }} />
    </>
  );
};

export default AdminContentPage;
