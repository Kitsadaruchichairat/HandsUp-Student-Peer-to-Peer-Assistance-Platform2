import React, { useEffect, useState } from 'react';
import supabase from '../supabaseClient';
import './AdminReport.css';

const statusColors = {
  pending: '#f39c12',
  reviewed: '#E06C31',
  actioned: '#43a047'
};

const styles = {
  container: {
    maxWidth: 900,
    margin: '40px auto',
    padding: 24,
    background: '#FFFFFF',
    borderRadius: 18,
    fontFamily: 'Inter, sans-serif'
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 18,
    color: '#34495e',
    textAlign: 'center'
  },
  input: {
    width: '100%',
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid #ced4da',
    fontSize: '16px',
    marginBottom: '24px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20
  },
  card: {
    background: '#fff',
    borderRadius: 12,
    boxShadow: '0 6px 18px rgba(0,0,0,0.08)',
    border: '1px solid #e9ecef',
    padding: 24
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottom: '1px solid #f1f3f5',
    paddingBottom: 16
  },
  cardInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 12
  },
  reportId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#495057'
  },
  statusBadge: {
    padding: '4px 10px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    display: 'inline-block'
  },
  status: {
    color: '#fff',
    borderRadius: 6,
    padding: '4px 14px',
    fontWeight: 'bold',
    fontSize: 15,
    display: 'inline-block'
  },
  buttonGroup: {
    display: 'flex',
    gap: 10
  },
  actionButton: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    borderRadius: 8,
    border: 'none',
    color: '#fff',
    backgroundColor: '#E06C31',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
  },
  secondaryButton: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    borderRadius: 8,
    border: '1px solid #e2e8f0',
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  cardContent: {
    marginBottom: 16
  },
  infoRow: {
    display: 'flex',
    marginBottom: 8,
    fontSize: 15,
  },
  infoLabel: {
    fontWeight: 'bold',
    color: '#2c3e50',
    minWidth: 120,
    margin: 0,
    paddingRight: 10
  },
  infoValue: {
    color: '#555',
    margin: 0,
    flex: 1
  },
  cardFooter: {
    fontSize: 13,
    color: '#95a5a6',
    borderTop: '1px solid #f1f3f5',
    paddingTop: 16
  },
  createdAt: {
    fontSize: 13,
    color: '#95a5a6'
  },
  modalBg: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    background: 'rgba(0,0,0,0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modalBox: {
    background: '#fff',
    borderRadius: 14,
    boxShadow: '0 4px 24px rgba(60,72,88,0.12)',
    padding: '32px 24px',
    minWidth: '320px',
    maxWidth: '90vw',
    textAlign: 'center'
  },
  modalButtons: {
    display: 'flex',
    justifyContent: 'center',
    gap: 12,
    marginTop: 20
  },
  saveBtn: {
    background: '#2ecc71',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    padding: '10px 24px',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer',
  },
  cancelBtn: {
    background: '#95a5a6',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    padding: '10px 24px',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer',
  },
  deleteBtn: {
    background: '#e74c3c',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    padding: '10px 24px',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer',
  },
  tabContainer: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 12,
  },
  tabButton: {
    padding: '12px 24px',
    fontSize: 16,
    fontWeight: 'bold',
    borderRadius: 10,
    border: '1px solid #e9ecef',
    backgroundColor: '#f1f3f5',
    color: '#495057',
    cursor: 'pointer',
    transition: 'background-color 0.2s, box-shadow 0.2s',
  },
  tabButtonActive: {
    backgroundColor: '#fff',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    border: '#ced4da',
  },

  /* ====== เพิ่มสไตล์สำหรับหน้าแสดงรายละเอียดโพสต์ ====== */
  backBtn: {
    background: 'transparent',
    border: '1px solid #e2e8f0',
    color: '#0f172a',
    padding: '8px 12px',
    borderRadius: 10,
    cursor: 'pointer',
    fontWeight: 700,
    marginBottom: 12
  },
  detailWrap: {
    background: '#fff',
    borderRadius: 18,
    border: '1px solid #eef2f7',
    boxShadow: '0 8px 24px rgba(2,6,23,0.06)',
    padding: 20
  },
  badgeRow: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 },
  badge: {
    fontSize: 12,
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: 999
  },
  hero: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    objectFit: 'cover',
    background: '#f1f5f9',
    display: 'block'
  },
  h1: { fontSize: 24, fontWeight: 800, margin: '14px 0 4px', color: '#0f172a' },
  sub: { color: '#475569', margin: '0 0 12px' },
  gridBox: {
    border: '1px solid #e2e8f0',
    background: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gap: 12,
    marginTop: 12
  },
  gridItem: { fontSize: 14 },
  label: { color: '#64748b', marginBottom: 6, display: 'block' },
  strong: { fontWeight: 800, color: '#0f172a' },
};

