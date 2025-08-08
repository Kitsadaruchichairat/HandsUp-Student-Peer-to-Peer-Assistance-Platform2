import React from 'react'

export default function Navbar({ onLogout }) {
  return (
    <div style={styles.navbar}>
      <div style={styles.logo}>HandsUp</div>
      <div style={styles.menu}>
        <button style={styles.menuItem}>กระดานภารกิจ</button>
        <button style={styles.menuItem}>แต้ม & รางวัล</button>
        <button style={styles.menuItem}>โปรไฟล์</button>
      </div>
      <div style={styles.right}>
        <input type="text" placeholder="ค้นหา..." style={styles.search} />
        <button style={styles.bell}>🔔</button>
        <button style={styles.logout} onClick={onLogout}>ออกจากระบบ</button>
      </div>
    </div>
  )
}

const styles = {
  navbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    padding: '10px 20px',
    color: '#fff',
    fontFamily: 'Inter, sans-serif',
  },
  logo: {
    fontWeight: 'bold',
    fontSize: '20px',
  },
  menu: {
    display: 'flex',
    gap: '15px',
  },
  menuItem: {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    cursor: 'pointer',
  },
  right: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  search: {
    padding: '5px 10px',
    borderRadius: '5px',
    border: 'none',
  },
  bell: {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '18px',
    cursor: 'pointer',
  },
  logout: {
    background: '#EF4444',
    border: 'none',
    color: '#fff',
    padding: '5px 10px',
    borderRadius: '5px',
    cursor: 'pointer',
  },
}
