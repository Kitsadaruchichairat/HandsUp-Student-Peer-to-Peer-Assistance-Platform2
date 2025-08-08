import React, { useState } from 'react'
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom'

export default function Register() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [faculty, setFaculty] = useState('')

  const handleRegister = async () => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          name,
          faculty,
          status: 'active',
          points: 0
        }
      }
    })
    if (error) {
      alert(error.message)
    } else {
      alert('ลงทะเบียนสำเร็จ กรุณายืนยันอีเมล')
      navigate('/')
    }
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>สมัครสมาชิก</h2>
      <input
        placeholder="ชื่อผู้ใช้"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        style={styles.input}
      />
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
      <input
        placeholder="ชื่อ-สกุล"
        value={name}
        onChange={(e) => setName(e.target.value)}
        style={styles.input}
      />
      <input
        placeholder="คณะ"
        value={faculty}
        onChange={(e) => setFaculty(e.target.value)}
        style={styles.input}
      />
      <button onClick={handleRegister} style={styles.button}>สมัครสมาชิก</button>
      <p style={styles.link} onClick={() => navigate('/')}>กลับไปเข้าสู่ระบบ</p>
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
    backgroundColor: '#10B981',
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
