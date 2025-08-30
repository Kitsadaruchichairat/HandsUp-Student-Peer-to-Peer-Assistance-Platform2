// src/components/TaskDetailsModal.jsx
import React from "react";

export default function TaskDetailsModal({ task, onClose }) {
  if (!task) return null;

  const formatDate = (d) => {
    if (!d) return "-";
    try {
      return new Date(d).toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return d;
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* ปุ่มปิด */}
        <button style={styles.closeBtn} onClick={onClose}>
          ✖
        </button>

        <h2 style={styles.title}>รายละเอียดภารกิจ</h2>
        <hr style={styles.hr} />

        {/* รูปภาพ */}
        {task.image_urls && task.image_urls.length > 0 && (
          <img src={task.image_urls[0]} alt="post" style={styles.image} />
        )}

        {/* Badge */}
        <div style={styles.badges}>
          <span style={{ ...styles.badge, background: "#E7F1FF", color: "#1D4ED8" }}>
            เปิดรับสมัคร
          </span>
          <span
            style={{
              ...styles.badge,
              background:
                task.urgency === "ด่วน"
                  ? "#FEE2E2"
                  : task.urgency === "ปานกลาง"
                  ? "#FEF3C7"
                  : "#DCFCE7",
              color:
                task.urgency === "ด่วน"
                  ? "#B91C1C"
                  : task.urgency === "ปานกลาง"
                  ? "#92400E"
                  : "#166534",
            }}
          >
            {task.urgency || "ไม่ด่วน"}
          </span>
        </div>

        {/* Title */}
        <h3 style={styles.taskTitle}>{task.title}</h3>

        {/* Description */}
        <p style={styles.desc}>{task.description}</p>

        {/* Tag */}
        <div style={styles.tags}>
          {task.category && <span style={styles.tag}>#{task.category}</span>}
          {task.faculty && <span style={styles.tag}>#{task.faculty}</span>}
          {Array.isArray(task.tags)
            ? task.tags.map((t, i) => (
                <span key={i} style={styles.tag}>
                  #{t}
                </span>
              ))
            : typeof task.tags === "string" &&
              task.tags.split(",").map((t, i) => (
                <span key={i} style={styles.tag}>
                  #{t.trim()}
                </span>
              ))}
        </div>

        {/* Info */}
        <div style={styles.info}>
          <div>
            <strong>สิ้นสุด:</strong> {formatDate(task.deadline)}
          </div>
          <div>
            <strong>แต้ม:</strong> {task.reward_points || 0}
          </div>
        </div>

        {/* ปุ่มปิด */}
        <div style={styles.actions}>
          <button style={styles.closeButton} onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.4)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10000,
  },
  modal: {
    background: "#fff",
    borderRadius: "16px",
    padding: "24px",
    maxWidth: "480px",
    width: "90%",
    position: "relative",
    boxShadow: "0 6px 20px rgba(0,0,0,0.1)",
  },
  closeBtn: {
    position: "absolute",
    top: "16px",
    right: "20px",
    border: "none",
    background: "transparent",
    fontSize: "20px",
    cursor: "pointer",
  },
  title: { fontSize: "22px", marginBottom: "12px" },
  hr: { border: "none", borderTop: "1px solid #e2e8f0", marginBottom: "16px" },
  image: {
    width: "100%",
    borderRadius: "12px",
    marginBottom: "16px",
    objectFit: "cover",
    maxHeight: "260px",
  },
  badges: { display: "flex", gap: "8px", marginBottom: "12px" },
  badge: {
    fontSize: "14px",
    fontWeight: 600,
    padding: "4px 10px",
    borderRadius: "999px",
  },
  taskTitle: { fontSize: "18px", fontWeight: 700, marginBottom: "12px" },
  desc: { fontSize: "15px", color: "#475569", marginBottom: "16px" },
  tags: { display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "16px" },
  tag: {
    background: "#f3f4f6",
    border: "1px solid #e5e7eb",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "13px",
    color: "#334155",
  },
  info: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "14px",
    marginBottom: "20px",
    color: "#334155",
  },
  actions: { display: "flex", justifyContent: "flex-end" },
  closeButton: {
    background: "#f1f5f9",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "10px 18px",
    cursor: "pointer",
    fontWeight: 600,
  },
};
