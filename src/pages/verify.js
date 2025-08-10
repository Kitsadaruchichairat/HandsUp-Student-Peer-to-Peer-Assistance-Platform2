import React, { useState } from 'react'
import supabase from '../supabaseClient';

export default function VerifyCitizen() {
  const [citizenId, setCitizenId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setCitizenId(e.target.value)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!/^\d{13}$/.test(citizenId)) {
      setError('กรุณากรอกเลขบัตรประชาชน 13 หลัก')
      return
    }
    setLoading(true)

    // ดึง user id จาก session
    const { data, error: userError } = await supabase.auth.getUser()
    const userId = data?.user?.id
    if (userError || !userId) {
      setError('ไม่พบข้อมูลผู้ใช้')
      setLoading(false)
      return
    }

    // อัปเดต thai_id, is_verified, verified_at ใน users โดยใช้ auth_id
    const { error: dbError } = await supabase
      .from('users')
      .update({
        thai_id: citizenId,
        is_verified: true,
        verified_at: new Date().toISOString(),
      })
      .eq('auth_id', userId)

    if (dbError) {
      setError('เกิดข้อผิดพลาดในการบันทึกข้อมูล')
      setLoading(false)
      return
    }

    localStorage.setItem('citizen_verified', 'true')
    alert('ยืนยันตัวตนสำเร็จ!')
    window.location.href = '/home'
  }

  return (
    <div style={styles.container}>
      <h2>ยืนยันตัวตนด้วยบัตรประชาชน</h2>
      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="text"
          maxLength={13}
          value={citizenId}
          onChange={handleChange}
          placeholder="เลขบัตรประชาชน 13 หลัก"
          style={styles.input}
          disabled={loading}
        />
        <button type="submit" style={styles.button} disabled={loading}>
          {loading ? 'กำลังบันทึก...' : 'ยืนยัน'}
        </button>
      </form>
      {error && <p style={styles.error}>{error}</p>}
    </div>
  )
}

const styles = {
  container: {
    maxWidth: '400px',
    margin: '60px auto',
    padding: '30px',
    background: '#fff',
    borderRadius: '10px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    textAlign: 'center',
    fontFamily: 'Inter, sans-serif',
  },
  form: {
    marginTop: '20px',
  },
  input: {
    width: '80%',
    padding: '10px',
    fontSize: '16px',
    borderRadius: '5px',
    border: '1px solid #ccc',
    marginBottom: '15px',
  },
  button: {
    background: '#0076bf',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '16px',
  },
  error: {
    color: 'red',
    marginTop: '10px',
  },   
}
