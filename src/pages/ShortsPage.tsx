import React from 'react';
import './Pages.css';

const ShortsPage: React.FC = () => {
  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      <div className="shorts-container">
        <div className="short-card">
          <div className="thumbnail-placeholder" style={{ width: '100%', height: '100%' }} />
          <div className="short-card-overlay">
            <div className="short-card-channel">
              Simply Bitcoin <span style={{ color: 'var(--accent-green)' }}>✓</span>
            </div>
            <div className="short-card-title">Can Bitcoin HIT $1Million?!</div>
          </div>
          <div className="short-card-actions">
            <div className="short-action-btn">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M1 22h3V9H1z"/></svg>
              8
            </div>
            <div className="short-action-btn">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 15V19a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"/><path d="M23 2h-3v13h3z"/></svg>
              1
            </div>
            <div className="short-action-btn">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
            <div className="short-action-btn">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShortsPage;
