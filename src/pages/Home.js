import React from 'react'
import Navbar from '../components/Navbar'

export default function Home() {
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
}
