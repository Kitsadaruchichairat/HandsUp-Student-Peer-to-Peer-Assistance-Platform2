import React, { useState, useEffect } from 'react';
import supabase from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import { FaBan } from 'react-icons/fa'; // import ไอคอนแบน

const ADMIN_EMAILS = ['admin@g.com']; // ⭐⭐ กำหนดอีเมล Admin ตรงนี้

export default function AdminUsers() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const checkAdminAndFetchUsers = async () => {
            setLoading(true);
            setError(null);

            try {
                const { data: { user }, error: authError } = await supabase.auth.getUser();
                if (authError || !user) {
                    navigate('/login');
                    return;
                }

                if (!ADMIN_EMAILS.includes(user.email)) {
                    navigate('/');
                    return;
                }

                const { data, error } = await supabase
                    .from('users')
                    .select('id, username, email, faculty, points');

                if (error) {
                    setError('Error fetching users: ' + error.message);
                } else {
                    const usersWithBanStatus = data.map(u => ({ ...u, is_banned: false }));
                    setUsers(usersWithBanStatus);
                }
            } catch (err) {
                console.error('Unexpected error:', err);
                setError('An unexpected error occurred.');
            } finally {
                setLoading(false);
            }
        };

        checkAdminAndFetchUsers();
    }, [navigate]);

    const handleBan = (userId) => {
        setUsers(prevUsers => 
            prevUsers.map(u => 
                u.id === userId ? { ...u, is_banned: !u.is_banned } : u
            )
        );
        const userToBan = users.find(u => u.id === userId);
        if (userToBan && !userToBan.is_banned) {
            alert(`ผู้ใช้ ${userToBan.username} ถูกแบนชั่วคราวแล้ว`);
        } else {
            alert(`ยกเลิกการแบนผู้ใช้ ${userToBan.username} แล้ว`);
        }
    };

    if (loading) {
        return <p style={styles.loading}>กำลังโหลดข้อมูลผู้ใช้...</p>;
    }

    if (error) {
        return <div style={styles.container}><p style={styles.error}>{error}</p></div>;
    }

    return (
        <div style={styles.container}>
            <h1 style={styles.title}>Users Management</h1>
            <p style={styles.subtitle}>จัดการผู้ใช้งานทั้งหมดในระบบ</p>
            {/* ✅ แก้ไข: เพิ่ม div ใหม่สำหรับ scrollable table */}
            <div style={styles.scrollableTable}>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={styles.th}>ID</th>
                            <th style={styles.th}>ชื่อผู้ใช้</th>
                            <th style={styles.th}>อีเมล</th>
                            <th style={styles.th}>สำนัก/คณะ</th>
                            <th style={styles.th}>แต้มสะสม</th>
                            <th style={styles.th}>การจัดการ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id} style={styles.tr}>
                                <td style={styles.td}>{user.id.substring(0, 8)}...</td>
                                <td style={styles.td}>{user.username}</td>
                                <td style={styles.td}>{user.email}</td>
                                <td style={styles.td}>{user.faculty || '-'}</td>
                                <td style={styles.td}>{user.points}</td>
                                <td style={styles.td}>
                                    <button
                                        onClick={() => handleBan(user.id)}
                                        style={{
                                            ...styles.actionButton,
                                            backgroundColor: user.is_banned ? '#4ade80' : '#ef4444',
                                        }}
                                    >
                                        <FaBan style={{ marginRight: '8px' }} />
                                        {user.is_banned ? 'ปลดแบน' : 'แบน'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

const styles = {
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
        fontSize: '2rem',
        fontWeight: '700',
        color: '#1f2937',
        marginBottom: '0.5rem',
    },
    subtitle: {
        fontSize: '1rem',
        color: '#6b7280',
        marginBottom: '2rem',
    },
    error: {
        color: '#dc2626',
        textAlign: 'center',
        marginTop: '2rem',
    },
    scrollableTable: {
        overflowY: 'auto',
        maxHeight: '700px', // กำหนดความสูงสูงสุดที่ต้องการ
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