import React, { useState } from 'react'
import supabase from '../supabaseClient'
import { useNavigate } from 'react-router-dom'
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
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s',
    boxShadow: '0 4px 10px rgba(0, 119, 194, 0.2)'
  },
  buttonHover: {
    backgroundColor: '#005a9c'
  },
  link: {
    color: '#0077c2',
    textDecoration: 'none',
    fontWeight: '500',
    marginTop: '15px',
    display: 'block'
  },
  error: {
    color: '#e53935',
    marginTop: '10px'
  },
  success: {
    color: '#43a047',
    marginTop: '10px'
  }
}

// Custom Modal (ทดแทน alert)
const Modal = ({ message, onClose }) => {
  if (!message) return null;
  return (
    <div style={{ ...styles.wrapper, backgroundColor: 'rgba(0,0,0,0.5)', position: 'fixed', top: 0, left: 0, zIndex: 999 }}>
      <div style={{ ...styles.container, padding: '40px', textAlign: 'center' }}>
        <p style={{ ...styles.title, marginBottom: '20px' }}>แจ้งเตือน</p>
        <p>{message}</p>
        <button
          onClick={onClose}
          style={{
            ...styles.button,
            backgroundColor: '#0077c2',
            marginTop: '20px',
            width: 'auto',
            padding: '10px 20px'
          }}
        >
          ตกลง
        </button>
      </div>
    </div>
  );
};

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [modalMessage, setModalMessage] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true)

    try {
      // 1. ตรวจสอบข้อมูลล็อกอิน
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError) {
        setModalMessage(authError.message)
        setLoading(false)
        return
      }
      
      // 2. ถ้าล็อกอินสำเร็จ ไปหน้าหลัก (โดยไม่ต้องเก็บ user_id ใน localStorage)
      navigate('/home');

    } catch (error) {
      console.error('Login error:', error);
      setModalMessage('เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.container}>
        <img src={logo} alt="HandsUp Logo" style={styles.logo} />
        <div style={styles.welcomeTitle}>เข้าสู่ระบบ</div>
        <div style={styles.welcomeSubtitle}>เพื่อเข้าใช้งานระบบ HandsUp</div>
        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="อีเมล"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
            required
          />
          <input
            type="password"
            placeholder="รหัสผ่าน"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            required
          />
          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>
        <a href="/register" style={styles.link}>
          ยังไม่มีบัญชี? สมัครสมาชิกที่นี่
        </a>
      </div>
      <Modal message={modalMessage} onClose={() => setModalMessage('')} />
    </div>
  )
}
