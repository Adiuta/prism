import { useNotification } from '../contexts/NotificationContext';
import React, { useState, useEffect } from 'react';

export interface UploadEventPayload {
  mode: 'single' | 'folder';
  title?: string;
  file?: File;
  folderFiles?: File[];
  subtitleFile?: File | null;
  collectionId: string;
  seasonId?: string | null;
}

const GlobalUploadManager: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [progress, setProgress] = useState({
    current: 0,
    total: 0,
    currentFilename: '',
  });
  const [errors, setErrors] = useState<string[]>([]);
  const { showConfirmModal } = useNotification();
  const [successCount, setSuccessCount] = useState(0);
  // @ts-ignore
  const [toast, setToast] = useState<{show: boolean, message: string, type: 'success' | 'error'}>({show: false, message: '', type: 'success'});

  const queueRef = React.useRef<{ file: File, title: string, subtitle: File | null, collectionId: string, seasonId?: string | null }[]>([]);
  const isProcessingRef = React.useRef(false);

  // Protect against F5/refresh/tab close while uploads are in progress
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (queueRef.current.length > 0 || isProcessingRef.current) {
        e.preventDefault();
        e.returnValue = 'Uploads are still in progress. Are you sure you want to leave?';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  useEffect(() => {
    const handleUploadEvent = (e: any) => {
      const payload = e.detail as UploadEventPayload;
      
      const newItems: any[] = [];
      if (payload.mode === 'single' && payload.file) {
        newItems.push({
          file: payload.file,
          title: payload.title || payload.file.name.replace(/\.[^/.]+$/, ""),
          subtitle: payload.subtitleFile || null,
          collectionId: payload.collectionId,
          seasonId: payload.seasonId
        });
      } else if (payload.mode === 'folder' && payload.folderFiles) {
        payload.folderFiles.forEach(f => {
          newItems.push({
            file: f,
            title: f.name.replace(/\.[^/.]+$/, ""),
            subtitle: null,
            collectionId: payload.collectionId,
            seasonId: payload.seasonId
          });
        });
      }

      if (newItems.length > 0) {
        queueRef.current = [...queueRef.current, ...newItems];
        
        setProgress(prev => ({
          ...prev,
          total: prev.total + newItems.length
        }));
        
        if (!isActive) {
          setIsActive(true);
          setIsMinimized(false);
          setErrors([]);
          setSuccessCount(0);
          setProgress({ current: 0, total: newItems.length, currentFilename: '' });
        }
        
        if (!isProcessingRef.current) {
          processQueue();
        }
      }
    };

    window.addEventListener('START_BACKGROUND_UPLOAD', handleUploadEvent);
    return () => window.removeEventListener('START_BACKGROUND_UPLOAD', handleUploadEvent);
  }, [isActive]);

  const processQueue = async () => {
    isProcessingRef.current = true;

    while (queueRef.current.length > 0) {
      const item = queueRef.current[0];
      setProgress(prev => ({ ...prev, currentFilename: item.file.name }));

      try {
        const formData = new FormData();
        formData.append('title', item.title);
        formData.append('collectionId', item.collectionId);
        if (item.seasonId) formData.append('seasonId', item.seasonId);
        formData.append('file', item.file);
        if (item.subtitle) formData.append('subtitle', item.subtitle);

        const token = localStorage.getItem('prism_token') || sessionStorage.getItem('prism_token');
        const res = await fetch('/api/admin/videos', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });

        const contentType = res.headers.get('content-type');
        let data: any = {};
        if (contentType && contentType.includes('application/json')) {
          data = await res.json();
        } else {
          if (!res.ok) throw new Error(`Server returned an invalid response (Status ${res.status})`);
        }
        
        if (!res.ok) throw new Error(data.error || `Failed to upload ${item.file.name}`);
        
        setSuccessCount(prev => prev + 1);
        
        window.dispatchEvent(new CustomEvent('BACKGROUND_UPLOAD_SUCCESS', { detail: data }));
      } catch (err: any) {
        setErrors(prev => [...prev, err.message]);
      }

      queueRef.current.shift();
      setProgress(prev => ({ ...prev, current: prev.current + 1 }));
    }

    isProcessingRef.current = false;
    
    setTimeout(() => {
      if (queueRef.current.length === 0) {
        setErrors(prev => {
          if (prev.length === 0) {
             setIsActive(false);
             setToast({ show: true, message: `${successCount} videos successfully uploaded!`, type: 'success' });
             setTimeout(() => setToast(prev => ({...prev, show: false})), 3000);
          }
          return prev;
        });
      }
    }, 5000);
  };

  const handleCancel = () => {
    showConfirmModal('Cancel Uploads', 'Cancel all remaining uploads?', () => {
      queueRef.current = [];
      setIsActive(false);
      isProcessingRef.current = false;
    }, true);
  };

  if (!isActive) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      width: isMinimized ? '300px' : '360px',
      backgroundColor: 'var(--bg-elevated)',
      border: '1px solid var(--border-medium)',
      borderRadius: 'var(--radius-lg)',
      boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      transition: 'all 0.3s ease'
    }}>
      <div style={{
        padding: '12px 16px',
        backgroundColor: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-medium)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer'
      }} onClick={() => setIsMinimized(!isMinimized)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {progress.current < progress.total ? (
            <svg style={{ animation: 'spin 2s linear infinite' }} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          )}
          <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>
            {progress.current < progress.total ? `Uploading ${progress.current} of ${progress.total}` : 'Uploads Complete'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            {isMinimized ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {!isMinimized && (
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {progress.current < progress.total ? (
            <>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Currently uploading: <strong style={{ color: 'var(--text-primary)'}}>{progress.currentFilename}</strong>
              </div>
              <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--bg-secondary)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ 
                  height: '100%', 
                  backgroundColor: 'var(--accent-primary)', 
                  width: `${(progress.current / progress.total) * 100}%`,
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </>
          ) : (
             <div style={{ fontSize: '13px', color: 'var(--accent-green)' }}>
               {successCount} videos successfully uploaded.
             </div>
          )}

          {errors.length > 0 && (
            <div style={{ 
              marginTop: '8px', 
              padding: '8px', 
              backgroundColor: 'rgba(239, 68, 68, 0.1)', 
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 'var(--radius-md)',
              fontSize: '12px',
              color: 'var(--accent-red)',
              maxHeight: '100px',
              overflowY: 'auto'
            }}>
              <strong>Errors ({errors.length}):</strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: '16px' }}>
                {errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
             {progress.current < progress.total ? (
               <button 
                 onClick={handleCancel}
                 style={{ padding: '4px 12px', fontSize: '12px', backgroundColor: 'transparent', border: '1px solid var(--border-medium)', color: 'var(--text-secondary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
               >
                 Cancel Remaining
               </button>
             ) : (
               <button 
                 onClick={() => setIsActive(false)}
                 style={{ padding: '4px 12px', fontSize: '12px', backgroundColor: 'var(--bg-secondary)', border: 'none', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
               >
                 Close
               </button>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalUploadManager;
