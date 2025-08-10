import React, { useEffect, useState } from 'react'
import supabase from '../supabaseClient'
import { FaChartBar, FaUsers, FaGift, FaCog } from 'react-icons/fa'

export default function AdminRewards() {
  const [rewards, setRewards] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [points, setPoints] = useState('')
  const [quantity, setQuantity] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [editReward, setEditReward] = useState(null)

  useEffect(() => {
    if (localStorage.getItem('admin_logged_in') !== 'true') {
      window.location.href = '/admin/login'
    }
    fetchRewards()
    fetchSuppliers()
  }, [])

  const fetchRewards = async () => {
    const { data, error } = await supabase.from('rewards').select('*')
    console.log('rewards data:', data)
    if (error) {
      setError('ไม่สามารถโหลดข้อมูลรางวัลได้')
    } else {
      setRewards(data || [])
      setError('')
    }
  }

  const fetchSuppliers = async () => {
    const { data, error } = await supabase.from('suppliers').select('*')
    setSuppliers(data || [])
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.from('rewards').insert({
      name,
      description: desc,
      points_required: parseInt(points),
      quantity_available: parseInt(quantity),
      supplier_id: supplierId
    })
    if (error) {
      setError('ไม่สามารถเพิ่มรางวัลได้')
    } else {
      setName('')
      setDesc('')
      setPoints('')
      setQuantity('')
      setSupplierId('')
      fetchRewards()
    }
    setLoading(false)
  }

  const handleDelete = async (id) => {
    const { error } = await supabase.from('rewards').delete().eq('id', id)
    if (error) {
      setError('ไม่สามารถลบรางวัลได้')
    } else {
      fetchRewards()
    }
  }

  // เปิด modal แก้ไข
  const handleEdit = (reward) => {
    setEditReward(reward)
    setEditOpen(true)
  }

  // อัพเดทข้อมูลรางวัล
  const handleUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.from('rewards')
      .update({
        name: editReward.name,
        description: editReward.description,
        points_required: parseInt(editReward.points_required),
        quantity_available: parseInt(editReward.quantity_available),
        supplier_id: editReward.supplier_id
      })
      .eq('id', editReward.id)
    if (error) {
      setError('ไม่สามารถแก้ไขรางวัลได้')
    } else {
      setEditOpen(false)
      setEditReward(null)
      fetchRewards()
    }
    setLoading(false)
  }

  // เมนู sidebar
  const menu = [
    { label: 'Dashboard', icon: <FaChartBar />, path: '/HomeAdmin' },
    { label: 'จัดการผู้ใช้', icon: <FaUsers />, path: '/admin/users' },
    { label: 'จัดการรางวัล', icon: <FaGift />, path: '/admin/rewards' },
    { label: 'ภารกิจ/ดูรายงาน', icon: <FaChartBar />, path: '/admin/missions' },
    { label: 'ตั้งค่า', icon: <FaCog />, path: '/admin/settings' }
  ]

  const activePath = window.location.pathname

  return (
    <div style={styles.layout}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarTitle}>HandsUp Admin</div>
        <nav style={styles.menu}>
          {menu.map(item => (
            <div
              key={item.label}
              style={styles.menuItem(activePath === item.path)}
              onClick={() => window.location.href = item.path}
            >
              {item.icon}
              <span style={{ marginLeft: 8 }}>{item.label}</span>
            </div>
          ))}
        </nav>
      </aside>
      {/* Content ฝั่งขวา */}
      <main style={styles.main}>
        <div style={styles.container}>
          <div style={styles.header}>
            <h2 style={styles.h2}>จัดการรางวัล</h2>
            <form onSubmit={handleAdd} style={styles.form}>
              <input
                type="text"
                placeholder="ชื่อรางวัล"
                value={name}
                onChange={e => setName(e.target.value)}
                style={styles.input}
                required
              />
              <input
                type="text"
                placeholder="รายละเอียด"
                value={desc}
                onChange={e => setDesc(e.target.value)}
                style={styles.input}
                required
              />
              <input
                type="number"
                placeholder="คะแนนที่ต้องใช้"
                value={points}
                onChange={e => setPoints(e.target.value)}
                style={styles.input}
                required
              />
              <input
                type="number"
                placeholder="จำนวนที่มี"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                style={styles.input}
                required
              />
              <select
                value={supplierId}
                onChange={e => setSupplierId(e.target.value)}
                style={styles.input}
                required
              >
                <option value="">เลือกผู้สนับสนุน</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <button type="submit" disabled={loading} style={styles.btnAdd}>
                + เพิ่มรางวัล
              </button>
            </form>
            {error && <div style={styles.error}>{error}</div>}
          </div>
          <div style={styles.rewardsList}>
            {rewards.length === 0 && <p>ไม่มีข้อมูลรางวัล</p>}
            {rewards.map((r) => (
              <div key={r.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <span style={styles.rewardName}>{r.name}</span>
                </div>
                <div style={styles.cardBody}>
                  <p style={styles.rewardDesc}>{r.description}</p>
                  <p>คะแนนที่ต้องใช้: <b>{r.points_required}</b></p>
                  <p>จำนวนที่มี: <b>{r.quantity_available}</b></p>
                  <p>ผู้สนับสนุน: <b>{suppliers.find(s => s.id === r.supplier_id)?.name || '-'}</b></p>
                </div>
                <div style={styles.cardFooter}>
                  <button onClick={() => handleDelete(r.id)} style={styles.btnDelete}>
                    ลบ
                  </button>
                  <button onClick={() => handleEdit(r)} style={styles.btnEdit}>
                    แก้ไข
                  </button>
                </div>
              </div>
            ))}
          </div>
          {/* Modal สำหรับแก้ไขรางวัล */}
          {editOpen && (
            <div style={{
              position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
              background: 'rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <form onSubmit={handleUpdate} style={{
                background: '#fff', padding: 30, borderRadius: 12, minWidth: 350, boxShadow: '0 4px 24px rgba(0,0,0,0.12)'
              }}>
                <h3>แก้ไขรางวัล</h3>
                <input
                  type="text"
                  value={editReward.name}
                  onChange={e => setEditReward({ ...editReward, name: e.target.value })}
                  style={styles.input}
                  required
                />
                <input
                  type="text"
                  value={editReward.description}
                  onChange={e => setEditReward({ ...editReward, description: e.target.value })}
                  style={styles.input}
                  required
                />
                <input
                  type="number"
                  value={editReward.points_required}
                  onChange={e => setEditReward({ ...editReward, points_required: e.target.value })}
                  style={styles.input}
                  required
                />
                <input
                  type="number"
                  value={editReward.quantity_available}
                  onChange={e => setEditReward({ ...editReward, quantity_available: e.target.value })}
                  style={styles.input}
                  required
                />
                <select
                  value={editReward.supplier_id}
                  onChange={e => setEditReward({ ...editReward, supplier_id: e.target.value })}
                  style={styles.input}
                  required
                >
                  <option value="">เลือกผู้สนับสนุน</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  <button type="submit" style={styles.btnAdd} disabled={loading}>บันทึก</button>
                  <button type="button" style={styles.btnDelete} onClick={() => setEditOpen(false)}>ยกเลิก</button>
                </div>
                {error && <div style={styles.error}>{error}</div>}
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

const styles = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    background: '#f7fafd'
  },
  sidebar: {
    width: '220px',
    background: '#fff',
    boxShadow: '2px 0 8px rgba(60,72,88,0.08)',
    padding: '32px 0 0 0',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  sidebarTitle: {
    fontWeight: 'bold',
    fontSize: '20px',
    color: '#222',
    marginBottom: '32px',
    paddingLeft: '32px'
  },
  menu: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  menuItem: isActive => ({
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 32px',
    fontSize: '16px',
    color: isActive ? '#1976d2' : '#374151',
    background: isActive ? '#eaf2fd' : 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: isActive ? 'bold' : 'normal'
  }),
  main: {
    flex: 1,
    padding: '32px 40px'
  },
  container: {
    maxWidth: '1200px',
    margin: '30px auto',
    padding: '30px',
    background: '#f0f2f5',
    borderRadius: '15px',
    fontFamily: 'Arial, sans-serif',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginBottom: '20px',
  },
  h2: {
    fontSize: '24px',
    color: '#333',
  },
  form: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap'
  },
  input: {
    padding: '10px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    fontSize: '16px',
    width: '200px',
  },
  btnAdd: {
    background: '#4CAF50',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 20px',
    fontSize: '16px',
    cursor: 'pointer',
  },
  rewardsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
  },
  card: {
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    padding: '20px',
  },
  cardHeader: {
    marginBottom: '10px',
  },
  rewardName: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  cardBody: {
    marginBottom: '15px',
  },
  rewardDesc: {
    fontSize: '16px',
    color: '#7f8c8d',
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
  },
  btnDelete: {
    background: '#e74c3c',
    color: '#fff',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    border: 'none'
  },
  btnEdit: {
    background: '#f39c12',
    color: '#fff',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    border: 'none'
  },
  error: {
    color: 'red',
    marginTop: '10px',
  },
}