import React, { useState } from 'react';
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import './Register.css';

const styles = {
  wrapper: {
    backgroundColor: '#FFF2E6',
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
    fontFamily: 'Inter, sans-serif'
  },
  container: {
    maxWidth: '450px',
    width: '100%',
    padding: '40px 30px',
    borderRadius: '24px',
    backgroundColor: '#fff',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
    textAlign: 'center'
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#E06C31',
    margin: '0 0 10px 0'
  },
  subtitle: {
    fontSize: '14px',
    color: '#6b7280',
    margin: '0 0 25px 0'
  },
  inputGroup: {
    marginBottom: '15px',
    textAlign: 'left'
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '5px'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #cbd5e1',
    borderRadius: '12px',
    backgroundColor: '#f9fafb',
    boxSizing: 'border-box',
    fontSize: '14px',
    transition: 'all 0.3s ease'
  },
  select: {
    width: '100%',
    padding: '12px',
    border: '1px solid #cbd5e1',
    borderRadius: '12px',
    backgroundColor: '#f9fafb',
    boxSizing: 'border-box',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'all 0.3s ease'
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '15px'
  },
  button: {
    width: '100%',
    backgroundColor: '#E06C31',
    color: '#fff',
    padding: '12px',
    borderRadius: '12px',
    border: 'none',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    boxShadow: '0 4px 10px rgba(224, 108, 49, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginTop: '20px'
  },
  buttonDisabled: {
    backgroundColor: '#9ca3af',
    cursor: 'not-allowed',
    opacity: 0.7
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid transparent',
    borderTop: '2px solid #ffffff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  link: {
    marginTop: '15px',
    color: '#E06C31',
    cursor: 'pointer',
    fontSize: '14px',
    textDecoration: 'none',
    fontWeight: '500',
    transition: 'color 0.3s ease'
  },
  linkDisabled: {
    color: '#9ca3af',
    cursor: 'not-allowed'
  },
  // Modal styles matching other components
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
    backgroundColor: '#E06C31',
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

// Custom Modal component
const Modal = ({ message, onClose, type = 'error' }) => {
  if (!message) return null;
  
  const isError = type === 'error';
  
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} className="register-modal" onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <div style={{ 
            ...styles.modalIcon, 
            backgroundColor: isError ? '#ef4444' : '#10b981' 
          }} className="register-modal-icon">
            {isError ? '✗' : '✓'}
          </div>
          <h3 style={styles.modalTitle} className="register-modal-title">
            {isError ? 'เกิดข้อผิดพลาด' : 'สำเร็จ!'}
          </h3>
        </div>
        <p style={styles.modalMessage} className="register-modal-message">{message}</p>
        <button style={styles.modalButton} className="register-modal-button" onClick={onClose}>
          ตกลง
        </button>
      </div>
    </div>
  );
};

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    firstName: '',
    lastName: '',
    faculty: ''
  });
  const [loading, setLoading] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [modalType, setModalType] = useState('error');

  const showModal = (message, type = 'error') => {
    setModalMessage(message);
    setModalType(type);
  };

  const closeModal = () => {
    setModalMessage('');
    if (modalType === 'success') {
      setTimeout(() => {
        navigate('/');
      }, 500);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    const { username, email, password, firstName, lastName, faculty } = formData;
    
    if (!username.trim()) {
      showModal('กรุณากรอกชื่อผู้ใช้', 'error');
      return false;
    }
    if (!email.trim()) {
      showModal('กรุณากรอกอีเมล', 'error');
      return false;
    }
    if (!password.trim()) {
      showModal('กรุณากรอกรหัสผ่าน', 'error');
      return false;
    }
    if (password.length < 6) {
      showModal('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'error');
      return false;
    }
    if (!firstName.trim()) {
      showModal('กรุณากรอกชื่อ', 'error');
      return false;
    }
    if (!lastName.trim()) {
      showModal('กรุณากรอกนามสกุล', 'error');
      return false;
    }
    if (!faculty) {
      showModal('กรุณาเลือกคณะ', 'error');
      return false;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showModal('รูปแบบอีเมลไม่ถูกต้อง', 'error');
      return false;
    }

    return true;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const { username, email, password, firstName, lastName, faculty } = formData;
    setLoading(true);

    try {
      // ขั้นตอนที่ 1: ลงทะเบียนผู้ใช้ในระบบ Auth ของ Supabase
      console.log('Step 1: Signing up user with Supabase Auth...');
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
      });
      
      if (error) {
        console.error('Sign up error:', error.message);
        showModal(error.message, 'error');
        setLoading(false);
        return;
      }
      
      // ขั้นตอนที่ 2: บันทึกข้อมูลโปรไฟล์ลงตาราง users
      if (data.user) {
        console.log('Step 2: User signed up successfully. Inserting profile into "users" table...');
        console.log('User ID:', data.user.id);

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
            is_verified: false,
          });
        
        if (insertError) {
          console.error('Profile insert error:', insertError.message);
          showModal('เกิดข้อผิดพลาดในการบันทึกข้อมูล: ' + insertError.message, 'error');
          setLoading(false);
          return;
        }

        console.log('Profile inserted successfully!');
      }

      showModal('ลงทะเบียนสำเร็จ! กรุณายืนยันอีเมลของคุณ และเข้าสู่ระบบ', 'success');
      
    } catch (err) {
      console.error('An unexpected error occurred:', err.message);
      showModal('เกิดข้อผิดพลาด: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = () => {
    const { username, email, password, firstName, lastName, faculty } = formData;
    return username.trim() && email.trim() && password.trim() && 
           firstName.trim() && lastName.trim() && faculty;
  };

  return (
    <>
      <div style={styles.wrapper} className="register-wrapper">
        <div style={styles.container} className="register-container">
          <h2 style={styles.title} className="register-title">สมัครสมาชิก</h2>
          <p style={styles.subtitle} className="register-subtitle">สร้างบัญชีใหม่เพื่อเข้าใช้งานระบบ HandsUp</p>

          <form onSubmit={handleRegister}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>ชื่อผู้ใช้ *</label>
              <input
                name="username"
                placeholder="ชื่อผู้ใช้"
                value={formData.username}
                onChange={handleChange}
                style={styles.input}
                className="register-input"
                disabled={loading}
                required
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>อีเมล *</label>
              <input
                name="email"
                type="email"
                placeholder="อีเมล"
                value={formData.email}
                onChange={handleChange}
                style={styles.input}
                className="register-input"
                disabled={loading}
                required
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>รหัสผ่าน *</label>
              <input
                name="password"
                type="password"
                placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
                value={formData.password}
                onChange={handleChange}
                style={styles.input}
                className="register-input"
                disabled={loading}
                required
                minLength={6}
              />
            </div>

            <div style={styles.row} className="register-row">
              <div style={styles.inputGroup}>
                <label style={styles.label}>ชื่อ *</label>
                <input
                  name="firstName"
                  placeholder="ชื่อ"
                  value={formData.firstName}
                  onChange={handleChange}
                  style={styles.input}
                  className="register-input"
                  disabled={loading}
                  required
                />
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>นามสกุล *</label>
                <input
                  name="lastName"
                  placeholder="นามสกุล"
                  value={formData.lastName}
                  onChange={handleChange}
                  style={styles.input}
                  className="register-input"
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>คณะ *</label>
              <select
                name="faculty"
                value={formData.faculty}
                onChange={handleChange}
                style={styles.select}
                className="register-select"
                disabled={loading}
                required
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
            </div>

            <button 
              type="submit"
              style={{
                ...styles.button,
                ...(loading || !isFormValid() ? styles.buttonDisabled : {})
              }}
              className="register-button"
              disabled={loading || !isFormValid()}
            >
              {loading && <span style={styles.spinner}></span>}
              {loading ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก'}
            </button>
          </form>
          
          <p 
            style={{
              ...styles.link,
              ...(loading ? styles.linkDisabled : {})
            }}
            className="register-link"
            onClick={loading ? null : () => navigate('/')}
          >
            มีบัญชีแล้ว? เข้าสู่ระบบที่นี่
          </p>
        </div>

        {modalMessage && (
          <Modal 
            message={modalMessage} 
            onClose={closeModal}
            type={modalType}
          />
        )}
      </div>

      {/* Add animation styles */}
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          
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
          
          input:focus, select:focus {
            outline: none !important;
            border-color: #E06C31 !important;
            box-shadow: 0 0 0 3px rgba(59,130,246,.1) !important;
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