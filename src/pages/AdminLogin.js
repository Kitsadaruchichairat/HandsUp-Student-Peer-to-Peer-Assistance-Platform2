import React, { useState } from 'react';
import supabase from '../supabaseClient';
import logo from '../asset/logoweb.png';
import { useNavigate } from 'react-router-dom';
import './AdminLogin.css';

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
    color: '#0077c2',
    fontSize: '14px',
    marginTop: '15px',
    display: 'block'
  },
  error: {
    color: '#c0392b',
    fontSize: '14px',
    marginTop: '10px'
  }
};

const ADMIN_EMAILS = ['admin@g.com'];

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // ใช้ signInWithPassword พร้อมกับกำหนด storage เป็น sessionStorage
      const { data, error } = await supabase.auth.signInWithPassword(
        {
          email: username,
          password: password,
        },
        {
          auth: {
            storage: window.sessionStorage, // แก้ไขที่นี่
            flowType: 'pkce'
          }
        }
      );

      if (error) {
        setError(error.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
        setLoading(false);
        return;
      }

      const { user } = data;

      // ตรวจสอบว่าผู้ใช้ที่ล็อกอินเป็น Admin
      if (user && ADMIN_EMAILS.includes(user.email)) {
        navigate('/HomeAdmin');
      } else {
        await supabase.auth.signOut({ scope: 'local' });
        await supabase.auth.signOut({ scope: 'session' });
        setError('คุณไม่มีสิทธิ์เข้าถึงหน้านี้');
      }

    } catch (err) {
      console.error('Login error:', err);
      setError('เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper} className="adminlogin-wrapper">
      <div style={styles.container} className="adminlogin-container">
        <img src={logo} alt="Logo" style={styles.logo} className="adminlogin-logo" />
        <div style={styles.welcomeTitle} className="adminlogin-welcome-title">เข้าสู่ระบบผู้ดูแล</div>
        <div style={styles.welcomeSubtitle} className="adminlogin-welcome-subtitle">สำหรับผู้ดูแลระบบเท่านั้น</div>
        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Email"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={styles.input}
            className="adminlogin-input"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={styles.input}
            className="adminlogin-input"
          />
          <button type="submit" style={styles.button} className="adminlogin-button" disabled={loading}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>
        {error && <div style={styles.error}>{error}</div>}
      </div>
    </div>
  );
}