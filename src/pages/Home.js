import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'

export default function Home() {
  const [showPopup, setShowPopup] = useState(false)

  useEffect(() => {
    // ถ้า login ใหม่ ให้ลบ citizen_verified
    // localStorage.removeItem('citizen_verified') // ใส่ตรงนี้ถ้าต้องการ reset ทุกครั้ง
    const isVerified = localStorage.getItem('citizen_verified') === 'true'
    if (!isVerified) {
      setShowPopup(true)
    }
  }, [])

  const handleVerify = () => {
    // ไปหน้า/ฟังก์ชันยืนยันตัวตน
    window.location.href = '/verify-citizen'
  }

  const handleClose = () => {
    setShowPopup(false)
  }

  return (
    <>
      <Navbar onLogout={() => {
        localStorage.removeItem('supabase.auth.token')
        window.location.href = '/'
      }} />
      <div style={styles.container}>
        <h1 style={styles.title}>Welcome to HandsUp</h1>
        <p style={styles.subtitle}>หน้านี้จะเป็น Dashboard หลังจาก login สำเร็จ</p>
      </div>
      {showPopup && (
        <div style={styles.popupOverlay}>
          <div style={styles.popup}>
            <h2>กรุณายืนยันตัวตนด้วยบัตรประชาชน</h2>
            <button style={styles.button} onClick={handleVerify}>ยืนยันตัวตน</button>
            <button style={styles.closeButton} onClick={handleClose}>ปิด</button>
          </div>
        </div>
      )}
    </>
  )
}

const styles = {
  container: {
    padding: '40px 20px',
    textAlign: 'center',
    fontFamily: 'Inter, sans-serif',
  },
  title: {
    fontSize: '28px',
    marginBottom: '10px',
    color: '#0076bf',
  },
  subtitle: {
    fontSize: '18px',
    color: '#374151',
  },
  popupOverlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  popup: {
    background: '#fff',
    padding: '30px 20px',
    borderRadius: '10px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
    textAlign: 'center',
    minWidth: '300px',
  },
  button: {
    background: '#0076bf',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '5px',
    margin: '10px',
    cursor: 'pointer',
    fontSize: '16px',
  },
  closeButton: {
    background: '#ccc',
    color: '#333',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '5px',
    margin: '10px',
    cursor: 'pointer',
    fontSize: '16px',
  },
}