import React, { useEffect, useState } from 'react';
import supabase from '../supabaseClient';
import './AdminRewards.css';

const styles = {
  container: {
    fontFamily: 'Inter, sans-serif',
    maxWidth: '1200px',
    margin: '30px auto',
    padding: '30px',
    background: '#f0f2f5',
    borderRadius: '15px',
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
    flexWrap: 'wrap',
    marginBottom: '20px'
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
    marginBottom: '10px'
  },
};

export default function AdminRewards() {
  const [rewards, setRewards] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [points, setPoints] = useState('');
  const [quantity, setQuantity] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [category, setCategory] = useState(''); // เพิ่มบรรทัดนี้
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editReward, setEditReward] = useState(null);

  useEffect(() => {
    fetchRewards();
    fetchSuppliers();
  }, []);

  const fetchRewards = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('rewards').select('*');
    if (error) {
      setError('ไม่สามารถโหลดข้อมูลรางวัลได้');
      console.error('Error fetching rewards:', error);
    } else {
      setRewards(data || []);
      setError('');
    }
    setLoading(false);
  };

  const fetchSuppliers = async () => {
    const { data, error } = await supabase.from('suppliers').select('*');
    if (error) {
      console.error('Error fetching suppliers:', error);
    } else {
      setSuppliers(data || []);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    let imageUrl = null;
    if (imageFile) {
      const { data, error } = await supabase.storage
        .from('images') // ใช้ชื่อ Bucket 'images'
        .upload(`rewards/public/${Date.now()}-${imageFile.name}`, imageFile);
      if (error) {
        setError('ไม่สามารถอัปโหลดรูปภาพได้');
        setLoading(false);
        console.error('Error uploading image:', error);
        return;
      }
      imageUrl = data.path;
    }

    // แก้ไข insert ให้รวม image_url ด้วย
    const { error: dbError } = await supabase.from('rewards').insert({
      name,
      description: desc,
      points_required: parseInt(points, 10),
      quantity_available: parseInt(quantity, 10),
      supplier_id: supplierId,
      image_url: imageUrl,// เพิ่ม image_url เข้าไป
      category// เพิ่ม category เข้าไป
    });

    if (dbError) {
      setError('ไม่สามารถเพิ่มรางวัลได้');
      console.error('Error adding reward:', dbError);
    } else {
      await fetchRewards();
      setImageFile(null); // เคลียร์ไฟล์ที่เลือก
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('คุณแน่ใจที่จะลบรางวัลนี้?')) {
      return;
    }
    setLoading(true);
    const { error } = await supabase.from('rewards').delete().eq('id', id);
    if (error) {
      setError('ไม่สามารถลบรางวัลได้');
      console.error('Error deleting reward:', error);
    } else {
      fetchRewards();
    }
    setLoading(false);
  };

  const handleEdit = (reward) => {
    setEditReward({ ...reward, points_required: String(reward.points_required), quantity_available: String(reward.quantity_available) });
    setEditOpen(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    let imageUrl = editReward.image_url;
    if (imageFile) {
      const { data, error } = await supabase.storage
        .from('images')
        .upload(`rewards/public/${Date.now()}-${imageFile.name}`, imageFile);
      if (error) {
        setError('ไม่สามารถอัปโหลดรูปภาพได้');
        setLoading(false);
        console.error('Error updating image:', error);
        return;
      }
      imageUrl = data.path;
    }

    const { error: dbError } = await supabase.from('rewards')
      .update({
        name: editReward.name,
        description: editReward.description,
        points_required: parseInt(editReward.points_required, 10),
        quantity_available: parseInt(editReward.quantity_available, 10),
        supplier_id: editReward.supplier_id,
        image_url: imageUrl,
        category: editReward.category
      })
      .eq('id', editReward.id);

    if (dbError) {
      setError('ไม่สามารถแก้ไขรางวัลได้');
      console.error('Error updating reward:', dbError);
    } else {
      await fetchRewards();
      setEditOpen(false);
      setImageFile(null); // <--- เพิ่มบรรทัดนี้เข้ามา
    }
    setLoading(false);
  };

  return (
    <div style={styles.container} className="adminrewards-container">
      <div style={styles.header} className="adminrewards-header">
        <h2 style={styles.h2} className="adminrewards-title">จัดการรางวัล</h2>
        <form onSubmit={handleAdd} style={styles.form} className="adminrewards-form">


          <input
            type="file" // เปลี่ยน type เป็น file
            accept="image/*" // กำหนดให้รับเฉพาะไฟล์รูปภาพ
            onChange={e => setImageFile(e.target.files[0])} // เก็บไฟล์ที่เลือกใน state
            style={styles.input}
            className="adminrewards-input"
            
          />
          <input
            type="text"
            placeholder="ชื่อรางวัล"
            value={name}
            onChange={e => setName(e.target.value)}
            style={styles.input}
            className="adminrewards-input"
            
            required
          />
          <input
            type="text"
            placeholder="รายละเอียด"
            value={desc}
            onChange={e => setDesc(e.target.value)}
            className="adminrewards-input"
            style={styles.input}
            
            required
          />
          <input
            type="number"
            placeholder="คะแนนที่ต้องใช้"
            value={points}
            onChange={e => setPoints(e.target.value)}
            style={styles.input}
            className="adminrewards-input"
            required
          />
          <input
            type="number"
            placeholder="จำนวนที่มี"
            value={quantity}
            onChange={e => setQuantity(e.target.value)}
            style={styles.input}
            className="adminrewards-input"
            required
          />
          <select
            value={supplierId}
            onChange={e => setSupplierId(e.target.value)}
            style={styles.input}
            className="adminrewards-input"
            required
          >
            <option value="">เลือกผู้สนับสนุน</option>
            {suppliers.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            style={styles.input}
            className="adminrewards-input"
            required
          >
            <option value="">เลือกประเภท</option>
            <option value="อาหารและเครื่องดื่ม">อาหารและเครื่องดื่ม</option>
            <option value="การศึกษา">การศึกษา</option>
            <option value="สินค้า">สินค้า</option>
          </select>

          <button type="submit" disabled={loading} style={styles.btnAdd} className="adminrewards-button">
            + เพิ่มรางวัล
          </button>
        </form>
        {error && <div style={styles.error}>{error}</div>}
      </div>
      <div style={styles.rewardsList} className="adminrewards-list">
        {loading ? (
          <p>กำลังโหลดข้อมูลรางวัล...</p>
        ) : rewards.length === 0 ? (
          <p>ไม่มีข้อมูลรางวัล</p>
        ) : (
          rewards.map((r) => (
            <div key={r.id} style={styles.card} className="adminrewards-card">
              {/* เพิ่มโค้ดส่วนนี้ */}
              {r.image_url && (
                <img
                  src={`https://plbzttdamhkttwbpwknu.supabase.co/storage/v1/object/public/images/${r.image_url}`}
                  alt={r.name}
                  style={{ width: '100%', height: '200px', objectFit: 'cover', borderRadius: '8px', marginBottom: '15px' }}
                />
              )}
              {/* จนถึงตรงนี้ */}
              <div style={styles.cardHeader}>
                <span style={styles.rewardName} className="adminrewards-card-title">{r.name}</span>
              </div>
              <div style={styles.cardBody}>
                <p style={styles.rewardDesc} className="adminrewards-card-description">{r.description}</p>
                <p className="adminrewards-card-price">คะแนนที่ต้องใช้: <b>{r.points_required}</b></p>
                <p>จำนวนที่มี: <b>{r.quantity_available}</b></p>
                <p>ผู้สนับสนุน: <b>{suppliers.find(s => s.id === r.supplier_id)?.name || '-'}</b></p>
                <p>ประเภท: <b>{r.category || '-'}</b></p>  {/* เพิ่มบรรทัดนี้ */}             
              </div>
              <div style={styles.cardFooter} className="adminrewards-card-actions">
                <button onClick={() => handleDelete(r.id)} style={styles.btnDelete} className="adminrewards-card-button">
                  ลบ
                </button>
                <button onClick={() => handleEdit(r)} style={styles.btnEdit} className="adminrewards-card-button">
                  แก้ไข
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      {/* Modal สำหรับแก้ไขรางวัล */}
      {editOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
        }}>
          <form onSubmit={handleUpdate} style={{
            background: '#fff', padding: 30, borderRadius: 12, minWidth: 350, boxShadow: '0 4px 24px rgba(0,0,0,0.12)'
          }}>
            <h3>แก้ไขรางวัล</h3>
            <input
              type="file"
              accept="image/*"
              onChange={e => setImageFile(e.target.files[0])}
              style={styles.input}
            className="adminrewards-input"
            />
            <input
              type="text"
              value={editReward?.name || ''}
              onChange={e => setEditReward({ ...editReward, name: e.target.value })}
              style={styles.input}
            className="adminrewards-input"
              required
            />
            <input
              type="text"
              value={editReward?.description || ''}
              onChange={e => setEditReward({ ...editReward, description: e.target.value })}
              style={styles.input}
            className="adminrewards-input"
              required
            />
            <input
              type="number"
              value={editReward?.points_required || ''}
              onChange={e => setEditReward({ ...editReward, points_required: e.target.value })}
              style={styles.input}
            className="adminrewards-input"
              required
            />
            <input
              type="number"
              value={editReward?.quantity_available || ''}
              onChange={e => setEditReward({ ...editReward, quantity_available: e.target.value })}
              style={styles.input}
            className="adminrewards-input"
              required
            />
            <select
              value={editReward?.supplier_id || ''}
              onChange={e => setEditReward({ ...editReward, supplier_id: e.target.value })}
              style={styles.input}
            className="adminrewards-input"
              required
            >
              <option value="">เลือกผู้สนับสนุน</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <select
              value={editReward?.category || ''}
              onChange={e => setEditReward({ ...editReward, category: e.target.value })}
              style={styles.input}
            className="adminrewards-input"
              required
            >
              <option value="">เลือกประเภท</option>
              <option value="อาหารและเครื่องดื่ม">อาหารและเครื่องดื่ม</option>
              <option value="การศึกษา">การศึกษา</option>
              <option value="สินค้า">สินค้า</option>
            </select>

            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button type="submit" style={styles.btnAdd} className="adminrewards-button" disabled={loading}>บันทึก</button>
              <button type="button" style={styles.btnDelete} onClick={() => setEditOpen(false)}>ยกเลิก</button>
            </div>
            {error && <div style={styles.error}>{error}</div>}
          </form>
        </div>
      )}
    </div>
  );
}
