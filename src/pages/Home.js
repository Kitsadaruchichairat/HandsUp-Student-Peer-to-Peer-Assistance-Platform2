import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import TaskDetailsModal from "../components/TaskDetailsModal";
import './Home.css';


const ADMIN_EMAILS = ['admin@g.com'];

export default function Home() {
    const navigate = useNavigate();
    const [showPopup, setShowPopup] = useState(false);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showReportModal, setShowReportModal] = useState(false);
    const [reportReason, setReportReason] = useState('');
    const [reportTaskId, setReportTaskId] = useState(null);
    const [reportStatus, setReportStatus] = useState('');
    const [openMenuTaskId, setOpenMenuTaskId] = useState(null);
    const [isUserAdmin, setIsUserAdmin] = useState(false);
    const [checkingVerification, setCheckingVerification] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [showAcceptModal, setShowAcceptModal] = useState(false);
    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [selectedTaskTitle, setSelectedTaskTitle] = useState('');
    const [accepting, setAccepting] = useState(false);
    const [taskDetails, setTaskDetails] = useState(null);
    // 👉 state สำหรับ Search + Filter + Sort
    const [searchTerm, setSearchTerm] = useState("");
    const [filterFaculty, setFilterFaculty] = useState("ทุกคณะ");
    const [filterCategory, setFilterCategory] = useState("ทุกประเภท");
    const [filterUrgency, setFilterUrgency] = useState("ทุกสถานะ");
    const [sortOption, setSortOption] = useState("ล่าสุด");
    const [sortBy, setSortBy] = useState("created_at");


