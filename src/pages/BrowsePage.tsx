import React from 'react';
import './Pages.css';

const browseCategories = [
  { label: '24/7', title: '24×7', viewers: '3.2K viewers', gradient: 'linear-gradient(135deg, #dc2626, #f97316)' },
  { label: 'POLITICS', title: 'Politics', viewers: '2.36K viewers', gradient: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' },
  { label: 'PODCAST', title: 'Podcasts', viewers: '904 viewers', gradient: 'linear-gradient(135deg, #7c3aed, #a855f7)' },
  { label: 'MUSIC', title: 'Music', viewers: '705 viewers', gradient: 'linear-gradient(135deg, #059669, #10b981)' },
  { label: 'GAMING', title: 'Gaming', viewers: '217 viewers', gradient: 'linear-gradient(135deg, #d97706, #f59e0b)' },
  { label: 'NEWS', title: 'News', viewers: '7.46K viewers', gradient: 'linear-gradient(135deg, #0891b2, #06b6d4)' },
];

const BrowsePage: React.FC = () => {
  return (
    <div className="browse-page">
      <h1 className="browse-title">Browse Categories</h1>
      <div className="browse-grid">
        {browseCategories.map((cat, i) => (
          <div key={i} className="browse-card" style={{ animationDelay: `${i * 0.08}s` }}>
            <div className="browse-card-bg" style={{ background: cat.gradient }} />
            <div className="browse-card-overlay">
              <div className="browse-card-label">{cat.label}</div>
              <div className="browse-card-title">{cat.title}</div>
              <div className="browse-card-viewers">{cat.viewers}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BrowsePage;
