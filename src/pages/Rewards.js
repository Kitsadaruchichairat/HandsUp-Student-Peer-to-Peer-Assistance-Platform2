import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import supabase from '../supabaseClient'
import shopImage from '../asset/reward.png'
import './Rewards.css'

export default function Rewards() {
  const [rewards, setRewards] = useState([])
  const [filter, setFilter] = useState('ทั้งหมด')
  const [userPoints, setUserPoints] = useState(0)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [rewardHistory, setRewardHistory] = useState([])
  const [redeemError, setRedeemError] = useState('')
  const [showInsufficientPoints, setShowInsufficientPoints] = useState(false)
  const [showRewardDetailsModal, setShowRewardDetailsModal] = useState(false)
  const [selectedRewardDetails, setSelectedRewardDetails] = useState(null)

  const handleOpenRewardDetails = (historyItem) => {
    setSelectedRewardDetails(historyItem)
    setShowRewardDetailsModal(true)
  }

  useEffect(() => {
    fetchRewards()
    fetchUserPoints()
  }, [])

  const fetchRewards = async () => {
    try {
      const { data, error } = await supabase.from('rewards').select('*, category, suppliers(name)');
      if (error) {
        console.error('Error fetching rewards:', error);
      } else {
        setRewards(data || []);
      }
    } catch (error) {
      console.error('Unexpected error fetching rewards:', error);
    }
  };

  const fetchUserPoints = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    try {
      const { data, error } = await supabase
        .from('users')
        .select('points')
        .eq('auth_id', user.id)
        .single()
      if (error) {
        console.error('Error fetching user points:', error)
      } else if (data) {
        setUserPoints(data.points)
      }
    } catch (error) {
      console.error('Unexpected error fetching user points:', error)
    }
  }

  const fetchRewardHistory = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    try {
      const { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', user.id)
        .single()

      if (profileError || !userProfile) {
        console.error('Error fetching user profile ID:', profileError)
        return
      }

      const { data, error } = await supabase
        .from('user_rewards')
        .select('redeemed_at, rewards(*, suppliers(name))')
        .eq('user_id', userProfile.id)
        .order('redeemed_at', { ascending: false })
      if (error) {
        console.error('Error fetching reward history:', error)
      } else {
        setRewardHistory(data || [])
      }
    } catch (error) {
      console.error('Unexpected error fetching reward history:', error)
    }
  }

  const handleOpenHistory = async () => {
    await fetchRewardHistory()
    setHistoryOpen(true)
  }

  const handleRedeem = async (reward) => {
    setRedeemError('')
    setShowInsufficientPoints(false)
    if (userPoints < reward.points_required) {
      setShowInsufficientPoints(true)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      console.error('User not logged in.')
      return
    }

    try {
      const { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', user.id)
        .single()

      if (profileError || !userProfile) {
        console.error('Error fetching user profile ID:', profileError)
        setRedeemError('ไม่พบข้อมูลผู้ใช้ในระบบ')
        return
      }

      const { error: historyError } = await supabase
        .from('user_rewards')
        .insert({
          user_id: userProfile.id,
          reward_id: reward.id,
          redeemed_at: new Date().toISOString()
        })
      if (historyError) throw historyError

      const { error: userError } = await supabase
        .from('users')
        .update({ points: userPoints - reward.points_required })
        .eq('auth_id', user.id)
      if (userError) throw userError

      const { error: rewardError } = await supabase
        .from('rewards')
        .update({ quantity_available: reward.quantity_available - 1 })
        .eq('id', reward.id)
      if (rewardError) throw rewardError

      fetchRewards()
      fetchUserPoints()
      setRedeemError('แลกรางวัลสำเร็จ!')
    } catch (error) {
      console.error('Redemption failed:', error)
      setRedeemError('การแลกรางวัลล้มเหลว กรุณาลองใหม่')
    }
  }

  const categories = ['ทั้งหมด', 'อาหารและเครื่องดื่ม', 'การศึกษา', 'สินค้า']
  const filteredRewards = filter === 'ทั้งหมด'
    ? rewards
    : rewards.filter(r => r.category === filter)

  return (
    <>
      <Navbar />
      <div style={styles.page}>
        {/* Hero Banner ใช้พื้นหลังสีส้มอ่อน #FFFBF8 */}
        <div style={{...styles.heroBanner, background: styles.orangeLight.background}} className="rewards-header">
          <img
            src={shopImage}
            alt="Rewards"
            style={styles.bannerImage}
          />
          <div style={styles.bannerContent}>
            <div style={styles.bannerText}>
              <h1 style={{ ...styles.bannerTitle, color: styles.orangeDark.color }} className="rewards-title">
                ร้านแลกรางวัล
              </h1>
              <p style={{ ...styles.bannerSubtitle, color: styles.orangeDark.color }} className="rewards-subtitle">
                ใช้แต้มสะสมเพื่อแลกรางวัลจากระบบ
              </p>
            </div>
            <div style={styles.pointsContainer}>
              <div style={{ ...styles.pointsBox, background: styles.orangeLight.background }} className="rewards-points-card">
                <span style={{ ...styles.starIcon, color: styles.orangeDark.color }}>★</span>
                <div style={styles.pointsText}>
                  <span style={{ ...styles.pointsNumber, color: styles.orangeDark.color }} className="rewards-points-value">
                    {userPoints.toLocaleString()}
                  </span>
                  <span style={{ ...styles.pointsLabel, color: styles.orangeDark.color }} className="rewards-points-label">
                    แต้ม
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={styles.container} className="rewards-container">
          <div style={styles.actionBar}>
            <button style={styles.historyBtn} className="rewards-history-button" onClick={handleOpenHistory}>
              ดูประวัติการแลกรางวัล
            </button>
          </div>

          <div style={styles.filterSection} className="rewards-filter-bar">
            <div style={styles.filterBar} className="rewards-filter-buttons">
              {categories.map(cat => (
                <button
                  key={cat}
                  style={{
                    ...styles.filterBtn,
                    // ปุ่มที่ถูกเลือกจะใช้พื้นหลังสีส้มเข้ม และข้อความสีขาว
                    background: filter === cat ? '#E06C31' : '#fff',
                    color: filter === cat ? '#fff' : '#E06C31',
                    transform: filter === cat ? 'translateY(-2px)' : 'translateY(0)',
                    boxShadow: filter === cat ? '0 8px 20px rgba(224, 108, 49, 0.3)' : '0 2px 8px rgba(60,72,88,0.08)'
                  }}
                  className="rewards-filter-button"
                  onClick={() => setFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {redeemError && (
            <div style={{
              ...styles.alertMessage,
              background: redeemError === 'แลกรางวัลสำเร็จ!' ? '#e8f5e8' : '#ffebee',
              color: redeemError === 'แลกรางวัลสำเร็จ!' ? '#2e7d32' : '#c62828',
              borderLeft: `4px solid ${redeemError === 'แลกรางวัลสำเร็จ!' ? '#4caf50' : '#f44336'}`
            }}>
              {redeemError}
            </div>
          )}

          <div style={styles.rewardsGrid} className="rewards-grid">
            {filteredRewards.length === 0 && (
              <div style={styles.emptyState}>
                <h3 style={styles.emptyTitle}>ไม่มีรางวัลในหมวดนี้</h3>
                <p style={styles.emptyDesc}>ลองเลือกหมวดหมู่อื่นดูนะ</p>
              </div>
            )}
            {filteredRewards.map(r => (
              // *** จุดที่แก้ไข: ตั้งค่า Card ให้เป็น Relative สำหรับ Badge ตำแหน่ง Absolute ***
              <div key={r.id} style={styles.rewardCard} className="rewards-card">
                
                {/* *** Badge แต้ม (ใหม่) - ตำแหน่งด้านบนขวา (Absolute) *** */}
                <div style={styles.pointsTopRightBadge} className="rewards-card-price-top">
                    <span style={styles.pointsIcon}>★</span> 
                    {r.points_required.toLocaleString()} แต้ม
                </div>

                {r.image_url && (
                  <img
                    src={`https://plbzttdamhkttwbpwknu.supabase.co/storage/v1/object/public/images/${r.image_url}`}
                    alt={r.name}
                    style={styles.rewardImage}
                    className="rewards-card-image"
                  />
                )}
                
                <div style={styles.cardContent}>
                  <h3 style={styles.rewardName} className="rewards-card-title">{r.name}</h3>
                  <p style={styles.rewardSupplier}>ผู้สนับสนุน: {r.suppliers?.name}</p>
                  <p style={styles.rewardDesc} className="rewards-card-description">{r.description}</p>
                  
                  {/* *** Badge คงเหลือและประเภท - จัดเรียงคู่กัน (Flex) *** */}
                  <div style={styles.rewardMeta}>
                    {/* Badge คงเหลือ - ส้มอ่อน/ขอบส้มเข้ม */}
                    <div style={styles.quantityBadge}> เหลือ {r.quantity_available} </div>
                    {/* Badge ประเภท - ส้มอ่อน/ขอบส้มเข้ม */}
                    <div style={styles.rewardCategoryBadge}> ประเภท: {r.category || '-'} </div>
                  </div>
                </div>
                
                <button
                  style={{
                    ...styles.redeemButton,
                    opacity: r.quantity_available <= 0 ? 0.6 : 1,
                    cursor: r.quantity_available <= 0 ? 'not-allowed' : 'pointer'
                  }}
                  className="rewards-card-button"
                  onClick={() => handleRedeem(r)}
                  disabled={r.quantity_available <= 0}
                >
                  {r.quantity_available <= 0 ? 'หมดแล้ว' : 'แลกรางวัล'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {showInsufficientPoints && (
          <div style={styles.modalOverlay}>
            <div style={styles.modernModal} className="rewards-modal">
              <div style={styles.modalHeader}>
                <h3 style={styles.modalTitle} className="rewards-modal-title">แต้มไม่เพียงพอ</h3>
                <button
                  style={styles.closeButton}
                  onClick={() => setShowInsufficientPoints(false)}
                >
                  ×
                </button>
              </div>
              <div style={styles.modalBody}>
                <p style={styles.modalMessage} className="rewards-modal-content">คุณต้องการแต้มเพิ่มเติมเพื่อแลกรางวัลนี้</p>
              </div>
              <div style={styles.modalFooter} className="rewards-modal-buttons">
                <button
                  style={styles.modalButton}
                  className="rewards-modal-button"
                  onClick={() => setShowInsufficientPoints(false)}
                >
                  ตกลง
                </button>
              </div>
            </div>
          </div>
        )}

        {historyOpen && (
          <div style={styles.modalOverlay}>
            <div style={{ ...styles.modernModal, maxHeight: '90vh' }} className="rewards-history-modal">
              <div style={styles.modalHeader} className="rewards-history-header">
                <h3 style={styles.modalTitle} className="rewards-history-title">ประวัติการแลกรางวัล</h3>
                <button
                  style={styles.closeButton}
                  className="rewards-history-close"
                  onClick={() => setHistoryOpen(false)}
                >
                  ×
                </button>
              </div>
              <div style={{ ...styles.modalBody, maxHeight: 'calc(90vh - 80px)' }} className="rewards-history-content">
                {rewardHistory.length === 0 ? (
                  <div style={styles.emptyHistory}>
                    <p style={styles.emptyHistoryText}>ยังไม่มีประวัติการแลกรางวัล</p>
                  </div>
                ) : (
                  <div style={styles.historyList}>
                    {rewardHistory.map((h, idx) => (
                      <div
                        key={idx}
                        style={{ ...styles.historyItem, cursor: 'pointer' }}
                        className="rewards-history-item"
                        onClick={() => handleOpenRewardDetails(h)}
                      >
                        <div style={styles.historyItemContent} className="rewards-history-item-info">
                          <h4 style={styles.historyItemName} className="rewards-history-item-title">{h.rewards?.name || '-'}</h4>
                          <p style={styles.historyItemDate} className="rewards-history-item-date">
                            แลกเมื่อ: {new Date(h.redeemed_at).toLocaleString('th-TH')}
                          </p>
                        </div>
                        <div style={styles.historyItemAction} className="rewards-history-item-actions">
                           <button style={styles.detailButton} className="rewards-history-item-button">ดูรายละเอียด</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {showRewardDetailsModal && selectedRewardDetails && (
          <div style={styles.modalOverlay}>
            <div style={{ ...styles.modernModal, maxWidth: 800, maxHeight: '90vh' }}>
              <div style={styles.modalHeader}>
                <h3 style={styles.modalTitle}>รายละเอียดรางวัล</h3>
                <button
                  style={styles.closeButton}
                  onClick={() => setShowRewardDetailsModal(false)}
                >
                  ×
                </button>
              </div>
              <div style={{ ...styles.modalBody, maxHeight: 'calc(90vh - 80px)' }}>
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  {selectedRewardDetails.rewards?.image_url && (
                    <img
                      src={`https://plbzttdamhkttwbpwknu.supabase.co/storage/v1/object/public/images/${selectedRewardDetails.rewards.image_url}`}
                      alt={selectedRewardDetails.rewards.name}
                      style={styles.detailImage}
                    />
                  )}
                </div>
                <div style={styles.detailContent}>
                  <h4 style={styles.detailTitle}>{selectedRewardDetails.rewards?.name}</h4>
                  <p style={styles.detailSupplier}>ผู้สนับสนุน: {selectedRewardDetails.rewards?.suppliers?.name}</p>
                  <p style={styles.detailDate}>
                    แลกเมื่อ: {new Date(selectedRewardDetails.redeemed_at).toLocaleString('th-TH')}
                  </p>
                  <p style={styles.detailDescription}>
                    {selectedRewardDetails.rewards?.description}
                  </p>
                  <div style={styles.detailMeta}>
                    <div style={{ ...styles.pointsBadge, background: '#E06C31' }}> 
                      <span style={styles.pointsIcon}>★</span> 
                      {selectedRewardDetails.rewards?.points_required.toLocaleString()} แต้ม
                    </div>
                    <div style={styles.rewardCategoryBadge}>
                      ประเภท: {selectedRewardDetails.rewards?.category}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

const styles = {
  // *** ตัวแปรสีหลัก ***
  orangeDark: { color: '#E06C31' },
  orangeLight: { background: '#FFFBF8' },
  
  page: {
    background: '#FFFBF8', 
    minHeight: '100vh',
    fontFamily: 'Inter, sans-serif'
  },
  rewardImage: {
    width: '100%',
    height: '200px',
    objectFit: 'cover',
    borderRadius: '16px 16px 0 0',
  },
  // *** Badge สำหรับ ประเภท และ ถูกใช้งานแล้ว (อยู่คู่กันด้านล่าง) ***
  rewardCategoryBadge: {
    background: '#FFFBF8', // พื้นหลังส้มอ่อน
    color: '#E06C31',    // ข้อความส้มเข้ม
    padding: '6px 12px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: '600',
    border: '1px solid #E06C31' // ขอบส้มเข้ม
  },
  heroBanner: {
    position: 'relative',
    height: '220px',
    overflow: 'hidden',
    marginBottom: 32,
    boxShadow: 'none', 
    borderRadius: '0 0 30px 30px',
  },
  bannerImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'center',
    zIndex: 1
  },
  bannerContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 40px',
    zIndex: 2,
    maxWidth: 1200,
    margin: '0 auto',
    background: 'transparent'
  },
  bannerText: {
    flex: 1
  },
  bannerTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 8,
    textShadow: 'none', 
    lineHeight: 1.2
  },
  bannerSubtitle: {
    fontSize: 18,
    textShadow: 'none' 
  },
  pointsContainer: {
    display: 'flex',
    alignItems: 'center'
  },
  pointsBox: {
    display: 'flex',
    alignItems: 'center',
    backdropFilter: 'blur(5px)',
    border: '1px solid #E06C31', 
    borderRadius: 16,
    padding: '16px 24px',
    boxShadow: '0 4px 12px rgba(224, 108, 49, 0.2)'
  },
  starIcon: {
    fontSize: 28,
    marginRight: 12,
    textShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  pointsText: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  },
  pointsNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 1
  },
  pointsLabel: {
    fontSize: 14,
    marginTop: 2
  },
  container: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: '0 20px'
  },
  actionBar: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginBottom: 24
  },
  historyBtn: {
    background: '#fff',
    color: '#E06C31',
    border: '2px solid #E06C31',
    borderRadius: 12,
    padding: '12px 24px',
    fontWeight: '600',
    fontSize: 16,
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    boxShadow: '0 2px 8px rgba(60,72,88,0.08)'
  },
  filterSection: {
    marginBottom: 32
  },
  filterBar: {
    display: 'flex',
    gap: 12,
    flexWrap: 'wrap',
    justifyContent: 'center'
  },
  filterBtn: {
    padding: '12px 24px',
    borderRadius: 12,
    border: '2px solid #E06C31', 
    fontWeight: '600',
    fontSize: 16,
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    whiteSpace: 'nowrap'
  },
  alertMessage: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    fontWeight: '500',
    fontSize: 16,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  rewardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: 24
  },
  emptyState: {
    gridColumn: '1 / -1',
    textAlign: 'center',
    padding: '60px 20px',
    background: '#fff',
    borderRadius: 16,
    boxShadow: '0 4px 16px rgba(60,72,88,0.08)'
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 8
  },
  emptyDesc: {
    fontSize: 16,
    color: '#6b7280'
  },
  // *** จุดที่แก้ไข: Card เป็น Relative, Flex Column เพื่อดันปุ่มลงด้านล่าง ***
  rewardCard: {
    background: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: '0 4px 16px rgba(60,72,88,0.08)',
    transition: 'all 0.3s ease',
    border: '1px solid rgba(0,0,0,0.05)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    position: 'relative' // สำคัญสำหรับ pointsTopRightBadge
  },
  // *** Badge แต้มที่อยู่มุมบนขวา (ใหม่) ***
  pointsTopRightBadge: {
    position: 'absolute',
    top: 216, // ระยะห่างจากด้านบน (200px image + 16px padding)
    right: 16, // ระยะห่างจากด้านขวา
    zIndex: 10,
    height: 30,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px 12px',
    background: '#E06C31', // ส้มเข้ม
    color: '#fff',
    borderRadius: 16,
    fontSize: 14,
    fontWeight: 'bold',
    boxShadow: '0 4px 10px rgba(0,0,0,0.2)'
  },
  // *** จุดที่แก้ไข: ให้ Content ขยายตัวเพื่อดันปุ่มลงด้านล่าง ***
  cardContent: {
    padding: 24,
    flexGrow: 1 
  },
  rewardName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#E06C31',
    marginBottom: 12,
    lineHeight: 1.3
  },
  rewardDesc: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 16,
    lineHeight: 1.5
  },
  // *** จุดที่แก้ไข: ใช้ Flex/Gap จัด Quantity และ Category Badge ***
  rewardMeta: {
    display: 'flex',
    flexWrap: 'wrap', 
    gap: 8, 
    alignItems: 'center',
    marginTop: 16, // เพิ่มระยะห่างด้านบนให้สวยงาม
    marginBottom: 8
  },
  // pointsBadge เดิม (ถูกแทนที่ด้วย pointsTopRightBadge)
  pointsBadge: {
    height: 30,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px 12px',
    background: '#E06C31', 
    color: '#fff',
    borderRadius: 16,
    fontSize: 14,
    fontWeight: 'bold',
  },
  pointsIcon: {
    color: '#fff', 
    marginRight: 6
  },
  // *** จุดที่แก้ไข: ปรับ Badge คงเหลือให้เป็นโทนส้ม ***
  quantityBadge: {
    background: '#FFFBF8', // พื้นหลังส้มอ่อน
    color: '#E06C31', // ข้อความส้มเข้ม
    padding: '6px 12px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: '600',
    border: '1px solid #E06C31' // ขอบส้มเข้ม
  },
  // *** จุดที่แก้ไข: ปุ่มแลกรางวัลอยู่ด้านล่างเสมอและมีขอบล่างตาม Card ***
  redeemButton: {
    width: '100%',
    background: '#E06C31',
    color: '#fff',
    border: 'none',
    padding: '16px 0',
    fontSize: 16,
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    borderRadius: '0 0 16px 16px' 
  },
  // ... (ส่วน Modal ที่ไม่ได้แก้ไข)
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(2px)'
  },
  modernModal: {
    background: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
    maxWidth: 600,
    width: '90%',
    maxHeight: '80vh'
  },
  modalHeader: {
    background: 'linear-gradient(135deg, #E06C31 0%, #D2691E 100%)',
    padding: '20px 24px',
    color: '#fff',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    margin: 0
  },
  closeButton: {
    background: 'none',
    border: 'none',
    color: '#fff',
    fontSize: 24,
    cursor: 'pointer',
    width: 32,
    height: 32,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.2s'
  },
  modalBody: {
    padding: 24,
    maxHeight: 400,
    overflowY: 'auto'
  },
  modalMessage: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 1.5,
    margin: 0
  },
  modalFooter: {
    padding: '16px 24px 24px',
    display: 'flex',
    justifyContent: 'flex-end'
  },
  modalButton: {
    background: '#E06C31',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    padding: '12px 24px',
    fontSize: 16,
    fontWeight: 'bold',
    cursor: 'pointer'
  },
  emptyHistory: {
    textAlign: 'center',
    padding: '40px 20px',
    color: '#6b7280'
  },
  emptyHistoryText: {
    fontSize: 16,
    margin: 0
  },
  historyList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16
  },
  historyItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    padding: 16,
    background: '#f8fafc',
    borderRadius: 12,
    border: '1px solid #e2e8f0',
    transition: 'background-color 0.3s ease',
    ':hover': {
      backgroundColor: '#f1f5f9'
    }
  },
  historyItemContent: {
    flex: 1
  },
  historyItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E06C31',
    margin: '0 0 4px 0'
  },
  historyItemDate: {
    fontSize: 14,
    color: '#6b7280',
    margin: 0
  },
  historyItemAction: {
    flexShrink: 0
  },
  detailButton: {
    background: '#FFFBF8',
    color: '#E06C31',
    border: 'none',
    borderRadius: 8,
    padding: '8px 16px',
    fontSize: 14,
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background 0.3s ease'
  },
  detailImage: {
    width: '100%',
    maxHeight: 250,
    borderRadius: 12,
    objectFit: 'cover'
  },
  detailContent: {
    paddingTop: 16
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#E06C31',
    marginBottom: 8,
    lineHeight: 1.3
  },
  detailDate: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 16
  },
  detailDescription: {
    fontSize: 18,
    color: '#374151',
    lineHeight: 1.6,
    marginBottom: 24
  },
  detailMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: 12
  },
  detailSupplier: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  }
};