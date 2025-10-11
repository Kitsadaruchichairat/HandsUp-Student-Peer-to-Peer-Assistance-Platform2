import React, { useEffect, useState } from 'react';
import supabase from '../supabaseClient';
import { FaUsers, FaGift, FaChartBar, FaUserShield } from 'react-icons/fa';
import './AdminHome.css';

const styles = {
  container: {
    fontFamily: 'Inter, sans-serif'
  },
  dashboardTitle: {
    fontWeight: 'bold',
    fontSize: '22px',
    marginBottom: '4px',
    color: '#222'
  },
  dashboardSubtitle: {
    color: '#374151',
    marginBottom: '24px'
  },
  cardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '24px'
  },
  card: {
    background: '#fff',
    borderRadius: '14px',
    boxShadow: '0 4px 16px rgba(60,72,88,0.08)',
    padding: '22px 18px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  },
  cardTitle: {
    fontWeight: 'bold',
    fontSize: '16px',
    marginBottom: '6px'
  },
  cardValue: {
    fontWeight: 'bold',
    fontSize: '22px',
    marginBottom: '2px'
  }
};

export default function AdminHome() {
  const [counts, setCounts] = useState({ users: 0, reports: 0, userReports: 0, rewards: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCounts();
  }, []);

  const fetchCounts = async () => {
    try {
      
      const { count: users, error: usersError  } = await supabase.from('users').select('*', { count: 'exact', head: true });
      if (usersError) {
      console.error('Error fetching users:', usersError);
    } else {
      console.log('Fetched user count:', users);
    }
      
      const { count: reports } = await supabase.from('reports').select('*', { count: 'exact', head: true });
      
      const { count: userReports } = await supabase.from('user_reports').select('*', { count: 'exact', head: true });
      
      const { count: rewards } = await supabase.from('rewards').select('*', { count: 'exact', head: true });
      
      setCounts({
        users,
        reports,
        userReports,
        rewards
      });
      
    } catch (error) {
      console.error('Error fetching dashboard counts:', error);
    } finally {
      setLoading(false);
    }
  };

  const dashboardCards = [
    { icon: <FaUsers color="#E06C31" />, title: 'จำนวนผู้ใช้งานทั้งหมด', value: loading ? '...' : `${counts.users || 0} คน` },
    { icon: <FaChartBar color="#E06C31" />, title: 'ภารกิจที่ถูกรายงาน', value: loading ? '...' : `${counts.reports || 0} ภารกิจ` },
    { icon: <FaUserShield color="#E06C31" />, title: 'ผู้ใช้ที่ถูกรายงาน', value: loading ? '...' : `${counts.userReports || 0} คน` },
    { icon: <FaGift color="#E06C31" />, title: 'ของรางวัล', value: loading ? '...' : `${counts.rewards || 0} ชิ้น` }
  ];

  return (
    <div style={styles.container} className="adminhome-container">
      <div style={styles.dashboardTitle} className="adminhome-dashboard-title">Dashboard</div>
      <div style={styles.dashboardSubtitle} className="adminhome-dashboard-subtitle">ภาพรวมระบบ HandsUp</div>
      {loading ? (
        <div style={{ textAlign: 'center', padding: '50px' }}>กำลังโหลดข้อมูล...</div>
      ) : (
        <div style={styles.cardGrid} className="adminhome-card-grid">
          {dashboardCards.map(card => (
            <div key={card.title} style={styles.card} className="adminhome-card">
              <div style={{ marginBottom: 8 }} className="adminhome-card-icon">{card.icon}</div>
              <div style={styles.cardTitle} className="adminhome-card-title">{card.title}</div>
              <div style={styles.cardValue} className="adminhome-card-value">{card.value}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}