const fetchCurrentApplicants = async (taskId) => {
    const { data, error } = await supabase
        .from('task_applications')
        .select('id')
        .eq('task_id', taskId)
        .eq('status', 'applied');  // เฉพาะที่มีสถานะ 'applied'
    
    if (error) {
        console.error('Error fetching task applicants:', error);
        return 0;
    }
    return data.length;  // นับจำนวนที่มีสถานะ 'applied'
};

   const fetchTasks = async () => {
    try {
        setLoading(true);

        const { data: { user } } = await supabase.auth.getUser();
        let currentUserId = null;

        if (user) {
            const { data: userData } = await supabase
                .from('users')
                .select('id')
                .eq('auth_id', user.id)
                .single();
            if (userData) currentUserId = userData.id;
        }

        // ✅ ดึง tasks โดยไม่ดึง task_applications เพราะจะใช้ RPC function แทน
        let { data: tasksData, error } = await supabase
            .from('tasks')
            .select('*')
            .neq('creator_id', currentUserId)
            .order(sortBy, { ascending: false });

        if (error) { 
            console.error(error); 
            return; 
        }

        const now = new Date();
        const tasksToUpdate = [];

        // อัปเดต expired
        tasksData.forEach(task => {
            if (task.deadline && new Date(task.deadline) < now && task.expired_status !== 'expired') {
                tasksToUpdate.push(task.id);
            }
        });

        if (tasksToUpdate.length > 0) {
            const { error: updateError } = await supabase
                .from('tasks')
                .update({ expired_status: 'expired' })
                .in('id', tasksToUpdate);
            if (updateError) console.error('Error updating expired tasks:', updateError);

            tasksData = tasksData.map(task => ({
                ...task,
                expired_status: task.deadline && new Date(task.deadline) < now ? 'expired' : task.expired_status
            }));
        }

        // ✅ ใช้ current_applicants จากตาราง tasks โดยตรง (วิธีที่ง่ายที่สุด)
        const mappedTasks = tasksData.map((task) => {
            return {
                ...task,
                current_applicants: task.current_applicants || 0,
                urgency: (task.urgency || 'ไม่ด่วน').trim(),
                expired_status: task.expired_status || 'not_expired',
            };
        });

        // ✅ กรอง tasks ที่ยังไม่หมดอายุ
        const filteredTasks = mappedTasks.filter(task => task.expired_status !== 'expired');

        setTasks(filteredTasks);

    } catch (error) {
        console.error('Unexpected error fetching tasks:', error);
    } finally {
        setLoading(false);
    }
};



    // 👉 ฟิลเตอร์และเรียงลำดับ tasks
    const filteredTasks = tasks
        .filter(task => {
            if (task.current_applicants >= task.max_applicants) {
                return false;
            }
            const term = searchTerm.toLowerCase();

            const fieldsToSearch = [
                task.title,
                task.description,
                task.faculty,
                task.category,
                task.urgency,
                task.name,
                task.username,
                task.reward_points?.toString(),
                task.deadline ? new Date(task.deadline).toLocaleDateString("th-TH") : null,
                ...(Array.isArray(task.tags) ? task.tags : (task.tags ? task.tags.split(",") : []))
            ];

            const matchSearch = term === "" || fieldsToSearch.some(f =>
                f?.toString().toLowerCase().includes(term)
            );

            const matchFaculty = filterFaculty === "ทุกคณะ" || task.faculty === filterFaculty;
            const matchCategory = filterCategory === "ทุกประเภท" || task.category === filterCategory;
            const matchUrgency = filterUrgency === "ทุกสถานะ" || (task.urgency?.trim() === filterUrgency.trim());


            return matchSearch && matchFaculty && matchCategory && matchUrgency;
        })
        .sort((a, b) => {
            if (sortOption === "ล่าสุด") {
                return new Date(b.created_at) - new Date(a.created_at);
            }
            if (sortOption === "ใกล้ครบกำหนด") {
                return new Date(a.deadline) - new Date(b.deadline);
            }
            if (sortOption === "แต้มสูงสุด") {
                return (b.reward_points || 0) - (a.reward_points || 0);
            }
            return 0;
        });

    const checkVerificationStatus = async () => {
        try {
            setCheckingVerification(true);
            const { data: sessionData, error: sessionError } = await supabase.auth.getUser();

            if (sessionError || !sessionData?.user) {
                console.error('Session error:', sessionError);
                setShowPopup(false);
                setCheckingVerification(false);
                return;
            }

            const userId = sessionData.user.id;
            const { data: userData, error: userError } = await supabase
                .from('users')
                .select('id, is_verified')
                .eq('auth_id', userId)
                .single();

            if (userError || !userData) {
                console.error('Error checking verification status or user not found:', userError);
                setShowPopup(true);
            } else {
                setShowPopup(!userData.is_verified);
                setCurrentUserId(userData.id);
            }
            setCheckingVerification(false);
        } catch (error) {
            console.error('Unexpected error checking verification:', error);
            setShowPopup(true);
            setCheckingVerification(false);
        }
    };

    useEffect(() => {

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (session) {
                setIsUserAdmin(ADMIN_EMAILS.includes(session.user.email));
                checkVerificationStatus();
            } else {
                setIsUserAdmin(false);
                setShowPopup(false);
                setCurrentUserId(null);
            }
        });

        fetchTasks();

        const channel = supabase
            .channel('tasks-realtime')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, (payload) => {
                if (payload.eventType === 'DELETE') {
                    setTasks(prevTasks => prevTasks.filter(task => task.id !== payload.old.id));
                } else {
                    fetchTasks();
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const handleEdit = (taskId) => {
        navigate(`/editpost/${taskId}`);
    };

    const handleDeletePost = async (postId) => {
        try {
            setLoading(true);

            const { data: taskData, error: taskError } = await supabase
                .from('tasks')
                .select('creator_id')
                .eq('id', postId)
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
                .eq('id', postId);

            if (deleteError) {
                console.error('Error deleting post from Supabase:', deleteError);
                alert('เกิดข้อผิดพลาดในการลบโพสต์');
            } else {
                setTasks(prevTasks => prevTasks.filter(task => task.id !== postId));
                alert('โพสต์ถูกลบสำเร็จ');
            }

        } catch (err) {
            console.error('Unexpected error during delete:', err);
            alert('เกิดข้อผิดพลาดที่ไม่คาดคิด');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenMenu = (taskId) => {
        setOpenMenuTaskId(openMenuTaskId === taskId ? null : taskId);
    };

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
        if (isUserAdmin) {
            setReportStatus('ผู้ดูแลระบบไม่สามารถรายงานปัญหาได้');
            setTimeout(() => setShowReportModal(false), 2000);
            return;
        }

        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

        if (sessionError || !sessionData?.session) {
            setReportStatus('กรุณาล็อกอินใหม่');
            console.error('Session error or not found:', sessionError);
            return;
        }

        const reporterAuthId = sessionData.session.user.id;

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

        const reportedUserIdFromTask = taskData.creator_id;

        const { data: reporterUserData, error: reporterUserError } = await supabase
            .from('users')
            .select('id')
            .eq('auth_id', reporterAuthId)
            .single();

        if (reporterUserError || !reporterUserData) {
            setReportStatus('ผู้รายงานไม่พบในระบบ');
            console.error('Reporter not found in public.users table:', reporterUserError);
            return;
        }

        const finalReporterId = reporterUserData.id;
        const finalReportedUserId = reportedUserIdFromTask;

        const { error: insertError } = await supabase.from('reports').insert({
            reporter_id: finalReporterId,
            reported_user_id: finalReportedUserId,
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

    // ฟังก์ชันสำหรับรับภารกิจ
    const handleAcceptTask = (taskId, taskTitle) => {
        if (!currentUserId) {
            alert('กรุณาเข้าสู่ระบบก่อนรับภารกิจ');
            return;
        }
        // นำทางไปหน้า TaskAccept แทนที่จะเรียกใช้ modal
        navigate(`/task-accept/${taskId}`);
    };

    const confirmAcceptTask = async () => {
    setAccepting(true);

    try {
        // ตรวจสอบว่าผู้ใช้รับภารกิจนี้แล้วหรือยัง
        const { data: existingApplication } = await supabase
            .from("task_applications")
            .select("id")
            .eq("task_id", selectedTaskId)
            .eq("user_id", currentUserId)
            .maybeSingle();

        if (existingApplication) {
            alert("คุณได้รับภารกิจนี้ไปแล้ว");
            setShowAcceptModal(false);
            setAccepting(false);
            return;
        }

        // 1) บันทึกการรับภารกิจ
        const { error } = await supabase.from("task_applications").insert({
            task_id: selectedTaskId,
            user_id: currentUserId,
            status: "applied",
            applied_at: new Date().toISOString(),
        });

        if (error) {
            console.error("Error applying for task:", error);
            alert("เกิดข้อผิดพลาดในการรับภารกิจ: " + error.message);
            setAccepting(false);
            return;
        }

        // 2) หาข้อมูลเจ้าของโพสต์
        const { data: taskData, error: taskError } = await supabase
            .from("tasks")
            .select("creator_id, title")
            .eq("id", selectedTaskId)
            .single();

        if (taskError || !taskData) {
            console.error("Error fetching task:", taskError);
            alert("ไม่พบข้อมูลภารกิจ");
            setAccepting(false);
            return;
        }

        const partnerId = taskData.creator_id;

        // 3) สร้างข้อความแรกใน messages
        const { error: insertMsgError } = await supabase.from("messages").insert({
            task_id: selectedTaskId,
            sender_id: currentUserId,
            receiver_id: partnerId,
            message: `ฉันได้กดรับภารกิจ "${taskData.title}" แล้ว 🎉`,
            created_at: new Date().toISOString(),
            is_read: false,
        });

        if (insertMsgError) {
            console.error("Error inserting message:", insertMsgError);
            alert("เกิดข้อผิดพลาดในการสร้างแชท: " + insertMsgError.message);
            setAccepting(false);
            return;
        }

        // 4) อัปเดตจำนวนผู้สมัครในตาราง tasks
        const { data: currentTaskData } = await supabase
            .from('tasks')
            .select('current_applicants')
            .eq('id', selectedTaskId)
            .single();

        if (currentTaskData) {
            const newCount = (currentTaskData.current_applicants || 0) + 1;
            const { error: updateError } = await supabase
                .from('tasks')
                .update({ current_applicants: newCount })
                .eq('id', selectedTaskId);

            if (updateError) {
                console.error('Error updating current_applicants:', updateError);
            }
        }

        // 5) เด้งไปห้องแชททันที
        navigate(`/chats/${partnerId}`);

        alert("รับภารกิจเรียบร้อยแล้ว!");
        setShowAcceptModal(false);
    } catch (error) {
        console.error("Unexpected error:", error);
        alert("เกิดข้อผิดพลาดที่ไม่คาดคิด");
    } finally {
        setAccepting(false);
    }
};



    return (
        <>
            <Navbar onLogout={() => {
                localStorage.removeItem('supabase.auth.token');
                window.location.href = '/';
            }} />

            <div style={styles.bg}>
                <div style={styles.container} className="home-container">
                    <h1 style={styles.title} className="home-title">Welcome to HandsUp</h1>
                    {/* 🔍 Search + Filters */}
                    <div style={styles.filterBar} className="home-filter-bar">
                        <input
                            type="text"
                            placeholder="ค้นหาภารกิจ"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={styles.searchInput}
                            className="home-search-input"
                        />

                        <select value={filterFaculty} onChange={(e) => setFilterFaculty(e.target.value)} style={styles.dropdown} className="home-dropdown">
                            <option>ทุกคณะ</option>
                            <option>สำนักวิชาวิทยาศาสตร์</option>
                            <option>สำนักวิชาวิศวกรรมศาสตร์</option>
                            <option>สำนักวิชาเทคโนโลยีการเกษตร</option>
                            <option>สำนักวิชาศาสตร์และศิลป์ดิจิทัล</option>
                            <option>สำนักวิชาแพทยศาสตร์</option>
                            <option>สำนักวิชาพยาบาลศาสตร์</option>
                            <option>สำนักวิชาทันตแพทยศาสตร์</option>
                            <option>สำนักวิชาสาธารณสุขศาสตร์</option>
                            <option>สำนักวิชาเทคโนโลยีสังคม</option>

                        </select>

                        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={styles.dropdown} className="home-dropdown">
                            <option>ทุกประเภท</option>
                            <option>ทั่วไป</option>
                            <option>กิจกรรม</option>
                            <option>เอกสาร</option>
                            <option>ถ่ายภาพ</option>
                            <option>อื่นๆ</option>

                        </select>

                        <select value={filterUrgency} onChange={(e) => setFilterUrgency(e.target.value)} style={styles.dropdown} className="home-dropdown">
                            <option>ทุกสถานะ</option>
                            <option>ด่วน</option>
                            <option>ปานกลาง</option>
                            <option>ไม่ด่วน</option>
                        </select>

                        <select value={sortOption} onChange={(e) => setSortOption(e.target.value)} style={styles.dropdown} className="home-dropdown">
                            <option>ล่าสุด</option>
                            <option>ใกล้ครบกำหนด</option>
                            <option>แต้มสูงสุด</option>
                        </select>
                    </div>

                    {loading ? (
                        <p style={{ color: '#64748b' }}>กำลังโหลดภารกิจ...</p>
                    ) : tasks.length === 0 ? (
                        <p style={{ color: '#64748b' }}>ยังไม่มีภารกิจ</p>
                    ) : (
                        <div style={styles.grid} className="home-grid">
                            {filteredTasks.map(task => {
                                const imgs = toArray(task.image_urls);
                                const urgency = (task.urgency || 'ไม่ด่วน').trim();
                                const isOwner = currentUserId && task.creator_id === currentUserId;

                                return (
                                    <div key={task.id} style={styles.card} className="home-card">
                                        <div style={styles.cardDotWrap}>
                                            {(isOwner || isUserAdmin) && (
                                                <button
                                                    type="button"
                                                    style={styles.dotBtn}
                                                    onClick={() => handleOpenMenu(task.id)}
                                                >
                                                    <span style={{ fontSize: 22, color: '#b91c1c' }}>⋯</span>

                                                </button>

                                            )}

                                            {!(isOwner || isUserAdmin) && (
                                                <button
                                                    type="button"
                                                    style={styles.dotBtn}
                                                    onClick={() => handleOpenReport(task.id)}
                                                >
                                                    <span style={{ fontSize: 22, color: '#b91c1c' }}>⚠️</span>
                                                </button>
                                            )}

                                            {openMenuTaskId === task.id && (
                                                <div style={styles.menuPopup}>
                                                    {isOwner && (
                                                        <>
                                                            <button
                                                                style={styles.reportMenuBtn}
                                                                onClick={() => {
                                                                    setOpenMenuTaskId(null);
                                                                    handleEdit(task.id);
                                                                }}
                                                            >
                                                                <span>✏️</span> แก้ไข
                                                            </button>
                                                            <button
                                                                style={styles.reportMenuBtn}
                                                                onClick={() => {
                                                                    setOpenMenuTaskId(null);
                                                                    handleDeletePost(task.id);
                                                                }}
                                                            >
                                                                <span>🗑️</span> ลบโพสต์
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div style={styles.statusRow} className="home-status-row">
                                            <span style={{ ...styles.badge, background: '#E7F1FF', color: '#1D4ED8' }} className="home-badge">
                                                {task.expired_status === 'expired'
                                                    ? 'หมดอายุ'
                                                    : task.current_applicants >= task.max_applicants
                                                        ? 'เต็มแล้ว'
                                                        : 'เปิดรับสมัคร'}
                                            </span>
                                            <span
                                                style={{
                                                    ...styles.badge,
                                                    background: task.urgency === 'ด่วน' ? '#FEE2E2' :
                                                        task.urgency === 'ปานกลาง' ? '#FEF3C7' : '#DCFCE7',
                                                    color: task.urgency === 'ด่วน' ? '#B91C1C' :
                                                        task.urgency === 'ปานกลาง' ? '#92400E' : '#166534'
                                                }}
                                                className="home-badge"
                                            >
                                                {urgency}
                                            </span>
                                            {/* ✅ ส่วนแสดงจำนวนผู้รับสมัครแบบใหม่ */}
                                            <span style={{
                                                ...styles.badge,
                                                background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                                                color: '#475569',
                                                border: '1px solid #e2e8f0',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                minWidth: '50px',
                                                textAlign: 'center'
                                            }} className="home-badge">
                                                จำนวนผู้สมัคร {Number(task.current_applicants) || 0} / {Number(task.max_applicants) || 1} คน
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

                                        <h3 style={styles.cardTitle} className="home-card-title">{task.title}</h3>
                                        <p style={styles.cardDesc} className="home-card-desc">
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

                                        <div style={styles.metaRow} className="home-meta-row">
                                            <div style={styles.metaItem}>
                                                <span style={styles.metaDot} /> สิ้นสุด <strong>{formatDate(task.deadline)}</strong>
                                            </div>

                                            <div style={styles.metaItem}>
                                                <span style={styles.metaDot} /> แต้ม <strong>{task.reward_points || 0}</strong>
                                            </div>
                                        </div>

                                        <div style={styles.btnRow} className="home-btn-row">
                                            <button
                                                style={styles.secondaryBtn}
                                                className="home-secondary-btn"
                                                onClick={() => setTaskDetails(task)}
                                            >
                                                ดูรายละเอียด
                                            </button>

                                            <button
                                                type="button"
                                                style={styles.primaryBtn}
                                                className="home-primary-btn"
                                                onClick={() => handleAcceptTask(task.id, task.title)}
                                            >
                                                รับภารกิจ
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
                {taskDetails && (
                    <TaskDetailsModal
                        task={taskDetails}
                        onClose={() => setTaskDetails(null)}
                    />
                )}

                {showReportModal && (
                    <div style={styles.popupOverlay}>
                        <div style={{ ...styles.popup, maxWidth: '420px', padding: '32px 28px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                                <span style={{ fontSize: '24px' }}>⚠️</span>
                                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#0f172a' }}>รายงานปัญหาเกี่ยวกับภารกิจ</h2>
                            </div>
                            <textarea
                                style={{
                                    width: '100%',
                                    minHeight: 80,
                                    marginBottom: 20,
                                    borderRadius: 12,
                                    border: '2px solid #e2e8f0',
                                    padding: '12px 16px',
                                    fontSize: '14px',
                                    fontFamily: 'Inter, sans-serif',
                                    resize: 'vertical',
                                    outline: 'none',
                                    transition: 'border-color 0.2s ease',
                                    boxSizing: 'border-box'
                                }}
                                placeholder="กรุณาอธิบายปัญหาที่พบ (เช่น เนื้อหาไม่เหมาะสม, ข้อมูลผิดพลาด, หรือละเมิดกฎระเบียบ)"
                                value={reportReason}
                                onChange={e => setReportReason(e.target.value)}
                                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                            />
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button
                                    style={{
                                        ...styles.closeButton,
                                        background: '#f1f5f9',
                                        color: '#475569',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '10px',
                                        padding: '10px 20px',
                                        fontWeight: '600',
                                        fontSize: '14px'
                                    }}
                                    onClick={() => setShowReportModal(false)}
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    style={{
                                        ...styles.button,
                                        background: '#dc2626',
                                        borderRadius: '10px',
                                        padding: '10px 24px',
                                        fontWeight: '600',
                                        fontSize: '14px',
                                        boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)'
                                    }}
                                    onClick={handleSubmitReport}
                                >
                                    ส่งรายงาน
                                </button>
                            </div>
                            {reportStatus && (
                                <div style={{
                                    color: reportStatus === 'ส่งรายงานสำเร็จ' ? '#16a34a' : '#dc2626',
                                    marginTop: 16,
                                    padding: '12px 16px',
                                    background: reportStatus === 'ส่งรายงานสำเร็จ' ? '#f0fdf4' : '#fef2f2',
                                    borderRadius: '8px',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    textAlign: 'center'
                                }}>
                                    {reportStatus}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {showAcceptModal && (
                    <div style={styles.popupOverlay}>
                        <div style={{ ...styles.popup, maxWidth: '420px', padding: '32px 28px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' }}>
                                <div style={{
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
                                }}>
                                    ✓
                                </div>
                                <h2 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#0f172a' }}>ยืนยันการรับภารกิจ</h2>
                            </div>

                            <p style={{ color: '#64748b', marginBottom: '24px', fontSize: '16px', lineHeight: '1.5' }}>
                                คุณต้องการรับภารกิจ "<strong>{selectedTaskTitle}</strong>" ใช่หรือไม่?
                            </p>

                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                                <button
                                    style={{
                                        background: '#f1f5f9',
                                        color: '#475569',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '10px',
                                        padding: '12px 24px',
                                        fontWeight: '600',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onClick={() => setShowAcceptModal(false)}
                                    disabled={accepting}
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    style={{
                                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                        color: '#ffffff',
                                        border: 'none',
                                        borderRadius: '10px',
                                        padding: '12px 28px',
                                        fontWeight: '700',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                                        transition: 'all 0.2s ease',
                                        opacity: accepting ? 0.7 : 1
                                    }}
                                    onClick={confirmAcceptTask}
                                    disabled={accepting}
                                >
                                    {accepting ? 'กำลังรับภารกิจ...' : 'ยืนยันรับภารกิจ'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {showPopup && !checkingVerification && (
                    <div style={styles.popupOverlay}>
                        <div style={styles.popup}>
                            <h2>กรุณายืนยันตัวตนด้วยบัตรประชาชน</h2>
                            <p style={{ fontSize: '14px', color: '#6b7280', margin: '10px 0 20px 0' }}>
                                เพื่อความปลอดภัยของระบบ กรุณายืนยันตัวตนก่อนใช้งาน
                            </p>
                            <button style={styles.button} onClick={handleVerify}>ยืนยันตัวตน</button>
                            <button style={styles.closeButton} onClick={handleClose}>ใช้งานต่อ</button>
                        </div>
                    </div>
                )}
                {/* ✅ ปุ่มแชทลอย */}
                <button
                    onClick={() => navigate('/chats')}
                    style={{
                        position: "fixed",
                        bottom: "20px",
                        right: "20px",
                        width: "55px",
                        height: "55px",
                        borderRadius: "50%",
                        backgroundColor: "#3b82f6",
                        color: "white",
                        fontSize: "22px",
                        border: "none",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                        cursor: "pointer",
                        zIndex: 9999
                    }}
                    className="home-chat-button"
                >
                    💬
                </button>
            </div>
        </>
    );
}

const styles = {
    bg: {
        background: '#eaf2fd',
        minHeight: '100vh',
        paddingBottom: '40px'
    },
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
    statusRow: { display: 'flex', gap: 8, flexWrap: 'wrap' },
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
        top: 40,
        right: 0,
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        boxShadow: '0 8px 32px rgba(2, 6, 23, 0.12)',
        zIndex: 10,
        minWidth: 140,
        padding: '8px',
        display: 'flex',
        flexDirection: 'column',
        backdropFilter: 'blur(8px)',
    },
    reportMenuBtn: {
        background: 'none',
        border: 'none',
        color: '#dc2626',
        fontWeight: '600',
        padding: '12px 16px',
        textAlign: 'left',
        cursor: 'pointer',
        fontSize: '14px',
        borderRadius: '8px',
        transition: 'all 0.2s ease',
        outline: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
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
    filterBar: {
        display: "flex",
        flexWrap: "wrap",
        gap: "10px",
        marginBottom: "20px"
    },
    searchInput: {
        flex: 2,
        padding: "10px 14px",
        borderRadius: "10px",
        border: "1px solid #cbd5e1",
        fontSize: "14px"
    },
    dropdown: {
        flex: 1,
        padding: "10px 14px",
        borderRadius: "10px",
        border: "1px solid #cbd5e1",
        fontSize: "14px"
    }

};