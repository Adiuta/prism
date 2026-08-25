import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import './MainLayout.css';

interface MainLayoutProps {
  user: { username: string; email: string; role?: string; [key: string]: any };
  onLogout: () => void;
}

const MainLayout: React.FC<MainLayoutProps> = ({ user, onLogout }) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleResize = () => {
      const isPlayer = location.pathname.startsWith('/watch/');
      if (isPlayer || window.innerWidth < 1024) {
        setIsSidebarCollapsed(true);
      } else {
        setIsSidebarCollapsed(false);
      }
    };
    
    // Call once on mount/route change
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [location.pathname]);

  return (
    <div className={`main-layout ${isSidebarCollapsed ? 'layout-collapsed' : ''}`}>
      <TopBar user={user} onLogout={onLogout} onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)} />
      <Sidebar user={user} collapsed={isSidebarCollapsed} />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;