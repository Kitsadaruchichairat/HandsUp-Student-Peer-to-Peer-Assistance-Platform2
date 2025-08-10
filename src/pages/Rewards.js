import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import supabase from '../supabaseClient'

export default function Rewards() {
  const [rewards, setRewards] = useState([])
  const [filter, setFilter] = useState('ทั้งหมด')
  const [userPoints, setUserPoints] = useState(0)

  useEffect(() => {
    fetchRewards()
    fetchUserPoints()
  }, [])

  const fetchRewards = async () => {
    const { data } = await supabase.from('rewards').select('*')
    setRewards(data || [])
  }

  const fetchUserPoints = async () => {
    // สมมติ email เก็บใน localStorage หลัง login
    const email = localStorage.getItem('user_email')
    if (!email) return
    const { data, error } = await supabase
      .from('users')
      .select('points')
      .eq('email', email)
      .single()

    if (error) {
      console.error('Error fetching user points:', error)
      return
    }

    setUserPoints(data.points)
  }

  // ตัวอย่าง filter (ปรับตามประเภทจริงใน DB)
  const categories = ['ทั้งหมด', 'อาหารและเครื่องดื่ม', 'การศึกษา', 'สินค้า']
  const filteredRewards = filter === 'ทั้งหมด'
    ? rewards
    : rewards.filter(r => r.category === filter)

  return (
    <>
      <Navbar />
      <div style={styles.bg}>
        <div style={styles.container}>
          <div style={styles.headerBox}>
            <div>
              <h2 style={styles.title}>ร้านแลกรางวัล</h2>
              <div style={styles.subtitle}>ใช้แต้มสะสมเพื่อแลกรางวัลดีๆจากระบบ</div>
            </div>
            <div style={styles.pointsBox}>
              <span style={styles.star}>⭐</span>
              <span style={styles.points}>{userPoints}</span>
              <span style={styles.pointsLabel}>แต้ม</span>
            </div>
          </div>
          <div style={styles.filterBar}>
            {categories.map(cat => (
              <button
                key={cat}
                style={{
                  ...styles.filterBtn,
                  background: filter === cat ? '#1976d2' : '#fff',
                  color: filter === cat ? '#fff' : '#1976d2'
                }}
                onClick={() => setFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div style={styles.grid}>
            {filteredRewards.length === 0 && <p>ไม่มีข้อมูลรางวัล</p>}
            {filteredRewards.map(r => (
              <div key={r.id} style={styles.card}>
                {/* ถ้ามีรูปภาพ <img src={r.image_url} style={styles.img} alt={r.name} /> */}
                <div style={styles.cardBody}>
                  <h3 style={styles.rewardName}>{r.name}</h3>
                  <div style={styles.rewardDesc}>{r.description}</div>
                  <div style={styles.rewardInfo}>
                    <span style={styles.rewardPoints}>⭐ {r.points_required} แต้ม</span>
                    <span style={styles.rewardQty}>เหลือ {r.quantity_available}</span>
                  </div>
                </div>
                <button style={styles.redeemBtn}>แลกรางวัล</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

const styles = {
  bg: {
    background: '#eaf2fd',
    minHeight: '100vh',
    paddingBottom: '40px'
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '40px 20px',
  },
  headerBox: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(60,72,88,0.08)',
    padding: '24px 32px',
    marginBottom: '24px'
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#1a237e',
    marginBottom: '8px'
  },
  subtitle: {
    fontSize: '16px',
    color: '#374151'
  },
  pointsBox: {
    display: 'flex',
    alignItems: 'center',
    background: '#f7f9fb',
    borderRadius: '8px',
    padding: '8px 18px',
    fontWeight: 'bold',
    fontSize: '20px'
  },
  star: {
    fontSize: '22px',
    marginRight: '8px'
  },
  points: {
    color: '#1976d2',
    fontWeight: 'bold',
    fontSize: '22px',
    marginRight: '6px'
  },
  pointsLabel: {
    color: '#374151',
    fontSize: '16px'
  },
  filterBar: {
    display: 'flex',
    gap: '12px',
    margin: '24px 0'
  },
  filterBtn: {
    padding: '8px 24px',
    borderRadius: '8px',
    border: '1px solid #1976d2',
    background: '#fff',
    color: '#1976d2',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '28px'
  },
  card: {
    background: '#fff',
    borderRadius: '14px',
    boxShadow: '0 4px 16px rgba(60,72,88,0.08)',
    padding: '0 0 18px 0',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '220px'
  },
  cardBody: {
    padding: '18px 18px 0 18px'
  },
  rewardName: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: '8px'
  },
  rewardDesc: {
    fontSize: '16px',
    color: '#374151',
    marginBottom: '12px'
  },
  rewardInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '16px',
    marginBottom: '8px'
  },
  rewardPoints: {
    color: '#f9a825',
    fontWeight: 'bold'
  },
  rewardQty: {
    color: '#1976d2',
    fontWeight: 'bold'
  },
  redeemBtn: {
    margin: '0 18px',
    background: '#1976d2',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 0',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer'
  }
}