export default function AdminReport() {
  const [reports, setReports] = useState([]);
  const [userReports, setUserReports] = useState([]);
  const [reportType, setReportType] = useState('task');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [editStatus, setEditStatus] = useState('pending');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // ▼▼▼ state ใหม่สำหรับ “ดูรายละเอียดโพสต์” ▼▼▼
  const [previewTask, setPreviewTask] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const toArray = (v) => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    try {
      const p = JSON.parse(v);
      return Array.isArray(p) ? p : [v];
    } catch { return [v]; }
  };

  const formatDate = (d) => {
    if (!d) return '-';
    try {
      return new Date(d).toLocaleDateString('th-TH', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch { return d; }
  };

  const openTaskPreview = async (taskId) => {
    setPreviewLoading(true);
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          id, title, description, image_urls, urgency, category, faculty,
          reward_points, deadline, status, max_applicants, current_applicants
        `)
        .eq('id', taskId)
        .maybeSingle();
      if (error || !data) {
        alert('ไม่พบโพสต์ที่ถูกรายงาน');
        return;
      }
      setPreviewTask(data);
    } finally {
      setPreviewLoading(false);
    }
  };
  // ▲▲▲ state/ฟังก์ชันของ “ดูรายละเอียดโพสต์” ▲▲▲

  const fetchTaskReports = async () => {
    const { data, error } = await supabase
      .from('reports')
      .select(`
        id,
        reporter_id,
        reported_user_id,
        reported_task_id,
        reason,
        status,
        created_at,
        users:reporter_id(email),
        reported_user:reported_user_id(email),
        tasks:reported_task_id(title)
      `)
      .order('created_at', { ascending: false });
    if (error) {
      console.error("Error fetching task reports:", error);
      setReports([]);
    } else {
      setReports(data || []);
    }
  };

  const fetchUserReports = async () => {
    const { data, error } = await supabase
      .from('user_reports')
      .select(`
        id,
        reporter_id,
        reported_user_id,
        reason,
        status,
        created_at,
        users:reporter_id(email),
        reported_user:reported_user_id(email)
      `)
      .order('created_at', { ascending: false });
    if (error) {
      console.error("Error fetching user reports:", error);
      setUserReports([]);
    } else {
      setUserReports(data || []);
    }
  };

  useEffect(() => {
    setLoading(true);
    const fetchAllData = async () => {
      if (reportType === 'task') {
        await fetchTaskReports();
      } else {
        await fetchUserReports();
      }
      setLoading(false);
    };
    fetchAllData();
  }, [reportType]);

  const currentReports = reportType === 'task' ? reports : userReports;

  const filteredReports = currentReports.filter(r => {
    const reporterEmail = r.users?.email?.toLowerCase() || '';
    const reportedUserEmail = r.reported_user?.email?.toLowerCase() || '';
    const reason = r.reason?.toLowerCase() || '';
    const taskTitle = r.tasks?.title?.toLowerCase() || '';
    const searchValue = search.toLowerCase();

    return (
      reporterEmail.includes(searchValue) ||
      reportedUserEmail.includes(searchValue) ||
      reason.includes(searchValue) ||
      (reportType === 'task' && taskTitle.includes(searchValue))
    );
  });

  const handleEditStatus = (id, status) => {
    setEditId(id);
    setEditStatus(status);
  };

  const handleUpdateStatus = async () => {
    if (!editId) return;
    const tableToUpdate = reportType === 'task' ? 'reports' : 'user_reports';
    const updatePayload = { status: editStatus };
    if (reportType === 'task') updatePayload.updated_at = new Date().toISOString();

    const { error } = await supabase
      .from(tableToUpdate)
      .update(updatePayload)
      .eq('id', editId);

    if (error) {
      console.error('Error updating status:', error.message);
    } else {
      setEditId(null);
      if (reportType === 'task') await fetchTaskReports();
      else await fetchUserReports();
    }
  };

  const handleDeleteReport = async (id) => {
    const tableToDelete = reportType === 'task' ? 'reports' : 'user_reports';
    const { error } = await supabase
      .from(tableToDelete)
      .delete()
      .eq('id', id);
    if (error) {
      console.error('Error deleting report:', error.message);
    } else {
      setConfirmDeleteId(null);
      if (reportType === 'task') await fetchTaskReports();
      else await fetchUserReports();
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '50px' }}>กำลังโหลดรายงาน...</div>;
  }

  // ============= โหมดแสดง “รายละเอียดโพสต์” =============
  if (previewTask) {
    const imgs = toArray(previewTask.image_urls);
    const urgency = (previewTask.urgency || 'ไม่ด่วน').trim();

    return (
      <div style={styles.container}>
        <button style={styles.backBtn} onClick={() => setPreviewTask(null)}>← กลับ</button>

        <div style={styles.detailWrap}>
          <div style={styles.badgeRow}>
            <span style={{ ...styles.badge, background: '#E7F1FF', color: '#1D4ED8' }}>
              เปิดรับสมัคร
            </span>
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

          {previewLoading ? (
            <div style={{ color: '#64748b' }}>กำลังโหลดโพสต์…</div>
          ) : (
            <>
              {imgs.length > 0 ? (
                <img src={imgs[0]} alt="" style={styles.hero} />
              ) : (
                <div style={{ ...styles.hero, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  🖼️
                </div>
              )}

              <h1 style={styles.h1}>{previewTask.title}</h1>
              <p style={styles.sub}>รายละเอียดภารกิจ</p>
              <p style={{ color: '#0f172a', marginTop: 4 }}>{previewTask.description || '-'}</p>

              <div style={styles.gridBox}>
                <div style={styles.gridItem}>
                  <span style={styles.label}>ประเภท</span>
                  <span style={styles.strong}>#{previewTask.category || '-'}</span>
                </div>
                <div style={styles.gridItem}>
                  <span style={styles.label}>คณะ</span>
                  <span style={styles.strong}>#{previewTask.faculty || '-'}</span>
                </div>
                <div style={styles.gridItem}>
                  <span style={styles.label}>แต้มรางวัล</span>
                  <span style={{ ...styles.strong, color: '#059669' }}>{previewTask.reward_points || 0} แต้ม</span>
                </div>
                <div style={styles.gridItem}>
                  <span style={styles.label}>วันที่สิ้นสุด</span>
                  <span style={styles.strong}>{formatDate(previewTask.deadline)}</span>
                </div>
                <div style={styles.gridItem}>
                  <span style={styles.label}>จำนวนผู้สมัคร</span>
                  <span style={styles.strong}>{previewTask.current_applicants || 0} / {previewTask.max_applicants || 1}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }
  // =======================================================

  return (
    <div style={styles.container} className="adminreport-container">
      <div style={styles.header}>
        <h2 style={styles.title}>จัดการรายงาน</h2>
        <div style={styles.tabContainer}>
          <button
            style={{ ...styles.tabButton, ...(reportType === 'task' ? styles.tabButtonActive : {}) }}
            onClick={() => setReportType('task')}
          >
            รายงานภารกิจ
          </button>
          <button
            style={{ ...styles.tabButton, ...(reportType === 'user' ? styles.tabButtonActive : {}) }}
            onClick={() => setReportType('user')}
          >
            รายงานผู้ใช้
          </button>
        </div>
        <input
          style={styles.input}
          className="adminreport-search"
          placeholder="ค้นหาอีเมล หรือเหตุผล"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div style={styles.list} className="adminreport-table">
        {filteredReports.length === 0 && <div style={{ textAlign: 'center', color: '#555' }}>ไม่มีรายงาน</div>}
        {filteredReports.map(r => (
          <div key={r.id} style={styles.card}>
            <div style={styles.cardHeader}>
              <div style={styles.cardInfo}>
                <span style={styles.reportId}>รายงาน #{r.id.substring(0, 8)}</span>
                <div style={styles.statusBadge}>
                  <span style={{
                    ...styles.status,
                    backgroundColor: statusColors[r.status] || '#9e9e9e'
                  }} className="adminreport-status">{r.status}</span>
                </div>
              </div>
              <div style={styles.buttonGroup} className="adminreport-actions">
                {/* ปุ่มใหม่: ดูรายละเอียดโพสต์ (เฉพาะรายงานภารกิจ) */}
                {reportType === 'task' && r.reported_task_id && (
                  <button
                    style={styles.secondaryButton}
                    onClick={() => openTaskPreview(r.reported_task_id)}
                    title="ดูรายละเอียดโพสต์"
                  >
                    ดูรายละเอียดโพสต์
                  </button>
                )}

                <button
                  style={styles.actionButton}
                  className="adminreport-button"
                  onClick={() => handleEditStatus(r.id, r.status)}
                >
                  <i className="fa-solid fa-pen-to-square"></i> เปลี่ยนสถานะ
                </button>
                <button
                  style={{ ...styles.actionButton, backgroundColor: '#c0392b' }}
                  className="adminreport-button"
                  onClick={() => setConfirmDeleteId(r.id)}
                >
                  <i className="fa-solid fa-trash-can"></i> ลบ
                </button>
              </div>
            </div>

            <div style={styles.cardContent}>
              <div style={styles.infoRow}>
                <p style={styles.infoLabel}>ผู้รายงาน:</p>
                <p style={styles.infoValue}>{r.users?.email || 'ผู้ใช้ไม่พบ'}</p>
              </div>
              <div style={styles.infoRow}>
                <p style={styles.infoLabel}>ผู้ถูกรายงาน:</p>
                <p style={styles.infoValue}>{r.reported_user?.email || 'ผู้ใช้ไม่พบ'}</p>
              </div>
              {reportType === 'task' && (
                <div style={styles.infoRow}>
                  <p style={styles.infoLabel}>ภารกิจ:</p>
                  <p style={styles.infoValue}>{r.tasks?.title || 'ภารกิจไม่พบ'}</p>
                </div>
              )}
              <div style={styles.infoRow}>
                <p style={styles.infoLabel}>เหตุผล:</p>
                <p style={styles.infoValue}>{r.reason}</p>
              </div>
            </div>

            <div style={styles.cardFooter}>
              <span style={styles.createdAt}>
                สร้างเมื่อ: {new Date(r.created_at).toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {editId && (
        <div style={styles.modalBg}>
          <div style={styles.modalBox} className="adminreport-modal">
            <h3>เปลี่ยนสถานะรายงาน</h3>
            <select
              style={styles.input}
              value={editStatus}
              onChange={e => setEditStatus(e.target.value)}
            >
              <option value="pending">รอดำเนินการ (Pending)</option>
              <option value="reviewed">ตรวจสอบแล้ว (Reviewed)</option>
              <option value="actioned">ดำเนินการแล้ว (Actioned)</option>
            </select>
            <div style={styles.modalButtons} className="adminreport-modal-buttons">
              <button style={styles.saveBtn} onClick={handleUpdateStatus}>บันทึก</button>
              <button style={styles.cancelBtn} onClick={() => setEditId(null)}>ยกเลิก</button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteId && (
        <div style={styles.modalBg}>
          <div style={styles.modalBox} className="adminreport-modal">
            <h3>ยืนยันการลบรายงาน</h3>
            <p>คุณแน่ใจหรือไม่ว่าต้องการลบรายงานนี้อย่างถาวร?</p>
            <div style={styles.modalButtons} className="adminreport-modal-buttons">
              <button style={styles.deleteBtn} onClick={() => handleDeleteReport(confirmDeleteId)}>ยืนยัน</button>
              <button style={styles.cancelBtn} onClick={() => setConfirmDeleteId(null)}>ยกเลิก</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
