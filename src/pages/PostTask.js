import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';

export default function PostTask() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    faculty: '',
    reward_points: '',
    deadline: '',
    urgency: 'ไม่ด่วน',
    creator_id: '',
    posted_by: ''
  });

  const [statusMessage, setStatusMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('success'); // 'success' หรือ 'error'

  // ดึงข้อมูลผู้ใช้ที่ล็อกอินอยู่
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) {
          console.error('Error fetching user:', error);
          showModalMessage('ไม่สามารถดึงข้อมูลผู้ใช้ได้', 'error');
          return;
        }
        
        if (user) {
          setFormData(prev => ({ 
            ...prev, 
            creator_id: user.id,
            posted_by: user.email || user.id
          }));
        } else {
          showModalMessage('กรุณาเข้าสู่ระบบก่อนสร้างภารกิจ', 'error');
        }
      } catch (error) {
        console.error('Error in fetchUser:', error);
        showModalMessage('เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้', 'error');
      }
    };
    fetchUser();
  }, []);

  const showModalMessage = (message, type = 'success') => {
    setStatusMessage(message);
    setModalType(type);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setStatusMessage('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUrgencyChange = (value) => {
    setFormData(prev => ({ ...prev, urgency: value }));
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      showModalMessage('กรุณากรอกหัวข้อภารกิจ', 'error');
      return false;
    }
    if (!formData.description.trim()) {
      showModalMessage('กรุณากรอกรายละเอียดภารกิจ', 'error');
      return false;
    }
    if (!formData.category) {
      showModalMessage('กรุณาเลือกประเภทภารกิจ', 'error');
      return false;
    }
    if (!formData.faculty) {
      showModalMessage('กรุณาเลือกคณะ', 'error');
      return false;
    }
    if (!formData.reward_points || formData.reward_points < 50 || formData.reward_points > 500) {
      showModalMessage('กรุณากรอกแต้มให้ระหว่าง 50-500', 'error');
      return false;
    }
    if (!formData.deadline) {
      showModalMessage('กรุณาเลือกวันที่สิ้นสุด', 'error');
      return false;
    }
    if (!formData.creator_id || !formData.posted_by) {
      showModalMessage('ไม่พบข้อมูลผู้ใช้ กรุณาเข้าสู่ระบบใหม่', 'error');
      return false;
    }
    
    // ตรวจสอบวันที่สิ้นสุดต้องไม่เป็นอดีต
    const selectedDate = new Date(formData.deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      showModalMessage('วันที่สิ้นสุดต้องไม่เป็นวันในอดีต', 'error');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const taskData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        faculty: formData.faculty,
        reward_points: parseInt(formData.reward_points),
        deadline: formData.deadline,
        urgency: formData.urgency,
        creator_id: formData.creator_id,
        posted_by: formData.posted_by
      };

      console.log('Submitting data:', taskData);

      const { data, error } = await supabase
        .from('tasks')
        .insert([taskData])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        console.error('Full error object:', JSON.stringify(error, null, 2));
        
        let errorMessage = 'ไม่สามารถส่งข้อมูลได้';
        
        if (error.message) {
          errorMessage = error.message;
        } else if (error.details) {
          errorMessage = error.details;
        } else if (error.hint) {
          errorMessage = error.hint;
        } else if (error.code) {
          switch (error.code) {
            case '42501':
              errorMessage = 'ไม่มีสิทธิ์ในการเพิ่มข้อมูล กรุณาตรวจสอบการตั้งค่า RLS';
              break;
            case '23505':
              errorMessage = 'ข้อมูลซ้ำ';
              break;
            case '23502':
              errorMessage = 'ข้อมูลที่จำเป็นขาดหายไป';
              break;
            default:
              errorMessage = `รหัสข้อผิดพลาด: ${error.code}`;
          }
        }
        
        showModalMessage(`เกิดข้อผิดพลาด: ${errorMessage}`, 'error');
        setLoading(false);
        return;
      }

      console.log('Insert successful:', data);
      showModalMessage('สร้างภารกิจสำเร็จแล้ว!', 'success');
      
      // รีเซ็ตฟอร์ม
      setFormData({
        title: '',
        description: '',
        category: '',
        faculty: '',
        reward_points: '',
        deadline: '',
        urgency: 'ไม่ด่วน',
        creator_id: formData.creator_id,
        posted_by: formData.posted_by
      });

    } catch (error) {
      console.error('Unexpected error:', error);
      showModalMessage('เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง', 'error');
    }

    setLoading(false);
  };

  const handleCancel = () => {
    setFormData({
      title: '',
      description: '',
      category: '',
      faculty: '',
      reward_points: '',
      deadline: '',
      urgency: 'ไม่ด่วน',
      creator_id: formData.creator_id,
      posted_by: formData.posted_by
    });
  };

  return (
    <>
      <Navbar onLogout={() => {
        supabase.auth.signOut().then(() => {
          window.location.href = '/';
        });
      }} />
      <div style={styles.page}>
        <div style={styles.container}>
          <div style={styles.formCard}>
            <h2 style={styles.formTitle}>สร้างภารกิจใหม่</h2>
            <form onSubmit={handleSubmit}>
              
              <div style={styles.inputGroup}>
                <label style={styles.label}>หัวข้อภารกิจ *</label>
                <input
                  style={styles.input}
                  name="title"
                  placeholder="เช่น ช่วยถ่ายภาพงานกิจกรรม"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>รายละเอียดภารกิจ *</label>
                <textarea
                  style={styles.textarea}
                  name="description"
                  placeholder="อธิบายรายละเอียด เช่น เวลา สถานที่ สิ่งที่ต้องการ..."
                  value={formData.description}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              <div style={styles.row}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>ประเภทภารกิจ *</label>
                  <select
                    style={styles.select}
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  >
                    <option value="">เลือกประเภท</option>
                    <option value="ทั่วไป">ทั่วไป</option>
                    <option value="กิจกรรม">กิจกรรม</option>
                    <option value="เอกสาร">เอกสาร</option>
                    <option value="ถ่ายภาพ">ถ่ายภาพ</option>
                    <option value="อื่นๆ">อื่นๆ</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>คณะ *</label>
                  <select
                    style={styles.select}
                    name="faculty"
                    value={formData.faculty}
                    onChange={handleChange}
                    required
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
                </div>
              </div>

              <div style={styles.row}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>แต้มให้ *</label>
                  <input
                    style={styles.input}
                    name="reward_points"
                    type="number"
                    min="50"
                    max="500"
                    placeholder="100"
                    value={formData.reward_points}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>วันที่สิ้นสุด *</label>
                  <input
                    style={styles.input}
                    name="deadline"
                    type="date"
                    value={formData.deadline}
                    onChange={handleChange}
                    required
                    disabled={loading}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>ระดับความเร่งด่วน</label>
                <div style={styles.urgencyContainer}>
                  {[
                    { value: 'ไม่ด่วน', color: '#10b981' },
                    { value: 'ปานกลาง', color: '#f59e0b' },
                    { value: 'ด่วน', color: '#ef4444' }
                  ].map(({ value, color }) => (
                    <button
                      type="button"
                      key={value}
                      onClick={() => handleUrgencyChange(value)}
                      disabled={loading}
                      style={{
                        ...styles.urgencyButton,
                        backgroundColor: formData.urgency === value ? color : '#f3f4f6',
                        color: formData.urgency === value ? '#fff' : '#6b7280',
                        transform: formData.urgency === value ? 'translateY(-2px)' : 'none',
                        boxShadow: formData.urgency === value ? '0 4px 12px rgba(0,0,0,0.15)' : '0 2px 4px rgba(0,0,0,0.1)'
                      }}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              <div style={styles.buttonGroup}>
                <button 
                  type="button" 
                  style={styles.cancelButton}
                  onClick={handleCancel}
                  disabled={loading}
                >
                  ยกเลิก
                </button>
                <button 
                  type="submit" 
                  style={{
                    ...styles.submitButton,
                    opacity: loading ? 0.7 : 1,
                    transform: loading ? 'scale(0.98)' : 'scale(1)'
                  }}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span style={styles.spinner}></span>
                      กำลังส่ง...
                    </>
                  ) : (
                    <>สร้างภารกิจ</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Modal Popup */}
        {showModal && (
          <div style={styles.modalOverlay} onClick={closeModal}>
            <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <div style={{
                  ...styles.modalIcon,
                  backgroundColor: modalType === 'success' ? '#10b981' : '#ef4444'
                }}>
                  {modalType === 'success' ? '✓' : '✗'}
                </div>
                <h3 style={styles.modalTitle}>
                  {modalType === 'success' ? 'สำเร็จ!' : 'เกิดข้อผิดพลาด'}
                </h3>
              </div>
              <p style={styles.modalMessage}>{statusMessage}</p>
              <button 
                style={styles.modalButton}
                onClick={closeModal}
              >
                ตกลง
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

const styles = {
  page: {
    backgroundColor: '#f8fafc',
    minHeight: '100vh',
    fontFamily: '"Inter", sans-serif',
    padding: '20px 0'
  },
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    padding: '20px'
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: '18px',
    padding: '32px',
    width: '100%',
    maxWidth: '650px',
    boxShadow: '0 15px 35px rgba(0, 0, 0, 0.1)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.2)'
  },
  formTitle: {
    fontSize: '26px',
    fontWeight: '700',
    marginBottom: '24px',
    color: '#1f2937',
    textAlign: 'center'
  },
  inputGroup: {
    marginBottom: '18px'
  },
  label: {
    fontWeight: '600',
    marginBottom: '7px',
    display: 'block',
    color: '#374151',
    fontSize: '14px'
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1.5px solid #e5e7eb',
    fontSize: '14px',
    transition: 'all 0.3s ease',
    backgroundColor: '#fafafa',
    fontFamily: 'inherit',
    boxSizing: 'border-box'
  },
  select: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1.5px solid #e5e7eb',
    fontSize: '14px',
    transition: 'all 0.3s ease',
    backgroundColor: '#fafafa',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    cursor: 'pointer'
  },
  textarea: {
    width: '100%',
    height: '100px',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1.5px solid #e5e7eb',
    resize: 'vertical',
    fontSize: '14px',
    fontFamily: 'inherit',
    backgroundColor: '#fafafa',
    transition: 'all 0.3s ease',
    boxSizing: 'border-box'
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '14px',
    marginBottom: '18px'
  },
  urgencyContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '10px'
  },
  urgencyButton: {
    padding: '10px 14px',
    borderRadius: '10px',
    border: 'none',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    fontFamily: 'inherit'
  },
  buttonGroup: {
    display: 'flex',
    gap: '14px',
    marginTop: '24px',
    justifyContent: 'flex-end'
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    color: '#6b7280',
    border: 'none',
    padding: '12px 22px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'all 0.3s ease',
    fontFamily: 'inherit'
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    color: '#fff',
    border: 'none',
    padding: '12px 26px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    fontFamily: 'inherit',
    display: 'flex',
    alignItems: 'center',
    gap: '7px'
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid transparent',
    borderTop: '2px solid #ffffff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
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

// เพิ่ม CSS animation (ใน CSS file หรือ styled-components)
const styleSheet = document.createElement("style");
styleSheet.innerText = `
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

input:focus, select:focus, textarea:focus {
  outline: none !important;
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1) !important;
}

button:hover:not(:disabled) {
  transform: translateY(-2px) !important;
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15) !important;
}
`;
document.head.appendChild(styleSheet);