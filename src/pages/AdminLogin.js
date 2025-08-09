import React, { useState } from 'react'
import supabase from '../supabaseClient'

export default function AdminLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    // 1. เช็ค email กับ password ใน Supabase Auth
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: username,
      password: password
    })

    if (signInError || !signInData?.user) {
      setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (Auth)')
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
      return
    }

    // 3. ถ้าตรงกัน ให้ใช้งานต่อ
    localStorage.setItem('admin_logged_in', 'true')
    localStorage.setItem('admin_email', username)
    window.location.href = '/admin/rewards'
  }

  return (
    <div style={{ maxWidth: 400, margin: '60px auto', padding: 30, background: '#fff', borderRadius: 10 }}>
      <h2>Admin Login</h2>
      <form onSubmit={handleLogin}>
        <input
          type="text"
          placeholder="Email"
          value={username}
          onChange={e => setUsername(e.target.value)}
          style={{ width: '100%', marginBottom: 10, padding: 8 }}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          style={{ width: '100%', marginBottom: 10, padding: 8 }}
        />
        <button type="submit" style={{ width: '100%', padding: 10, background: '#0076bf', color: '#fff', border: 'none', borderRadius: 5 }}>
          เข้าสู่ระบบ
        </button>
      </form>
      {error && <p style={{ color: 'red', marginTop: 10 }}>{error}</p>}
    </div>
  )
}