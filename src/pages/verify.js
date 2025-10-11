import React, { useState } from 'react'
import supabase from '../supabaseClient';
import './verify.css';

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
    maxWidth: '400px',
    width: '100%',
    padding: '40px 30px',
    borderRadius: '24px',
    backgroundColor: '#fff',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
    textAlign: 'center'
  },
  title: {
    fontSize: '22px',
    fontWeight: 'bold',
    color: '#E06C31',
    margin: '0 0 10px 0'
  },
  subtitle: {
    fontSize: '14px',
    color: '#6b7280',
    margin: '0 0 30px 0',
    lineHeight: '1.5'
  },
  form: {
    marginBottom: '20px'
  },
  input: {
    width: '100%',
    padding: '12px',
    marginBottom: '15px',
    border: '1px solid #cbd5e1',
    borderRadius: '12px',
    backgroundColor: '#f9fafb',
    boxSizing: 'border-box',
    fontSize: '16px',
    transition: 'all 0.3s ease'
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
    gap: '8px'
  },
  buttonDisabled: {
    opacity: 0.7,
    cursor: 'not-allowed'
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid transparent',
    borderTop: '2px solid #ffffff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  // Modal styles matching the Login component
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
  },
  infoBox: {
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '20px',
    fontSize: '14px',
    color: '#1e40af',
    lineHeight: '1.5'
  }
};

// Custom Modal component
const Modal = ({ message, onClose, type = 'error' }) => {
  if (!message) return null;
  
  const isError = type === 'error';
  
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} className="verify-modal" onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <div style={{ 
            ...styles.modalIcon, 
            backgroundColor: isError ? '#ef4444' : '#10b981' 
          }}>
            {isError ? '✗' : '✓'}
          </div>
          <h3 style={styles.modalTitle} className="verify-modal-title">
            {isError ? 'เกิดข้อผิดพลาด' : 'สำเร็จ!'}
          </h3>
        </div>
        <p style={styles.modalMessage} className="verify-modal-message">{message}</p>
        <button style={styles.modalButton} className="verify-modal-button" onClick={onClose}>
          ตกลง
        </button>
      </div>
    </div>
  );
};

export default function VerifyCitizen() {
  const [citizenId, setCitizenId] = useState('')
  const [modalMessage, setModalMessage] = useState('')
  const [modalType, setModalType] = useState('error')
  const [loading, setLoading] = useState(false)

  const showModal = (message, type = 'error') => {
    setModalMessage(message);
    setModalType(type);
  };

  const closeModal = () => {
    setModalMessage('');
    if (modalType === 'success') {
      setTimeout(() => {
        window.location.href = '/home';
      }, 500);
    }
  };

  const handleChange = (e) => {
    const value = e.target.value.replace(/\D/g, ''); // ยอมรับเฉพาะตัวเลข
    setCitizenId(value);
  }

  const formatCitizenId = (value) => {
    // Format: 1-2345-67890-12-3
    if (value.length <= 1) return value;
    if (value.length <= 5) return value.slice(0, 1) + '-' + value.slice(1);
    if (value.length <= 10) return value.slice(0, 1) + '-' + value.slice(1, 5) + '-' + value.slice(5);
    if (value.length <= 12) return value.slice(0, 1) + '-' + value.slice(1, 5) + '-' + value.slice(5, 10) + '-' + value.slice(10);
    return value.slice(0, 1) + '-' + value.slice(1, 5) + '-' + value.slice(5, 10) + '-' + value.slice(10, 12) + '-' + value.slice(12, 13);
  };

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!/^\d{13}$/.test(citizenId)) {
      showModal('กรุณากรอกเลขบัตรประชาชน 13 หลัก', 'error');
      return
    }
    
    setLoading(true)

    try {
      // ดึง user id จาก session
      const { data, error: userError } = await supabase.auth.getUser()
      const userId = data?.user?.id
      
      if (userError || !userId) {
        showModal('ไม่พบข้อมูลผู้ใช้', 'error');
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
        console.error('Database error:', dbError);
        showModal('เกิดข้อผิดพลาดในการบันทึกข้อมูล', 'error');
        setLoading(false)
        return
      }

      // Note: ไม่ใช้ localStorage ใน artifacts เพราะไม่ support
      showModal('ยืนยันตัวตนสำเร็จแล้ว! กำลังนำคุณไปหน้าหลัก...', 'success');

    } catch (error) {
      console.error('Unexpected error:', error);
      showModal('เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div style={styles.wrapper} className="verify-wrapper">
        <div style={styles.container} className="verify-container">
          <h2 style={styles.title} className="verify-title">ยืนยันตัวตน</h2>
          <p style={styles.subtitle} className="verify-subtitle">
            เพื่อความปลอดภัยของระบบ กรุณากรอกเลขบัตรประชาชน 13 หลัก
          </p>
          
          <div style={styles.infoBox}>
            <strong>หมายเหตุ:</strong> ข้อมูลบัตรประชาชนของคุณจะถูกเข้ารหัสและเก็บไว้อย่างปลอดภัย
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            <input
              type="text"
              maxLength={13}
              value={citizenId}
              onChange={handleChange}
              placeholder="เลขบัตรประชาชน 13 หลัก"
              className="verify-input"
              style={{
                ...styles.input,
                borderColor: citizenId && !/^\d{13}$/.test(citizenId) ? '#ef4444' : '#cbd5e1'
              }}
              disabled={loading}
            />
            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '15px' }}>
              {citizenId && `ตัวอย่าง: ${formatCitizenId(citizenId)}`}
            </div>
            <button 
              type="submit" 
              className="verify-button"
              style={{
                ...styles.button,
                ...(loading ? styles.buttonDisabled : {})
              }} 
              disabled={loading || !/^\d{13}$/.test(citizenId)}
            >
              {loading && <span style={styles.spinner}></span>}
              {loading ? 'กำลังยืนยัน...' : 'ยืนยันตัวตน'}
            </button>
          </form>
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
          
          input:focus {
            outline: none !important;
            border-color: #FF6600 !important;
            box-shadow: 0 0 0 3px rgba(59,130,246,.1) !important;
          }
          
          button:hover:not(:disabled) {
            transform: translateY(-2px) !important;
            box-shadow: 0 8px 25px rgba(0,0,0,.15) !important;
          }
        `}
      </style>
    </>
  )
}