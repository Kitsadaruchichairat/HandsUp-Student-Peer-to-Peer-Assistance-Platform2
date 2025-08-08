import React, { useState } from 'react'
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom'

export default function Register() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [faculty, setFaculty] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async () => {
    if (!username || !email || !password || !firstName || !lastName || !faculty) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน')
      return
    }

    setLoading(true)

    try {
      // 1. สมัคร Auth ก่อน
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username,
            first_name: firstName,
            last_name: lastName,
            faculty,
          }
        }
      })
      
      if (error) {
        alert(error.message)
        setLoading(false)
        return
      }

      // 2. บันทึกลงตาราง users
      if (data.user) {
        const { error: insertError } = await supabase
          .from('users')
          .insert({
            auth_id: data.user.id,
            username: username,
            email: email,
            first_name: firstName,
            last_name: lastName,
            faculty: faculty,
            points: 0,
            account_status: 'active'
          })
        
        if (insertError) {
          alert('เกิดข้อผิดพลาดในการบันทึกข้อมูล: ' + insertError.message)
          setLoading(false)
          return
        }
      }

      alert('ลงทะเบียนสำเร็จ กรุณายืนยันอีเมล')
      navigate('/')
      
    } catch (err) {
      alert('เกิดข้อผิดพลาด: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.container}>
        <h2 style={styles.title}>สมัครสมาชิก</h2>

        <input
          placeholder="ชื่อผู้ใช้"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={styles.input}
          disabled={loading}
        />
        <input
          type="email"
          placeholder="อีเมล"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={styles.input}
          disabled={loading}
        />
        <input
          type="password"
          placeholder="รหัสผ่าน"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={styles.input}
          disabled={loading}
        />

        <input
          placeholder="ชื่อ"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          style={styles.input}
          disabled={loading}
        />

        <input
          placeholder="นามสกุล"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          style={styles.input}
          disabled={loading}
        />

        <select
          value={faculty}
          onChange={(e) => setFaculty(e.target.value)}
          style={styles.input}
          disabled={loading}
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

        <button 
          onClick={handleRegister} 
          style={loading ? styles.buttonDisabled : styles.button}
          disabled={loading}
        >
          {loading ? 'กำลังสมัคร...' : 'สมัครสมาชิก'}
        </button>
        
        <p 
          style={loading ? styles.linkDisabled : styles.link} 
          onClick={loading ? null : () => navigate('/')}
        >
          กลับไปเข้าสู่ระบบ
        </p>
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
    padding: '40px 30px',
    borderRadius: '24px',
    backgroundColor: '#fff',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
    textAlign: 'center',
    fontFamily: 'Inter, sans-serif',
    position: 'relative'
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
  buttonDisabled: {
    width: '100%',
    backgroundColor: '#9ca3af',
    color: '#fff',
    padding: '12px',
    borderRadius: '12px',
    border: 'none',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'not-allowed'
  },
  link: {
    marginTop: '15px',
    textAlign: 'center',
    color: '#0077c2',
    cursor: 'pointer',
    fontSize: '14px'
  },
  linkDisabled: {
    marginTop: '15px',
    textAlign: 'center',
    color: '#9ca3af',
    cursor: 'not-allowed',
    fontSize: '14px'
  }
}
