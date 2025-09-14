import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import TaskDetailsModal from '../components/TaskDetailsModal';
import './TaskAccept.css';

export default function TaskAccept() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [task, setTask] = useState(null);
    const [taskApplication, setTaskApplication] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [currentUserName, setCurrentUserName] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [accepting, setAccepting] = useState(false);
    const [modalContent, setModalContent] = useState({
        title: '',
        message: '',
        icon: '✓',
        showButtons: true,
        type: 'confirm'
    });

    const [ownerName, setOwnerName] = useState('');
    const [notification, setNotification] = useState({ message: '', type: '' });

    const fetchTaskDetails = async () => {
        try {
            console.log("Fetching task details for ID:", id);
            const { data, error } = await supabase
                .from('tasks')
                .select('*')
                .eq('id', id)
                .single();

            if (error) {
                navigate('/home');
                return null;
            }
            setTask(data);
            console.log("🗂️ fetchTaskDetails -> task:", data);

            // ตรวจสอบภารกิจว่าหมดอายุหรือยัง
            if (new Date(data.deadline) < new Date() && data.status === 'expired') {
                alert('ภารกิจนี้หมดอายุแล้ว');
                navigate('/home'); // พาผู้ใช้กลับไปที่หน้า home
                return;
            }
            console.log("🔍 Task creator_id:", data?.creator_id);
            return data;
        } catch (error) {
            console.error('Unexpected error fetching task details:', error);
            alert('Error in fetchTaskDetails: ' + error);
            navigate('/home');
            return null;
        }
    };


    const fetchTaskApplication = async (userId) => {
        try {
            const { count, error } = await supabase
                .from('task_applications')
                .select('id', { count: 'exact', head: true })
                .eq('task_id', id)
                .eq('user_id', userId);

            if (error) {
                return null;
            }

            const already = (count ?? 0) > 0;
            setTaskApplication(already ? { id: 'exists' } : null);
            return already ? { id: 'exists' } : null;
        } catch (error) {
            return null;
        }
    };

    const fetchCurrentUser = async () => {
        try {
            const { data: { user }, error } = await supabase.auth.getUser();
            if (error || !user) return null;

            const { data: userData } = await supabase
                .from('users')
                .select('id, username')
                .eq('auth_id', user.id)
                .single();

            if (userData) {
                setCurrentUserId(userData.id);
                setCurrentUserName(userData.username || 'ผู้ใช้');
                return userData.id;
            }
            return null;
        } catch (error) {
            alert('Error in fetchCurrentUser: ' + error);
            return null;
        }
    };

    const createNotification = async ({
        taskId,
        creatorUserId,
        applicantUserId,
        applicantName,
        taskTitle,
    }) => {
        try {
            const { error } = await supabase.rpc('create_task_application_notification', {
                _task_id: taskId,
                _creator_user_id: creatorUserId,
                _applicant_user_id: applicantUserId,
                _applicant_name: applicantName,
                _task_title: taskTitle,
            });

            if (error) {
                console.error("❌ createNotification function error:", error);
            } else {
                console.log("✅ createNotification function called successfully");
            }
        } catch (e) {
            console.error("💥 Unexpected error in createNotification:", e);
        }
    };

    const createInitialChatMessage = async (taskId, senderId, receiverId) => {
        try {
            const { data, error } = await supabase
                .from('messages')
                .insert({
                    task_id: taskId,
                    sender_id: senderId,
                    receiver_id: receiverId,
                    message: "ผู้รับภารกิจได้เข้าร่วมการสนทนา",
                    created_at: new Date().toISOString(),
                    is_read: false,
                })
                .select();
            if (error) {
                console.error("❌ Error creating initial chat message:", error);
            } else {
                console.log("✅ Initial chat message created successfully:", data);
            }
        } catch (e) {
            console.error("💥 Unexpected error in createInitialChatMessage:", e);
        }
    };

    const openChatOverlay = () => {
        if (!task?.id || !task?.creator_id) return;
        window.dispatchEvent(
            new CustomEvent('open-chat', {
                detail: {
                    partnerId: task.creator_id,
                    taskId: task.id,
                    partnerName: ownerName || `ผู้ใช้ ${task.creator_id}`,
                },
            })
        );
        window.dispatchEvent(new CustomEvent('refresh-chat-list'));
    };

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            const userId = await fetchCurrentUser();
            if (userId) {
                await fetchTaskDetails();
                await fetchTaskApplication(userId);
            }
            setLoading(false);
        };
        loadData();
    }, [id]);

    // Auto-clear notification after 3 seconds
    useEffect(() => {
        if (notification.message) {
            const timer = setTimeout(() => {
                setNotification({ message: '', type: '' });
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [notification.message]);

    const handleAcceptTask = () => {
        setModalContent({
            title: 'ยืนยันการรับภารกิจ',
            message: `คุณต้องการรับภารกิจ "<strong>${task.title}</strong>" ใช่หรือไม่?`,
            icon: '✓',
            showButtons: true,
            type: 'confirm'
        });
        setShowModal(true);
    };

   const confirmAcceptTask = async () => {
    if (!currentUserId || !task) {
        setNotification({ message: 'กรุณาเข้าสู่ระบบก่อนรับภารกิจ หรือไม่พบข้อมูลภารกิจ', type: 'error' });
        return;
    }

    setAccepting(true);
    console.log("➡️ confirmAcceptTask START", { currentUserId, task });

    try {
        // ตรวจสอบวันหมดอายุของภารกิจ
        if (new Date(task.deadline) < new Date() && task.status === 'expired') {
            setNotification({ message: 'ภารกิจนี้หมดอายุแล้ว', type: 'error' });
            setAccepting(false);
            navigate('/home');
            return;
        }

        // ตรวจสอบการสมัครภารกิจที่มีอยู่แล้ว
        const { data: existingApplication, error: existingErr } = await supabase
            .from('task_applications')
            .select('id, status')
            .eq('user_id', currentUserId)
            .eq('task_id', id)
            .maybeSingle(); // แก้จาก .single()

        console.log("🔎 existing application:", existingApplication);
        console.log("❌ existing application error:", existingErr);

        let resultError;

        if (existingApplication && existingApplication.status === 'applied') {
            // ถ้าผู้ใช้ได้สมัครภารกิจแล้ว
            setNotification({ message: 'คุณได้รับภารกิจนี้ไปแล้ว', type: 'info' });
            setAccepting(false);
            return;
        } else if (existingApplication && existingApplication.status === 'cancelled') {
            // ถ้าเป็นการยกเลิกสมัคร, เปลี่ยนสถานะเป็น applied
            console.log('🔄 Found a cancelled application. Updating status to "applied".');
            const { error } = await supabase
                .from('task_applications')
                .update({
                    status: 'applied',
                    applied_at: new Date().toISOString()
                })
                .eq('id', existingApplication.id)
                .select();
            resultError = error;

            if (!resultError) {
                setNotification({ message: 'คุณได้เริ่มรับภารกิจนี้อีกครั้ง', type: 'success' });
            }
        } else {
            // ถ้าไม่มีการสมัคร, ให้ทำการสมัครใหม่
            console.log('📝 No existing application. Inserting new one.');
            const { error } = await supabase
                .from('task_applications')
                .insert({
                    task_id: id,
                    user_id: currentUserId,
                    status: 'applied',
                    applied_at: new Date().toISOString()
                })
                .select();
            resultError = error;
            if (!resultError) {
                setNotification({ message: 'รับภารกิจสำเร็จแล้ว!', type: 'success' });
            }
        }

        if (resultError) {
            console.error('❌ Error during task application:', resultError);
            setNotification({ message: 'เกิดข้อผิดพลาดในการรับภารกิจ', type: 'error' });
        } else {
            // อัปเดตจำนวนผู้สมัคร (current_applicants) ในตาราง tasks
            const { data: currentTask, error: fetchError } = await supabase
                .from('tasks')
                .select('current_applicants')
                .eq('id', id)
                .single();

            if (fetchError) {
                console.error("Error fetching current_applicants:", fetchError);
            } else {
                const newCount = (currentTask?.current_applicants || 0) + 1;  // เพิ่มจำนวนผู้สมัคร
                const { error: updateTaskError } = await supabase
                    .from('tasks')
                    .update({ current_applicants: newCount })
                    .eq('id', id);
                if (updateTaskError) {
                    console.error("Error updating current_applicants:", updateTaskError);
                }
            }

            // ตรวจสอบค่าหลังการอัปเดต
            const { data: updatedTask, error: updateError } = await supabase
                .from('tasks')
                .select('current_applicants')
                .eq('id', id)
                .single();

            if (updateError) {
                console.error("Error fetching updated task:", updateError);
            } else {
                console.log("Updated current_applicants:", updatedTask?.current_applicants);
            }

            await createNotification({
                taskId: task.id,
                creatorUserId: task.creator_id,
                applicantUserId: currentUserId,
                applicantName: currentUserName,
                taskTitle: task.title
            });

            setTimeout(() => {
                navigate('/home');
            }, 2000);
        }

    } catch (error) {
        console.error('Unexpected error:', error);
        setNotification({ message: 'เกิดข้อผิดพลาดที่ไม่คาดคิด', type: 'error' });
    } finally {
        setAccepting(false);
    }
};


// ฟังก์ชันสำหรับยกเลิกการสมัคร (ลด `current_applicants`):
const cancelTaskApplication = async () => {
    if (!currentUserId || !task) {
        setNotification({ message: 'กรุณาเข้าสู่ระบบก่อนยกเลิกภารกิจ หรือไม่พบข้อมูลภารกิจ', type: 'error' });
        return;
    }

    setAccepting(true);
    console.log("➡️ cancelTaskApplication START", { currentUserId, task });

    try {
        // ตรวจสอบการสมัครภารกิจที่มีอยู่แล้ว
        const { data: existingApplication, error: existingErr } = await supabase
            .from('task_applications')
            .select('id, status')
            .eq('user_id', currentUserId)
            .eq('task_id', id)
            .maybeSingle(); // แก้จาก .single()

        console.log("🔎 existing application:", existingApplication);
        console.log("❌ existing application error:", existingErr);

        let resultError;

        if (existingApplication && existingApplication.status === 'applied') {
            console.log('🔄 Found an active application. Updating status to "cancelled".');
            const { error } = await supabase
                .from('task_applications')
                .update({
                    status: 'cancelled',
                    applied_at: new Date().toISOString()
                })
                .eq('id', existingApplication.id)
                .select();
            resultError = error;

            if (!resultError) {
                setNotification({ message: 'คุณได้ยกเลิกการรับภารกิจนี้แล้ว', type: 'success' });
            }
        } else if (existingApplication && existingApplication.status === 'cancelled') {
            setNotification({ message: 'คุณยังไม่ได้รับภารกิจนี้', type: 'info' });
            setAccepting(false);
            return;
        } else {
            setNotification({ message: 'ไม่พบการสมัครภารกิจนี้', type: 'error' });
            setAccepting(false);
            return;
        }

        if (resultError) {
            console.error('❌ Error during task application cancellation:', resultError);
            setNotification({ message: 'เกิดข้อผิดพลาดในการยกเลิกภารกิจ', type: 'error' });
        } else {
            // ลดจำนวนผู้สมัคร (current_applicants) ในตาราง tasks
            const { data: currentTask, error: fetchError } = await supabase
                .from('tasks')
                .select('current_applicants')
                .eq('id', id)
                .single();

            if (fetchError) {
                console.error("Error fetching current_applicants:", fetchError);
            } else {
                const newCount = Math.max(0, (currentTask?.current_applicants || 0) - 1);  // ลดจำนวนผู้สมัคร
                const { error: updateTaskError } = await supabase
                    .from('tasks')
                    .update({ current_applicants: newCount })
                    .eq('id', id);
                if (updateTaskError) {
                    console.error("Error updating current_applicants:", updateTaskError);
                }
            }

            // ตรวจสอบค่าหลังการอัปเดต
            const { data: updatedTask, error: updateError } = await supabase
                .from('tasks')
                .select('current_applicants')
                .eq('id', id)
                .single();

            if (updateError) {
                console.error("Error fetching updated task:", updateError);
            } else {
                console.log("Updated current_applicants:", updatedTask?.current_applicants);
            }

            setTimeout(() => {
                navigate('/home');
            }, 2000);
        }

    } catch (error) {
        console.error('Unexpected error:', error);
        setNotification({ message: 'เกิดข้อผิดพลาดที่ไม่คาดคิด', type: 'error' });
    } finally {
        setAccepting(false);
    }
};




    const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
            return new Date(dateString).toLocaleDateString('th-TH', { day: '2-digit', month: 'long', year: 'numeric' });
        } catch { return dateString; }
    };

    const toArray = (value) => {
        if (!value) return [];
        if (Array.isArray(value)) return value;
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [value];
        } catch { return [value]; }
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
            <Navbar onLogout={() => { localStorage.removeItem('supabase.auth.token'); window.location.href = '/'; }} />

            <div style={styles.page}>
                <div style={styles.container} className="taskaccept-container">
                    <button style={styles.backButton} className="taskaccept-back-button" onClick={() => navigate('/home')}>← กลับ</button>
                    <div style={styles.detailCard} className="taskaccept-detail-card">
                        <div style={styles.statusRow}>
                            <span style={styles.statusBadge}>เปิดรับสมัคร</span>
                            <span style={{ ...styles.urgencyBadge, background: urgency === 'ด่วน' ? '#FEE2E2' : urgency === 'ปานกลาง' ? '#FEF3C7' : '#DCFCE7', color: urgency === 'ด่วน' ? '#B91C1C' : urgency === 'ปานกลาง' ? '#92400E' : '#166534' }}>{urgency}</span>
                        </div>
                        {images.length > 0 && (
                            <div style={styles.imageSection}>
                                <div style={styles.imageGrid} className="taskaccept-image-grid">{images.map((src, index) => (<img key={index} src={src} alt="" style={styles.detailImage} className="taskaccept-detail-image" />))}</div>
                            </div>
                        )}
                        <h1 style={styles.title} className="taskaccept-title">{task.title}</h1>
                        <div style={styles.section}>
                            <h3 style={styles.sectionTitle} className="taskaccept-section-title">รายละเอียดภารกิจ</h3>
                            <p style={styles.description} className="taskaccept-description">{task.description}</p>
                        </div>
                        <div style={styles.infoGrid} className="taskaccept-info-grid">
                            <div style={styles.infoItem} className="taskaccept-info-item">
                                <span style={styles.infoLabel} className="taskaccept-info-label">ประเภท</span>
                                <span style={styles.infoValue} className="taskaccept-info-value">#{task.category}</span>
                            </div>
                            <div style={styles.infoItem} className="taskaccept-info-item">
                                <span style={styles.infoLabel} className="taskaccept-info-label">คณะ</span>
                                <span style={styles.infoValue} className="taskaccept-info-value">#{task.faculty}</span>
                            </div>
                            <div style={styles.infoItem} className="taskaccept-info-item">
                                <span style={styles.infoLabel} className="taskaccept-info-label">แต้มรางวัล</span>
                                <span style={styles.pointValue} className="taskaccept-point-value">{task.reward_points} แต้ม</span>
                            </div>
                            <div style={styles.infoItem} className="taskaccept-info-item">
                                <span style={styles.infoLabel} className="taskaccept-info-label">วันที่สิ้นสุด</span>
                                <span style={styles.infoValue} className="taskaccept-info-value">{formatDate(task.deadline)}</span>
                            </div>
                        </div>
                        <div style={styles.actionSection}>
                            {!isOwnTask ? (
                                <button style={styles.acceptButton} className="taskaccept-accept-button" onClick={handleAcceptTask} disabled={accepting}>{accepting ? 'กำลังดำเนินการ...' : 'รับภารกิจนี้'}</button>
                            ) : (
                                <p style={styles.ownTaskNote}>นี่คือภารกิจที่คุณสร้าง</p>
                            )}
                        </div>

                        {/* Notification Display */}
                        {notification.message && (
                            <div style={{
                                ...styles.notification,
                                backgroundColor: notification.type === 'error' ? '#FEE2E2' : 
                                               notification.type === 'success' ? '#DCFCE7' : '#FEF3C7',
                                color: notification.type === 'error' ? '#B91C1C' : 
                                       notification.type === 'success' ? '#166534' : '#92400E',
                                border: notification.type === 'error' ? '1px solid #FECACA' : 
                                        notification.type === 'success' ? '1px solid #BBF7D0' : '1px solid #FDE68A'
                            }}>
                                {notification.message}
                            </div>
                        )}
                    </div>
                </div>

                {/* Pop-up เดียวที่ปรับเปลี่ยนเนื้อหาได้ */}
                {showModal && (
                    <div style={styles.modalOverlay}>
                        <div style={styles.modal} className="taskaccept-modal">
                            <div style={styles.modalContent}>
                                <div style={{ ...styles.modalIcon, backgroundColor: modalContent.type === 'error' ? '#ef4444' : modalContent.type === 'info' ? '#3b82f6' : '#10b981' }} className="taskaccept-modal-icon">
                                    {modalContent.icon}
                                </div>
                                <h2 style={styles.modalTitle} className="taskaccept-modal-title">{modalContent.title}</h2>
                                <p style={styles.modalMessage} className="taskaccept-modal-message" dangerouslySetInnerHTML={{ __html: modalContent.message }} />
                            </div>
                            {modalContent.showButtons && (
                                <div style={styles.modalButtons} className="taskaccept-modal-buttons">
                                    <button style={styles.cancelButton} className="taskaccept-cancel-button" onClick={() => setShowModal(false)} disabled={accepting}>ยกเลิก</button>
                                    <button style={styles.confirmButton} className="taskaccept-confirm-button" onClick={confirmAcceptTask} disabled={accepting}>{accepting ? 'กำลังรับภารกิจ...' : 'ยืนยันรับภารกิจ'}</button>
                                </div>
                            )}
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
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        minHeight: '250px',
        height: '250px',
    },
    // ⭐ ส่วนที่แก้ไขใหม่เพื่อให้เนื้อหามีการจัดวางที่สมดุล
    modalContent: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        flexGrow: 1, // ⭐ ทำให้ส่วนเนื้อหาขยายเต็มพื้นที่
        justifyContent: 'center', // ⭐ จัดเนื้อหาให้อยู่กึ่งกลางในแนวตั้ง
        paddingBottom: '20px', // ⭐ เพิ่มระยะห่างระหว่างข้อความกับปุ่ม
        width: '100%',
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
        margin: '0 0 8px 0',
    },
    modalMessage: {
        fontSize: '16px',
        color: '#64748b',
        lineHeight: '1.5',
        margin: '0',
        '& strong': {
            fontWeight: '700',
            color: '#1f2937'
        }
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
    },
    notification: {
        marginTop: '16px',
        padding: '12px 16px',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: '600',
        textAlign: 'center',
        animation: 'fadeIn 0.3s ease-in-out'
    }
};