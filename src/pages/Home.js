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
        <h1>Welcome to HandsUp</h1>
        <p>หน้านี้จะเป็น Dashboard หลังจาก login สำเร็จ</p>
      </div>
    </>
  )
}

const styles = {
  container: {
    padding: '20px',
    fontFamily: 'Inter, sans-serif',
  },
}
