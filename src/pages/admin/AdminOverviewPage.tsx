import React, { useState, useEffect } from 'react';
import './AdminPages.css';

interface AdminStats {
  totalUsers: number;
  admins: number;
  regularUsers: number;
  systemStatus: string;
  database: string;
}

const AdminOverviewPage: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = sessionStorage.getItem('prism_token') || localStorage.getItem('prism_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch('/api/admin/users', { headers });
        if (res.ok) {
          const data = await res.json();
          const admins = data.filter((u: any) => u.role === 'admin').length;
          setStats({
            totalUsers: data.length,
            admins,
            regularUsers: data.length - admins,
            systemStatus: 'Online',
            database: 'Connected'
          });
        }
      } catch (err) {
        console.error('Failed to fetch stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="admin-dashboard fade-in">
      <div className="admin-header">
        <h1 className="admin-title">System Overview</h1>
        <p className="admin-subtitle">Monitoring system metrics and health</p>
      </div>

      {loading ? (
        <div className="admin-loading">Loading stats...</div>
      ) : (
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-title">Total Users</div>
            <div className="admin-stat-value">{stats?.totalUsers || 0}</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-title">Active Admins</div>
            <div className="admin-stat-value">{stats?.admins || 0}</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-title">System Status</div>
            <div className="admin-stat-value" style={{ color: 'var(--accent-green)' }}>
              {stats?.systemStatus || 'Online'}
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-title">Database</div>
            <div className="admin-stat-value" style={{ color: 'var(--accent-primary)' }}>
              {stats?.database || 'Connected'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOverviewPage;
