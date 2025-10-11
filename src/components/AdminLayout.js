import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { FaUsers, FaGift, FaChartBar, FaCog, FaSignOutAlt, FaBars } from 'react-icons/fa';
import useAdmin from '../hooks/useAdmin';
import supabase from '../supabaseClient';
import './AdminLayout.css';

const styles = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    background: '#FFFFFF'
  },
  sidebar: {
    width: '220px',
    background: '#fff',
    boxShadow: '2px 0 8px rgba(60,72,88,0.08)',
    padding: '32px 0 0 0',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  sidebarTitle: {
    fontWeight: 'bold',
    fontSize: '20px',
    color: '#222',
    marginBottom: '32px',
    paddingLeft: '32px'
  },
  menu: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  menuItem: isActive => ({
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 32px',
    fontSize: '16px',
    color: isActive ? '#E06C31' : '#374151',
    background: isActive ? '#FFF2E6' : 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: isActive ? 'bold' : 'normal',
    transition: 'background-color 0.2s',
  }),
  main: {
    flex: 1,
    padding: '32px 40px'
  },
  topbar: {
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: '18px',
    marginBottom: '18px'
  },
  userBox: {
    background: '#fff',
    borderRadius: '12px',
    padding: '8px 12px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    boxShadow: '0 2px 8px rgba(60,72,88,0.08)'
  },
  userName: {
    fontWeight: 'bold',
    fontSize: '14px'
  },
  mobileMenuButton: {
    display: 'none',
    position: 'fixed',
    top: '12px',
    left: '12px',
    zIndex: 1001,
    background: '#E06C31',
    color: '#fff',
    border: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '16px'
  }
};

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, loading } = useAdmin(); // ใช้ hook ที่ดึงข้อมูลจาก database
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // เปลี่ยนการตรวจสอบสิทธิ์ให้ใช้ hook แทน
  if (!loading && !isAdmin) {
    console.log('No active admin session found. Redirecting to login.');
    navigate('/Admin');
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/Admin');
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  const menu = [
    { label: 'แดชบอร์ด', icon: <FaChartBar />, path: '/HomeAdmin' },
    { label: 'จัดการผู้ใช้', icon: <FaUsers />, path: '/admin/users' },
    { label: 'จัดการรางวัล', icon: <FaGift />, path: '/admin/rewards' },
    { label: 'ดูรายงาน', icon: <FaChartBar />, path: '/admin/report' },
    { label: 'ตั้งค่า', icon: <FaCog />, path: '/admin/settings' }
  ];

  const activePath = location.pathname;

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}>กำลังโหลด...</div>;
  }

  return (
    <div style={styles.layout} className="admin-layout">
      {/* Mobile Menu Button */}
      <button 
        style={styles.mobileMenuButton}
        className="admin-mobile-menu-button"
        onClick={toggleSidebar}
      >
        <FaBars />
      </button>

      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div 
          className="admin-sidebar-overlay show"
          onClick={closeSidebar}
        />
      )}

      <aside style={styles.sidebar} className={`admin-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div style={styles.sidebarTitle} className="admin-sidebar-title">HandsUp Admin</div>
        <nav style={styles.menu}>
          {menu.map(item => (
            <div
              key={item.label}
              style={styles.menuItem(activePath === item.path)}
              className="admin-menu-item"
              onClick={() => {
                navigate(item.path);
                closeSidebar();
              }}
            >
              {item.icon}
              {item.label}
            </div>
          ))}
          <div
            style={styles.menuItem(false)}
            className="admin-menu-item"
            onClick={handleSignOut}
          >
            <FaSignOutAlt />
            ออกจากระบบ
          </div>
        </nav>
      </aside>
      <main style={styles.main} className="admin-main">
        <div style={styles.topbar} className="admin-topbar">
          <div style={styles.userBox} className="admin-user-box">
            <FaUsers />
            <div style={styles.userName}>Admin</div>
          </div>
          <button
            style={{ ...styles.menuItem(false), ...styles.userBox, padding: '8px 12px', cursor: 'pointer', border: 'none' }}
            className="admin-mobile-logout"
            onClick={handleSignOut}
          >
            <FaSignOutAlt />
            ออกจากระบบ
          </button>
        </div>
        <Outlet />
      </main>
    </div>
  );
}