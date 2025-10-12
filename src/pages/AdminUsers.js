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
    // ✅ 1. แก้ไข: เพิ่มฟังก์ชันสำหรับดึงข้อมูลผู้ใช้ (รวม account_status)
    const fetchUsers = async () => {
        const { data, error } = await supabase
            .from('users')
            .select('id, username, email, faculty, points, account_status'); // <--- ดึง account_status

        if (error) {
            throw new Error('Error fetching users: ' + error.message);
        }
        return data;
    };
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

                const data = await fetchUsers();
                setUsers(data); // ใช้งาน account_status ที่ดึงมา
            } catch (err) {
                console.error('Unexpected error:', err);
                setError(err.message || 'An unexpected error occurred.');
            } finally {
                setLoading(false);
            }
        };

        checkAdminAndFetchUsers();
    }, [navigate]);

    // ✅ ฟังก์ชัน handleBan ที่แก้ไขเพื่อทำงานกับฐานข้อมูล
    const handleBan = async (userId) => {
        const userToUpdate = users.find(u => u.id === userId);
        if (!userToUpdate) return;

        // ตรวจสอบสถานะปัจจุบันโดยใช้ account_status
        const isCurrentlyBanned = userToUpdate.account_status === 'banned';

        // กำหนดสถานะใหม่: ถ้าถูกแบนอยู่ (banned) ให้เปลี่ยนเป็น 'active', 
        // ถ้าไม่ถูกแบน (active/suspended) ให้เปลี่ยนเป็น 'banned'
        const newStatus = isCurrentlyBanned ? 'active' : 'banned';
        const action = isCurrentlyBanned ? 'ปลดแบน' : 'แบน';

        try {
            // 1. อัปเดตสถานะในฐานข้อมูล Supabase
            const { error } = await supabase
                .from('users')
                .update({ account_status: newStatus }) // อัปเดตคอลัมน์ account_status
                .eq('id', userId);

            if (error) {
                throw new Error(error.message);
            }

            // 2. อัปเดตสถานะใน UI ทันที
            setUsers(prevUsers =>
                prevUsers.map(u =>
                    u.id === userId ? { ...u, account_status: newStatus } : u // อัปเดต account_status
                )
            );

            // 3. แสดง Alert ตามสถานะที่เปลี่ยนแปลง
            alert(`${action}ผู้ใช้ ${userToUpdate.username} เรียบร้อยแล้ว`);

        } catch (err) {
            console.error(`Error ${action} user:`, err);
            alert(`เกิดข้อผิดพลาดในการ${action}ผู้ใช้: ${err.message}`);
        }
    };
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
                            <th style={styles.th}>สถานะ</th>
                            <th style={styles.th}>การจัดการ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => {
                            // ✅ 1. คำนวณสถานะและสีปุ่มจาก account_status
                            const isBanned = user.account_status === 'banned';
                            const buttonText = isBanned ? 'ปลดแบน' : 'แบน';
                            const buttonColor = isBanned ? '#4ade80' : '#ef4444';

                            // ❌ โค้ดเดิมมี Syntax Error
                            // const statusText = user.account_status === 'banned' ?

                            // ✅ แก้ไข Syntax Error และ Logic การแสดงผลสถานะ
                            const statusText = user.account_status === 'banned' ? 'ถูกแบน' : (user.account_status === 'suspended' ? 'ระงับ' : 'ปกติ');

                            return ( // ต้องมี 'return' เพื่อให้ map แสดงผล
                                <tr key={user.id} style={styles.tr}>
                                    <td style={styles.td}>{user.id.substring(0, 8)}...</td>
                                    <td style={styles.td}>{user.username}</td>
                                    <td style={styles.td}>{user.email}</td>
                                    <td style={styles.td}>{user.faculty || '-'}</td>
                                    <td style={styles.td}>{user.points}</td>
                                    {/* ✅ เพิ่มการแสดงสถานะบัญชี */}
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