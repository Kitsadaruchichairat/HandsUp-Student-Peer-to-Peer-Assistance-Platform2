import React, { useState } from 'react'
import supabase from '../supabaseClient'
import logo from '../asset/logoweb.png'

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
    padding: '160px 30px 40px',
    borderRadius: '24px',
    backgroundColor: '#fff',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
    textAlign: 'center',
    fontFamily: 'Inter, sans-serif',
    position: 'relative'
  },
  logo: {
    width: '220px',
    position: 'absolute',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)'
  },
  welcomeTitle: {
    fontSize: '22px',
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
    fontSize: '20px'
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

export default function AdminLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // 1. เช็ค email กับ password ใน Supabase Auth
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: username,
      password: password
    })

    if (signInError || !signInData?.user) {
      setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (Auth)')
      setLoading(false)
      return
    }

    // 2. เช็ค email ในตาราง Admin
    const { data: adminData, error: adminError } = await supabase
      .from('Admin')
      .select('*')
      .eq('email', username)
      .single()

    if (adminError || !adminData) {
      setError('ไม่พบบัญชีผู้ดูแลระบบนี้')
      setLoading(false)
      return
    }

    // 3. ถ้าตรงกัน ให้ใช้งานต่อ
    localStorage.setItem('admin_logged_in', 'true')
    localStorage.setItem('admin_email', username)
    window.location.href = '/HomeAdmin' // เปลี่ยนเส้นทางไปยังหน้า Admin Home
    setLoading(false)
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.container}>
        <img src={logo} alt="Logo" style={styles.logo} />
        <div style={styles.welcomeTitle}>เข้าสู่ระบบผู้ดูแล</div>
        <div style={styles.welcomeSubtitle}>สำหรับผู้ดูแลระบบเท่านั้น</div>
        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Email"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={styles.input}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={styles.input}
          />
          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>
        {error && <p style={{ color: 'red', marginTop: 10 }}>{error}</p>}
        <div style={styles.link}>ลืมรหัสผ่าน? ติดต่อผู้ดูแลระบบ</div>
      </div>
    </div>
  )
}