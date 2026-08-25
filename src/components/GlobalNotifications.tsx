import React from 'react';
import { useNotification } from '../contexts/NotificationContext';
import './GlobalNotifications.css';

const GlobalNotifications: React.FC = () => {
  const { modalConfig, hideModal, toasts, removeToast } = useNotification();

  const handleConfirm = () => {
    modalConfig.onConfirm();
    hideModal();
  };

  return (
    <>
      {/* GLOBAL MODAL */}
      {modalConfig.isOpen && (
        <div className="global-modal-overlay fade-in">
          <div className="global-modal">
            <div className="global-modal-header">
              <h3>{modalConfig.title}</h3>
              <button className="global-modal-close" onClick={hideModal}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="global-modal-body">
              <p>{modalConfig.message}</p>
            </div>
            <div className="global-modal-footer">
              <button className="global-btn-cancel" onClick={hideModal}>Cancel</button>
              <button 
                className={`global-btn-confirm ${modalConfig.isDestructive ? 'destructive' : 'primary'}`} 
                onClick={handleConfirm}
              >
                {modalConfig.isDestructive ? 'Delete' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL TOASTS */}
      <div className="global-toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`global-toast ${toast.type} slide-up`}>
            {toast.type === 'success' && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            )}
            {toast.type === 'error' && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
            )}
            <span>{toast.message}</span>
            <button className="global-toast-close" onClick={() => removeToast(toast.id)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </div>
        ))}
      </div>
    </>
  );
};

export default GlobalNotifications;
