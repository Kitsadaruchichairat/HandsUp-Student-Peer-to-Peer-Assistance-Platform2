import React, { useState } from 'react'
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleLogin = async () => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    if (error) {
      alert(error.message)
    } else {
      navigate('/home')
    }
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>เข้าสู่ระบบ</h2>
      <input
        type="email"
        placeholder="อีเมล"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={styles.input}
      />
      <input
        type="password"
        placeholder="รหัสผ่าน"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={styles.input}
      />
      <button onClick={handleLogin} style={styles.button}>เข้าสู่ระบบ</button>
      <p style={styles.link} onClick={() => navigate('/register')}>ยังไม่มีบัญชี? สมัครสมาชิก</p>
    </div>
  )
}

const styles = {
  container: {
    maxWidth: '400px',
    margin: '50px auto',
    padding: '20px',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontFamily: 'Inter, sans-serif'
  },
  title: {
    textAlign: 'center',
    marginBottom: '20px',
    color: '#3B82F6'
  },
  input: {
    width: '100%',
    padding: '10px',
    marginBottom: '15px',
    border: '1px solid #d1d5db',
    borderRadius: '5px'
  },
  button: {
    width: '100%',
    backgroundColor: '#3B82F6',
    color: '#fff',
    padding: '10px',
    borderRadius: '5px',
    border: 'none',
  },
  link: {
    marginTop: '15px',
    textAlign: 'center',
    color: '#3B82F6',
    cursor: 'pointer',
  },
}
