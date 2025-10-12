import React, { useState, useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import './PostTask.css';

const IMAGE_BUCKET = 'images';
const MAX_MB = 5;  // ขนาดไฟล์สูงสุด

export default function PostTask() {
  const navigate = useNavigate();  // ประกาศ useNavigate ที่นี่

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    faculty: '',
    reward_points: '',
    deadline: '',
    urgency: 'ไม่ด่วน',
    creator_id: '',
    posted_by: '',
    max_applicants: 1 // เพิ่มค่าเริ่มต้น
  });

  const [file, setFile] = useState(null);       // File | null
  const [preview, setPreview] = useState('');   // objectURL | ''
  const fileInputRef = useRef(null);

  const pickOne = (list) => {
    const f = (list && list[0]) || null;
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) {
      showModalMessage(`ขนาดรูปต้องไม่เกิน ${MAX_MB}MB`, 'error');
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const onPick = (e) => pickOne(e.target.files);
  const onDrop = (e) => { e.preventDefault(); pickOne(e.dataTransfer.files); };
  const openPicker = () => fileInputRef.current?.click();
  const removeImage = () => { setFile(null); setPreview(''); };

  const uploadImage = async () => {
    if (!file) return null;
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `posttask/${Date.now()}.${ext}`;

    const { error: upErr } = await supabase
      .storage.from(IMAGE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });

    if (upErr) throw upErr;

    const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
    return data?.publicUrl ?? null;
  };

  const [statusMessage, setStatusMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('success');

  const fetchUser = async () => {
    try {
      // 1. ดึง ID ของผู้ใช้จากตาราง auth.users (ID ที่มาจากการล็อกอิน)
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        console.error('Error fetching user from auth:', authError);
        showModalMessage('กรุณาเข้าสู่ระบบก่อนสร้างภารกิจ', 'error');
        return;
      }

      // 2. ใช้ auth.users ID เพื่อค้นหา ID ที่ถูกต้องในตาราง public.users
      const { data: publicUserData, error: publicUserError } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', user.id) // ใช้ auth_id ที่เชื่อมโยงกัน
        .single();

      if (publicUserError || !publicUserData) {
        console.error('User not found in public.users table:', publicUserError);
        showModalMessage('ไม่พบข้อมูลผู้ใช้ กรุณาเข้าสู่ระบบใหม่', 'error');
        return;
      }

      // 3. ตั้งค่า creator_id ด้วย ID ที่ถูกต้องจาก public.users
      setFormData(prev => ({
        ...prev,
        creator_id: publicUserData.id,
        posted_by: user.email || user.id
      }));

    } catch (err) {
      console.error('Unexpected error in fetchUser:', err);
      showModalMessage('เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้', 'error');
    }
  };

  useEffect(() => {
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
    if (modalType === 'success') {
      setTimeout(() => {
        navigate('/home');
      }, 1000);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // ตรวจสอบว่าฟิลด์ที่กำลังเปลี่ยนแปลงเป็นฟิลด์ที่ต้องการตัวเลขหรือไม่
    if (name === 'reward_points' || name === 'max_applicants') {
      // แปลงเป็น Integer ทันที หากแปลงไม่ได้ให้เก็บเป็น String ว่างไปก่อน
      const numValue = value === '' ? '' : parseInt(value, 10);
      setFormData(prev => ({ ...prev, [name]: numValue }));
      return; // ออกจากฟังก์ชัน
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUrgencyChange = (value) => {
    setFormData(prev => ({ ...prev, urgency: value }));
  };

  const validateForm = () => {
    if (!formData.title.trim()) return showModalMessage('กรุณากรอกหัวข้อภารกิจ', 'error'), false;
    if (!formData.description.trim()) return showModalMessage('กรุณากรอกรายละเอียดภารกิจ', 'error'), false;
    if (!formData.category) return showModalMessage('กรุณาเลือกประเภทภารกิจ', 'error'), false;
    if (!formData.faculty) return showModalMessage('กรุณาเลือกคณะ', 'error'), false;
    if (!formData.reward_points || formData.reward_points < 50 || formData.reward_points > 500)
      return showModalMessage('กรุณากรอกแต้มให้ระหว่าง 50-500', 'error'), false;
    if (!formData.deadline) return showModalMessage('กรุณาเลือกวันที่สิ้นสุด', 'error'), false;
    if (!formData.creator_id || !formData.posted_by)
      return showModalMessage('ไม่พบข้อมูลผู้ใช้ กรุณาเข้าสู่ระบบใหม่', 'error'), false;

    const selectedDate = new Date(formData.deadline);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    if (selectedDate < today)
      return showModalMessage('วันที่สิ้นสุดต้องไม่เป็นวันในอดีต', 'error'), false;

    return true;
  };

  // ...ในฟังก์ชัน handleSubmit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);

    // *** เพิ่มโค้ดส่วนนี้เพื่อตรวจสอบค่า ***
    console.log('--- Before submitting task ---');
    console.log('Creator ID to be sent:', formData.creator_id);
    console.log('Posted by:', formData.posted_by);
    console.log('-----------------------------');

    try {
      const imageUrl = await uploadImage();

      const taskData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        faculty: formData.faculty,
        reward_points: parseInt(formData.reward_points, 10),
        deadline: formData.deadline,
        urgency: formData.urgency,
        creator_id: formData.creator_id, // ค่านี้แหละที่เราอยากตรวจสอบ
        posted_by: formData.posted_by,
        max_applicants: parseInt(formData.max_applicants, 10) || 1, // 👈 เพิ่มการแปลงเป็น Integer ที่นี่
        image_urls: imageUrl ? [imageUrl] : []
      };

      const { data, error } = await supabase
        .from('tasks')
        .insert([taskData])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        const errorMessage = error.message || error.details || error.hint || `รหัสข้อผิดพลาด: ${error.code}`;
        showModalMessage(`เกิดข้อผิดพลาด: ${errorMessage}`, 'error');
        setLoading(false);
        return;
      }
      //...

      showModalMessage('สร้างภารกิจสำเร็จแล้ว!', 'success');

      setFormData(prev => ({
        title: '',
        description: '',
        category: '',
        faculty: '',
        reward_points: '',
        deadline: '',
        urgency: 'ไม่ด่วน',
        creator_id: prev.creator_id,
        posted_by: prev.posted_by,
        max_applicants: 1 // คืนค่าเริ่มต้น max_applicants
      }));
      removeImage();

    } catch (err) {
      console.error('Unexpected error:', err);
      showModalMessage('เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง', 'error');
    }
    setLoading(false);
  };

  const handleCancel = () => {
    setFormData(prev => ({
      title: '',
      description: '',
      category: '',
      faculty: '',
      reward_points: '',
      deadline: '',
      urgency: 'ไม่ด่วน',
      creator_id: prev.creator_id,
      posted_by: prev.posted_by,
      max_applicants: 1 // คืนค่าเริ่มต้น max_applicants
    }));
    removeImage();
  };

  return (
    // *** เพิ่ม div wrapper เพื่อคุมพื้นหลังเต็มหน้าจอ (#FFFBF8) ***
    <div style={{ backgroundColor: '#FFFBF8', minHeight: '100vh' }}>
      <Navbar onLogout={() => {
        supabase.auth.signOut().then(() => { window.location.href = '/'; });
      }} />
      <div style={styles.page}>
        <div style={styles.container} className="posttask-container">
          <div style={styles.formCard} className="posttask-form-card">
            <h2 style={styles.formTitle} className="posttask-form-title">สร้างภารกิจใหม่</h2>
            <form onSubmit={handleSubmit}>
              {/* ข้อมูลภารกิจ */}
              <div style={styles.inputGroup}>
                <label style={styles.label}>หัวข้อภารกิจ *</label>
                <input
                  style={styles.input}
                  className="posttask-input"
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
                  className="posttask-textarea"
                  name="description"
                  placeholder="อธิบายรายละเอียด เช่น เวลา สถานที่ สิ่งที่ต้องการ..."
                  value={formData.description}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              {/* อัปโหลดรูปภาพ */}
              <div style={styles.inputGroup}>
                <label style={styles.label}>รูปภาพ (≤ {MAX_MB}MB)</label>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={onDrop}
                  onClick={openPicker}
                  style={{
                    border: '2px dashed #cbd5e1',
                    borderRadius: '12px',
                    padding: '16px',
                    textAlign: 'center',
                    color: '#64748b',
                    background: '#f8fafc',
                    cursor: 'pointer'
                  }}
                >
                  {preview
                    ? 'คลิกเพื่อเปลี่ยนรูป'
                    : 'ลากและวางรูปที่นี่ หรือคลิกเพื่อเลือกจากเครื่อง/แกลเลอรี'}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={onPick}
                    style={{ display: 'none' }}
                  />
                </div>

                {preview && (
                  <div style={{ marginTop: 10, position: 'relative', width: '100%' }}>
                    <img
                      src={preview}
                      alt=""
                      style={{ width: '100%', borderRadius: 12, objectFit: 'cover', maxHeight: 260 }}
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      style={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        fontSize: 12,
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: 'rgba(0,0,0,0.6)',
                        color: '#fff',
                        cursor: 'pointer'
                      }}
                    >
                      ลบรูป
                    </button>
                  </div>
                )}
              </div>
              {/* จบอัปโหลดรูปภาพ */}

              {/* ประเภทภารกิจ และคณะ */}
              <div style={styles.row} className="posttask-row">
                <div style={styles.inputGroup}>
                  <label style={styles.label}>ประเภทภารกิจ *</label>
                  <select
                    style={styles.select}
                    className="posttask-select"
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
                    className="posttask-select"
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
                    {/* *** เพิ่มตัวเลือก "อื่น ๆ" ที่นี่ *** */}
                    <option value="อื่นๆ">อื่น ๆ</option>
                  </select>
                </div>
              </div>

              {/* แต้มให้ และ วันที่สิ้นสุด */}
              <div style={styles.row} className="posttask-row">
                <div style={styles.inputGroup}>
                  <label style={styles.label}>แต้มให้ *</label>
                  <input
                    style={styles.input}
                    className="posttask-input"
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
                    className="posttask-input"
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
                <label style={styles.label}>จำนวนคนทำงานที่ต้องการ *</label>
                <input
                  style={styles.input}
                  className="posttask-input"
                  name="max_applicants"
                  type="number"
                  min="1" // ตั้งค่าให้ไม่น้อยกว่า 1
                  placeholder="1"
                  value={formData.max_applicants}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>

              {/* ระดับความเร่งด่วน */}
              <div style={styles.inputGroup}>
                <label style={styles.label}>ระดับความเร่งด่วน</label>
                <div style={styles.urgencyContainer} className="posttask-urgency-container">
                  {[{ value: 'ไม่ด่วน', color: '#10b981' }, { value: 'ปานกลาง', color: '#f59e0b' }, { value: 'ด่วน', color: '#ef4444' }]
                    .map(({ value, color }) => (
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
                        className="posttask-urgency-button"
                      >
                        {value}
                      </button>
                    ))}
                </div>
              </div>

              <div style={styles.buttonGroup} className="posttask-button-group">
                <button type="button" style={styles.cancelButton} className="posttask-cancel-button" onClick={handleCancel} disabled={loading}>
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  style={{ ...styles.submitButton, opacity: loading ? 0.7 : 1, transform: loading ? 'scale(0.98)' : 'scale(1)' }}
                  className="posttask-submit-button"
                  disabled={loading}
                >
                  {loading ? (<><span style={styles.spinner}></span>กำลังส่ง...</>) : (<>สร้างภารกิจ</>)}
                </button>
              </div>
            </form>
          </div>
        </div>

        {showModal && (
          <div style={styles.modalOverlay} onClick={closeModal}>
            <div style={styles.modal} className="posttask-modal" onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <div style={{ ...styles.modalIcon, backgroundColor: modalType === 'success' ? '#10b981' : '#ef4444' }}>
                  {modalType === 'success' ? '✓' : '✗'}
                </div>
                <h3 style={styles.modalTitle} className="posttask-modal-title">{modalType === 'success' ? 'สำเร็จ!' : 'เกิดข้อผิดพลาด'}</h3>
              </div>
              <p style={styles.modalMessage} className="posttask-modal-message">{statusMessage}</p>
              <button style={styles.modalButton} onClick={closeModal}>ตกลง</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


const styles = {

  page: {
    // *** แก้ไข: ลบ backgroundColor และ minHeight ออก เพื่อให้ div หลักควบคุมพื้นหลัง (#FFFBF8) ***
    // backgroundColor: '#FFFFFF', // ถูกลบ
    // minHeight: '100vh',        // ถูกลบ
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
    backgroundColor: '#ffffff', // คงสีขาวเดิม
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
    backgroundColor: '#E06C31',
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
    backgroundColor: '#ffffff', // คงสีขาวเดิม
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
// animation styles (คงเดิม)
const styleSheet = document.createElement("style");
styleSheet.innerText = `
@keyframes spin { 0% { transform: rotate(0deg);} 100% { transform: rotate(360deg);} }
@keyframes modalAppear { from { opacity: 0; transform: translateY(-20px) scale(0.95);} to { opacity: 1; transform: translateY(0) scale(1);} }
input:focus, select:focus, textarea:focus { outline: none !important; border-color: #E06C31 !important; box-shadow: 0 0 0 3px rgba(224,108,49,.1) !important; }
button:hover:not(:disabled) { transform: translateY(-2px) !important; box-shadow: 0 8px 25px rgba(0,0,0,.15) !important; }
`;
document.head.appendChild(styleSheet);