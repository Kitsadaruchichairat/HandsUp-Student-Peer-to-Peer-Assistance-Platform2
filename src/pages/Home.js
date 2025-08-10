import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';

export default function Home() {
  const [showPopup, setShowPopup] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true); // เพิ่มสถานะการโหลด

  // ฟังก์ชัน fetchTasks ที่ดึงข้อมูลจาก Supabase
  const fetchTasks = async () => {
    try {
      setLoading(true); // เริ่มโหลดข้อมูล
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching tasks:', error);
        setLoading(false); // หยุดโหลด
        return;
      }

      setTasks(data || []); // อัปเดตข้อมูล
      setLoading(false); // หยุดโหลดข้อมูล
    } catch (error) {
      console.error('Unexpected error fetching tasks:', error);
      setLoading(false); // หยุดโหลด
    }
  };

  useEffect(() => {
    // เช็คสถานะการยืนยันตัวตน
    const isVerified = localStorage.getItem('citizen_verified') === 'true';
    if (!isVerified) setShowPopup(true);


    // ดึงข้อมูลภารกิจเมื่อคอมโพเนนต์โหลด
    fetchTasks();

  const handleVerify = () => {
    // ไปหน้า/ฟังก์ชันยืนยันตัวตน
    window.location.href = '/verify'
  }


    // ตั้ง channel สำหรับรับการเปลี่ยนแปลงจากฐานข้อมูล
    const channel = supabase
      .channel('tasks-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tasks' }, () => {
        // เมื่อมีการเพิ่มภารกิจใหม่ (INSERT) ให้รีเฟรชข้อมูล
        fetchTasks();
      })
      .subscribe();

    // ลบ channel เมื่อคอมโพเนนต์ถูก unmount
    return () => {
      supabase.removeChannel(channel);
    };
  }, []); // ใช้เพียงครั้งเดียวเมื่อคอมโพเนนต์โหลด

  const handleVerify = () => { window.location.href = '/verify-citizen'; };
  const handleClose = () => { setShowPopup(false); };

  const formatDate = (d) => {
    if (!d) return '-';
    try {
      return new Date(d).toLocaleDateString('th-TH', { day:'2-digit', month:'short', year:'numeric' });
    } catch { return d; };
  };

  // ทำให้ image_urls เป็นอาเรย์เสมอ
  const toArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [v];
    } catch { return [v]; };
  };

  return (
    <>
      <Navbar onLogout={() => {
        localStorage.removeItem('supabase.auth.token');
        window.location.href = '/';
      }} />

      <div style={styles.container}>
        <h1 style={styles.title}>Welcome to HandsUp</h1>

        {/* กระดานภารกิจแบบการ์ด */}
        {loading ? (
          <p style={{color:'#64748b'}}>กำลังโหลดภารกิจ...</p>
        ) : tasks.length === 0 ? (
          <p style={{color:'#64748b'}}>ยังไม่มีภารกิจ</p>
        ) : (
          <div style={styles.grid}>
            {tasks.map(task => {
              const imgs = toArray(task.image_urls);
              const urgency = (task.urgency || 'ไม่ด่วน').trim();
              return (
                <div key={task.id} style={styles.card}>
                  {/* แถวสถานะ */}
                  <div style={styles.statusRow}>
                    <span style={{ ...styles.badge, background:'#E7F1FF', color:'#1D4ED8' }}>เปิดรับสมัคร</span>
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

                  {/* รูปภาพ (แสดง 1–4 ภาพแบบกริด) */}
                  <div style={styles.imageWrap}>
                    {imgs.length === 0 ? (
                      <div style={styles.imagePlaceholder}>🖼️</div>
                    ) : (
                      <div style={{
                        display:'grid',
                        gridTemplateColumns: imgs.length > 1 ? '1fr 1fr' : '1fr',
                        gap: 8
                      }}>
                        {imgs.slice(0,4).map((src, i) => (
                          <div key={i} style={{position:'relative'}}>
                            <img src={src} alt="" style={styles.image}/>
                            {i === 3 && imgs.length > 4 && (
                              <div style={styles.moreOverlay}>+{imgs.length - 3}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* เนื้อหา */}
                  <h3 style={styles.cardTitle}>{task.title}</h3>
                  <p style={styles.cardDesc}>
                    {task.description?.length > 140 ? task.description.slice(0,140) + '…' : task.description}
                  </p>

                  {/* แท็ก/ข้อมูลเสริม */}
                  <div style={styles.tagsRow}>
                    {task.category && <span style={styles.tag}>#{task.category}</span>}
                    {task.faculty && <span style={styles.tag}>#{task.faculty}</span>}
                    {Array.isArray(task.tags)
                      ? task.tags.slice(0,3).map((t,i)=>(<span key={i} style={styles.tag}>#{t}</span>))
                      : (typeof task.tags === 'string' && task.tags.split(',').slice(0,3).map((t,i)=>(<span key={i} style={styles.tag}>#{t.trim()}</span>)))
                    }
                  </div>

                  {/* วันที่ & แต้ม */}
                  <div style={styles.metaRow}>
                    <div style={styles.metaItem}>
                      <span style={styles.metaDot}/> สิ้นสุด <strong>{formatDate(task.deadline)}</strong>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaDot}/> แต้ม <strong>{task.reward_points || 0}</strong>
                    </div>
                  </div>

                  {/* ปุ่ม */}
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

  /* Grid & Card (ตามฟีล Figma) */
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
    gap: 10
  },
  statusRow: { display:'flex', gap:8 },
  badge: {
    fontSize: 12,
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: 999,
  },

  imageWrap: { marginTop: 6 },
  image: {
    width:'100%',
    height: 140,
    objectFit:'cover',
    borderRadius: 12,
    display:'block'
  },
  imagePlaceholder: {
    width:'100%', height:140, borderRadius:12,
    background:'#f1f5f9', color:'#94a3b8',
    display:'flex', alignItems:'center', justifyContent:'center', fontSize:28
  },
  moreOverlay: {
    position:'absolute', inset:0,
    background:'rgba(0,0,0,.45)', color:'#fff',
    display:'flex', alignItems:'center', justifyContent:'center',
    borderRadius:12, fontWeight:700
  },

  cardTitle: { margin: '6px 0 0', fontSize: 16, fontWeight: 800, color:'#0f172a' },
  cardDesc: { margin: 0, fontSize: 13.5, color:'#475569', lineHeight: 1.55 },

  tagsRow: { display:'flex', flexWrap:'wrap', gap:8, marginTop: 4 },
  tag: {
    background:'#f3f4f6',
    border:'1px solid #e5e7eb',
    padding:'4px 10px',
    borderRadius: 999,
    fontSize: 12,
    color:'#334155'
  },

  metaRow: {
    marginTop: 6,
    display:'flex',
    justifyContent:'space-between',
    color:'#475569',
    fontSize: 12.5
  },
  metaItem: { display:'flex', alignItems:'center', gap:8 },
  metaDot: { width:6, height:6, background:'#cbd5e1', borderRadius:999 },

  btnRow: { display:'flex', gap:10, marginTop: 8 },
  secondaryBtn: {
    flex:1,
    background:'#f1f5f9',
    color:'#0f172a',
    border:'1px solid #e2e8f0',
    padding:'10px 12px',
    borderRadius:10,
    fontWeight:700,
    cursor:'pointer'
  },
  primaryBtn: {
    flex:1,
    background:'#3b82f6',
    color:'#fff',
    border:'none',
    padding:'10px 12px',
    borderRadius:10,
    fontWeight:700,
    cursor:'pointer',
    boxShadow:'0 6px 16px rgba(59,130,246,.25)'
  },

  /* ของเดิม */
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
}
