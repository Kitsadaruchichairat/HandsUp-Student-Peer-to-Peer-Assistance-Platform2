import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import TaskDetailsModal from '../components/TaskDetailsModal';

export default function TaskAccept() {
    const { id } = useParams();
    const navigate = useNavigate();
    
    const [task, setTask] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [currentUserName, setCurrentUserName] = useState(''); // เพิ่มชื่อผู้ใช้
    const [showAcceptModal, setShowAcceptModal] = useState(false);
    const [accepting, setAccepting] = useState(false);
    const [taskDetails, setTaskDetails] = useState(null);

    // ดึงข้อมูลภารกิจ
    const fetchTask = async () => {
        try {
            const { data, error } = await supabase
                .from('tasks')
                .select('*')
                .eq('id', id)
                .single();

            if (error) {
                console.error('Error fetching task:', error);
                navigate('/home');
                return;
            }

            setTask(data);
        } catch (error) {
            console.error('Unexpected error:', error);
            navigate('/home');
        } finally {
            setLoading(false);
        }
    };

    // ดึงข้อมูลผู้ใช้ปัจจุบัน
    const fetchCurrentUser = async () => {
        try {
            const { data: { user }, error } = await supabase.auth.getUser();
            if (error || !user) return;

            const { data: userData } = await supabase
                .from('users')
                .select('id, name') // เพิ่ม name
                .eq('auth_id', user.id)
                .single();

            if (userData) {
                setCurrentUserId(userData.id);
                setCurrentUserName(userData.name || 'ผู้ใช้'); // เก็บชื่อผู้ใช้
            }
        } catch (error) {
            console.error('Error fetching current user:', error);
        }
    };

    // ฟังก์ชันส่งการแจ้งเตือน
    const createNotification = async (taskId, creatorId, applicantName, taskTitle) => {
        try {
            const { error } = await supabase
                .from('notifications')
                .insert({
                    user_id: creatorId,
                    type: 'task_application',
                    title: 'มีคนรับภารกิจของคุณ',
                    message: `${applicantName} ได้รับภารกิจ "${taskTitle}" ของคุณแล้ว`,
                    data: {
                        task_id: taskId,
                        applicant_name: applicantName
                    },
                    is_read: false,
                    created_at: new Date().toISOString()
                });

            if (error) {
                console.error('Error creating notification:', error);
            }
        } catch (error) {
            console.error('Error creating notification:', error);
        }
    };

    useEffect(() => {
        fetchTask();
        fetchCurrentUser();
    }, [id]);

    // ฟังก์ชันรับภารกิจ
    const handleAcceptTask = () => {
        setShowAcceptModal(true);
    };

    const confirmAcceptTask = async () => {
        if (!currentUserId) {
            alert('กรุณาเข้าสู่ระบบก่อนรับภารกิจ');
            return;
        }

        setAccepting(true);
        
        try {
            // ตรวจสอบว่าผู้ใช้รับภารกิจนี้แล้วหรือยัง
            const { data: existingApplication } = await supabase
                .from('task_applications')
                .select('id')
                .eq('task_id', id)
                .eq('user_id', currentUserId)
                .single();

            if (existingApplication) {
                alert('คุณได้รับภารกิจนี้ไปแล้ว');
                setShowAcceptModal(false);
                setAccepting(false);
                return;
            }

            // บันทึกการรับภารกิจ
            const { error } = await supabase
                .from('task_applications')
                .insert({
                    task_id: id,
                    user_id: currentUserId,
                    status: 'applied',
                    applied_at: new Date().toISOString()
                });

            if (error) {
                console.error('Error applying for task:', error);
                alert('เกิดข้อผิดพลาดในการรับภารกิจ');
            } else {
                // ส่งการแจ้งเตือนไปหาเจ้าของภารกิจ
                await createNotification(
                    id,
                    task.creator_id,
                    currentUserName,
                    task.title
                );

                alert('รับภารกิจเรียบร้อยแล้ว!');
                setShowAcceptModal(false);
                // อาจจะ redirect ไปหน้าภารกิจของฉัน
                // navigate('/my-tasks');
            }
        } catch (error) {
            console.error('Unexpected error:', error);
            alert('เกิดข้อผิดพลาดที่ไม่คาดคิด');
        } finally {
            setAccepting(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
            return new Date(dateString).toLocaleDateString('th-TH', {
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            });
        } catch {
            return dateString;
        }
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
            <>
                <Navbar />
                <div style={styles.page}>
                    <div style={styles.container}>
                        <p style={{ textAlign: 'center', color: '#64748b' }}>กำลังโหลด...</p>
                    </div>
                </div>
            </>
        );
    }

    if (!task) {
        return (
            <>
                <Navbar />
                <div style={styles.page}>
                    <div style={styles.container}>
                        <p style={{ textAlign: 'center', color: '#ef4444' }}>ไม่พบภารกิจที่ระบุ</p>
                    </div>
                </div>
            </>
        );
    }

    const images = toArray(task.image_urls);
    const urgency = (task.urgency || 'ไม่ด่วน').trim();
    const isOwnTask = currentUserId && task.creator_id === currentUserId;

    return (
        <>
            <Navbar onLogout={() => {
                localStorage.removeItem('supabase.auth.token');
                window.location.href = '/';
            }} />
            
            <div style={styles.page}>
                <div style={styles.container}>
                    {/* ปุ่มกลับ */}
                    <button 
                        style={styles.backButton}
                        onClick={() => navigate('/home')}
                    >
                        ← กลับ
                    </button>

                    <div style={styles.detailCard}>
                        {/* สถานะและความเร่งด่วน */}
                        <div style={styles.statusRow}>
                            <span style={styles.statusBadge}>เปิดรับสมัคร</span>
                            <span
                                style={{
                                    ...styles.urgencyBadge,
                                    background: urgency === 'ด่วน' ? '#FEE2E2' : urgency === 'ปานกลาง' ? '#FEF3C7' : '#DCFCE7',
                                    color: urgency === 'ด่วน' ? '#B91C1C' : urgency === 'ปานกลาง' ? '#92400E' : '#166534'
                                }}
                            >
                                {urgency}
                            </span>
                        </div>

                        {/* รูปภาพ */}
                        {images.length > 0 && (
                            <div style={styles.imageSection}>
                                <div style={styles.imageGrid}>
                                    {images.map((src, index) => (
                                        <img 
                                            key={index}
                                            src={src} 
                                            alt=""
                                            style={styles.detailImage}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* หัวข้อ */}
                        <h1 style={styles.title}>{task.title}</h1>

                        {/* รายละเอียด */}
                        <div style={styles.section}>
                            <h3 style={styles.sectionTitle}>รายละเอียดภารกิจ</h3>
                            <p style={styles.description}>{task.description}</p>
                        </div>

                        {/* ข้อมูลภารกิจ */}
                        <div style={styles.infoGrid}>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>ประเภท</span>
                                <span style={styles.infoValue}>#{task.category}</span>
                            </div>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>คณะ</span>
                                <span style={styles.infoValue}>#{task.faculty}</span>
                            </div>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>แต้มรางวัล</span>
                                <span style={styles.pointValue}>{task.reward_points} แต้ม</span>
                            </div>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>วันที่สิ้นสุด</span>
                                <span style={styles.infoValue}>{formatDate(task.deadline)}</span>
                            </div>
                        </div>

                        {/* ปุ่มดำเนินการ */}
                        <div style={styles.actionSection}>
                            {!isOwnTask ? (
                                <button 
                                    style={styles.acceptButton}
                                    onClick={handleAcceptTask}
                                    disabled={accepting}
                                >
                                    {accepting ? 'กำลังดำเนินการ...' : 'รับภารกิจนี้'}
                                </button>
                            ) : (
                                <p style={styles.ownTaskNote}>นี่คือภารกิจที่คุณสร้าง</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ป๊อปอัพยืนยันการรับภารกิจ */}
                {showAcceptModal && (
                    <div style={styles.modalOverlay}>
                        <div style={styles.modal}>
                            <div style={styles.modalHeader}>
                                <div style={styles.modalIcon}>
                                    ✓
                                </div>
                                <h2 style={styles.modalTitle}>ยืนยันการรับภารกิจ</h2>
                            </div>
                            
                            <p style={styles.modalMessage}>
                                คุณต้องการรับภารกิจ "<strong>{task.title}</strong>" ใช่หรือไม่?
                            </p>
                            
                            <div style={styles.modalButtons}>
                                <button 
                                    style={styles.cancelButton}
                                    onClick={() => setShowAcceptModal(false)}
                                    disabled={accepting}
                                >
                                    ยกเลิก
                                </button>
                                <button 
                                    style={styles.confirmButton}
                                    onClick={confirmAcceptTask}
                                    disabled={accepting}
                                >
                                    {accepting ? 'กำลังรับภารกิจ...' : 'ยืนยันรับภารกิจ'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

const styles = {
    page: {
        backgroundColor: '#eaf2fd',
        minHeight: '100vh',
        fontFamily: '"Inter", sans-serif',
        paddingBottom: '40px'
    },
    container: {
        maxWidth: '800px',
        margin: '0 auto',
        padding: '24px'
    },
    backButton: {
        background: '#f1f5f9',
        color: '#475569',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '8px 16px',
        fontSize: '14px',
        fontWeight: '600',
        cursor: 'pointer',
        marginBottom: '20px',
        transition: 'all 0.2s ease'
    },
    detailCard: {
        backgroundColor: '#ffffff',
        borderRadius: '18px',
        padding: '32px',
        boxShadow: '0 15px 35px rgba(0, 0, 0, 0.1)',
        border: '1px solid #eef2f7'
    },
    statusRow: {
        display: 'flex',
        gap: '12px',
        marginBottom: '24px'
    },
    statusBadge: {
        background: '#E7F1FF',
        color: '#1D4ED8',
        fontSize: '12px',
        fontWeight: '700',
        padding: '6px 12px',
        borderRadius: '999px'
    },
    urgencyBadge: {
        fontSize: '12px',
        fontWeight: '700',
        padding: '6px 12px',
        borderRadius: '999px'
    },
    imageSection: {
        marginBottom: '24px'
    },
    imageGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '12px'
    },
    detailImage: {
        width: '100%',
        height: '200px',
        objectFit: 'cover',
        borderRadius: '12px',
        border: '1px solid #e5e7eb'
    },
    title: {
        fontSize: '28px',
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: '24px',
        lineHeight: '1.3'
    },
    section: {
        marginBottom: '24px'
    },
    sectionTitle: {
        fontSize: '18px',
        fontWeight: '700',
        color: '#374151',
        marginBottom: '12px'
    },
    description: {
        fontSize: '16px',
        color: '#475569',
        lineHeight: '1.6',
        whiteSpace: 'pre-wrap'
    },
    infoGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '32px',
        padding: '20px',
        background: '#f8fafc',
        borderRadius: '12px',
        border: '1px solid #e5e7eb'
    },
    infoItem: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
    },
    infoLabel: {
        fontSize: '12px',
        fontWeight: '600',
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
    },
    infoValue: {
        fontSize: '14px',
        fontWeight: '600',
        color: '#374151'
    },
    pointValue: {
        fontSize: '18px',
        fontWeight: '800',
        color: '#059669'
    },
    actionSection: {
        textAlign: 'center',
        paddingTop: '24px',
        borderTop: '1px solid #e5e7eb'
    },
    acceptButton: {
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#ffffff',
        border: 'none',
        borderRadius: '12px',
        padding: '16px 32px',
        fontSize: '16px',
        fontWeight: '700',
        cursor: 'pointer',
        boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)',
        transition: 'all 0.3s ease',
        minWidth: '200px'
    },
    ownTaskNote: {
        color: '#6b7280',
        fontSize: '14px',
        fontStyle: 'italic'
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
        padding: '32px',
        maxWidth: '420px',
        width: '90%',
        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.2)',
        textAlign: 'center'
    },
    modalHeader: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        marginBottom: '20px'
    },
    modalIcon: {
        width: '60px',
        height: '60px',
        borderRadius: '50%',
        backgroundColor: '#10b981',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '24px',
        color: '#ffffff',
        marginBottom: '16px'
    },
    modalTitle: {
        fontSize: '22px',
        fontWeight: '700',
        color: '#0f172a',
        margin: 0
    },
    modalMessage: {
        fontSize: '16px',
        color: '#64748b',
        marginBottom: '28px',
        lineHeight: '1.5'
    },
    modalButtons: {
        display: 'flex',
        gap: '12px',
        justifyContent: 'center'
    },
    cancelButton: {
        background: '#f1f5f9',
        color: '#475569',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '12px 24px',
        fontWeight: '600',
        fontSize: '14px',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
    },
    confirmButton: {
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#ffffff',
        border: 'none',
        borderRadius: '10px',
        padding: '12px 28px',
        fontWeight: '700',
        fontSize: '14px',
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
        transition: 'all 0.2s ease'
    }
};