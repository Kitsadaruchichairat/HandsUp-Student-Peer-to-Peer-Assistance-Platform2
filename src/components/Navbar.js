import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import logo from '../asset/lg.png'
import supabase from '../supabaseClient'
import './Navbar.css'

export default function Navbar({ onLogout }) {
  const navigate = useNavigate();
  const [notificationCount, setNotificationCount] = useState(0);
  const [currentUserId, setCurrentUserId] = useState(null);
  // เพิ่มส่วนใหม่สำหรับ dropdown
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const dropdownRef = useRef(null);
  // เพิ่ม state สำหรับ mobile menu
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ฟังก์ชันดึงจำนวนการแจ้งเตือน (เดิม)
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

  // ฟังก์ชันใหม่: ดึงการแจ้งเตือนสำหรับ dropdown
  const fetchNotifications = async () => {
    if (!currentUserId || loadingNotifications) return;

    setLoadingNotifications(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', currentUserId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!error) {
        setNotifications(data || []);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // ฟังก์ชันใหม่: ทำเครื่องหมายว่าอ่านแล้ว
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
        setNotificationCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  // ฟังก์ชันใหม่: ทำเครื่องหมายทั้งหมดว่าอ่านแล้ว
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
        setNotificationCount(0);
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  // ฟังก์ชันใหม่: จัดการคลิกการแจ้งเตือน
  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    setShowDropdown(false);
    if (notification.type === 'expiration') {
      navigate(`/task-accept/${notification.task_id}`);
    }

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

  // ฟังก์ชันใหม่: จัดการคลิกปุ่มกระดิ่ง
  const handleBellClick = () => {
    setShowDropdown(!showDropdown);
    if (!showDropdown) {
      fetchNotifications();
    }
  };

  // ฟังก์ชันใหม่: ปิด dropdown เมื่อคลิกข้างนอก
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // ฟังก์ชันใหม่: Format เวลา
  const formatTime = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diff = now - date;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'เมื่อสักครู่';
    if (minutes < 60) return `${minutes}น`;
    if (hours < 24) return `${hours}ช`;
    if (days < 7) return `${days}ว`;

    return date.toLocaleDateString('th-TH');
  };

  // ฟังก์ชันใหม่: รับไอคอน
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
            console.log('🔔 New notification received:', payload);
            setNotificationCount(prev => prev + 1);
            // อัพเดท dropdown ถ้าเปิดอยู่
            if (showDropdown) {
              fetchNotifications();
            }
          }
        )
        .on('postgres_changes',
          {
            event: 'UPDATE',
            table: 'notifications',
            filter: `user_id=eq.${currentUserId}`
          },
          (payload) => {
            console.log('🔔 Notification updated:', payload);
            // ถ้าทำเครื่องหมายว่าอ่านแล้ว ลดจำนวน
            if (payload.new.is_read && !payload.old.is_read) {
              setNotificationCount(prev => Math.max(0, prev - 1));
            }
            // อัพเดท dropdown ถ้าเปิดอยู่
            if (showDropdown) {
              fetchNotifications();
            }
          }
        )
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [currentUserId, showDropdown]);

  return (
    <div style={styles.navbar}>
      <img src={logo} alt="logo" style={styles.logo} />

      {/* Desktop Menu */}
      <div style={styles.menu} className="navbar-menu">
        <Link to="/home" style={styles.menuItem}>กระดานภารกิจ</Link>
        <Link to="/post-task" style={styles.menuItem}>โพสต์ภารกิจ</Link>
        <Link to="/my-tasks" style={styles.menuItem}>ภารกิจของฉัน</Link>
        <Link to="/rewards" style={styles.menuItem}>แต้ม & รางวัล</Link>
        <Link to="/profile" style={styles.menuItem}>โปรไฟล์</Link>
      </div>

      {/* Desktop Right Section */}
      <div style={styles.right} className="navbar-right">
        <input type="text" placeholder="ค้นหา..." style={styles.search} className="navbar-search" />

        {/* ส่วนที่แก้ใหม่: กระดิ่งพร้อม Dropdown */}
        <div style={styles.notificationWrapper} ref={dropdownRef}>
          <button
            style={styles.bell}
            className="navbar-bell"
            onClick={handleBellClick}
            title="การแจ้งเตือน"
          >
            🔔
            {notificationCount > 0 && (
              <span style={styles.notificationBadge}>
                {notificationCount > 99 ? '99+' : notificationCount}
              </span>
            )}
          </button>

          {/* Dropdown Menu */}
          {showDropdown && (
            <div style={styles.dropdown}>
              <div style={styles.dropdownHeader}>
                <h3 style={styles.dropdownTitle}>การแจ้งเตือน</h3>
                {notificationCount > 0 && (
                  <button
                    style={styles.markAllBtn}
                    onClick={markAllAsRead}
                  >
                    ทำเครื่องหมายทั้งหมด
                  </button>
                )}
              </div>

              <div className="navbar-dropdown-container">
                {loadingNotifications ? (
                  <div style={styles.loadingState}>
                    <div style={styles.spinner}></div>
                    <p>กำลังโหลด...</p>
                  </div>
                ) : notifications.length === 0 ? (
                  <div style={styles.emptyState}>
                    <div style={styles.emptyIcon}>🔔</div>
                    <p style={styles.emptyText}>ไม่มีการแจ้งเตือน</p>
                    <small style={styles.emptySubtext}>
                      คุณยังไม่มีการแจ้งเตือนใดๆ
                    </small>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      style={{
                        ...styles.notificationItem,
                        backgroundColor: notification.is_read ? '#ffffff' : '#f0f9ff'
                      }}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div style={styles.notifIcon}>
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div style={styles.notifContent}>
                        <div style={styles.notifTitle}>
                          {notification.title}
                          {!notification.is_read && (
                            <div style={styles.unreadDot}></div>
                          )}
                        </div>
                        <div style={styles.notifMessage}>
                          {notification.message}
                        </div>
                        <div style={styles.notifTime}>
                          {formatTime(notification.created_at)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {notifications.length > 0 && (
                <div style={styles.dropdownFooter}>
                  <button
                    style={styles.viewAllBtn}
                    onClick={() => {
                      setShowDropdown(false);
                      navigate('/notifications');
                    }}
                  >
                    ดูการแจ้งเตือนทั้งหมด
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button style={styles.logout} className="navbar-logout" onClick={onLogout}>ออกจากระบบ</button>
      </div>

      {/* Mobile Menu Button */}
      <button 
        style={styles.mobileMenuButton}
        className="navbar-mobile-menu-button"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        ☰
      </button>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div style={styles.mobileMenu} className="navbar-mobile-menu">
          <div style={styles.mobileMenuContent}>
            <input type="text" placeholder="ค้นหา..." style={styles.mobileSearch} />
            
            <Link to="/home" style={styles.mobileMenuItem} className="navbar-mobile-menu-item" onClick={() => setIsMobileMenuOpen(false)}>
              กระดานภารกิจ
            </Link>
            <Link to="/post-task" style={styles.mobileMenuItem} className="navbar-mobile-menu-item" onClick={() => setIsMobileMenuOpen(false)}>
              โพสต์ภารกิจ
            </Link>
            <Link to="/my-tasks" style={styles.mobileMenuItem} className="navbar-mobile-menu-item" onClick={() => setIsMobileMenuOpen(false)}>
              ภารกิจของฉัน
            </Link>
            <Link to="/rewards" style={styles.mobileMenuItem} className="navbar-mobile-menu-item" onClick={() => setIsMobileMenuOpen(false)}>
              แต้ม & รางวัล
            </Link>
            <Link to="/profile" style={styles.mobileMenuItem} className="navbar-mobile-menu-item" onClick={() => setIsMobileMenuOpen(false)}>
              โปรไฟล์
            </Link>
            
            <div style={styles.mobileNotificationSection}>
              <button
                style={styles.mobileBell}
                className="navbar-mobile-bell"
                onClick={handleBellClick}
                title="การแจ้งเตือน"
              >
                🔔 การแจ้งเตือน
                {notificationCount > 0 && (
                  <span style={styles.mobileNotificationBadge}>
                    {notificationCount > 99 ? '99+' : notificationCount}
                  </span>
                )}
              </button>
            </div>
            
            <button style={styles.mobileLogout} onClick={onLogout}>
              ออกจากระบบ
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  navbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    // *** แก้ไข: ปรับเป็น #E06C31 ตามที่ร้องขอ ***
    backgroundColor: '#E06C31',
    padding: '10px 20px',
    color: '#fff',
    fontFamily: 'Inter, sans-serif',
  },
  logo: {
    height: '40px',
    cursor: 'pointer'
  },
  menu: {
    display: 'flex',
    gap: '15px',
  },
  menuItem: {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '16px',
    cursor: 'pointer',
    textDecoration: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    transition: 'background-color 0.2s ease',
  },
  right: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  search: {
    padding: '6px 10px',
    borderRadius: '5px',
    border: 'none',
    fontSize: '14px',
    outline: 'none'
  },
  // ส่วนใหม่: Notification Wrapper
  notificationWrapper: {
    position: 'relative'
  },
  bell: {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '18px',
    cursor: 'pointer',
    position: 'relative',
    padding: '8px 12px',
    borderRadius: '6px',
    transition: 'background-color 0.2s ease'
  },
  notificationBadge: {
    position: 'absolute',
    top: '4px',
    right: '6px',
    // *** ไม่มีการแก้ไข: คงเป็นสีแดง/ส้มเดิม (#EF4444) ***
    backgroundColor: '#EF4444',
    color: '#ffffff',
    fontSize: '10px',
    fontWeight: '700',
    padding: '2px 6px',
    borderRadius: '999px',
    minWidth: '16px',
    height: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 4px rgba(239, 68, 68, 0.3)',
    animation: 'pulse 2s infinite'
  },
  '@keyframes pulse': {
    '0%, 100%': { transform: 'scale(1)' },
    '50%': { transform: 'scale(1.1)' }
  },
  // ส่วนใหม่: Dropdown Styles
  dropdown: {
    position: 'absolute',
    top: '100%',
    right: '0',
    width: '380px',
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
    border: '1px solid #e5e7eb',
    marginTop: '8px',
    overflow: 'hidden',
    zIndex: 1000
  },
  dropdownHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '1px solid #f1f5f9',
    backgroundColor: '#f8fafc'
  },
  dropdownTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#0f172a',
    margin: 0
  },
  markAllBtn: {
    background: 'none',
    border: 'none',
    color: '#3b82f6',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: '4px'
  },
  dropdownContent: {
    maxHeight: '400px',
    overflowY: 'auto'
  },
  loadingState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '40px 20px',
    color: '#64748b'
  },
  spinner: {
    width: '24px',
    height: '24px',
    border: '2px solid #e5e7eb',
    borderTop: '2px solid #3b82f6',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '12px'
  },
  '@keyframes spin': {
    '0%': { transform: 'rotate(0deg)' },
    '100%': { transform: 'rotate(360deg)' }
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '40px 20px',
    textAlign: 'center'
  },
  emptyIcon: {
    fontSize: '40px',
    marginBottom: '12px',
    opacity: 0.5
  },
  emptyText: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#374151',
    margin: '0 0 8px 0'
  },
  emptySubtext: {
    fontSize: '14px',
    color: '#9ca3af'
  },
  notificationItem: {
    display: 'flex',
    padding: '16px 20px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    borderBottom: '1px solid #f8fafc'
  },
  notifIcon: {
    fontSize: '20px',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: '50%',
    marginRight: '12px',
    flexShrink: 0
  },
  notifContent: {
    flex: 1,
    minWidth: 0
  },
  notifTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: '4px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  unreadDot: {
    width: '6px',
    height: '6px',
    backgroundColor: '#3b82f6',
    borderRadius: '50%',
    flexShrink: 0
  },
  notifMessage: {
    fontSize: '13px',
    color: '#64748b',
    lineHeight: '1.4',
    marginBottom: '4px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  notifTime: {
    fontSize: '12px',
    color: '#94a3b8'
  },
  dropdownFooter: {
    padding: '12px 20px',
    borderTop: '1px solid #f1f5f9',
    backgroundColor: '#f8fafc',
    textAlign: 'center'
  },
  viewAllBtn: {
    background: 'none',
    border: 'none',
    color: '#3b82f6',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: '8px 16px',
    borderRadius: '6px',
    width: '100%'
  },
  logout: {
    // *** ไม่มีการแก้ไข: คงเป็นสีแดง/ส้มเดิม (#EF4444) ***
    background: '#EF4444',
    border: 'none',
    color: '#fff',
    padding: '6px 12px',
    borderRadius: '5px',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease'
  },
  // Mobile Menu Styles
  mobileMenuButton: {
    display: 'none',
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '24px',
    cursor: 'pointer',
    padding: '8px',
    borderRadius: '4px',
    transition: 'background-color 0.2s ease'
  },
  mobileMenu: {
    position: 'fixed',
    top: '60px',
    left: 0,
    right: 0,
    // *** แก้ไข: ปรับเป็น #E06C31 ตามที่ร้องขอ ***
    backgroundColor: '#E06C31',
    zIndex: 1000,
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
  },
  mobileMenuContent: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  mobileSearch: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    fontSize: '14px',
    outline: 'none',
    marginBottom: '8px'
  },
  mobileMenuItem: {
    color: '#fff',
    textDecoration: 'none',
    padding: '12px 16px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '500',
    transition: 'background-color 0.2s ease',
    display: 'block'
  },
  mobileNotificationSection: {
    margin: '8px 0',
    padding: '8px 0',
    borderTop: '1px solid rgba(255,255,255,0.2)',
    borderBottom: '1px solid rgba(255,255,255,0.2)'
  },
  mobileBell: {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '12px 16px',
    borderRadius: '8px',
    width: '100%',
    textAlign: 'left',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    transition: 'background-color 0.2s ease'
  },
  mobileNotificationBadge: {
    // *** ไม่มีการแก้ไข: คงเป็นสีแดง/ส้มเดิม (#EF4444) ***
    backgroundColor: '#EF4444',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: '700',
    padding: '2px 8px',
    borderRadius: '12px',
    minWidth: '20px',
    height: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  mobileLogout: {
    // *** ไม่มีการแก้ไข: คงเป็นสีแดง/ส้มเดิม (#EF4444) ***
    background: '#EF4444',
    border: 'none',
    color: '#fff',
    padding: '12px 16px',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer',
    fontWeight: '500',
    marginTop: '8px'
  },
}