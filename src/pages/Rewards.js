import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import supabase from '../supabaseClient'

export default function Rewards() {
  const [rewards, setRewards] = useState([])
  const [filter, setFilter] = useState('ทั้งหมด')
  const [userPoints, setUserPoints] = useState(0)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [rewardHistory, setRewardHistory] = useState([])
  const [redeemError, setRedeemError] = useState('')
  const [showInsufficientPoints, setShowInsufficientPoints] = useState(false) // เพิ่ม state สำหรับแสดง popup

  useEffect(() => {
    fetchRewards()
    fetchUserPoints()
  }, [])

  const fetchRewards = async () => {
    const { data } = await supabase.from('rewards').select('*')
    setRewards(data || [])
  }

  const fetchUserPoints = async () => {
    const email = localStorage.getItem('user_email')
    if (!email) return
    const { data, error } = await supabase
      .from('users')
      .select('points')
      .eq('email', email)
      .single()
    if (error) return
    setUserPoints(data.points)
  }

  const fetchRewardHistory = async () => {
    const email = localStorage.getItem('user_email')
    if (!email) return
    const { data, error } = await supabase
      .from('reward_history')
      .select('reward_id, created_at, rewards(name)')
      .eq('user_email', email)
      .order('created_at', { ascending: false })
    setRewardHistory(data || [])
  }

  const handleOpenHistory = async () => {
    await fetchRewardHistory()
    setHistoryOpen(true)
  }

  const handleRedeem = async (reward) => {
    setRedeemError('')
    setShowInsufficientPoints(false) // Reset popup visibility
    if (userPoints < reward.points_required) {
      setShowInsufficientPoints(true) // แสดง popup แจ้งเตือนแต้มไม่พอ
      return
    }
    
    const email = localStorage.getItem('user_email')

    await supabase.from('reward_history').insert({
      user_email: email,
      reward_id: reward.id,
      created_at: new Date().toISOString()
    })
    
    await supabase.from('users')
      .update({ points: userPoints - reward.points_required })
      .eq('email', email)
    
    await supabase.from('rewards')
      .update({ quantity_available: reward.quantity_available - 1 })
      .eq('id', reward.id)
    
    fetchRewards()
    fetchUserPoints()
    setRedeemError('แลกรางวัลสำเร็จ!')
  }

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
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button style={styles.historyBtn} onClick={handleOpenHistory}>
              ดูประวัติการแลกรางวัล
            </button>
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
          {redeemError && (
            <div style={{ color: redeemError === 'แลกรางวัลสำเร็จ!' ? 'green' : 'red', marginBottom: 16 }}>
              {redeemError}
            </div>
          )}
          {showInsufficientPoints && ( // เพิ่มส่วนนี้เพื่อแสดง popup
            <div style={styles.popup}>
              <div style={styles.popupContent}>
                <p style={styles.popupMessage}>แต้มของคุณไม่เพียงพอสำหรับแลกรางวัลนี้</p>
                <button style={styles.popupCloseBtn} onClick={() => setShowInsufficientPoints(false)}>ปิด</button>
              </div>
            </div>
          )}
          <div style={styles.grid}>
            {filteredRewards.length === 0 && <p>ไม่มีข้อมูลรางวัล</p>}
            {filteredRewards.map(r => (
              <div key={r.id} style={styles.card}>
                <div style={styles.cardBody}>
                  <h3 style={styles.rewardName}>{r.name}</h3>
                  <div style={styles.rewardDesc}>{r.description}</div>
                  <div style={styles.rewardInfo}>
                    <span style={styles.rewardPoints}>⭐ {r.points_required} แต้ม</span>
                    <span style={styles.rewardQty}>เหลือ {r.quantity_available}</span>
                  </div>
                </div>
                <button
                  style={styles.redeemBtn}
                  onClick={() => handleRedeem(r)}
                  disabled={r.quantity_available <= 0}
                >
                  แลกรางวัล
                </button>
              </div>
            ))}
          </div>
        </div>
        {/* Modal ประวัติการแลกรางวัล */}
        {historyOpen && (
          <div style={styles.modalBg}>
            <div style={styles.modalBox}>
              <h3 style={{ marginBottom: 16 }}>ประวัติการแลกรางวัล</h3>
              {rewardHistory.length === 0 ? (
                <p>ไม่มีประวัติการแลกรางวัล</p>
              ) : (
                <ul>
                  {rewardHistory.map((h, idx) => (
                    <li key={idx} style={{ marginBottom: 10 }}>
                      <b>{h.rewards?.name || '-'}</b> <br />
                      วันที่แลก: {new Date(h.created_at).toLocaleString()}
                    </li>
                  ))}
                </ul>
              )}
              <button style={styles.redeemBtn} onClick={() => setHistoryOpen(false)}>
                ปิด
              </button>
            </div>
          </div>
        )}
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
  },
  historyBtn: {
    background: '#fff',
    color: '#1976d2',
    border: '1px solid #1976d2',
    borderRadius: '8px',
    padding: '8px 20px',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer'
  },
  modalBg: {
    position: 'fixed',
    top: 0, left: 0, width: '100vw', height: '100vh',
    background: 'rgba(0,0,0,0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modalBox: {
    background: '#fff',
    borderRadius: '14px',
    boxShadow: '0 4px 24px rgba(60,72,88,0.12)',
    padding: '32px 24px',
    minWidth: '320px',
    maxWidth: '90vw'
  },
  popup: {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000
  },
  popupContent: {
    background: '#fff',
    padding: '20px',
    borderRadius: '10px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
    textAlign: 'center',
    maxWidth: '400px',
    width: '100%'
  },
  popupMessage: {
    fontSize: '18px',
    color: '#d32f2f',
    marginBottom: '20px'
  },
  popupCloseBtn: {
    background: '#1976d2',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 20px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
}
