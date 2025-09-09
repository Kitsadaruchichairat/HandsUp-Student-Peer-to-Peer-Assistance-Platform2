import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import { useNavigate, useLocation } from 'react-router-dom';
import TaskDetailsModal from "../components/TaskDetailsModal";

export default function MyTasks() {
    const navigate = useNavigate();
    const location = useLocation(); // เพิ่มบรรทัดนี้
    const [currentUserId, setCurrentUserId] = useState(null);
    const [acceptedTasks, setAcceptedTasks] = useState([]);
    const [createdTasks, setCreatedTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('accepted'); // 'accepted' หรือ 'created'
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [selectedTaskTitle, setSelectedTaskTitle] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false); // New state for delete modal
    const [selectedPostId, setSelectedPostId] = useState(null); // New state for selected post id
    const [selectedPostTitle, setSelectedPostTitle] = useState(''); // New state for selected post title
    const [taskDetails, setTaskDetails] = useState(null);
    // ✅ เพิ่มบรรทัดนี้ลงไปพร้อมกับบรรทัดอื่นๆ ที่ประกาศ state
    const [currentUserName, setCurrentUserName] = useState('');
    // ✅ เพิ่ม state สำหรับการแจ้งเตือนและ modal เมื่อภารกิจหมดอายุ
    const [showExpirationModal, setShowExpirationModal] = useState(false);
    const [expiredTaskId, setExpiredTaskId] = useState(null);
    const [expiredTaskTitle, setExpiredTaskTitle] = useState('');


    // ✅ เพิ่มฟังก์ชันสำหรับสร้างการแจ้งเตือนภารกิจหมดอายุ
    const createExpirationNotification = async (taskId, taskTitle, creatorId) => {
    try {
        const { data, error } = await supabase
            .from('notifications')
            .insert([{
                user_id: creatorId,
                message: `ภารกิจ "${taskTitle}" หมดอายุแล้ว`,
                task_id: taskId,
                is_read: false,
                type: 'expiration'
            }]);
        if (error) {
            console.error('Error creating expiration notification:', error);
        } else {
            console.log('Expiration notification created successfully.');
        }
    } catch (error) {
        console.error('Unexpected error in createExpirationNotification:', error);
    }
};


// ✅ แก้ไขฟังก์ชัน handleRenewTask
const handleRenewTask = (taskId) => {
    // นำทางไปยังหน้าแก้ไขภารกิจ พร้อมส่ง taskId ไปด้วย
    navigate(`/editpost/${taskId}`, { state: { fromMyTasks: true } });
};

// ✅ แก้ไขฟังก์ชัน handleDeleteTask
const handleDeleteTask = (taskId, taskTitle) => {
    // ตั้งค่า state เพื่อแสดง modal ยืนยันการลบ
    setSelectedPostId(taskId);
    setSelectedPostTitle(taskTitle);
    setShowDeleteModal(true);
};


    // ดึงข้อมูลผู้ใช้ปัจจุบัน
    // แก้ไขฟังก์ชันนี้ใน MyTasks.js
    const fetchCurrentUser = async () => {
        try {
            const { data: { user }, error } = await supabase.auth.getUser();
            if (error || !user) {
                navigate('/login');
                return null;
            }

            const { data: userData } = await supabase
                .from('users')
                .select('id, username')
                .eq('auth_id', user.id)
                .single();

            if (userData) {
                setCurrentUserId(userData.id);
                // ✅ เพิ่มบรรทัดนี้: อัปเดต state ของชื่อผู้ใช้
                setCurrentUserName(userData.username);
                return userData.id;
            }
            return null;
        } catch (error) {
            console.error('Error fetching current user:', error);
            return null;
        }
    };
    // ✅ เพิ่มฟังก์ชันนี้ลงใน MyTasks.js
    // ใช้สำหรับเรียกใช้ RPC เพื่อสร้างการแจ้งเตือนการยกเลิกภารกิจ
    const createCancellationNotification = async ({
        taskId,
        creatorUserId,
        cancellerUserId,
        cancellerName,
        taskTitle,
    }) => {
        try {
            console.log("🔔 Calling RPC create_task_cancellation_notification with payload:", {
                taskId, creatorUserId, cancellerUserId, cancellerName, taskTitle
            });
            const { data, error } = await supabase.rpc('create_task_cancellation_notification', {
                _task_id: taskId,
                _creator_user_id: creatorUserId,
                _canceller_user_id: cancellerUserId,
                _canceller_name: cancellerName,
                _task_title: taskTitle,
            });

            if (error) {
                console.error("❌ createCancellationNotification RPC error:", error);
                throw error;
            } else {
                console.log("✅ createCancellationNotification completed successfully");
            }
        } catch (e) {
            console.error('💥 Unexpected error in createCancellationNotification:', e);
        }
    };
    // ดึงภารกิจที่รับมาแล้ว
    // ดึงภารกิจที่รับมาแล้ว
    const fetchAcceptedTasks = async () => {
        if (!currentUserId) return;

        try {
            const { data, error } = await supabase
                .from('task_applications')
                .select(`
                id,
                status,
                applied_at,
                tasks (
                    id,
                    title,
                    description,
                    category,
                    faculty,
                    reward_points,
                    deadline,
                    urgency,
                    image_urls,
                    status
                )
            `)
                .eq('user_id', currentUserId)
                .neq('status', 'cancelled') // 🆕 เพิ่มเงื่อนไขนี้
                .order('applied_at', { ascending: false });

            if (error) {
                console.error('Error fetching accepted tasks:', error);
                return;
            }

            setAcceptedTasks(data || []);
        } catch (error) {
            console.error('Unexpected error:', error);
        }
    };

    // ดึงภารกิจที่สร้างไว้
    const fetchCreatedTasks = async () => {
        if (!currentUserId) return;

        try {
            const { data, error } = await supabase
                .from('tasks')
                .select(`*, task_applications(status)`)
                .eq('creator_id', currentUserId)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching created tasks:', error);
                return;
            }

            const now = new Date();
            const tasksToUpdate = [];
            const notificationsToSend = [];
            const expiredTasks = [];

            // ตรวจสอบและอัปเดตสถานะของภารกิจที่หมดอายุ
            for (const task of data) {
                if (task.deadline && new Date(task.deadline) < now && task.expired_status !== 'expired') {
                    tasksToUpdate.push(task.id);  // จัดการกับภารกิจที่หมดอายุ
                    notificationsToSend.push({
                        id: task.id,
                        title: task.title,
                        creatorId: task.creator_id
                    });
                    expiredTasks.push(task);
                }
            }

            // อัปเดตสถานะของภารกิจที่หมดอายุ
            if (tasksToUpdate.length > 0) {
                const { error: updateError } = await supabase
                    .from('tasks')
                    .update({ expired_status: 'expired' })
                    .in('id', tasksToUpdate);

                if (updateError) {
                    console.error('Error updating task status to expired:', updateError);
                } else {
                    // ส่งการแจ้งเตือนให้เจ้าของภารกิจ
                    notificationsToSend.forEach(n => {
                        createExpirationNotification(n.id, n.title, n.creatorId);
                    });
                    if (expiredTasks.length > 0) {
                        const firstExpiredTask = expiredTasks[0];
                        showExpirationNotificationModal(firstExpiredTask.id, firstExpiredTask.title);
                    }
                }
            }

            // กรองภารกิจที่หมดอายุออกจากรายการที่จะแสดง
            const mappedData = data.map(task => ({
                ...task,
                current_applicants: task.task_applications.filter(app => app.status === 'pending').length,
            }));

            setCreatedTasks(mappedData || []);
        } catch (error) {
            console.error('Unexpected error:', error);
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchCurrentUser();
    }, []);

    useEffect(() => {
        if (currentUserId) {
            fetchAcceptedTasks();
            fetchCreatedTasks();
            setLoading(false);
            // เพิ่มเงื่อนไขนี้เพื่อเปลี่ยน Tab เมื่อกลับมาจากหน้าแก้ไข
            if (location.state?.fromEdit) {
                setActiveTab('created');
            }
        }
    }, [currentUserId, location.state]);

    // ยกเลิกการรับภารกิจ
    const handleCancelApplication = (taskId, taskTitle) => {
        setSelectedTaskId(taskId);
        setSelectedTaskTitle(taskTitle);
        setShowCancelModal(true);
    };


    const confirmCancelApplication = async () => {
        try {
            // ✅ ขั้นตอนที่ 1: ดึงข้อมูลภารกิจที่ต้องการยกเลิก
            const { data: taskToCancel, error: fetchError } = await supabase
                .from('task_applications')
                .select(`
                    tasks (
                        id,
                        title,
                        creator_id
                    )
                `)
                .eq('task_id', selectedTaskId)
                .eq('user_id', currentUserId)
                .single();

            if (fetchError || !taskToCancel) {
                console.error('Error fetching task details for cancellation:', fetchError);
                alert('ไม่พบภารกิจที่ต้องการยกเลิก');
                return;
            }

            // ✅ ขั้นตอนที่ 2: อัปเดตสถานะการสมัครเป็น 'cancelled'
            const { error: updateAppError } = await supabase
                .from('task_applications')
                .update({ status: 'cancelled' })
                .eq('task_id', selectedTaskId)
                .eq('user_id', currentUserId);

            // ✅ ขั้นตอนที่ 3: อัปเดตสถานะภารกิจหลักในตาราง tasks ให้กลับเป็น 'open'
            const { error: updateTaskError } = await supabase
                .from('tasks')
                .update({ status: 'open' })
                .eq('id', selectedTaskId);

            if (updateAppError || updateTaskError) {
                console.error("Error canceling task:", updateAppError || updateTaskError);
                alert('เกิดข้อผิดพลาดในการยกเลิกภารกิจ');
                return;
            }

            // ✅ ขั้นตอนที่ 4: เรียกใช้ฟังก์ชันแจ้งเตือน
            await createCancellationNotification({
                taskId: taskToCancel.tasks.id,
                creatorUserId: taskToCancel.tasks.creator_id,
                cancellerUserId: currentUserId,
                cancellerName: currentUserName, // ⚠️ ตรวจสอบว่าคุณมี state currentUserName
                taskTitle: taskToCancel.tasks.title,
            });

            alert('ยกเลิกการรับภารกิจเรียบร้อยแล้ว');
            // เรียกฟังก์ชันดึงข้อมูลล่าสุดจาก Supabase
            await fetchAcceptedTasks();
            setShowCancelModal(false);

        } catch (error) {
            console.error('Unexpected error:', error);
            alert('เกิดข้อผิดพลาดที่ไม่คาดคิด');
        }
    };
    // ✅ ฟังก์ชันสำหรับแสดง Modal แจ้งเตือนเมื่อภารกิจหมดอายุ
    const showExpirationNotificationModal = (taskId, taskTitle) => {
        setExpiredTaskId(taskId);
        setExpiredTaskTitle(taskTitle);
        setShowExpirationModal(true);
    };

    // ✅ ฟังก์ชันเมื่อกดปุ่มแก้ไขใน Modal
    const handleEditExpiredTask = async () => {
        if (expiredTaskId) {
            const oneWeekFromNow = new Date();
            oneWeekFromNow.setDate(oneWeekFromNow.getDate() + 7);

            const { data, error } = await supabase
                .from('tasks')
                .update({ deadline: oneWeekFromNow.toISOString(), status: 'open' })
                .eq('id', expiredTaskId);

            if (error) {
                console.error('Error renewing task:', error);
            } else {
                console.log('Task renewed successfully:', data);
                fetchCreatedTasks(currentUserId);
            }

            setShowExpirationModal(false);
        }
    };

    const handleDeleteExpiredTask = () => {
        if (expiredTaskId) {
            handleDeletePost(expiredTaskId, expiredTaskTitle);
            setShowExpirationModal(false);
        }
    };


    // ฟังก์ชันสำหรับลบโพสต์ (นำมาจาก Home.js)
    const handleDeletePost = (postId, postTitle) => {
        setSelectedPostId(postId);
        setSelectedPostTitle(postTitle);
        setShowDeleteModal(true);
    };

    const confirmDeletePost = async () => {
        try {
            setLoading(true);

            // ตรวจสอบสิทธิ์ (คล้ายกับ Home.js)
            const { data: taskData, error: taskError } = await supabase
                .from('tasks')
                .select('creator_id')
                .eq('id', selectedPostId)
                .single();

            if (taskError || !taskData) {
                alert('ไม่พบโพสต์ที่ต้องการลบ');
                setLoading(false);
                return;
            }

            if (taskData.creator_id !== currentUserId) {
                alert('คุณไม่มีสิทธิ์ลบโพสต์นี้');
                setLoading(false);
                return;
            }

            const { error: deleteError } = await supabase
                .from('tasks')
                .delete()
                .eq('id', selectedPostId);

            if (deleteError) {
                console.error('Error deleting post from Supabase:', deleteError);
                alert('เกิดข้อผิดพลาดในการลบโพสต์');
            } else {
                // อัปเดต state เพื่อให้โพสต์หายไปทันที
                setCreatedTasks(prevTasks => prevTasks.filter(task => task.id !== selectedPostId));
                alert('โพสต์ถูกลบสำเร็จ');
            }
        } catch (err) {
            console.error('Unexpected error during delete:', err);
            alert('เกิดข้อผิดพลาดที่ไม่คาดคิด');
        } finally {
            setLoading(false);
            setShowDeleteModal(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
            return new Date(dateString).toLocaleDateString('th-TH', {
                day: '2-digit',
                month: 'short',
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

    const getStatusBadge = (status) => {
        switch (status) {
            case 'applied':
                return { text: 'รอการอนุมัติ', bg: '#FEF3C7', color: '#92400E' };
            case 'approved':
                return { text: 'อนุมัติแล้ว', bg: '#DCFCE7', color: '#166534' };
            case 'rejected':
                return { text: 'ถูกปฏิเสธ', bg: '#FEE2E2', color: '#B91C1C' };
            case 'completed':
                return { text: 'เสร็จสิ้น', bg: '#E0E7FF', color: '#1D4ED8' };
            default:
                return { text: status, bg: '#F3F4F6', color: '#6B7280' };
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

    return (
        <>
            <Navbar onLogout={() => {
                localStorage.removeItem('supabase.auth.token');
                window.location.href = '/';
            }} />

            <div style={styles.page}>
                <div style={styles.container}>
                    <h1 style={styles.title}>ภารกิจของฉัน</h1>

                    {/* แท็บเลือก */}
                    <div style={styles.tabContainer}>
                        <button
                            style={{
                                ...styles.tab,
                                backgroundColor: activeTab === 'accepted' ? '#3b82f6' : 'transparent',
                                color: activeTab === 'accepted' ? '#fff' : '#64748b'
                            }}
                            onClick={() => setActiveTab('accepted')}
                        >
                            ภารกิจที่รับ ({acceptedTasks.length})
                        </button>
                        <button
                            style={{
                                ...styles.tab,
                                backgroundColor: activeTab === 'created' ? '#3b82f6' : 'transparent',
                                color: activeTab === 'created' ? '#fff' : '#64748b'
                            }}
                            onClick={() => setActiveTab('created')}
                        >
                            ภารกิจที่สร้าง ({createdTasks.length})
                        </button>
                    </div>




                    {/* เนื้อหาตามแท็บ */}
                    {activeTab === 'accepted' ? (
                        <div style={styles.content}>
                            {acceptedTasks.length === 0 ? (
                                <div style={styles.emptyState}>
                                    <span style={{ fontSize: '48px', marginBottom: '16px' }}>📋</span>
                                    <p style={styles.emptyText}>คุณยังไม่ได้รับภารกิจใดๆ</p>
                                    <button
                                        style={styles.emptyButton}
                                        onClick={() => navigate('/home')}
                                    >
                                        เลือกภารกิจ
                                    </button>
                                </div>
                            ) : (
                                <div style={styles.grid}>
                                    {acceptedTasks.map(application => {
                                        const task = application.tasks;
                                        if (!task) return null;

                                        const images = toArray(task.image_urls);
                                        const urgency = (task.urgency || 'ไม่ด่วน').trim();
                                        const statusInfo = getStatusBadge(application.status);

                                        return (
                                            <div key={application.id} style={styles.card}>
                                                {/* สถานะการสมัคร */}
                                                <div style={styles.statusRow}>
                                                    <span style={{
                                                        ...styles.badge,
                                                        background: statusInfo.bg,
                                                        color: statusInfo.color
                                                    }}>
                                                        {statusInfo.text}
                                                    </span>
                                                    <span style={{
                                                        ...styles.badge,
                                                        background: urgency === 'ด่วน' ? '#FEE2E2' : urgency === 'ปานกลาง' ? '#FEF3C7' : '#DCFCE7',
                                                        color: urgency === 'ด่วน' ? '#B91C1C' : urgency === 'ปานกลาง' ? '#92400E' : '#166534'
                                                    }}>
                                                        {urgency}
                                                    </span>
                                                </div>

                                                {/* รูปภาพ */}
                                                <div style={styles.imageWrap}>
                                                    {images.length === 0 ? (
                                                        <div style={styles.imagePlaceholder}>🖼️</div>
                                                    ) : (
                                                        <img src={images[0]} alt="" style={styles.image} />
                                                    )}
                                                </div>

                                                <h3 style={styles.cardTitle}>{task.title}</h3>
                                                <p style={styles.cardDesc}>
                                                    {task.description?.length > 100 ? task.description.slice(0, 100) + '…' : task.description}
                                                </p>

                                                <div style={styles.tagsRow}>
                                                    {task.category && <span style={styles.tag}>#{task.category}</span>}
                                                    {task.faculty && <span style={styles.tag}>#{task.faculty}</span>}
                                                </div>

                                                <div style={styles.metaRow}>
                                                    <div style={styles.metaItem}>
                                                        <span style={styles.metaDot} /> สิ้นสุด <strong>{formatDate(task.deadline)}</strong>
                                                    </div>
                                                    <div style={styles.metaItem}>
                                                        <span style={styles.metaDot} /> แต้ม <strong>{task.reward_points}</strong>
                                                    </div>
                                                </div>

                                                <div style={styles.appliedDate}>
                                                    รับเมื่อ: {formatDate(application.applied_at)}
                                                </div>

                                                <div style={styles.btnRow}>
                                                    <button
                                                        style={styles.secondaryBtn}
                                                        onClick={() => setTaskDetails(task)} // ✅ เปิด modal
                                                    >
                                                        ดูรายละเอียด
                                                    </button>
                                                    {application.status === 'applied' && (
                                                        <button
                                                            style={styles.cancelBtn}
                                                            onClick={() => handleCancelApplication(task.id, task.title)}
                                                        >
                                                            ยกเลิก
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                    ) : (
                        <div style={styles.content}>
                            {createdTasks.length === 0 ? (
                                <div style={styles.emptyState}>
                                    <span style={{ fontSize: '48px', marginBottom: '16px' }}>✏️</span>
                                    <p style={styles.emptyText}>คุณยังไม่ได้สร้างภารกิจใดๆ</p>
                                    <button
                                        style={styles.emptyButton}
                                        onClick={() => navigate('/post-task')}
                                    >
                                        สร้างภารกิจ
                                    </button>
                                </div>
                            ) : (
                                <div style={styles.grid}>
                                    {createdTasks.map(task => {
                                        const images = toArray(task.image_urls);
                                        const urgency = (task.urgency || 'ไม่ด่วน').trim();

                                        // แสดงปุ่มต่ออายุหรือลบถ้าภารกิจหมดอายุ
                                        const isExpired = task.expired_status === 'expired';

                                        return (
                                            <div key={task.id} style={styles.card}>
                                                {/* Icon สำหรับลบโพสต์ (ใหม่) */}
                                                {isExpired && (
                                                    <div>
                                                        <p>ภารกิจ "{task.title}" หมดอายุแล้ว</p>
                                                        <button onClick={() => handleRenewTask(task.id)}>ต่ออายุภารกิจ</button>
                                                        <button onClick={() => handleDeleteTask(task.id)}>ลบภารกิจ</button>
                                                    </div>
                                                )}

                                                <div style={styles.statusRow}>
                                                    <span style={{ ...styles.badge, background: '#E7F1FF', color: '#1D4ED8' }}>
                                                        ภารกิจของคุณ
                                                    </span>
                                                    <span
                                                        style={{
                                                            ...styles.badge,
                                                            background: urgency === 'ด่วน' ? '#FEE2E2' : urgency === 'ปานกลาง' ? '#FEF3C7' : '#DCFCE7',
                                                            color: urgency === 'ด่วน' ? '#B91C1C' : urgency === 'ปานกลาง' ? '#92400E' : '#166534',
                                                        }}
                                                    >
                                                        {urgency}
                                                    </span>
                                                </div>

                                                {/* รูปภาพ */}
                                                <div style={styles.imageWrap}>
                                                    {images.length === 0 ? (
                                                        <div style={styles.imagePlaceholder}>🖼️</div>
                                                    ) : (
                                                        <img src={images[0]} alt="" style={styles.image} />
                                                    )}
                                                </div>

                                                <h3 style={styles.cardTitle}>{task.title}</h3>
                                                <p style={styles.cardDesc}>
                                                    {task.description?.length > 100 ? task.description.slice(0, 100) + '…' : task.description}
                                                </p>

                                                <div style={styles.tagsRow}>
                                                    {task.category && <span style={styles.tag}>#{task.category}</span>}
                                                    {task.faculty && <span style={styles.tag}>#{task.faculty}</span>}
                                                </div>

                                                <div style={styles.metaRow}>
                                                    <div style={styles.metaItem}>
                                                        <span style={styles.metaDot} /> สิ้นสุด <strong>{formatDate(task.deadline)}</strong>
                                                    </div>
                                                    <div style={styles.metaItem}>
                                                        <span style={styles.metaDot} /> แต้ม <strong>{task.reward_points}</strong>
                                                    </div>
                                                </div>

                                                <div style={styles.btnRow}>
                                                    <button
                                                        style={styles.secondaryBtn}
                                                        onClick={() => setTaskDetails(task)} // ✅ เปิด modal
                                                    >
                                                        ดูรายละเอียด
                                                    </button>

                                                    <button
                                                        style={styles.editBtn}
                                                        onClick={() => navigate(`/editpost/${task.id}`)}
                                                    >
                                                        แก้ไข
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                        </div>
                    )}
                </div>
                {taskDetails && (
                    <TaskDetailsModal
                        task={taskDetails}
                        onClose={() => setTaskDetails(null)}
                    />
                )}
                {/* ป๊อปอัพยกเลิกการรับภารกิจ */}
                {showCancelModal && (
                    <div style={styles.modalOverlay}>
                        <div style={styles.modal}>
                            <div style={styles.modalHeader}>
                                <div style={{ ...styles.modalIcon, backgroundColor: '#ef4444' }}>
                                    ⚠️
                                </div>
                                <h2 style={styles.modalTitle}>ยกเลิกการรับภารกิจ</h2>
                            </div>

                            <p style={styles.modalMessage}>
                                คุณต้องการยกเลิกการรับภารกิจ "<strong>{selectedTaskTitle}</strong>" ใช่หรือไม่?
                            </p>

                            <div style={styles.modalButtons}>
                                <button
                                    style={styles.modalCancelButton}
                                    onClick={() => setShowCancelModal(false)}
                                >
                                    ไม่ยกเลิก
                                </button>
                                <button
                                    style={styles.modalConfirmButton}
                                    onClick={confirmCancelApplication}
                                >
                                    ยืนยันยกเลิก
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ป๊อปอัพยืนยันการลบโพสต์ (ใหม่) */}
                {showDeleteModal && (
                    <div style={styles.modalOverlay}>
                        <div style={styles.modal}>
                            <div style={styles.modalHeader}>
                                <div style={{ ...styles.modalIcon, backgroundColor: '#ef4444' }}>
                                    🗑️
                                </div>
                                <h2 style={styles.modalTitle}>ยืนยันการลบโพสต์</h2>
                            </div>

                            <p style={styles.modalMessage}>
                                คุณต้องการลบโพสต์ "<strong>{selectedPostTitle}</strong>" ใช่หรือไม่? การลบจะทำให้ภารกิจนี้หายไปอย่างถาวร
                            </p>

                            <div style={styles.modalButtons}>
                                <button
                                    style={styles.modalCancelButton}
                                    onClick={() => setShowDeleteModal(false)}
                                >
                                    ไม่ลบ
                                </button>
                                <button
                                    style={{ ...styles.modalConfirmButton, backgroundColor: '#b91c1c' }}
                                    onClick={confirmDeletePost}
                                >
                                    ยืนยันการลบ
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {/* ✅ Expiration Notification Modal */}
                {showExpirationModal && (
                    <div style={styles.modalOverlay}>
                        <div style={styles.modalContent}>
                            <div style={styles.modalHeader}>
                                <div style={{ ...styles.modalIcon, backgroundColor: '#f59e0b' }}>
                                    <i className="fa-solid fa-exclamation"></i>
                                </div>
                                <h4 style={styles.modalTitle}>ภารกิจหมดอายุแล้ว</h4>
                            </div>
                            <p style={styles.modalMessage}>
                                ภารกิจ "{expiredTaskTitle}" ได้หมดอายุลงแล้ว <br /> คุณสามารถแก้ไขเพื่อต่ออายุหรือลบภารกิจนี้ได้
                            </p>
                            <div style={styles.modalButtons}>
                                {/* ✅ ปุ่มที่จะเรียกใช้ฟังก์ชัน handleEditExpiredTask */}
                                <button
                                    style={styles.modalConfirmButton}
                                    onClick={handleEditExpiredTask}
                                >
                                    แก้ไข (ต่ออายุ)
                                </button>
                                {/* ✅ ปุ่มที่จะเรียกใช้ฟังก์ชัน handleDeleteExpiredTask */}
                                <button
                                    style={styles.modalCancelButton}
                                    onClick={handleDeleteExpiredTask}
                                >
                                    ลบ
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
    modalConfirmButton: {
        backgroundColor: '#f59e0b',
        color: '#ffffff',
        border: 'none',
        padding: '12px 24px',
        borderRadius: '10px',
        fontWeight: '600',
        fontSize: '14px',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        fontFamily: 'inherit'
    },
    modalCancelButton: {
        background: '#f1f5f9',
        color: '#475569',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '12px 24px',
        fontWeight: '600',
        fontSize: '14px',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        fontFamily: 'inherit'
    },
    page: {
        backgroundColor: '#eaf2fd',
        minHeight: '100vh',
        fontFamily: '"Inter", sans-serif',
        paddingBottom: '40px'
    },
    container: {
        maxWidth: '1180px',
        margin: '0 auto',
        padding: '24px'
    },
    title: {
        fontSize: '28px',
        marginBottom: '24px',
        color: '#0076bf',
        fontWeight: '700'
    },
    tabContainer: {
        display: 'flex',
        gap: '8px',
        marginBottom: '24px',
        background: '#f1f5f9',
        padding: '4px',
        borderRadius: '12px',
        width: 'fit-content'
    },
    tab: {
        padding: '12px 24px',
        border: 'none',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
    },
    content: {
        marginTop: '20px'
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
        gap: '18px'
    },
    card: {
        background: '#fff',
        borderRadius: '16px',
        padding: '16px',
        boxShadow: '0 8px 24px rgba(2,6,23,0.06)',
        border: '1px solid #eef2f7',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        position: 'relative' // เพิ่ม position: 'relative' เพื่อให้อ้างอิงตำแหน่งไอคอนได้
    },
    deleteIconContainer: { // New style for delete icon container
        position: 'absolute',
        top: '12px',
        right: '12px',
        zIndex: 10
    },
    deleteIconButton: { // New style for the button
        backgroundColor: 'transparent',
        border: 'none',
        fontSize: '20px',
        cursor: 'pointer',
        color: '#b91c1c',
        padding: '8px',
        borderRadius: '50%',
        transition: 'background-color 0.2s ease',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    statusRow: {
        display: 'flex',
        gap: '8px'
    },
    badge: {
        fontSize: '12px',
        fontWeight: '700',
        padding: '4px 10px',
        borderRadius: '999px'
    },
    imageWrap: {
        marginTop: '6px'
    },
    image: {
        width: '100%',
        height: '140px',
        objectFit: 'cover',
        borderRadius: '12px',
        display: 'block'
    },
    imagePlaceholder: {
        width: '100%',
        height: '140px',
        borderRadius: '12px',
        background: '#f1f5f9',
        color: '#94a3b8',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '28px'
    },
    cardTitle: {
        margin: '6px 0 0',
        fontSize: '16px',
        fontWeight: '800',
        color: '#0f172a'
    },
    cardDesc: {
        margin: 0,
        fontSize: '13.5px',
        color: '#475569',
        lineHeight: '1.55'
    },
    tagsRow: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        marginTop: '4px'
    },
    tag: {
        background: '#f3f4f6',
        border: '1px solid #e5e7eb',
        padding: '4px 10px',
        borderRadius: '999px',
        fontSize: '12px',
        color: '#334155'
    },
    metaRow: {
        marginTop: '6px',
        display: 'flex',
        justifyContent: 'space-between',
        color: '#475569',
        fontSize: '12.5px'
    },
    metaItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    },
    metaDot: {
        width: '6px',
        height: '6px',
        background: '#cbd5e1',
        borderRadius: '999px'
    },
    appliedDate: {
        fontSize: '12px',
        color: '#6b7280',
        fontStyle: 'italic',
        marginTop: '4px'
    },
    btnRow: {
        display: 'flex',
        gap: '10px',
        marginTop: '8px'
    },
    secondaryBtn: {
        flex: 1,
        background: '#f1f5f9',
        color: '#0f172a',
        border: '1px solid #e2e8f0',
        padding: '10px 12px',
        borderRadius: '10px',
        fontWeight: '700',
        cursor: 'pointer',
        fontSize: '14px'
    },
    cancelBtn: {
        flex: 1,
        background: '#fee2e2',
        color: '#b91c1c',
        border: '1px solid #fecaca',
        padding: '10px 12px',
        borderRadius: '10px',
        fontWeight: '700',
        cursor: 'pointer',
        fontSize: '14px'
    },
    editBtn: {
        flex: 1,
        background: '#3b82f6',
        color: '#fff',
        border: 'none',
        padding: '10px 12px',
        borderRadius: '10px',
        fontWeight: '700',
        cursor: 'pointer',
        fontSize: '14px',
        boxShadow: '0 6px 16px rgba(59,130,246,.25)'
    },
    emptyState: {
        textAlign: 'center',
        padding: '60px 20px',
        background: '#fff',
        borderRadius: '16px',
        boxShadow: '0 8px 24px rgba(2,6,23,0.06)',
        border: '1px solid #eef2f7'
    },
    emptyText: {
        color: '#64748b',
        fontSize: '16px',
        marginBottom: '20px'
    },
    emptyButton: {
        background: '#3b82f6',
        color: '#fff',
        border: 'none',
        padding: '12px 24px',
        borderRadius: '10px',
        fontWeight: '700',
        cursor: 'pointer',
        fontSize: '14px',
        boxShadow: '0 6px 16px rgba(59,130,246,.25)'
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
    modalCancelButton: {
        background: '#f1f5f9',
        color: '#475569',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '12px 24px',
        fontWeight: '600',
        fontSize: '14px',
        cursor: 'pointer'
    },
    modalConfirmButton: {
        background: '#ef4444',
        color: '#ffffff',
        border: 'none',
        borderRadius: '10px',
        padding: '12px 28px',
        fontWeight: '700',
        fontSize: '14px',
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
    }
};