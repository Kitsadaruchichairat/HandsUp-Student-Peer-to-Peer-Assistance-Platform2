import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import supabase from '../supabaseClient'

export default function Profile() {
  const [userData, setUserData] = useState(null)

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: userProfile } = await supabase
          .from('users')
          .select('username, email, full_name, faculty, created_at, points')
          .eq('auth_id', user.id)
          .single()

        if (userProfile) {
          setUserData({
            name: userProfile.full_name || '',
            username: userProfile.username || '',
            email: userProfile.email || '',
            faculty: userProfile.faculty || '',
            createdAt: new Date(userProfile.created_at).toLocaleDateString('th-TH', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
            points: userProfile.points ?? 0,
            missionsHelped: '', // future data
            missionsCreated: '',
            medals: '',
            skills: [], // add skills here if available
          })
        }
      }
    }

    fetchUserData()
  }, [])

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
              <h2 style={styles.name}>{userData?.username || 'ยังไม่มีชื่อผู้ใช้'}</h2>
              <p style={styles.email}>{userData?.email || 'ยังไม่มีอีเมล'}</p>
              <p style={styles.faculty}>{userData?.faculty || 'ยังไม่ระบุคณะ'}</p>
              <p style={styles.joinDate}>
                {userData?.createdAt
                  ? `เข้าร่วมเมื่อ ${userData.createdAt}`
                  : 'ยังไม่มีข้อมูลวันสมัคร'}
              </p>
            </div>
          </div>
          <button style={styles.editBtn}>แก้ไขโปรไฟล์</button>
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
            <p style={{ color: '#6B7280', fontSize: '14px' }}>ยังไม่มีข้อมูลความถนัด</p>
          )}
        </div>
      </div>
    </>
  )
}

function StatCard({ label, value }) {
  return (
    <div style={styles.statCard}>
      <p style={styles.statValue}>{value}</p>
      <p style={styles.statLabel}>{label}</p>
    </div>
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
  name: {
    fontSize: '22px',
    fontWeight: '600',
    margin: '0 0 4px 0',
    color: '#111827',
  },
  email: {
    fontSize: '14px',
    color: '#6B7280',
    margin: '0 0 2px 0',
  },
  faculty: {
    fontSize: '14px',
    color: '#0EA5E9',
    margin: '0 0 2px 0',
    fontWeight: '500',
  },
  joinDate: {
    fontSize: '12px',
    color: '#9CA3AF',
    margin: 0,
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
}
