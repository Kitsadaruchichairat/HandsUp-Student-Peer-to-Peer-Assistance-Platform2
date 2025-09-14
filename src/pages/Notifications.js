import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import supabase from '../supabaseClient';
import './Notifications.css';

export default function Notifications() {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);

    // ดึงข้อมูลผู้ใช้ปัจจุบัน
    const fetchCurrentUser = async () => {
        try {
            const { data: { user }, error } = await supabase.auth.getUser();
            if (error || !user) {
                navigate('/login');
                return null;
            }

            const { data: userData } = await supabase
                .from('users')
                .select('id, username') // แก้ไข: เปลี่ยน 'name' เป็น 'username'
                .eq('auth_id', user.id)
                .single();

            if (userData) {
                setCurrentUserId(userData.id);
                return userData.id;
            }
            return null;
        } catch (error) {
            console.error('Error fetching current user:', error);
            return null;
        }
    };

    // ดึงการแจ้งเตือนทั้งหมด
    const fetchNotifications = async (userId) => {
        try {
            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching notifications:', error);
            } else {
                setNotifications(data || []);
            }
        } catch (error) {
            console.error('Unexpected error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    // ทำเครื่องหมายว่าอ่านแล้ว
    const markAsRead = async (notificationId) => {
        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('id', notificationId);

            if (!error) {
                setNotifications(prev => 
                    prev.map(notif => 
                        notif.id === notificationId 
                            ? { ...notif, is_read: true }
                            : notif
                    )
                );
            }
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    // ทำเครื่องหมายทั้งหมดว่าอ่านแล้ว
    const markAllAsRead = async () => {
        if (!currentUserId) return;

        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('user_id', currentUserId)
                .eq('is_read', false);

            if (!error) {
                setNotifications(prev => 
                    prev.map(notif => ({ ...notif, is_read: true }))
                );
            }
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    // จัดการคลิกการแจ้งเตือน
    const handleNotificationClick = async (notification) => {
        if (!notification.is_read) {
            await markAsRead(notification.id);
        }

        // นำทางไปยังหน้าที่เกี่ยวข้อง
        if (notification.type === 'task_application' && notification.data) {
            try {
                const data = JSON.parse(notification.data);
                if (data.task_id) {
                    navigate(`/task-accept/${data.task_id}`);
                }
            } catch (error) {
                console.error('Error parsing notification data:', error);
            }
        }
    };

    // Format เวลา
    const formatTime = (dateString) => {
        const now = new Date();
        const date = new Date(dateString);
        const diff = now - date;

        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'เมื่อสักครู่';
        if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
        if (hours < 24) return `${hours} ชั่วโมงที่แล้ว`;
        if (days < 7) return `${days} วันที่แล้ว`;
        
        return date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    // รับไอคอนตามประเภท
    const getNotificationIcon = (type) => {
        switch (type) {
            case 'task_application':
                return '✅';
            case 'task_completed':
                return '🎉';
            case 'task_update':
                return '📝';
            default:
                return '🔔';
        }
    };

    useEffect(() => {
        const loadData = async () => {
            const userId = await fetchCurrentUser();
            if (userId) {
                await fetchNotifications(userId);
            }
        };

        loadData();
    }, []);

    if (loading) {
        return (
            <>
                <Navbar />
                <div style={styles.page}>
                    <div style={styles.container} className="notifications-container">
                        <div style={styles.loadingState}>
                            <div style={styles.spinner}></div>
                            <p>กำลังโหลดการแจ้งเตือน...</p>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Navbar />
            <div style={styles.page}>
                <div style={styles.container} className="notifications-container">
                    <div style={styles.header} className="notifications-header">
                        <h1 style={styles.title} className="notifications-title">การแจ้งเตือน</h1>
                        <p className="notifications-subtitle">จัดการการแจ้งเตือนทั้งหมดของคุณ</p>
                        {notifications.some(n => !n.is_read) && (
                            <button 
                                style={styles.markAllButton}
                                className="notifications-clear-button"
                                onClick={markAllAsRead}
                            >
                                ทำเครื่องหมายทั้งหมดว่าอ่านแล้ว
                            </button>
                        )}
                    </div>

                    <div style={styles.notificationsList} className="notifications-list">
                        {notifications.length === 0 ? (
                            <div style={styles.emptyState} className="notifications-empty">
                                <div style={styles.emptyIcon}>🔔</div>
                                <h3 style={styles.emptyTitle} className="notifications-empty-title">ไม่มีการแจ้งเตือน</h3>
                                <p style={styles.emptyText} className="notifications-empty-description">
                                    คุณยังไม่มีการแจ้งเตือนใดๆ
                                </p>
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <div 
                                    key={notification.id}
                                    style={{
                                        ...styles.notificationItem,
                                        backgroundColor: notification.is_read ? '#ffffff' : '#f0f9ff'
                                    }}
                                    className="notifications-item"
                                    onClick={() => handleNotificationClick(notification)}
                                >
                                    <div style={styles.notifIcon} className="notifications-item-icon">
                                        {getNotificationIcon(notification.type)}
                                    </div>
                                    <div style={styles.notifContent} className="notifications-item-content">
                                        <div style={styles.notifHeader}>
                                            <h4 style={styles.notifTitle} className="notifications-item-message">
                                                {notification.title}
                                            </h4>
                                            {!notification.is_read && (
                                                <div style={styles.unreadDot}></div>
                                            )}
                                        </div>
                                        <p style={styles.notifMessage} className="notifications-item-message">
                                            {notification.message}
                                        </p>
                                        <div style={styles.notifFooter}>
                                            <span style={styles.notifTime} className="notifications-item-time">
                                                {formatTime(notification.created_at)}
                                            </span>
                                            {!notification.is_read && (
                                                <span style={styles.unreadLabel} className="notifications-item-status">
                                                    ยังไม่อ่าน
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

const styles = {
    page: {
        backgroundColor: '#f8fafc',
        minHeight: '100vh',
        fontFamily: '"Inter", sans-serif'
    },
    container: {
        maxWidth: '800px',
        margin: '0 auto',
        padding: '24px'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
        paddingBottom: '16px',
        borderBottom: '2px solid #e2e8f0'
    },
    title: {
        fontSize: '28px',
        fontWeight: '800',
        color: '#0f172a',
        margin: 0
    },
    markAllButton: {
        background: '#3b82f6',
        color: '#ffffff',
        border: 'none',
        borderRadius: '8px',
        padding: '10px 16px',
        fontSize: '14px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
    },
    loadingState: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '60px 20px',
        color: '#64748b'
    },
    spinner: {
        width: '32px',
        height: '32px',
        border: '3px solid #e5e7eb',
        borderTop: '3px solid #3b82f6',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
        marginBottom: '16px'
    },
    '@keyframes spin': {
        '0%': { transform: 'rotate(0deg)' },
        '100%': { transform: 'rotate(360deg)' }
    },
    emptyState: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '80px 20px',
        textAlign: 'center'
    },
    emptyIcon: {
        fontSize: '64px',
        marginBottom: '24px',
        opacity: 0.5
    },
    emptyTitle: {
        fontSize: '24px',
        fontWeight: '700',
        color: '#374151',
        margin: '0 0 12px 0'
    },
    emptyText: {
        fontSize: '16px',
        color: '#6b7280',
        margin: 0
    },
    notificationsList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    notificationItem: {
        display: 'flex',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid #e5e7eb',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
    },
    notifIcon: {
        fontSize: '24px',
        width: '48px',
        height: '48px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f1f5f9',
        borderRadius: '50%',
        marginRight: '16px',
        flexShrink: 0
    },
    notifContent: {
        flex: 1,
        minWidth: 0
    },
    notifHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '8px'
    },
    notifTitle: {
        fontSize: '16px',
        fontWeight: '700',
        color: '#0f172a',
        margin: 0,
        flex: 1
    },
    unreadDot: {
        width: '8px',
        height: '8px',
        backgroundColor: '#3b82f6',
        borderRadius: '50%',
        flexShrink: 0
    },
    notifMessage: {
        fontSize: '14px',
        color: '#64748b',
        lineHeight: '1.5',
        margin: '0 0 12px 0'
    },
    notifFooter: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    notifTime: {
        fontSize: '12px',
        color: '#94a3b8'
    },
    unreadLabel: {
        fontSize: '12px',
        color: '#3b82f6',
        fontWeight: '600'
    }
};