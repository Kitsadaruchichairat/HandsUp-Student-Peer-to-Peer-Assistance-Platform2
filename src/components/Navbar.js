import React from 'react'
import { Link } from 'react-router-dom'
import logo from '../asset/logoweb.png'

export default function Navbar({ onLogout }) {
  return (
    <div style={styles.navbar}>
      <img src={logo} alt="logo" style={styles.logo} />
      <div style={styles.menu}>
        <Link to="/home" style={styles.menuItem}>กระดานภารกิจ</Link>
        <Link to="/post-task" style={styles.menuItem}>โพสต์ภารกิจ</Link>
        <Link to="/my-tasks" style={styles.menuItem}>ภารกิจของฉัน</Link>
        <Link to="/rewards" style={styles.menuItem}>แต้ม & รางวัล</Link>
        <Link to="/profile" style={styles.menuItem}>โปรไฟล์</Link>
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
    backgroundColor: '#0076bf',
    padding: '10px 20px',
    color: '#fff',
    fontFamily: 'Inter, sans-serif',
  },
  logo: {
    height: '40px',
  },
  menu: {
    display: 'flex',
    gap: '15px',
  },
  menuItem: {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '16px',
    cursor: 'pointer',
    textDecoration: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    transition: 'background-color 0.2s ease',
  },
  right: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  search: {
    padding: '6px 10px',
    borderRadius: '5px',
    border: 'none',
    fontSize: '14px',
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
    padding: '6px 12px',
    borderRadius: '5px',
    fontSize: '14px',
    cursor: 'pointer',
  },
}