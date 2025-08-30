import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import supabase from '../supabaseClient'

function StatCard({ label, value }) {
  return (
    <div style={styles.statCard}>
      <p style={styles.statValue}>{value}</p>
      <p style={styles.statLabel}>{label}</p>
    </div>
  )
}

export default function Profile() {
  const [userData, setUserData] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    faculty: ''
  })
  const [isUpdating, setIsUpdating] = useState(false)
// Profile.js
useEffect(() => {
  const fetchUserData = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: userProfile, error } = await supabase
        .from('users')
        .select('id, username, email, first_name, last_name, faculty, created_at, points, is_verified')
        .eq('auth_id', user.id)
        .single()

      if (error) {
        console.error('Error fetching user profile:', error)
        return
      }

      if (userProfile) {
        // ✅ นับ tasks ที่ user สร้าง
        const { count: createdCount, error: countError } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .eq('creator_id', userProfile.id)   // ใช้ id จาก table users

        if (countError) {
          console.error('Error counting tasks:', countError)
        }

        const fullName = `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim()

        const userInfo = {
          name: fullName || '',
          username: userProfile.username || '',
          email: userProfile.email || '',
          faculty: userProfile.faculty || '',
          isVerified: userProfile.is_verified || false,
          createdAt: new Date(userProfile.created_at).toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
          points: userProfile.points ?? 0,
          missionsHelped: '0', 
          missionsCreated: createdCount || 0,  // 👈 โชว์จำนวนโพสต์ที่สร้างจริง
          medals: '0',
          skills: [],
        }

        setUserData(userInfo)

        setEditForm({
          first_name: userProfile.first_name || '',
          last_name: userProfile.last_name || '',
          email: userProfile.email || '',
          faculty: userProfile.faculty || ''
        })
      }
    }
  }

  fetchUserData()
}, [])


  const handleEditClick = () => {
    setShowEditModal(true)
  }

  const handleCloseModal = () => {
    setShowEditModal(false)
    // Reset form เป็นข้อมูลปัจจุบัน
    const nameParts = (userData?.name || '').split(' ')
    setEditForm({
      first_name: nameParts[0] || '',
      last_name: nameParts.slice(1).join(' ') || '',
      email: userData?.email || '',
      faculty: userData?.faculty || ''
    })
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setIsUpdating(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('ไม่พบข้อมูลผู้ใช้')
        return
      }

      const { error } = await supabase
        .from('users')
        .update({
          first_name: editForm.first_name.trim(),
          last_name: editForm.last_name.trim(),
          email: editForm.email,
          faculty: editForm.faculty
        })
        .eq('auth_id', user.id)

      if (error) {
        throw error
      }

      setUserData(prev => ({
        ...prev,
        name: `${editForm.first_name} ${editForm.last_name}`.trim(),
        email: editForm.email,
        faculty: editForm.faculty
      }))

      setShowEditModal(false)
      alert('อัปเดตโปรไฟล์สำเร็จ!')

      // รีเฟรชข้อมูลใหม่
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (currentUser) {
        const { data: userProfile } = await supabase
          .from('users')
          .select('username, email, first_name, last_name, faculty, created_at, points, is_verified')
          .eq('auth_id', currentUser.id)
          .single()

        if (userProfile) {
          const updatedFullName = `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim()
          const updatedUserInfo = {
            name: updatedFullName,
            username: userProfile.username || '',
            email: userProfile.email || '',
            faculty: userProfile.faculty || '',
            isVerified: userProfile.is_verified || false,
            createdAt: new Date(userProfile.created_at).toLocaleDateString('th-TH', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
            points: userProfile.points ?? 0,
            missionsHelped: '',
            missionsCreated: '',
            medals: '',
            skills: [],
          }
          setUserData(updatedUserInfo)
        }
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      alert('เกิดข้อผิดพลาดในการอัปเดตโปรไฟล์')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <>
      <Navbar
        onLogout={() => {
          localStorage.removeItem('supabase.auth.token')
          window.location.href = '/'
        }}
      />

      <div style={styles.container}>
        <div style={styles.headerCard}>
          <div style={styles.profileSection}>
            <div style={styles.profilePic}>👤</div>
            <div>
              <div style={styles.nameContainer}>
                <h2 style={styles.name}>{userData?.name || 'ยังไม่มีชื่อ-นามสกุล'}</h2>
                {userData?.isVerified ? (
                  <span style={styles.verifiedBadge}>✓ Verified</span>
                ) : (
                  <span style={styles.unverifiedBadge}>⏳ Pending</span>
                )}
              </div>
              <p style={styles.infoText}>@{userData?.username || 'ยังไม่มีชื่อผู้ใช้'}</p>
              <p style={styles.infoText}>{userData?.email || 'ยังไม่มีอีเมล'}</p>
              <p style={styles.infoText}>{userData?.faculty || 'ยังไม่ระบุคณะ'}</p>
              <p style={styles.infoText}>
                {userData?.createdAt ? `เข้าร่วมเมื่อ ${userData.createdAt}` : 'ยังไม่มีข้อมูลวันสมัคร'}
              </p>
            </div>
          </div>
          <button style={styles.editBtn} onClick={handleEditClick}>
            แก้ไขโปรไฟล์
          </button>
        </div>

        <div style={styles.statsRow}>
          <StatCard label="แต้มสะสม" value={userData?.points ?? '0'} />
          <StatCard label="ภารกิจที่ช่วย" value={userData?.missionsHelped || '0'} />
          <StatCard label="ภารกิจที่สร้าง" value={userData?.missionsCreated || '0'} />
          <StatCard label="เหรียญรางวัล" value={userData?.medals || '0'} />
        </div>

        <div style={styles.tabs}>
          <button style={styles.tabActive}>ความถนัด</button>
        </div>

        <div style={styles.skillsSection}>
          {userData?.skills?.length > 0 ? (
            userData.skills.map((skill, idx) => (
              <span key={idx} style={styles.skillTag}>
                {skill}
              </span>
            ))
          ) : (
            <p style={{ color: '#6B7280', fontSize: 14, margin: 0 }}>ยังไม่มีข้อมูลความถนัด</p>
          )}
        </div>
      </div>

      {showEditModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>แก้ไขโปรไฟล์</h3>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>

            <form onSubmit={handleUpdateProfile} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>ชื่อ</label>
                  <input
                    type="text"
                    name="first_name"
                    value={editForm.first_name}
                    onChange={handleInputChange}
                    style={styles.input}
                    placeholder="กรอกชื่อ"
                    required
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>นามสกุล</label>
                  <input
                    type="text"
                    name="last_name"
                    value={editForm.last_name}
                    onChange={handleInputChange}
                    style={styles.input}
                    placeholder="กรอกนามสกุล"
                    required
                  />
                </div>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>อีเมล</label>
                <input
                  type="email"
                  name="email"
                  value={editForm.email}
                  onChange={handleInputChange}
                  style={styles.input}
                  placeholder="กรอกอีเมล"
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>คณะ</label>
                <select
                  name="faculty"
                  value={editForm.faculty}
                  onChange={handleInputChange}
                  style={styles.select}
                  required
                >
                  <option value="" disabled>เลือกคณะ</option>
                  <option value="สำนักวิชาวิทยาศาสตร์">สำนักวิชาวิทยาศาสตร์</option>
                  <option value="สำนักวิชาวิศวกรรมศาสตร์">สำนักวิชาวิศวกรรมศาสตร์</option>
                  <option value="สำนักวิชาเทคโนโลยีการเกษตร">สำนักวิชาเทคโนโลยีการเกษตร</option>
                  <option value="สำนักวิชาศาสตร์และศิลป์ดิจิทัล">สำนักวิชาศาสตร์และศิลป์ดิจิทัล</option>
                  <option value="สำนักวิชาแพทยศาสตร์">สำนักวิชาแพทยศาสตร์</option>
                  <option value="สำนักวิชาพยาบาลศาสตร์">สำนักวิชาพยาบาลศาสตร์</option>
                  <option value="สำนักวิชาทันตแพทยศาสตร์">สำนักวิชาทันตแพทยศาสตร์</option>
                  <option value="สำนักวิชาสาธารณสุขศาสตร์">สำนักวิชาสาธารณสุขศาสตร์</option>
                  <option value="สำนักวิชาเทคโนโลยีสังคม">สำนักวิชาเทคโนโลยีสังคม</option>
                </select>
              </div>

              <div style={styles.buttonGroup}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={styles.cancelButton}
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  style={{
                    ...styles.saveButton,
                    backgroundColor: isUpdating ? '#9CA3AF' : '#3B82F6'
                  }}
                >
                  {isUpdating ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

const styles = {
  container: {
    padding: '40px 20px',
    fontFamily: 'Inter, sans-serif',
    maxWidth: '900px',
    margin: '0 auto',
  },
  headerCard: {
    backgroundColor: '#E0F2FE',
    padding: '24px',
    borderRadius: '16px',
    marginBottom: '24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileSection: {
    display: 'flex',
    gap: '20px',
    alignItems: 'center',
  },
  profilePic: {
    fontSize: '36px',
    backgroundColor: '#fff',
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px',
  },
  name: {
    fontSize: '24px',
    fontWeight: '700',
    margin: '0',
    color: '#111827',
  },
  verifiedBadge: {
    backgroundColor: '#10B981',
    color: '#fff',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '6px',
    fontWeight: '500',
  },
  unverifiedBadge: {
    backgroundColor: '#F59E0B',
    color: '#fff',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '6px',
    fontWeight: '500',
  },
  infoText: {
    fontSize: '16px',
    fontWeight: '400',
    color: '#6B7280',
    margin: '0 0 8px 0',
  },
  editBtn: {
    backgroundColor: '#3B82F6',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  statsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '24px',
    gap: '20px',
  },
  statCard: {
    backgroundColor: '#F0F9FF',
    flex: 1,
    padding: '24px',
    borderRadius: '12px',
    textAlign: 'center',
  },
  statValue: {
    fontSize: '24px',
    color: '#0EA5E9',
    margin: 0,
    fontWeight: '600',
  },
  statLabel: {
    fontSize: '14px',
    color: '#374151',
    marginTop: '6px',
    fontWeight: '500',
  },
  tabs: {
    display: 'flex',
    marginTop: '32px',
    gap: '10px',
  },
  tabActive: {
    backgroundColor: '#E0F2FE',
    border: 'none',
    padding: '10px 18px',
    borderRadius: '10px',
    cursor: 'pointer',
    color: '#0EA5E9',
    fontWeight: '600',
    fontSize: '14px',
  },
  skillsSection: {
    marginTop: '20px',
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap',
  },
  skillTag: {
    backgroundColor: '#E5E7EB',
    color: '#111827',
    padding: '6px 14px',
    borderRadius: '9999px',
    fontSize: '14px',
    fontWeight: '500',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    padding: '0',
    width: '90%',
    maxWidth: '500px',
    boxShadow:
      '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '24px 24px 0 24px',
  },
  modalTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#111827',
    margin: 0,
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: '#6B7280',
    padding: '4px',
  },
  form: {
    padding: '24px',
  },
  formRow: {
    display: 'flex',
    gap: '12px',
  },
  formGroup: {
    flex: 1,
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    color: '#374151',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #D1D5DB',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #D1D5DB',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
    backgroundColor: '#fff',
    cursor: 'pointer',
  },
  buttonGroup: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    marginTop: '32px',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    color: '#374151',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  saveButton: {
    backgroundColor: '#3B82F6',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
}