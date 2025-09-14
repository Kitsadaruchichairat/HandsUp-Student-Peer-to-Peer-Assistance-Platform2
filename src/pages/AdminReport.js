import React, { useEffect, useState } from 'react';
import supabase from '../supabaseClient';
import './AdminReport.css';

const statusColors = {
  pending: '#f39c12',
  reviewed: '#1976d2',
  actioned: '#43a047'
};

export default function AdminReport() {
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [editStatus, setEditStatus] = useState('pending');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchReports = async () => {
    setLoading(true);
    // ดึง session จาก sessionStorage
    const session = await supabase.auth.getSession();

    // ตรวจสอบว่ามี session และผู้ใช้ล็อกอินอยู่หรือไม่
    if (!session?.data?.session) {
      console.log('No active session found. Redirecting to login.');
      setLoading(false);
      return;
    }

    // ดึงรายงานทั้งหมดที่ได้รับอนุญาตตามนโยบาย RLS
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
        updated_at,
        users:reporter_id(email),
        reported_user:reported_user_id(email),
        tasks:reported_task_id(title)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching reports:", error);
      setReports([]);
    } else {
      setReports(data || []);
    }
    setLoading(false);
  };
  
  // ใช้ useEffect เพื่อดึงข้อมูลเมื่อ component โหลด
  useEffect(() => {
    fetchReports();
  }, []); // [] หมายถึงให้รันแค่ครั้งเดียวเมื่อ component โหลด

  const filteredReports = reports.filter(r =>
    r.users?.email?.toLowerCase().includes(search.toLowerCase()) ||
    r.reported_user?.email?.toLowerCase().includes(search.toLowerCase()) ||
    r.tasks?.title?.toLowerCase().includes(search.toLowerCase()) ||
    r.reason?.toLowerCase().includes(search.toLowerCase())
  );

  const handleEditStatus = (id, status) => {
    setEditId(id);
    setEditStatus(status);
  };

  const handleUpdateStatus = async () => {
    if (!editId) return;
    const { error } = await supabase
      .from('reports')
      .update({ status: editStatus, updated_at: new Date().toISOString() })
      .eq('id', editId);
    
    if (error) {
      console.error('Error updating report status:', error.message);
      // ใช้ modal UI แทน alert
      // alert('ไม่สามารถอัปเดตสถานะได้: ' + error.message);
    } else {
      setEditId(null);
      fetchReports();
    }
  };

  const handleDeleteReport = async (id) => {
    const { error } = await supabase.from('reports').delete().eq('id', id);
    if (error) {
      console.error('Error deleting report:', error.message);
      // ใช้ modal UI แทน alert
      // alert('ไม่สามารถลบรายงานได้: ' + error.message);
    } else {
      setConfirmDeleteId(null);
      fetchReports();
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '50px' }}>กำลังโหลดรายงาน...</div>;
  }
  
  return (
    <div style={styles.container} className="adminreport-container">
      <div className="adminreport-header">
        <h2 style={styles.title} className="adminreport-title">จัดการรายงานปัญหา</h2>
        <input
          style={styles.input}
          className="adminreport-search"
          placeholder="ค้นหาอีเมล, เหตุผล, หรือชื่อภารกิจ"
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
                <button
                  style={styles.actionButton}
                  className="adminreport-button"
                  onClick={() => handleEditStatus(r.id, r.status)}
                >
                  <i className="fa-solid fa-pen-to-square"></i> เปลี่ยนสถานะ
                </button>
                <button
                  style={{...styles.actionButton, backgroundColor: '#c0392b'}}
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
              <div style={styles.infoRow}>
                <p style={styles.infoLabel}>ภารกิจ:</p>
                <p style={styles.infoValue}>{r.tasks?.title || 'ภารกิจไม่พบ'}</p>
              </div>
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

const styles = {
  container: {
    maxWidth: 900,
    margin: '40px auto',
    padding: 24,
    background: '#f8f9fa',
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
    backgroundColor: '#3498db',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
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
  }
};
