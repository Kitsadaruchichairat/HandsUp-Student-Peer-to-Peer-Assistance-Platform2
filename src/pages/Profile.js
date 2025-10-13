import React, { useEffect, useState, useRef } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import moment from 'moment';
import 'moment/locale/th';
import './Profile.css';

// ตั้งค่า locale ของ moment เป็นภาษาไทย
moment.locale('th');

function StatCard({ label, value }) {
  return (
    <div style={styles.statCard} className="profile-stat-card">
      <p style={styles.statValue} className="profile-stat-value">{value}</p>
      <p style={styles.statLabel} className="profile-stat-label">{label}</p>
    </div>
  );
}

function MissionCalendar({ missions, onDateClick }) {
  const [value, onChange] = useState(new Date());

  // เพิ่ม CSS สำหรับ tile className
  React.useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .react-calendar__tile--urgent {
        background-color: #FEE2E2 !important;
        color: #DC2626 !important;
      }
      .react-calendar__tile--urgent:hover {
        background-color: #FECACA !important;
      }
      .react-calendar__tile--overdue {
        background-color: #DC2626 !important;
        color: white !important;
      }
      .react-calendar__tile--overdue:hover {
        background-color: #B91C1C !important;
      }
      .react-calendar__tile--normal {
        background-color: #D1FAE5 !important;
        color: #065F46 !important;
      }
      .react-calendar__tile--normal:hover {
        background-color: #A7F3D0 !important;
      }
      /* ปรับสีของ Calendar navigation buttons ให้เข้ากับโทนส้ม */
      .react-calendar__navigation button {
        color: #E06C31;
      }
      .react-calendar__navigation button:enabled:hover,
      .react-calendar__navigation button:enabled:focus {
        background-color: #FCEFD9;
      }
      /* ปรับสีของ weekday headers */
      .react-calendar__month-view__weekdays__weekday {
        color: #E06C31;
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const tileClassName = ({ date, view }) => {
    if (view === 'month') {
      const formattedDate = moment(date).format('YYYY-MM-DD');
      const today = moment();
      
      // หา mission ที่มี deadline ในวันนี้
      const missionsOnDate = missions.filter(m => {
        if (!m.tasks?.deadline) return false;
        const deadlineDate = moment(m.tasks.deadline).format('YYYY-MM-DD');
        return deadlineDate === formattedDate;
      });

      if (missionsOnDate.length > 0) {
        // คำนวณความด่วนจาก mission ที่ด่วนที่สุด
        let mostUrgentDays = Infinity;
        
        missionsOnDate.forEach(mission => {
          const deadlineDate = moment(mission.tasks.deadline);
          const daysUntilDeadline = deadlineDate.diff(today, 'days');
          if (daysUntilDeadline < mostUrgentDays) {
            mostUrgentDays = daysUntilDeadline;
          }
        });

        // กำหนดสีตามความด่วน
        if (mostUrgentDays < 0) {
          return 'react-calendar__tile--overdue';
        } else if (mostUrgentDays <= 3) {
          return 'react-calendar__tile--urgent';
        } else if (mostUrgentDays <= 7) {
          return 'react-calendar__tile--normal';
        } else {
          return 'react-calendar__tile--normal';
        }
      }
    }
    return null;
  };

  const handleClickDay = (value, event) => {
    onChange(value);
    onDateClick(value);
  };

  return (
    <div style={styles.calendarContainer}>
      <Calendar
        onChange={onChange}
        value={value}
        tileClassName={tileClassName}
        onClickDay={handleClickDay}
        locale="th-TH"
        className="profile-calendar"
      />
    </div>
  );
}

export default function Profile() {
  const [userData, setUserData] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    faculty: ''
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [missions, setMissions] = useState([]);
  const [selectedDateMissions, setSelectedDateMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // === NEW: state สำหรับรูปโปรไฟล์ + input file ===
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);
  const handlePickAvatar = () => fileInputRef.current?.click();

  // ⤵️ ปรับใหม่ทั้งฟังก์ชัน (อัปโหลด + อัปเดต users.profile_image ทันที + กันแคช)
const handleSelectAvatar = async (e) => {
  try {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);

    // ใช้โฟลเดอร์แยกตามผู้ใช้ จะจัดการง่าย
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('ยังไม่ได้ล็อกอิน');
      setUploadingAvatar(false);
      return;
    }

    const ext = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const path = `${user.id}/${fileName}`; // ✅ ไม่ต้องใส่ 'avatars/' นำหน้า เพราะเราระบุใน from('avatars') แล้ว

    const { error: upErr } = await supabase
      .storage
      .from('avatars')
      .upload(path, file, {
        upsert: true,
        cacheControl: '3600',
        contentType: file.type,        // ✅ บอกชนิดไฟล์ให้ชัด
      });

    if (upErr) {
      console.error('Upload avatar error:', upErr); // ✅ ดู error จริงใน console
      alert('อัปโหลดรูปโปรไฟล์ไม่สำเร็จ');
      setUploadingAvatar(false);
      return;
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    const publicUrl = data?.publicUrl || '';
    setAvatarUrl(publicUrl); // เอาไปโชว์
  } catch (err) {
    console.error('Unexpected avatar upload error:', err);
    alert('เกิดข้อผิดพลาดในการอัปโหลดรูป');
  } finally {
    setUploadingAvatar(false);
  }
};


  const fetchUserMissions = async (userId) => {
    if (!userId) {
      console.log('No userId provided');
      return;
    }

    console.log('Fetching missions for user:', userId);
    
    try {
      // 1. ดึงภารกิจที่ผู้ใช้เกี่ยวข้องสำหรับปฏิทิน (ยังคงใช้ task_applications)
      const { data: fullMissionsData, error: fullError } = await supabase
        .from('task_applications')
        // *** แก้ไข: ลบคอมเมนต์ใน select ออก ***
        .select(`
          id,
          status,
          task_id,
          tasks!inner (
            id,
            title,
            deadline,
            reward_points,
            image_urls
          )
        `)
        .eq('user_id', userId)
        .in('status', ['applied', 'approved', 'completed']); // ดึงภารกิจที่เกี่ยวข้องทั้งหมด

      console.log('Full missions query result (for calendar):', { fullMissionsData, fullError });

      if (fullError) {
        console.error('Error fetching user missions:', fullError);
        setError(`ไม่สามารถดึงข้อมูลภารกิจได้: ${fullError.message}`);
        return;
      }

      const validMissions = (fullMissionsData || []).filter(app => {
        const hasValidTask = app.tasks && app.tasks.deadline;
        return hasValidTask;
      });
      
      // === START: การแก้ไขเพื่อดึงสถานะจาก task_confirmations ===
      const taskIds = validMissions.map(m => m.task_id).filter(id => id);

      let confirmationData = [];
      if (taskIds.length > 0) {
          const { data: confirmations, error: confirmError } = await supabase
              .from('task_confirmations')
              .select(`
                  task_id,
                  creator_confirmed,
                  helper_confirmed
              `)
              .in('task_id', taskIds)
              .eq('helper_id', userId) // ผู้ใช้ปัจจุบันคือผู้ช่วย
              .or('creator_confirmed.eq.true,helper_confirmed.eq.true'); 

          if (confirmError) {
              console.error('Error fetching confirmations:', confirmError);
          } else {
              confirmationData = confirmations || [];
          }
      }

      const confirmedMissions = validMissions.map(mission => {
          const confirmation = confirmationData.find(c => c.task_id === mission.tasks.id);
          
          // ตรวจสอบว่ามีการยืนยันจากทั้งสองฝ่ายหรือไม่
          const isFullyConfirmed = confirmation?.creator_confirmed === true && confirmation?.helper_confirmed === true;

          let finalStatus = mission.status;
          if (isFullyConfirmed) {
              finalStatus = 'fully_completed'; // สถานะใหม่สำหรับการยืนยัน 2 ฝ่าย
          }

          return {
              ...mission,
              status: finalStatus, // ใช้สถานะที่อัปเดตแล้ว
          };
      });
      // === END: การแก้ไขเพื่อดึงสถานะจาก task_confirmations ===

      console.log('Valid missions (with confirmations):', confirmedMissions);
      setMissions(confirmedMissions);
      
      const today = moment().format('YYYY-MM-DD');
      const todayMissions = confirmedMissions.filter(m => // ใช้ confirmedMissions
        moment(m.tasks.deadline).format('YYYY-MM-DD') === today
      );
      console.log('Today missions:', todayMissions);
      setSelectedDateMissions(todayMissions);

    } catch (error) {
      console.error('Unexpected error fetching missions:', error);
      setError(`เกิดข้อผิดพลาดในการดึงข้อมูล: ${error.message}`);
    }
  };

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Fetching user profile...');
      
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        console.error('Auth error or no user:', authError);
        setError('กรุณาเข้าสู่ระบบใหม่');
        return;
      }

      console.log('Authenticated user:', user.id);

      const { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('id, username, email, first_name, last_name, faculty, created_at, points, is_verified, profile_image')
        .eq('auth_id', user.id)
        .single();

      if (profileError || !userProfile) {
        console.error('Error fetching user profile:', profileError);
        setError('ไม่พบข้อมูลโปรไฟล์');
        return;
      }

      console.log('User profile:', userProfile);

      // นับภารกิจที่ผู้ใช้สร้าง (ใช้ 'tasks' ตามเดิม)
      const { count: createdCount, error: createdCountError } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('creator_id', userProfile.id);

      // นับภารกิจที่ช่วยเสร็จสิ้นจาก task_confirmations
      const { count: helpedCount, error: helpedCountError } = await supabase
        .from('task_confirmations')
        .select('*', { count: 'exact', head: true })
        .eq('helper_id', userProfile.id)
        .eq('helper_confirmed', true)
        .eq('creator_confirmed', true);

      if (createdCountError) {
        console.error('Error counting created tasks:', createdCountError);
      }
      if (helpedCountError) {
        console.error('Error counting helped tasks:', helpedCountError);
      }
      
      const fullName = `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim();

      const userInfo = {
        name: fullName || 'ยังไม่มีชื่อ-นามสกุล',
        username: userProfile.username || 'ยังไม่มีชื่อผู้ใช้',
        email: userProfile.email || 'ยังไม่มีอีเมล',
        faculty: userProfile.faculty || 'ยังไม่ระบุคณะ',
        isVerified: userProfile.is_verified || false,
        createdAt: userProfile.created_at ? new Date(userProfile.created_at).toLocaleDateString('th-TH', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }) : 'ยังไม่มีข้อมูลวันสมัคร',
        points: userProfile.points ?? 0,
        missionsHelped: helpedCount || 0,
        missionsCreated: createdCount || 0,
        medals: '0',
        skills: [],
        profile_image: userProfile.profile_image || ''
      };

      console.log('Final user info:', userInfo);
      setUserData(userInfo);
      setAvatarUrl(userInfo.profile_image || '');

      setEditForm({
        first_name: userProfile.first_name || '',
        last_name: userProfile.last_name || '',
        email: userProfile.email || '',
        faculty: userProfile.faculty || ''
      });

      await fetchUserMissions(userProfile.id);

    } catch (error) {
      console.error('Unexpected error in fetchUserProfile:', error);
      setError('เกิดข้อผิดพลาดที่ไม่คาดคิด');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const handleEditClick = () => {
    setShowEditModal(true);
  };

  const handleCloseModal = () => {
    setShowEditModal(false);
    const nameParts = (userData?.name || '').split(' ');
    setEditForm({
      first_name: nameParts[0] || '',
      last_name: nameParts.slice(1).join(' ') || '',
      email: userData?.email || '',
      faculty: userData?.faculty || ''
    });
    setAvatarUrl(userData?.profile_image || '');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setIsUpdating(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('ไม่พบข้อมูลผู้ใช้');
        return;
      }

    const updates = {
  first_name: editForm.first_name.trim(),
  last_name: editForm.last_name.trim(),
  email: editForm.email,
  faculty: editForm.faculty,
};
// ถ้ามี URL จาก Storage แล้ว ค่อยใส่เพิ่ม
if (avatarUrl) updates.profile_image = avatarUrl;

await supabase.from('users').update(updates).eq('auth_id', user.id);

      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('auth_id', user.id)
        .select('id, profile_image')
        .single();

       if (error) {
        console.error('Postgres error detail:', error);
        throw error;
      }

      setUserData(prev => ({
        ...prev,
        name: `${editForm.first_name.trim()} ${editForm.last_name.trim()}`.trim(),
        email: editForm.email,
        faculty: editForm.faculty,
        profile_image: avatarUrl || prev.profile_image
      }));

      setShowEditModal(false);
      alert('อัปเดตโปรไฟล์สำเร็จ!');

    } catch (error) {
      console.error('Error updating profile:', error);
      alert(error?.message || error?.details || 'เกิดข้อผิดพลาดในการอัปเดตโปรไฟล์');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDateClick = (date) => {
    const formattedDate = moment(date).format('YYYY-MM-DD');
    const missionsOnDate = missions.filter(m => {
      if (!m.tasks?.deadline) return false;
      return moment(m.tasks.deadline).format('YYYY-MM-DD') === formattedDate;
    });
    console.log('Selected date missions:', missionsOnDate);
    setSelectedDateMissions(missionsOnDate);
  };

  const toArray = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [value];
    } catch {
      return [value];
    }
  };

  if (loading) {
    return (
      // *** เพิ่ม div wrapper เมื่อโหลดข้อมูล (loading) ***
      <div style={{ backgroundColor: '#FFFBF8', minHeight: '100vh' }}>
        <Navbar onLogout={() => {
          localStorage.removeItem('supabase.auth.token');
          window.location.href = '/';
        }} />
        <div style={styles.container} className="profile-container">
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>กำลังโหลดข้อมูล...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      // *** เพิ่ม div wrapper เมื่อมีข้อผิดพลาด (error) ***
      <div style={{ backgroundColor: '#FFFBF8', minHeight: '100vh' }}>
        <Navbar onLogout={() => {
          localStorage.removeItem('supabase.auth.token');
          window.location.href = '/';
        }} />
        <div style={styles.container} className="profile-container">
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: 'red' }}>ข้อผิดพลาด: {error}</p>
            <button onClick={fetchUserProfile} style={styles.editBtn}>
              ลองใหม่
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    // *** เพิ่ม div wrapper หลักเพื่อคุมพื้นหลังเต็มหน้าจอ ***
    <div style={{ backgroundColor: '#FFFBF8', minHeight: '100vh' }}>
      <Navbar onLogout={() => {
        localStorage.removeItem('supabase.auth.token');
        window.location.href = '/';
      }} />

      <div style={styles.container} className="profile-container">
        <div style={styles.headerCard} className="profile-header">
          <div style={styles.profileSection}>
            {/* === NEW: แสดงรูปโปรไฟล์ถ้ามี ไม่งั้นใช้ไอคอนเดิม === */}
            <div style={styles.profilePic} className="profile-avatar">
              {userData?.profile_image ? (
                <img
                  src={userData.profile_image}
                  alt="avatar"
                  style={styles.profileAvatarImg}
                />
              ) : (
                <>👤</>
              )}
            </div>
            <div className="profile-info">
              <div style={styles.nameContainer}>
                <h2 style={styles.name}>{userData?.name || 'ยังไม่มีชื่อ-นามสกุล'}</h2>
                {userData?.isVerified ? (
                  <span style={styles.verifiedBadge}>✓ Verified</span>
                ) : (
                  <span style={styles.unverifiedBadge}>⏳ Pending</span>
                )}
              </div>
              <p style={styles.infoText}>@{userData?.username}</p>
              <p style={styles.infoText}>{userData?.email}</p>
              <p style={styles.infoText}>{userData?.faculty}</p>
              <p style={styles.infoText}>เข้าร่วมเมื่อ {userData?.createdAt}</p>
            </div>
          </div>
          <button style={styles.editBtn} className="profile-edit-button" onClick={handleEditClick}>
            แก้ไขโปรไฟล์
          </button>
        </div>

        <div style={styles.statsRow} className="profile-stats">
          <StatCard label="แต้มสะสม" value={userData?.points?.toLocaleString() || '0'} />
          <StatCard label="ภารกิจที่ช่วย" value={userData?.missionsHelped?.toLocaleString() || '0'} />
          <StatCard label="ภารกิจที่สร้าง" value={userData?.missionsCreated?.toLocaleString() || '0'} />
        </div>

        <div style={styles.calendarSection} className="profile-calendar-section">
          <h3 style={styles.sectionTitle} className="profile-section-title">ปฏิทินภารกิจ ({missions.length} ภารกิจ)</h3>
          <MissionCalendar missions={missions} onDateClick={handleDateClick} />

          <div style={styles.missionList} className="profile-missions-section">
            <h4 style={styles.listTitle} className="profile-section-subtitle">
              ภารกิจในวันที่เลือก ({selectedDateMissions.length})
            </h4>
            {selectedDateMissions.length > 0 ? (
              selectedDateMissions.map(mission => (
                <div key={mission.id} style={styles.missionCard} className="profile-mission-item">
                  <img
                    src={toArray(mission.tasks.image_urls)[0] || 'https://via.placeholder.com/150'}
                    alt={mission.tasks.title}
                    style={styles.missionImage}
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/150';
                    }}
                  />
                  <div style={styles.missionDetails}>
                    <p style={styles.missionTitle} className="profile-mission-title">{mission.tasks.title}</p>
                    <p style={styles.missionDeadline} className="profile-mission-meta">
                      <span style={{ fontWeight: '500' }}>กำหนดส่ง:</span>{' '}
                      {moment(mission.tasks.deadline).format('DD MMMM YYYY HH:mm')}
                    </p>
                    <p style={styles.missionPoints}>
                      <span style={{ fontWeight: '500' }}>แต้ม:</span> {mission.tasks.reward_points?.toLocaleString() || '0'}
                    </p>
                    <p style={styles.missionStatus}>
                      <span style={{ fontWeight: '500' }}>สถานะ:</span>{' '}
                      <span style={{
                        // ปรับการแสดงผลสถานะตาม 'fully_completed'
                        color: mission.status === 'fully_completed' ? '#10B981' : (mission.status === 'approved' ? '#0070c0' : '#F59E0B')
                      }}>
                        {mission.status === 'fully_completed' ? 'เสร็จสิ้น (ยืนยันแล้ว)' : 
                         mission.status === 'approved' ? 'อนุมัติแล้ว' : 
                         mission.status === 'completed' ? 'เสร็จสิ้น (รอยืนยัน)' : 'กำลังดำเนินการ'}
                      </span>
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: '#6B7280', textAlign: 'center' }}>ไม่มีภารกิจในวันที่เลือก</p>
            )}
          </div>
        </div>
      </div>
      
      {showEditModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>แก้ไขโปรไฟล์</h3>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>

            {/* === NEW: ส่วนเลือกรูปโปรไฟล์คลิกได้ === */}
            <div style={styles.avatarPickWrap} onClick={handlePickAvatar} title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" style={styles.avatarPreviewImg} />
              ) : (
                <div style={styles.avatarPreviewFallback}>👤</div>
              )}
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {uploadingAvatar ? 'กำลังอัปโหลด...' : 'คลิกเพื่อเปลี่ยนรูปโปรไฟล์'}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleSelectAvatar}
                style={{ display: 'none' }}
              />
            </div>

            <form onSubmit={handleUpdateProfile} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>ชื่อ</label>
                  <input
                    type="text"
                    name="first_name"
                    value={editForm.first_name}
                    onChange={handleInputChange}
                    style={styles.input}
                    placeholder="กรอกชื่อ"
                    required
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>นามสกุล</label>
                  <input
                    type="text"
                    name="last_name"
                    value={editForm.last_name}
                    onChange={handleInputChange}
                    style={styles.input}
                    placeholder="กรอกนามสกุล"
                    required
                  />
                </div>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>อีเมล</label>
                <input
                  type="email"
                  name="email"
                  value={editForm.email}
                  onChange={handleInputChange}
                  style={styles.input}
                  placeholder="กรอกอีเมล"
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>คณะ</label>
                <select
                  name="faculty"
                  value={editForm.faculty}
                  onChange={handleInputChange}
                  style={styles.select}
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
              <div style={styles.buttonGroup}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={styles.cancelButton}
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isUpdating || uploadingAvatar}
                  style={{
                    ...styles.saveButton,
                    backgroundColor: (isUpdating || uploadingAvatar) ? '#9CA3AF' : '#E06C31'
                  }}
                >
                  {isUpdating ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '40px 20px',
    fontFamily: 'Inter, sans-serif',
    maxWidth: '900px',
    margin: '0 auto',
  },
  headerCard: {
    backgroundColor: '#FFEDD5',
    padding: '24px',
    borderRadius: '16px',
    marginBottom: '24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileSection: {
    display: 'flex',
    gap: '20px',
    alignItems: 'center',
  },
  profilePic: {
    fontSize: '36px',
    backgroundColor: '#fff',
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  // === NEW: รูปโปรไฟล์ใน header card ===
  profileAvatarImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  nameContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px',
  },
  name: {
    fontSize: '24px',
    fontWeight: '700',
    margin: '0',
    color: '#111827',
  },
  verifiedBadge: {
    backgroundColor: '#10B981',
    color: '#fff',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '6px',
    fontWeight: '500',
  },
  unverifiedBadge: {
    backgroundColor: '#F59E0B',
    color: '#fff',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '6px',
    fontWeight: '500',
  },
  infoText: {
    fontSize: '16px',
    fontWeight: '400',
    color: '#6B7280',
    margin: '0 0 8px 0',
  },
  editBtn: {
    backgroundColor: '#E06C31',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  statsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '24px',
    gap: '20px',
  },
  statCard: {
    backgroundColor: '#FFEDD5',
    flex: 1,
    padding: '24px',
    borderRadius: '12px',
    textAlign: 'center',
  },
  statValue: {
    fontSize: '24px',
    color: '#E06C31',
    margin: 0,
    fontWeight: '600',
  },
  statLabel: {
    fontSize: '14px',
    color: '#374151',
    marginTop: '6px',
    fontWeight: '500',
  },
  calendarSection: {
    marginTop: '32px',
    padding: '24px',
    backgroundColor: '#FFEDD5',
    borderRadius: '16px',
    boxShadow: 'none',
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#111827',
    marginBottom: '16px',
  },
  calendarContainer: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '24px',
  },
  missionList: {
    marginTop: '24px',
  },
  listTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '16px',
  },
  missionCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '12px',
    backgroundColor: '#F9FAFB',
    borderRadius: '12px',
    marginBottom: '12px',
    border: '1px solid #E5E7EB',
  },
  missionImage: {
    width: '64px',
    height: '64px',
    objectFit: 'cover',
    borderRadius: '8px',
  },
  missionDetails: {
    flex: 1,
  },
  missionTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#1F2937',
    margin: '0 0 4px 0',
  },
  missionDeadline: {
    fontSize: '14px',
    color: '#4B5563',
    margin: '0 0 4px 0',
  },
  missionPoints: {
    fontSize: '14px',
    color: '#10B981',
    fontWeight: '600',
    margin: '0 0 4px 0',
  },
  missionStatus: {
    fontSize: '14px',
    color: '#4B5563',
    margin: '0',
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
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    padding: '0',
    width: '90%',
    maxWidth: '500px',
    boxShadow:
      '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '24px 24px 0 24px',
  },
  modalTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#111827',
    margin: 0,
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: '#6B7280',
    padding: '4px',
  },
  // === NEW: กล่องเลือก/พรีวิวรูปใน modal ===
  avatarPickWrap: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    cursor: 'pointer'
  },
  avatarPreviewImg: {
    width: 88,
    height: 88,
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #e5e7eb'
  },
  avatarPreviewFallback: {
    width: 88,
    height: 88,
    borderRadius: '50%',
    background: '#f1f5f9',
    border: '2px solid #e5e7eb',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 36,
    color: '#94a3b8'
  },
  form: {
    padding: '24px',
  },
  formRow: {
    display: 'flex',
    gap: '12px',
  },
  formGroup: {
    flex: 1,
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    color: '#374151',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #D1D5DB',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #D1D5DB',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
    backgroundColor: '#fff',
    cursor: 'pointer',
  },
  buttonGroup: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    marginTop: '32px',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    color: '#374151',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  saveButton: {
    backgroundColor: '#E06C31',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  }
};