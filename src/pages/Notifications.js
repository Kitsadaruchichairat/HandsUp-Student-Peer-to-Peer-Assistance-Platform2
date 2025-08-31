import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import supabase from '../supabaseClient';

export default function Navbar({ onLogout }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [notificationCount, setNotificationCount] = useState(0);
    const [currentUserId, setCurrentUserId] = useState(null);

    // ดึง user ID และนับการแจ้งเตือนที่ยังไม่อ่าน
    const fetchNotificationCount = async () => {
        try {
            const { data: { user }, error } = await supabase.auth.getUser();
            if (error || !user) return;

            const { data: userData } = await supabase
                .from('users')
                .select('id')
                .eq('auth_id', user.id)
                .single();

            if (userData) {
                setCurrentUserId(userData.id);
                
                // นับการแจ้งเตือนที่ยังไม่อ่าน
                const { count, error: countError } = await supabase
                    .from('notifications')
                    .select('*', { count: 'exact', head: true })
                    .eq('user_id', userData.id)
                    .eq('is_read', false);

                if (!countError) {
                    setNotificationCount(count || 0);
                }
            }
        } catch (error) {
            console.error('Error fetching notification count:', error);
        }
    };

    // Real-time subscription สำหรับการแจ้งเตือนใหม่
    useEffect(() => {
        fetchNotificationCount();

        if (currentUserId) {
            const subscription = supabase
                .channel('notifications')
                .on('postgres_changes', 
                    { 
                        event: 'INSERT', 
                        table: 'notifications',
                        filter: `user_id=eq.${currentUserId}`
                    }, 
                    (payload) => {
                        setNotificationCount(prev => prev + 1);
                    }
                )
                .on('postgres_changes',
                    {
                        event: 'UPDATE',
                        table: 'notifications',
                        filter: `user_id=eq.${currentUserId}`
                    },
                    (payload) => {
                        // ถ้าทำเครื่องหมายว่าอ่านแล้ว ลดจำนวน
                        if (payload.new.is_read && !payload.old.is_read) {
                            setNotificationCount(prev => Math.max(0, prev - 1));
                        }
                    }
                )
                .subscribe();

            return () => {
                subscription.unsubscribe();
            };
        }
    }, [currentUserId]);

    const isActive = (path) => {
        return location.pathname === path;
    };

    return (
        <nav style={styles.navbar}>
            <div style={styles.container}>
                {/* โลโก้ */}
                <div style={styles.logo} onClick={() => navigate('/home')}>
                    <span style={styles.logoText}>TaskConnect</span>
                </div>

                {/* เมนูหลัก */}
                <div style={styles.navItems}>
                    <button
                        style={{
                            ...styles.navItem,
                            color: isActive('/home') ? '#3b82f6' : '#64748b'
                        }}
                        onClick={() => navigate('/home')}
                    >
                        หน้าหลัก
                    </button>
                    
                    <button
                        style={{
                            ...styles.navItem,
                            color: isActive('/my-tasks') ? '#3b82f6' : '#64748b'
                        }}
                        onClick={() => navigate('/my-tasks')}
                    >
                        ภารกิจของฉัน
                    </button>
                    
                    <button
                        style={{
                            ...styles.navItem,
                            color: isActive('/post-task') ? '#3b82f6' : '#64748b'
                        }}
                        onClick={() => navigate('/post-task')}
                    >
                        สร้างภารกิจ
                    </button>
                </div>

                {/* ปุ่มด้านขวา */}
                <div style={styles.rightSection}>
                    {/* กระดิ่งการแจ้งเตือน */}
                    <button
                        style={{
                            ...styles.notificationButton,
                            color: isActive('/notifications') ? '#3b82f6' : '#64748b'
                        }}
                        onClick={() => navigate('/notifications')}
                    >
                        🔔
                        {notificationCount > 0 && (
                            <span style={styles.notificationBadge}>
                                {notificationCount > 99 ? '99+' : notificationCount}
                            </span>
                        )}
                    </button>

                    <button
                        style={styles.logoutButton}
                        onClick={onLogout}
                    >
                        ออกจากระบบ
                    </button>
                </div>
            </div>
        </nav>
    );
}

const styles = {
    navbar: {
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
        position: 'sticky',
        top: 0,
        zIndex: 100
    },
    container: {
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: '70px'
    },
    logo: {
        cursor: 'pointer'
    },
    logoText: {
        fontSize: '24px',
        fontWeight: '800',
        color: '#0076bf',
        fontFamily: '"Inter", sans-serif'
    },
    navItems: {
        display: 'flex',
        gap: '32px'
    },
    navItem: {
        background: 'none',
        border: 'none',
        fontSize: '16px',
        fontWeight: '600',
        cursor: 'pointer',
        padding: '8px 0',
        transition: 'color 0.2s ease',
        fontFamily: '"Inter", sans-serif'
    },
    rightSection: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
    },
    notificationButton: {
        background: 'none',
        border: 'none',
        fontSize: '20px',
        cursor: 'pointer',
        padding: '8px 12px',
        borderRadius: '8px',
        position: 'relative',
        transition: 'all 0.2s ease'
    },
    notificationBadge: {
        position: 'absolute',
        top: '4px',
        right: '4px',
        backgroundColor: '#ef4444',
        color: '#ffffff',
        fontSize: '10px',
        fontWeight: '700',
        padding: '2px 6px',
        borderRadius: '999px',
        minWidth: '18px',
        height: '18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 4px rgba(239, 68, 68, 0.3)'
    },
    logoutButton: {
        background: '#ef4444',
        color: '#ffffff',
        border: 'none',
        borderRadius: '8px',
        padding: '10px 20px',
        fontSize: '14px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        fontFamily: '"Inter", sans-serif'
    }
};