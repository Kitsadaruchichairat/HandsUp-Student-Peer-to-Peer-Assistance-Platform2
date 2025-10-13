import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import { useNavigate, useLocation } from 'react-router-dom';
import TaskDetailsModal from "../components/TaskDetailsModal";
import { createExpiredTaskNotification } from './expiredTaskNotifications';
import './MyTasks.css';

// กำหนดสีส้มใหม่
const PRIMARY_ORANGE = '#E06C31'; 

export default function MyTasks() {
    const [cancelStatus, setCancelStatus] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();
    const [currentUserId, setCurrentUserId] = useState(null);
    const [acceptedTasks, setAcceptedTasks] = useState([]);
    const [createdTasks, setCreatedTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('accepted');
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [selectedTaskTitle, setSelectedTaskTitle] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedPostId, setSelectedPostId] = useState(null);
    const [selectedPostTitle, setSelectedPostTitle] = useState('');
    const [taskDetails, setTaskDetails] = useState(null);
    const [currentUserName, setCurrentUserName] = useState('');
    const [showExpirationModal, setShowExpirationModal] = useState(false);
    const [expiredTaskId, setExpiredTaskId] = useState(null);
    const [expiredTaskTitle, setExpiredTaskTitle] = useState('');


    // ✅ ฟังก์ชันสำหรับสร้างการแจ้งเตือนภารกิจหมดอายุ (โค้ดเดิม)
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


    // ✅ แก้ไขฟังก์ชัน handleRenewTask (โค้ดเดิม)
    const handleRenewTask = (taskId) => {
        // นำทางไปยังหน้าแก้ไขภารกิจ พร้อมส่ง taskId ไปด้วย
        navigate(`/editpost/${taskId}`, { state: { fromMyTasks: true } });
    };

    // ✅ แก้ไขฟังก์ชัน handleDeleteTask (โค้ดเดิม)
    const handleDeleteTask = (taskId, taskTitle) => {
        // ตั้งค่า state เพื่อแสดง modal ยืนยันการลบ
        setSelectedPostId(taskId);
        setSelectedPostTitle(taskTitle);
        setShowDeleteModal(true);
    };

    // ดึงข้อมูลผู้ใช้ปัจจุบัน (โค้ดเดิม)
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
    // ✅ เพิ่มฟังก์ชันนี้ลงใน MyTasks.js (โค้ดเดิม)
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

    // ดึงภารกิจที่รับมาแล้ว (โค้ดเดิม)
    const fetchCreatedTasks = async () => {
        if (!currentUserId) return;

        try {
            const { data, error } = await supabase
                .from('tasks')
                .select(`
                id, 
                title, 
                max_applicants, 
                image_urls, 
                urgency, 
                category, 
                faculty, 
                description,
                 reward_points, 
                deadline
            `)
                .eq('creator_id', currentUserId)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching created tasks:', error);
                return;
            }

            // ✅ ใช้ current_applicants จากตาราง tasks โดยตรง
            const mappedData = data.map(task => {
                return {
                    ...task,
                    current_applicants: task.current_applicants || 0
                };
            });

            setCreatedTasks(mappedData || []);
        } catch (error) {
            console.error('Unexpected error:', error);
        } finally {
            setLoading(false);
        }
    };

    const [checkedExpiredTasks, setCheckedExpiredTasks] = useState(new Set());

    // ✅ useEffect ใหม่เพื่อตรวจสอบภารกิจที่หมดอายุและแจ้งเตือน (โค้ดเดิม)
    useEffect(() => {
        if (acceptedTasks.length > 0 || createdTasks.length > 0) {
            const now = new Date();
            const allTasks = [...acceptedTasks.map(app => app.tasks), ...createdTasks];

            allTasks.forEach(task => {
                // ตรวจสอบว่าภารกิจมี deadline และเลยกำหนดแล้ว
                if (task && task.deadline && new Date(task.deadline) < now && task.status !== 'expired') {
                    // ตรวจสอบว่ายังไม่เคยถูกตรวจสอบเพื่อแจ้งเตือนแล้ว
                    if (!checkedExpiredTasks.has(task.id)) {
                        console.log(`Task "${task.title}" is expired! Notifying users...`);

                        // เรียกใช้ฟังก์ชันแจ้งเตือน
                        createExpiredTaskNotification({ taskId: task.id });

                        // เพิ่ม ID ภารกิจลงใน Set เพื่อป้องกันการแจ้งเตือนซ้ำ
                        setCheckedExpiredTasks(prev => new Set(prev).add(task.id));
                    }
                }
            });
        }
    }, [acceptedTasks, createdTasks]);

    useEffect(() => {
        fetchCurrentUser();
    }, []);


    useEffect(() => {
        const loadMyTasks = async () => {
            if (currentUserId) {
                setLoading(true);
                await fetchMyTasks();
                setLoading(false);
            }
        };

        loadMyTasks();

        // เพิ่มเงื่อนไขนี้เพื่อเปลี่ยน Tab เมื่อกลับมาจากหน้าแก้ไข
        if (location.state?.fromEdit) {
            setActiveTab('created');
        }

    }, [currentUserId, location.state]);

    // ยกเลิกการรับภารกิจ (โค้ดเดิม)
    const handleCancelApplication = (taskId, taskTitle) => {
        setSelectedTaskId(taskId);
        setSelectedTaskTitle(taskTitle);
        setShowCancelModal(true);
    };

    const checkAndNotifyExpiredTasks = async (tasks) => {
        const now = new Date();
        for (const task of tasks) {
            if (task.status !== 'completed' && new Date(task.deadline) < now) {
                // ✅ เพิ่มบรรทัดนี้เพื่อตรวจสอบค่าของ task ก่อนเรียก RPC
                console.log("Task ID:", task.id, "Creator ID:", task.creator_id, "Task Status:", task.status);

                if (task.id && task.creator_id) {
                    console.log(`⏰ Task "${task.title}" (ID: ${task.id}) has expired. Notifying creator.`);
                    await createExpiredTaskNotification({ taskId: task.id, creatorId: task.creator_id });
                } else {
                    console.error("❌ Cannot notify for expired task. Missing ID or creator_id:", task);
                }
            }
        }
    };


    // ✅ แก้ไขฟังก์ชัน confirmCancelApplication (โค้ดเดิม)
    const confirmCancelApplication = async () => {
        try {
            setCancelStatus('กำลังยกเลิก...');

            // 1. อัปเดตสถานะการสมัครในตาราง task_applications
            const { error: appError } = await supabase
                .from('task_applications')
                .update({ status: 'cancelled' })
                .eq('task_id', selectedTaskId)
                .eq('user_id', currentUserId)
                .eq('status', 'applied');

            if (appError) {
                console.error('Error cancelling application:', appError);
                setCancelStatus('การยกเลิกไม่สำเร็จ');
                return;
            }

            // 2. อัปเดตจำนวนผู้สมัครในตาราง tasks
            const { data: taskData } = await supabase
                .from('tasks')
                .select('current_applicants')
                .eq('id', selectedTaskId)
                .single();

            if (taskData) {
                const newCount = Math.max(0, (taskData.current_applicants || 0) - 1);
                const { error: updateError } = await supabase
                    .from('tasks')
                    .update({ current_applicants: newCount })
                    .eq('id', selectedTaskId);

                if (updateError) {
                    console.error('Error updating current_applicants:', updateError);
                }
            }

            setCancelStatus('ยกเลิกภารกิจสำเร็จ!');
            setShowCancelModal(false);
            fetchMyTasks(); // รีเฟรชข้อมูลภารกิจ

        } catch (error) {
            console.error('Unexpected error during cancellation:', error);
            setCancelStatus('เกิดข้อผิดพลาดที่ไม่คาดคิด');
        } finally {
            setTimeout(() => setCancelStatus(null), 2000);
        }
    };

    // **✅ แก้ไขฟังก์ชัน fetchAcceptedTasks: แยกการดึง confirmations ออกมา**
    const fetchAcceptedTasks = async () => {
        if (!currentUserId) return;

        try {
            // 1. ดึงข้อมูลการสมัครและภารกิจหลัก (คิวรีที่ไม่ซับซ้อน)
            const { data, error } = await supabase
                .from('task_applications')
                .select(`
                    id,
                    applied_at,
                    status,
                    tasks(
                        id,
                        title,
                        description,
                        image_urls,
                        urgency,
                        category,
                        faculty,
                        reward_points,
                        deadline,
                        creator_id
                    )
                `)
                .eq('user_id', currentUserId)
                .in('status', ['applied', 'approved'])
                .order('applied_at', { ascending: false }); 

            if (error) {
                console.error('Error fetching accepted tasks:', error);
                return;
            }
            
            // 2. ดึงข้อมูลการยืนยัน (Confirmations) แยกต่างหาก
            const taskIds = data.map(app => app.tasks?.id).filter(Boolean);

            let confirmedData = [];
            if (taskIds.length > 0) {
                const { data: confirmations, error: confirmError } = await supabase
                    .from('task_confirmations')
                    .select('task_id, creator_confirmed, helper_confirmed')
                    .in('task_id', taskIds);
                
                if (confirmError) {
                    console.error('Error fetching task confirmations:', confirmError);
                } else {
                    confirmedData = confirmations;
                }
            }

            // 3. รวมข้อมูล Confirmations และคำนวณสถานะที่แท้จริง
            const acceptedTasksWithStatus = data.map(application => {
                const confirmation = confirmedData.find(c => c.task_id === application.tasks?.id);
                
                let currentStatus = application.status;
                
                // ถ้ามีการยืนยันจากทั้งสองฝ่าย ให้ Override สถานะเป็น 'completed'
                if (confirmation && confirmation.creator_confirmed === true && confirmation.helper_confirmed === true) {
                    currentStatus = 'completed';
                }

                return {
                    ...application,
                    calculated_status: currentStatus, // เพิ่ม field ใหม่สำหรับสถานะที่คำนวณแล้ว
                    confirmations: confirmation // เก็บข้อมูลการยืนยันไว้เผื่อต้องใช้
                };
            });

            setAcceptedTasks(acceptedTasksWithStatus || []);
        } catch (error) {
            console.error('Unexpected error in fetchAcceptedTasks:', error);
        }
    };

    const fetchMyTasks = async () => {
        await Promise.all([fetchAcceptedTasks(), fetchCreatedTasks()]);
    };


    // ✅ ฟังก์ชันสำหรับแสดง Modal แจ้งเตือนเมื่อภารกิจหมดอายุ (โค้ดเดิม)
    const showExpirationNotificationModal = (taskId, taskTitle) => {
        setExpiredTaskId(taskId);
        setExpiredTaskTitle(taskTitle);
        setShowExpirationModal(true);
    };

    // ✅ ฟังก์ชันเมื่อกดปุ่มแก้ไขใน Modal (โค้ดเดิม)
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


    // ฟังก์ชันสำหรับลบโพสต์ (นำมาจาก Home.js) (โค้ดเดิมที่แก้ไข Foreign Key แล้ว)
    const handleDeletePost = (postId, postTitle) => {
        setSelectedPostId(postId);
        setSelectedPostTitle(postTitle);
        setShowDeleteModal(true);
    };

    const confirmDeletePost = async () => {
        try {
            setLoading(true);

            // 1. ตรวจสอบสิทธิ์ (เหมือนเดิม)
            const { data: taskData, error: taskError } = await supabase
                .from('tasks')
                .select('creator_id')
                .eq('id', selectedPostId)
                .single();

            if (taskError || !taskData || taskData.creator_id !== currentUserId) {
                alert('คุณไม่มีสิทธิ์ลบโพสต์นี้หรือไม่พบโพสต์');
                setLoading(false);
                return;
            }

            // 2. ✅ เพิ่ม: ลบรายการที่เกี่ยวข้องในตาราง task_applications
            const { error: appDeleteError } = await supabase
                .from('task_applications')
                .delete()
                .eq('task_id', selectedPostId);

            if (appDeleteError) {
                console.error('Error deleting task applications:', appDeleteError);
                // ไม่ต้อง alert ออกไป แต่ควร log ไว้
            }

            // 3. ✅ เพิ่ม: ลบรายการที่เกี่ยวข้องในตาราง notifications
            const { error: notifDeleteError } = await supabase
                .from('notifications')
                .delete()
                .eq('task_id', selectedPostId);

            if (notifDeleteError) {
                console.error('Error deleting notifications:', notifDeleteError);
                // ไม่ต้อง alert ออกไป แต่ควร log ไว้
            }
             // 4. ✅ เพิ่ม: ลบรายการที่เกี่ยวข้องในตาราง task_confirmations (ถ้ามี)
            const { error: confirmDeleteError } = await supabase
                .from('task_confirmations')
                .delete()
                .eq('task_id', selectedPostId);

            if (confirmDeleteError) {
                console.error('Error deleting task confirmations:', confirmDeleteError);
            }

            // 5. ลบข้อมูลหลักในตาราง tasks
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
                    <div style={styles.container} className="mytasks-container">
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
                <div style={styles.container} className="mytasks-container">
                    {/* ✅ แก้ไขสีตรงนี้เป็น PRIMARY_ORANGE */}
                    <h1 style={{...styles.title, color: PRIMARY_ORANGE}} className="mytasks-title">ภารกิจของฉัน</h1>

                    {/* แท็บเลือก */}
                    <div style={styles.tabContainer} className="mytasks-tabs">
                        <button
                            style={{
                                ...styles.tab,
                                // ✅ แก้ไขสีตรงนี้เป็น PRIMARY_ORANGE
                                backgroundColor: activeTab === 'accepted' ? PRIMARY_ORANGE : 'transparent',
                                color: activeTab === 'accepted' ? '#fff' : '#64748b'
                            }}
                            className="mytasks-tab"
                            onClick={() => setActiveTab('accepted')}
                        >
                            ภารกิจที่รับ ({acceptedTasks.length})
                        </button>
                        <button
                            style={{
                                ...styles.tab,
                                // ✅ แก้ไขสีตรงนี้เป็น PRIMARY_ORANGE
                                backgroundColor: activeTab === 'created' ? PRIMARY_ORANGE : 'transparent',
                                color: activeTab === 'created' ? '#fff' : '#64748b'
                            }}
                            className="mytasks-tab"
                            onClick={() => setActiveTab('created')}
                        >
                            ภารกิจที่สร้าง ({createdTasks.length})
                        </button>
                    </div>




                    {/* เนื้อหาตามแท็บ */}
                    {activeTab === 'accepted' ? (
                        <div style={styles.content}>
                            {acceptedTasks.length === 0 ? (
                                <div style={styles.emptyState} className="mytasks-empty">
                                    <span style={{ fontSize: '48px', marginBottom: '16px' }}>📋</span>
                                    <p style={styles.emptyText} className="mytasks-empty-title">คุณยังไม่ได้รับภารกิจใดๆ</p>
                                    <button
                                        // ✅ แก้ไขสีตรงนี้เป็น PRIMARY_ORANGE
                                        style={{...styles.emptyButton, background: PRIMARY_ORANGE}}
                                        className="mytasks-empty-button"
                                        onClick={() => navigate('/home')}
                                    >
                                        เลือกภารกิจ
                                    </button>
                                </div>
                            ) : (
                                <div style={styles.grid} className="mytasks-grid">
                                    {acceptedTasks.map(application => {
                                        const task = application.tasks;
                                        if (!task) return null;

                                        const images = toArray(task.image_urls);
                                        const urgency = (task.urgency || 'ไม่ด่วน').trim();
                                        
                                        // **✅ โค้ดที่แก้ไข: ใช้ calculated_status**
                                        const currentStatus = application.calculated_status || application.status; // ใช้สถานะที่คำนวณแล้ว
                                        const statusInfo = getStatusBadge(currentStatus); // ใช้สถานะที่คำนวณใหม่

                                        return (
                                            <div key={application.id} style={styles.card} className="mytasks-card">
                                                {/* สถานะการสมัคร */}
                                                <div style={styles.statusRow}>
                                                    <span style={{
                                                        ...styles.badge,
                                                        background: statusInfo.bg,
                                                        color: statusInfo.color
                                                    }} className="mytasks-status-badge">
                                                        {statusInfo.text}
                                                    </span>
                                                    <span style={{
                                                        ...styles.badge,
                                                        background: urgency === 'ด่วน' ? '#FEE2E2' : urgency === 'ปานกลาง' ? '#FEF3C7' : '#DCFCE7',
                                                        color: urgency === 'ด่วน' ? '#B91C1C' : urgency === 'ปานกลาง' ? '#92400E' : '#166534'
                                                    }} className="mytasks-urgency-badge">
                                                        {urgency}
                                                    </span>
                                                </div>

                                                {/* รูปภาพ */}
                                                <div style={styles.imageWrap}>
                                                    {images.length === 0 ? (
                                                        <div style={styles.imagePlaceholder}>🖼️</div>
                                                    ) : (
                                                        <img src={images[0]} alt="" style={styles.image} className="mytasks-card-image" />
                                                    )}
                                                </div>

                                                <h3 style={styles.cardTitle} className="mytasks-card-title">{task.title}</h3>
                                                <p style={styles.cardDesc} className="mytasks-card-description">
                                                    {task.description?.length > 100 ? task.description.slice(0, 100) + '…' : task.description}
                                                </p>

                                                <div style={styles.tagsRow}>
                                                    {task.category && <span style={styles.tag}>#{task.category}</span>}
                                                    {task.faculty && <span style={styles.tag}>#{task.faculty}</span>}
                                                </div>

                                                <div style={styles.metaRow} className="mytasks-card-meta">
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

                                                <div style={styles.btnRow} className="mytasks-card-actions">
                                                    <button
                                                        style={styles.secondaryBtn}
                                                        className="mytasks-card-button"
                                                        onClick={() => setTaskDetails(task)} // ✅ เปิด modal
                                                    >
                                                        ดูรายละเอียด
                                                    </button>
                                                    {/* แสดงปุ่มยกเลิกเฉพาะเมื่อสถานะคือ 'applied' (รอการอนุมัติ) */}
                                                    {currentStatus === 'applied' && (
                                                        <button
                                                            style={styles.cancelBtn}
                                                            className="mytasks-card-button"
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
                                        // ✅ แก้ไขสีตรงนี้เป็น PRIMARY_ORANGE
                                        style={{...styles.emptyButton, background: PRIMARY_ORANGE}}
                                        onClick={() => navigate('/post-task')}
                                    >
                                        สร้างภารกิจ
                                    </button>
                                </div>
                            ) : (
                                <div style={styles.grid} className="mytasks-grid">
                                    {createdTasks.map(task => {
                                        const images = toArray(task.image_urls);
                                        const urgency = (task.urgency || 'ไม่ด่วน').trim();

                                        return (
                                            <div key={task.id} style={styles.card} className="mytasks-card">
                                                {/* ✅ ส่วนที่เพิ่ม: ไอคอนถังขยะที่มุมขวาบน */}
                                                <div style={styles.deleteIconContainer}>
                                                    <button
                                                        style={styles.deleteIconButton}
                                                        onClick={() => handleDeletePost(task.id, task.title)}
                                                        title="ลบภารกิจ"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                                {/* แสดงจำนวนผู้รับสมัครจริง / จำนวนสูงสุด */}
                                                <div style={styles.statusRow}>
                                                    <span style={{ ...styles.badge, background: '#E7F1FF', color: '#1D4ED8' }}>
                                                        ผู้รับสมัคร {task.current_applicants}/{task.max_applicants}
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
                                                        onClick={() => setTaskDetails(task)}
                                                    >
                                                        ดูรายละเอียด
                                                    </button>
                                                    <button
                                                        // ✅ แก้ไขสีตรงนี้เป็น PRIMARY_ORANGE
                                                        style={{...styles.editBtn, background: PRIMARY_ORANGE}}
                                                        onClick={() => navigate(`/editpost/${task.id}`)}
                                                    >
                                                        แก้ไข
                                                    </button>
                                                    <div style={styles.deleteIconContainer}>
                                                        <button
                                                            style={styles.deleteIconButton}
                                                            onClick={() => handleDeletePost(task.id, task.title)}
                                                            title="ลบภารกิจ"
                                                        >
                                                            🗑️
                                                        </button>
                                                    </div>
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
        backgroundColor: '#FFFBF8',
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
        // ✅ เปลี่ยนจาก #FF6600 เป็น #E06C31 
        color: PRIMARY_ORANGE, 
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
        position: 'relative'
    },
    deleteIconContainer: { 
        position: 'absolute',
        top: '12px',
        right: '12px',
        zIndex: 10
    },
    deleteIconButton: { 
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
        // ✅ เปลี่ยนจาก #FF6600 เป็น #E06C31 
        background: PRIMARY_ORANGE,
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
        // ✅ เปลี่ยนจาก #FF6600 เป็น #E06C31 
        background: PRIMARY_ORANGE,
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