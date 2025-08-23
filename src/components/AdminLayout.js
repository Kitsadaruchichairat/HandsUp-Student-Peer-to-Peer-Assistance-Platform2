import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { FaUsers, FaGift, FaChartBar, FaCog, FaSignOutAlt } from 'react-icons/fa';
import useAdmin from '../hooks/useAdmin';
import supabase from '../supabaseClient';

const styles = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    background: '#f7fafd'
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
    color: isActive ? '#1976d2' : '#374151',
    background: isActive ? '#eaf2fd' : 'none',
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
  }
};

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, loading } = useAdmin(); // ใช้ hook ที่ดึงข้อมูลจาก database

  // เปลี่ยนการตรวจสอบสิทธิ์ให้ใช้ hook แทน
  if (!loading && !isAdmin) {
    console.log('No active admin session found. Redirecting to login.');
    navigate('/Admin');
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/Admin');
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
    <div style={styles.layout}>
      <aside style={styles.sidebar}>
        <div style={styles.sidebarTitle}>HandsUp Admin</div>
        <nav style={styles.menu}>
          {menu.map(item => (
            <div
              key={item.label}
              style={styles.menuItem(activePath === item.path)}
              onClick={() => navigate(item.path)}
            >
              {item.icon}
              {item.label}
            </div>
          ))}
          <div
            style={styles.menuItem(false)}
            onClick={handleSignOut}
          >
            <FaSignOutAlt />
            ออกจากระบบ
          </div>
        </nav>
      </aside>
      <main style={styles.main}>
        <div style={styles.topbar}>
          <div style={styles.userBox}>
            <FaUsers />
            <div style={styles.userName}>Admin</div>
          </div>
          <button
            style={{ ...styles.menuItem(false), ...styles.userBox, padding: '8px 12px', cursor: 'pointer', border: 'none' }}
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