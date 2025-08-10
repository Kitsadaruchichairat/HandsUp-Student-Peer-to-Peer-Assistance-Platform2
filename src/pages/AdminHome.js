import React from 'react'
import { useNavigate } from 'react-router-dom'
import { FaUsers, FaGift, FaChartBar, FaCog } from 'react-icons/fa'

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
    fontWeight: isActive ? 'bold' : 'normal'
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
    padding: '8px 18px',
    boxShadow: '0 2px 8px rgba(60,72,88,0.08)',
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  userName: {
    fontWeight: 'bold',
    color: '#1976d2'
  },
  userLevel: {
    fontSize: '13px',
    color: '#a0a0a0'
  },
  dashboardTitle: {
    fontWeight: 'bold',
    fontSize: '22px',
    marginBottom: '4px',
    color: '#222'
  },
  dashboardSubtitle: {
    color: '#374151',
    marginBottom: '24px'
  },
  cardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '24px'
  },
  card: {
    background: '#fff',
    borderRadius: '14px',
    boxShadow: '0 4px 16px rgba(60,72,88,0.08)',
    padding: '22px 18px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  },
  cardTitle: {
    fontWeight: 'bold',
    fontSize: '16px',
    marginBottom: '6px'
  },
  cardValue: {
    fontWeight: 'bold',
    fontSize: '22px',
    marginBottom: '2px'
  },
  cardDesc: {
    fontSize: '14px',
    color: '#374151'
  }
}

export default function AdminHome() {
  const navigate = useNavigate()
  // ตัวอย่างข้อมูล dashboard
  const dashboard = [
    { icon: <FaUsers color="#1976d2" />, title: 'ผู้ใช้งานทั้งหมด', value: '1,250 คน', desc: '', color: '#1976d2' },
    { icon: <FaChartBar color="#e53935" />, title: 'ภารกิจรายงานผิด', value: '12 ภารกิจ', desc: '', color: '#e53935' },
    { icon: <FaUsers color="#f39c12" />, title: 'ผู้ดูแลระบบ', value: '2 คน', desc: '', color: '#f39c12' },
    { icon: <FaGift color="#43a047" />, title: 'ของรางวัลแยกประเภท', value: '25 ชิ้น', desc: '', color: '#43a047' }
  ]

  // เมนู sidebar
  const menu = [
    { label: 'Dashboard', icon: <FaChartBar />, path: '/admin/home' },
    { label: 'จัดการผู้ใช้', icon: <FaUsers />, path: '/admin/users' },
    { label: 'จัดการรางวัล', icon: <FaGift />, path: '/admin/rewards' },
    { label: 'ภารกิจ/ดูรายงาน', icon: <FaChartBar />, path: '/admin/missions' },
    { label: 'ตั้งค่า', icon: <FaCog />, path: '/admin/settings' }
  ]

  // ตัวอย่าง user
  const user = { name: 'admin_user', level: 'Platinum', points: 1500 }

  // กำหนด active menu จาก path (ปรับตาม router จริง)
  const activePath = window.location.pathname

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
        </nav>
      </aside>
      <main style={styles.main}>
        <div style={styles.topbar}>
          <div style={styles.userBox}>
            <span style={styles.userName}>{user.name}</span>
            <span style={styles.userLevel}>{user.level} - {user.points} แต้ม</span>
          </div>
        </div>
        <div style={styles.dashboardTitle}>Dashboard</div>
        <div style={styles.dashboardSubtitle}>ภาพรวมระบบ HandsUp</div>
        <div style={styles.cardGrid}>
          {dashboard.map(card => (
            <div key={card.title} style={styles.card}>
              <div style={{ marginBottom: 8 }}>{card.icon}</div>
              <div style={{ ...styles.cardTitle, color: card.color }}>{card.title}</div>
              <div style={{ ...styles.cardValue, color: card.color }}>{card.value}</div>
              {card.desc && <div style={styles.cardDesc}>{card.desc}</div>}
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}