import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';

// กำหนดอีเมลของผู้ดูแลระบบที่ได้รับอนุญาต
// ใช้รายการเดียวกันกับใน AdminReport.js
const ADMIN_EMAILS = ['admin@g.com'];

export default function Home() {
  const [showPopup, setShowPopup] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportTaskId, setReportTaskId] = useState(null);
  const [reportStatus, setReportStatus] = useState('');
  const [openMenuTaskId, setOpenMenuTaskId] = useState(null);
  const [isUserAdmin, setIsUserAdmin] = useState(false); // สถานะใหม่เพื่อตรวจสอบสิทธิ์

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching tasks:', error);
        setLoading(false);
        return;
      }

      setTasks(data || []);
      setLoading(false);
    } catch (error) {
      console.error('Unexpected error fetching tasks:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    // ตั้งค่า listener สำหรับการเปลี่ยนแปลงสถานะการล็อกอิน
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // ตรวจสอบสิทธิ์ของผู้ใช้ทันทีเมื่อสถานะเปลี่ยน
      if (session) {
        setIsUserAdmin(ADMIN_EMAILS.includes(session.user.email));
      } else {
        setIsUserAdmin(false);
      }
    });

    // ดึงภารกิจเมื่อหน้าโหลดและตรวจสอบสถานะการยืนยันตัวตน
    const isVerified = localStorage.getItem('citizen_verified') === 'true';
    if (!isVerified) setShowPopup(true);

    fetchTasks();

    const channel = supabase
      .channel('tasks-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tasks' }, () => {
        fetchTasks();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
      subscription.unsubscribe();
    };
  }, []);

  const handleVerify = () => { window.location.href = '/verify'; };
  const handleClose = () => { setShowPopup(false); };

  const formatDate = (d) => {
    if (!d) return '-';
    try {
      return new Date(d).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch { return d; }
  };

  const toArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [v];
    } catch { return [v]; }
  };

  const handleOpenReport = (taskId) => {
    setReportTaskId(taskId);
    setShowReportModal(true);
    setReportReason('');
    setReportStatus('');
  };

  const handleSubmitReport = async () => {
    // เพิ่มการตรวจสอบ: ถ้าผู้ใช้งานเป็น admin ให้แสดงข้อความและหยุดการทำงานทันที
    if (isUserAdmin) {
      setReportStatus('ผู้ดูแลระบบไม่สามารถรายงานปัญหาได้');
      setTimeout(() => setShowReportModal(false), 2000);
      return;
    }

    // 1. ดึงข้อมูล session ของผู้รายงาน
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError || !sessionData?.session) {
      setReportStatus('กรุณาล็อกอินใหม่');
      console.error('Session error or not found:', sessionError);
      return;
    }
    
    const reporterAuthId = sessionData.session.user.id;

    // 2. ดึงข้อมูลภารกิจเพื่อหา ID ของเจ้าของภารกิจ (ซึ่งตอนนี้คือ users.id)
    const { data: taskData, error: taskError } = await supabase
      .from('tasks')
      .select('creator_id') 
      .eq('id', reportTaskId)
      .single();

    if (taskError || !taskData) {
      setReportStatus('ไม่พบภารกิจที่ต้องการรายงาน');
      console.error('Error fetching task data:', taskError);
      return;
    }
    
    // *** แก้ไขตรงนี้: creator_id คือ ID จากตาราง users แล้ว ***
    const reportedUserIdFromTask = taskData.creator_id; 

    // 3. ค้นหา ID ผู้ใช้ (public.users) จาก auth_id ของผู้รายงาน
    const { data: reporterUserData, error: reporterUserError } = await supabase
      .from('users')
      .select('id')
      .eq('auth_id', reporterAuthId)
      .single();
    
    // เพิ่มการตรวจสอบ: ถ้าไม่พบข้อมูลผู้ใช้ (เช่นเป็น Admin) ให้แสดงข้อความและหยุดทำงาน
    if (reporterUserError || !reporterUserData) {
      setReportStatus('ผู้รายงานไม่พบในระบบ');
      console.error('Reporter not found in public.users table:', reporterUserError);
      return;
    }
    
    const finalReporterId = reporterUserData.id;

    // 4. ไม่ต้องค้นหาผู้ที่ถูกรายงานซ้ำ เพราะเราได้ creator_id มาแล้ว
    //    ซึ่งค่านี้เป็น ID จากตาราง users อยู่แล้ว
    const finalReportedUserId = reportedUserIdFromTask;

    // 5. แทรกข้อมูลการรายงานลงในตาราง reports
    const { error: insertError } = await supabase.from('reports').insert({
      reporter_id: finalReporterId,
      reported_user_id: finalReportedUserId, // ใช้ค่าที่ได้จากภารกิจโดยตรง
      reported_task_id: reportTaskId,
      reason: reportReason,
      status: 'pending',
      created_at: new Date().toISOString()
    });

    if (insertError) {
      console.error('Error inserting report:', insertError);
      setReportStatus('เกิดข้อผิดพลาดในการส่งรายงาน');
    } else {
      setReportStatus('ส่งรายงานสำเร็จ');
      setTimeout(() => setShowReportModal(false), 1200);
    }
  };

  return (
    <>
      <Navbar onLogout={() => {
        localStorage.removeItem('supabase.auth.token');
        window.location.href = '/';
      }} />

      <div style={styles.container}>
        <h1 style={styles.title}>Welcome to HandsUp</h1>

        {loading ? (
          <p style={{ color: '#64748b' }}>กำลังโหลดภารกิจ...</p>
        ) : tasks.length === 0 ? (
          <p style={{ color: '#64748b' }}>ยังไม่มีภารกิจ</p>
        ) : (
          <div style={styles.grid}>
            {tasks.map(task => {
              const imgs = toArray(task.image_urls);
              const urgency = (task.urgency || 'ไม่ด่วน').trim();
              return (
                <div key={task.id} style={styles.card}>
                  <div style={styles.cardDotWrap}>
                    {!isUserAdmin && (
                      <button
                        type="button"
                        style={styles.dotBtn}
                        onClick={() => setOpenMenuTaskId(openMenuTaskId === task.id ? null : task.id)}
                      >
                        <span style={{ fontSize: 22, color: '#b91c1c' }}>⋯</span>
                      </button>
                    )}
                    {openMenuTaskId === task.id && (
                      <div style={styles.menuPopup}>
                        <button
                          style={styles.reportMenuBtn}
                          onClick={() => {
                            setOpenMenuTaskId(null)
                            handleOpenReport(task.id)
                          }}
                        >
                          รายงานปัญหา
                        </button>
                      </div>
                    )}
                  </div>

                  <div style={styles.statusRow}>
                    <span style={{ ...styles.badge, background: '#E7F1FF', color: '#1D4ED8' }}>เปิดรับสมัคร</span>
                    <span
                      style={{
                        ...styles.badge,
                        background: urgency === 'ด่วน' ? '#FEE2E2' : urgency === 'ปานกลาง' ? '#FEF3C7' : '#DCFCE7',
                        color: urgency === 'ด่วน' ? '#B91C1C' : urgency === 'ปานกลาง' ? '#92400E' : '#166534'
                      }}
                    >
                      {urgency}
                    </span>
                  </div>

                  <div style={styles.imageWrap}>
                    {imgs.length === 0 ? (
                      <div style={styles.imagePlaceholder}>🖼️</div>
                    ) : (
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: imgs.length > 1 ? '1fr 1fr' : '1fr',
                        gap: 8
                      }}>
                        {imgs.slice(0, 4).map((src, i) => (
                          <div key={i} style={{ position: 'relative' }}>
                            <img src={src} alt="" style={styles.image} />
                            {i === 3 && imgs.length > 4 && (
                              <div style={styles.moreOverlay}>+{imgs.length - 3}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <h3 style={styles.cardTitle}>{task.title}</h3>
                  <p style={styles.cardDesc}>
                    {task.description?.length > 140 ? task.description.slice(0, 140) + '…' : task.description}
                  </p>

                  <div style={styles.tagsRow}>
                    {task.category && <span style={styles.tag}>#{task.category}</span>}
                    {task.faculty && <span style={styles.tag}>#{task.faculty}</span>}
                    {Array.isArray(task.tags)
                      ? task.tags.slice(0, 3).map((t, i) => (<span key={i} style={styles.tag}>#{t}</span>))
                      : (typeof task.tags === 'string' && task.tags.split(',').slice(0, 3).map((t, i) => (<span key={i} style={styles.tag}>#{t.trim()}</span>)))
                    }
                  </div>

                  <div style={styles.metaRow}>
                    <div style={styles.metaItem}>
                      <span style={styles.metaDot} /> สิ้นสุด <strong>{formatDate(task.deadline)}</strong>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaDot} /> แต้ม <strong>{task.reward_points || 0}</strong>
                    </div>
                  </div>

                  <div style={styles.btnRow}>
                    <button type="button" style={styles.secondaryBtn}>ดูรายละเอียด</button>
                    <button type="button" style={styles.primaryBtn}>รับภารกิจ</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showReportModal && (
        <div style={styles.popupOverlay}>
          <div style={styles.popup}>
            <h2>รายงานปัญหาเกี่ยวกับภารกิจ</h2>
            <textarea
              style={{ width: '100%', minHeight: 60, marginBottom: 12, borderRadius: 6, border: '1px solid #ddd', padding: 8 }}
              placeholder="กรุณาอธิบายปัญหา"
              value={reportReason}
              onChange={e => setReportReason(e.target.value)}
            />
            <button style={styles.button} onClick={handleSubmitReport}>ส่งรายงาน</button>
            <button style={styles.closeButton} onClick={() => setShowReportModal(false)}>ปิด</button>
            {reportStatus && <div style={{ color: reportStatus === 'ส่งรายงานสำเร็จ' ? 'green' : 'red', marginTop: 8 }}>{reportStatus}</div>}
          </div>
        </div>
      )}

      {showPopup && (
        <div style={styles.popupOverlay}>
          <div style={styles.popup}>
            <h2>กรุณายืนยันตัวตนด้วยบัตรประชาชน</h2>
            <button style={styles.button} onClick={handleVerify}>ยืนยันตัวตน</button>
            <button style={styles.closeButton} onClick={handleClose}>ปิด</button>
          </div>
        </div>
      )}
    </>
  );
}

const styles = {
  container: {
    padding: '24px',
    fontFamily: 'Inter, sans-serif',
    maxWidth: 1180,
    margin: '0 auto'
  },
  title: {
    fontSize: '28px',
    marginBottom: '16px',
    color: '#0076bf',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
    gap: '18px'
  },
  card: {
    background: '#fff',
    borderRadius: 16,
    padding: 16,
    boxShadow: '0 8px 24px rgba(2,6,23,0.06)',
    border: '1px solid #eef2f7',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    position: 'relative'
  },
  cardDotWrap: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2
  },
  statusRow: { display: 'flex', gap: 8 },
  badge: {
    fontSize: 12,
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: 999,
  },
  imageWrap: { marginTop: 6 },
  image: {
    width: '100%',
    height: 140,
    objectFit: 'cover',
    borderRadius: 12,
    display: 'block'
  },
  imagePlaceholder: {
    width: '100%', height: 140, borderRadius: 12,
    background: '#f1f5f9', color: '#94a3b8',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28
  },
  moreOverlay: {
    position: 'absolute', inset: 0,
    background: 'rgba(0,0,0,.45)', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    borderRadius: 12, fontWeight: 700
  },
  cardTitle: { margin: '6px 0 0', fontSize: 16, fontWeight: 800, color: '#0f172a' },
  cardDesc: { margin: 0, fontSize: 13.5, color: '#475569', lineHeight: 1.55 },
  tagsRow: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  tag: {
    background: '#f3f4f6',
    border: '1px solid #e5e7eb',
    padding: '4px 10px',
    borderRadius: 999,
    fontSize: 12,
    color: '#334155'
  },
  metaRow: {
    marginTop: 6,
    display: 'flex',
    justifyContent: 'space-between',
    color: '#475569',
    fontSize: 12.5
  },
  metaItem: { display: 'flex', alignItems: 'center', gap: 8 },
  metaDot: { width: 6, height: 6, background: '#cbd5e1', borderRadius: 999 },
  btnRow: { display: 'flex', gap: 10, marginTop: 8 },
  secondaryBtn: {
    flex: 1,
    background: '#f1f5f9',
    color: '#0f172a',
    border: '1px solid #e2e8f0',
    padding: '10px 12px',
    borderRadius: 10,
    fontWeight: 700,
    cursor: 'pointer'
  },
  primaryBtn: {
    flex: 1,
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    padding: '10px 12px',
    borderRadius: 10,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 6px 16px rgba(59,130,246,.25)'
  },
  dotBtn: {
    background: 'none',
    border: 'none',
    padding: '0 8px',
    cursor: 'pointer',
    outline: 'none'
  },
  menuPopup: {
    position: 'absolute',
    top: 36,
    right: 0,
    background: '#fff',
    border: '1px solid #fee2e2',
    borderRadius: 8,
    boxShadow: '0 4px 16px rgba(220,38,38,0.12)',
    zIndex: 10,
    minWidth: 120,
    padding: '8px 0',
    display: 'flex',
    flexDirection: 'column',
  },
  reportMenuBtn: {
    background: 'none',
    border: 'none',
    color: '#b91c1c',
    fontWeight: 'bold',
    padding: '10px 18px',
    textAlign: 'left',
    cursor: 'pointer',
    fontSize: '15px',
    borderRadius: 6,
    transition: 'background 0.15s',
    outline: 'none'
  },
  reportMenuBtnHover: {
    background: '#fda4a4',
  },
  subtitle: { fontSize: '18px', color: '#374151' },
  popupOverlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.3)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
  },
  popup: {
    background: '#fff', padding: '30px 20px', borderRadius: '10px',
    textAlign: 'center', minWidth: '300px',
  },
  button: {
    background: '#0076bf', color: '#fff', border: 'none',
    padding: '10px 20px', borderRadius: '5px', margin: '10px',
    cursor: 'pointer', fontSize: '16px',
  },
  closeButton: {
    background: '#ccc', color: '#333', border: 'none',
    padding: '10px 20px', borderRadius: '5px', margin: '10px',
    cursor: 'pointer', fontSize: '16px',
  },
};
