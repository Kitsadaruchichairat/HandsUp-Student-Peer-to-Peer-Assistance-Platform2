import React, { useState, useEffect } from 'react';
import supabase from '../supabaseClient'; // ✅ ใช้ Default Import นี้เท่านั้น
import { useNavigate } from 'react-router-dom';
import { FaBan, FaTrashAlt } from 'react-icons/fa'; // import FaTrashAlt สำหรับลบ

const ADMIN_EMAILS = ['admin@g.com'];

export default function AdminManagement() { // ✅ เปลี่ยนชื่อ Component
    const [activeTab, setActiveTab] = useState('users'); // 'users' หรือ 'tasks'
    const [users, setUsers] = useState([]);
    const [taskReports, setTaskReports] = useState([]); // ✅ สถานะใหม่สำหรับรายงานภารกิจ
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();
    const sb = supabase.auth ? supabase : supabase.default;
    // ------------------------------------
    // --- ภารกิจ: ดึงและจัดการผู้ใช้ ---
    // ------------------------------------
    const fetchUsers = async () => {
        // ✅ เปลี่ยนไปใช้ sb
        const { data, error } = await sb.from('users')
            .select('id, username, email, faculty, points, account_status');

        if (error) {
            throw new Error('Error fetching users: ' + error.message);
        }
        return data;
    };

    const handleBan = async (userId) => {
        const userToUpdate = users.find(u => u.id === userId);
        if (!userToUpdate) return;

        const isCurrentlyBanned = userToUpdate.account_status === 'banned';
        const newStatus = isCurrentlyBanned ? 'active' : 'banned';
        const action = isCurrentlyBanned ? 'ปลดแบน' : 'แบน';

        try {
            // 1. อัปเดตในฐานข้อมูล
            const { error } = await sb.from('users')
                .update({ account_status: newStatus })
                .eq('id', userId);

            if (error) {
                console.error(`Error ${action} user:`, error);
                alert(`การ${action}ไม่สำเร็จ: ${error.message}`);
                return;
            }

            // 2. ✅ แก้ไข: อัปเดต Local State ทันที (Optimistic Update)
            setUsers(prevUsers =>
                prevUsers.map(user =>
                    user.id === userId
                        ? { ...user, account_status: newStatus }
                        : user
                )
            );

            alert(`ผู้ใช้ ${userToUpdate.username} ถูก${action}เรียบร้อยแล้ว`);

        } catch (err) {
            console.error('Unexpected error during ban/unban:', err);
            alert('เกิดข้อผิดพลาดที่ไม่คาดคิด');
        }
    };

    // ------------------------------------
    // --- ภารกิจ: ดึงและจัดการรายงานภารกิจ ---
    // ------------------------------------

    // ✅ ฟังก์ชันดึงรายงานภารกิจ
    const fetchTaskReports = async () => {
        // ...
        const { data, error } = await sb.from('reports')
            .select(`
            id,
            reported_task_id,
            reason,
            created_at,
            reporter_id,
            tasks:reported_task_id(title, image_urls),
            users:reporter_id(username) 
        `)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (error) {
            console.error("Error fetching task reports:", error);
            setTaskReports([]);
        } else {
            setTaskReports(data.filter(r => r.tasks) || []);
        }
    };

    // ✅ ฟังก์ชันลบภารกิจ (และรายงานที่เกี่ยวข้อง)
    const handleDeleteTask = async (taskId, reportId, taskTitle) => { // ✅ เพิ่ม taskTitle
        // 3. แก้ไขข้อความยืนยันให้แสดงชื่อภารกิจ
        if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะลบภารกิจ: "${taskTitle}"  นี้? การดำเนินการนี้จะลบภารกิจนี้ถาวร`)) {
            return;
        }

        // 💡 Optimistic Update: ลบออกจาก State ทันทีเพื่อให้ UI ตอบสนอง
        setTaskReports(prevReports => prevReports.filter(r => r.id !== reportId));

        try {
            // ✅ เปลี่ยนไปใช้ sb
            const { error: appError } = await sb.from('task_applications').delete().eq('task_id', taskId);
            // ✅ เปลี่ยนไปใช้ sb
            const { error: reportError } = await sb.from('reports').delete().eq('reported_task_id', taskId);

            // ✅ เปลี่ยนไปใช้ sb
            const { error: deleteError } = await sb.from('tasks')
                .delete()
                .eq('id', taskId);

            if (deleteError) {
                throw new Error(deleteError.message);
            }

            // 4. รีเฟรชข้อมูลรายงาน (ถ้าการลบใน DB สำเร็จ)
            alert(`ภารกิจ "${taskTitle}" ถูกลบเรียบร้อยแล้ว`); // ✅ เปลี่ยนข้อความ Alert
            await fetchTaskReports();

        } catch (err) {
            console.error('Error deleting task:', err);
            alert(`เกิดข้อผิดพลาดในการลบภารกิจ: ${err.message}. โปรดตรวจสอบ RLS Policy ใน Supabase.`);
            await fetchTaskReports();
        }
    };


    // ------------------------------------
    // --- useEffect และ Render หลัก ---
    // ------------------------------------

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);
            try {
                const { data: { user }, error: authError } = await sb.auth.getUser();
                if (authError || !user || !ADMIN_EMAILS.includes(user.email)) {
                    navigate('/login');
                    return;
                }

                if (activeTab === 'users') {
                    const data = await fetchUsers();
                    setUsers(data);
                } else if (activeTab === 'tasks') {
                    await fetchTaskReports();
                }

            } catch (err) {
                console.error('Data loading error:', err);
                setError(err.message || 'An unexpected error occurred during data fetching.');
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [navigate, activeTab]); // ✅ ให้โหลดข้อมูลใหม่เมื่อเปลี่ยน Tab

    if (error) {
        return <div style={styles.container}><p style={styles.error}>{error}</p></div>;
    }

    // ------------------------------------
    // --- UI/UX Components ---
    // ------------------------------------

    const UserManagementUI = (
        <div style={styles.mainContent}>
            <h1 style={styles.title}>Users Management</h1>
            <p style={styles.subtitle}>จัดการผู้ใช้งานทั้งหมดในระบบ</p>
            {loading ? (
                <p style={styles.loading}>กำลังโหลดข้อมูลผู้ใช้...</p>
            ) : (
                <div style={styles.scrollableTable}>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>ID</th>
                                <th style={styles.th}>ชื่อผู้ใช้</th>
                                <th style={styles.th}>อีเมล</th>
                                <th style={styles.th}>สำนัก/คณะ</th>
                                <th style={styles.th}>แต้มสะสม</th>
                                <th style={styles.th}>สถานะ</th>
                                <th style={styles.th}>การจัดการ</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => {
                                const isBanned = user.account_status === 'banned';
                                const buttonText = isBanned ? 'ปลดแบน' : 'แบน';
                                const buttonColor = isBanned ? '#4ade80' : '#ef4444';
                                const statusText = user.account_status === 'banned' ? 'ถูกแบน' : (user.account_status === 'suspended' ? 'ระงับ' : 'ปกติ');

                                return (
                                    <tr key={user.id} style={styles.tr}>
                                        <td style={styles.td}>{user.id.substring(0, 8)}...</td>
                                        <td style={styles.td}>{user.username}</td>
                                        <td style={styles.td}>{user.email}</td>
                                        <td style={styles.td}>{user.faculty || '-'}</td>
                                        <td style={styles.td}>{user.points}</td>
                                        <td style={{ ...styles.td, color: isBanned ? '#dc2626' : (user.account_status === 'suspended' ? '#f59e0b' : '#16a34a'), fontWeight: 'bold' }}>{statusText}</td>
                                        <td style={styles.td}>
                                            <button
                                                onClick={() => handleBan(user.id)}
                                                style={{
                                                    ...styles.actionButton,
                                                    backgroundColor: buttonColor,
                                                }}
                                            >
                                                <FaBan style={{ marginRight: '8px' }} />
                                                {buttonText}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );

    const TaskManagementUI = (
        <div style={styles.mainContent}>
            <h1 style={styles.title}>Task Reports Management</h1>
            <p style={styles.subtitle}>จัดการภารกิจที่ถูกรายงานทั้งหมด</p>
            {loading ? (
                <p style={styles.loading}>กำลังโหลดรายงานภารกิจ...</p>
            ) : taskReports.length === 0 ? (
                <p style={styles.emptyState}>ไม่มีภารกิจที่ถูกรายงานในขณะนี้</p>
            ) : (
                <div style={styles.grid}>
                    {taskReports.map(report => (
                        <div key={report.id} style={styles.taskCard}>
                            <div style={styles.taskCardHeader}>
                                <h3 style={styles.taskTitle}>{report.tasks?.title || 'ภารกิจที่ถูกลบไปแล้ว'}</h3>
                                {/* ✅ ส่วนที่เพิ่ม: แสดงชื่อผู้รายงาน */}
                                <p style={styles.reportReporter}>
                                    🧑‍💻 ผู้รายงาน:
                                    <span style={{ fontWeight: '600', color: '#10b981' }}>
                                        {report.users?.username || 'ไม่ระบุชื่อ'}
                                    </span>
                                </p>
                                <p style={styles.reportReason}>เหตุผล: {report.reason}</p>
                            </div>
                            <div style={styles.taskCardContent}>
                                {report.tasks?.image_urls?.[0] && (
                                    <img
                                        src={report.tasks.image_urls[0]}
                                        alt="Task Image"
                                        style={styles.taskImage}
                                    />
                                )}
                                <p style={styles.reportMeta}>
                                    รายงานเมื่อ: {new Date(report.created_at).toLocaleDateString()}
                                </p>
                            </div>
                            <button
                                onClick={() => handleDeleteTask(report.reported_task_id, report.id, report.tasks?.title || 'ไม่พบชื่อ')}
                                style={styles.deleteTaskButton}
                            >
                                <FaTrashAlt style={{ marginRight: '8px' }} /> ลบภารกิจ
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );


    // ------------------------------------
    // --- Render Component ---
    // ------------------------------------

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h1 style={styles.mainTitle}>Admin Dashboard</h1>
                <div style={styles.tabContainer}>
                    <button
                        style={{ ...styles.tabButton, ...(activeTab === 'users' ? styles.tabButtonActive : {}) }}
                        onClick={() => setActiveTab('users')}
                    >
                        จัดการผู้ใช้
                    </button>
                    <button
                        style={{ ...styles.tabButton, ...(activeTab === 'tasks' ? styles.tabButtonActive : {}) }}
                        onClick={() => setActiveTab('tasks')}
                    >
                        จัดการภารกิจ
                    </button>
                </div>
            </div>

            {/* แสดงเนื้อหาตาม Tab ที่เลือก */}
            {activeTab === 'users' ? UserManagementUI : TaskManagementUI}
        </div>
    );
}

// ------------------------------------
// --- Styles ---
// ------------------------------------

const styles = {
    // Styles for the new Task Management UI
    mainTitle: {
        fontSize: '2rem',
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: '2rem',
        textAlign: 'center',
    },
    reportReporter: {
        fontSize: '0.9rem',
        color: '#4b5563',
        margin: '5px 0',
    },
    tabContainer: {
        display: 'flex',
        justifyContent: 'center',
        marginBottom: '24px',
        gap: '12px',
        borderBottom: '1px solid #e5e7eb',
        paddingBottom: '8px'
    },
    tabButton: {
        padding: '10px 20px',
        fontSize: '1rem',
        fontWeight: '600',
        borderRadius: '8px',
        border: '1px solid #e5e7eb',
        backgroundColor: '#f9fafb',
        color: '#4b5563',
        cursor: 'pointer',
        transition: 'background-color 0.2s, box-shadow 0.2s',
        minWidth: '150px'
    },
    tabButtonActive: {
        backgroundColor: '#fff',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        border: '#10b981',
        color: '#10b981',
    },
    mainContent: {
        padding: '1rem 0',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '20px',
        marginTop: '20px',
    },
    taskCard: {
        background: '#fff',
        padding: '16px',
        borderRadius: '12px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
        border: '1px solid #e5e7eb',
        display: 'flex',
        flexDirection: 'column',
    },
    taskCardHeader: {
        marginBottom: '10px',
        borderBottom: '1px dashed #e5e7eb',
        paddingBottom: '10px',
    },
    taskTitle: {
        fontSize: '1.2rem',
        fontWeight: '700',
        color: '#1f2937',
        margin: '0 0 5px',
    },
    reportReason: {
        fontSize: '0.9rem',
        color: '#4b5563',
        margin: 0,
    },
    taskImage: {
        width: '100%',
        height: '150px',
        objectFit: 'cover',
        borderRadius: '8px',
        marginBottom: '10px',
    },
    reportMeta: {
        fontSize: '0.8rem',
        color: '#9ca3af',
        marginBottom: '10px',
    },
    deleteTaskButton: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#dc2626',
        color: '#fff',
        padding: '10px 16px',
        borderRadius: '8px',
        border: 'none',
        fontWeight: '600',
        cursor: 'pointer',
        marginTop: 'auto',
        transition: 'background-color 0.2s',
    },
    emptyState: {
        textAlign: 'center',
        color: '#9ca3af',
        fontSize: '1.1rem',
        marginTop: '50px',
    },

    // Existing styles (adjusted for integration)
    loading: {
        textAlign: 'center',
        marginTop: '50px',
        color: '#4b5563',
        fontSize: '18px',
    },
    container: {
        padding: '2rem',
        maxWidth: '1200px',
        margin: '0 auto',
        fontFamily: 'Inter, sans-serif',
    },
    title: {
        fontSize: '1.8rem', // Adjusted size
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: '0.5rem',
        textAlign: 'center',
    },
    subtitle: {
        fontSize: '1rem',
        color: '#6b7280',
        marginBottom: '2rem',
        textAlign: 'center',
    },
    error: {
        color: '#dc2626',
        textAlign: 'center',
        marginTop: '2rem',
    },
    scrollableTable: {
        overflowY: 'auto',
        maxHeight: '700px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        borderRadius: '8px',
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        backgroundColor: '#fff',
    },
    th: {
        backgroundColor: '#f9fafb',
        color: '#4b5563',
        fontWeight: '600',
        padding: '12px 16px',
        textAlign: 'left',
        borderBottom: '2px solid #e5e7eb',
    },
    tr: {
        borderBottom: '1px solid #e5e7eb',
    },
    td: {
        padding: '12px 16px',
        color: '#374151',
    },
    actionButton: {
        display: 'flex',
        alignItems: 'center',
        padding: '8px 16px',
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
    },
};