import React, { useState } from 'react';
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import logo from '../asset/logoweb.png';
import './Login.css';

// All styles are moved to the top of the file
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
  },
  // Updated Modal styles to match PostTask design
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(4px)'
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: '18px',
    padding: '28px',
    maxWidth: '380px',
    width: '90%',
    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.2)',
    animation: 'modalAppear 0.3s ease-out',
    textAlign: 'center'
  },
  modalHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '18px'
  },
  modalIcon: {
    width: '55px',
    height: '55px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '22px',
    marginBottom: '14px',
    color: '#ffffff'
  },
  modalTitle: {
    fontSize: '19px',
    fontWeight: '700',
    color: '#1f2937',
    margin: 0
  },
  modalMessage: {
    fontSize: '15px',
    color: '#6b7280',
    marginBottom: '22px',
    lineHeight: '1.5'
  },
  modalButton: {
    backgroundColor: '#3b82f6',
    color: '#ffffff',
    border: 'none',
    padding: '11px 22px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'all 0.3s ease',
    fontFamily: 'inherit'
  }
};

// Custom Modal with improved design (matching PostTask style)
const Modal = ({ message, onClose, type = 'error' }) => {
  if (!message) return null;
  
  const isError = type === 'error' || message.includes('error') || message.includes('ข้อผิดพลาด') || message.includes('ไม่ถูกต้อง');
  
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} className="login-modal" onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <div style={{ 
            ...styles.modalIcon, 
            backgroundColor: isError ? '#ef4444' : '#10b981' 
          }}>
            {isError ? '✗' : '✓'}
          </div>
          <h3 style={styles.modalTitle} className="login-modal-title">
            {isError ? 'เกิดข้อผิดพลาด' : 'สำเร็จ!'}
          </h3>
        </div>
        <p style={styles.modalMessage} className="login-modal-message">{message}</p>
        <button style={styles.modalButton} className="login-modal-button" onClick={onClose}>
          ตกลง
        </button>
      </div>
    </div>
  );
};

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [modalType, setModalType] = useState('error');

  const showModalMessage = (message, type = 'error') => {
    setModalMessage(message);
    setModalType(type);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authError) {
        showModalMessage(authError.message, 'error');
        setLoading(false);
        return;
      }

      // Check user's verification status
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('is_verified')
        .eq('auth_id', authData.user.id)
        .single();
      
      if (userError) {
        console.error('Error fetching user data:', userError);
        showModalMessage('ไม่พบข้อมูลผู้ใช้ กรุณาลองใหม่อีกครั้ง', 'error');
        setLoading(false);
        return;
      }

      // Navigate based on verification status
      if (userData?.is_verified) {
        navigate('/home');
      } else {
        navigate('/verify');
      }

    } catch (error) {
      console.error('Login error:', error);
      showModalMessage('เกิดข้อผิดพลาดในการเข้าสู่ระบบ', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style={styles.wrapper} className="login-wrapper">
        <div style={styles.container} className="login-container">
          <img src={logo} alt="HandsUp Logo" style={styles.logo} className="login-logo" />
          <div style={styles.welcomeTitle} className="login-welcome-title">เข้าสู่ระบบ</div>
          <div style={styles.welcomeSubtitle} className="login-welcome-subtitle">เพื่อเข้าใช้งานระบบ HandsUp</div>
          <form onSubmit={handleLogin}>
            <input
              type="email"
              placeholder="อีเมล"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              className="login-input"
              required
            />
            <input
              type="password"
              placeholder="รหัสผ่าน"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              className="login-input"
              required
            />
            <button type="submit" style={styles.button} className="login-button" disabled={loading}>
              {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>
          <a href="/register" style={styles.link} className="login-link">
            ยังไม่มีบัญชี? สมัครสมาชิกที่นี่
          </a>
        </div>
        
        {modalMessage && (
          <Modal 
            message={modalMessage} 
            onClose={() => setModalMessage('')}
            type={modalType}
          />
        )}
      </div>
      
      {/* Add animation styles */}
      <style>
        {`
          @keyframes modalAppear {
            from {
              opacity: 0;
              transform: translateY(-20px) scale(0.95);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
          
          button:hover:not(:disabled) {
            transform: translateY(-2px) !important;
            box-shadow: 0 8px 25px rgba(0,0,0,.15) !important;
          }
        `}
      </style>
    </>
  );
}