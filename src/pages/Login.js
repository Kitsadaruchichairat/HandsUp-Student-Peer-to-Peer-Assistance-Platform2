import React, { useState } from 'react'
import supabase from '../supabaseClient'
import { useNavigate } from 'react-router-dom'
import logo from '../asset/logoweb.png'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        alert(error.message)
        setLoading(false)
        return
      }

      // ดึงข้อมูลผู้ใช้จากฐานข้อมูลเพื่อตรวจสอบการยืนยันตัวตน
      const userId = data.user.id
      const { data: userProfile, error: userError } = await supabase
        .from('users')
        .select('verified_at')
        .eq('auth_id', userId)
        .single()

      if (userError) {
        alert('เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้')
        setLoading(false)
        return
      }

      // ถ้า `verified_at` เป็น null (ยังไม่ได้ยืนยันตัวตน)
      if (!userProfile?.verified_at) {
        navigate('/verify-citizen')  // ไปหน้าการยืนยันตัวตน
      } else {
        navigate('/home')  // ถ้ายืนยันตัวตนแล้ว, ไปหน้า Home
      }

    } catch (err) {
      alert('เกิดข้อผิดพลาด: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.container}>
        <img src={logo} alt="logo" style={styles.logo} />

        <h1 style={styles.welcomeTitle}>Hello!</h1>
        <p style={styles.welcomeSubtitle}>Welcome to HandsUp</p>

        <h2 style={styles.title}>Login</h2>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={styles.input}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={styles.input}
        />
        <button onClick={handleLogin} style={styles.button} disabled={loading}>
          {loading ? 'กำลังเข้าสู่ระบบ...' : 'Login'}
        </button>
        <p style={styles.link} onClick={() => navigate('/register')}>Create New Account</p>
      </div>
    </div>
  )
}

const styles = {
  wrapper: {
    backgroundColor: '#e6f0fa',
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px'
  },
  container: {
    maxWidth: '400px',
    width: '100%',
    padding: '160px 30px 40px', // เพิ่มช่องว่างบนให้โลโก้ไม่ทับตัวหนังสือ
    borderRadius: '24px',
    backgroundColor: '#fff',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
    textAlign: 'center',
    fontFamily: 'Inter, sans-serif',
    position: 'relative'
  },
  logo: {
    width: '220px', // ลดขนาดโลโก้ลงจาก 200px
    position: 'absolute',
    top: '20px', // เลื่อนลงมาอีกนิดเพื่อเว้นที่
    left: '50%',
    transform: 'translateX(-50%)'
  },
  welcomeTitle: {
    fontSize: '22px', // ลดขนาด font จาก 24px
    fontWeight: 'bold',
    color: '#0077c2',
    margin: '0 0 5px 0'
  },
  welcomeSubtitle: {
    fontSize: '16px',
    color: '#0077c2',
    margin: '0 0 20px 0'
  },
  title: {
    color: '#0077c2',
    marginBottom: '20px',
    fontSize: '20px' // ลดขนาด font จาก 24px
  },
  input: {
    width: '100%',
    padding: '12px',
    marginBottom: '15px',
    border: '1px solid #cbd5e1',
    borderRadius: '12px',
    backgroundColor: '#f9fafb',
    boxSizing: 'border-box'
  },
  button: {
    width: '100%',
    backgroundColor: '#0077c2',
    color: '#fff',
    padding: '12px',
    borderRadius: '12px',
    border: 'none',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer'
  },
  link: {
    marginTop: '15px',
    textAlign: 'center',
    color: '#0077c2',
    cursor: 'pointer',
    fontSize: '14px'
  }
}
