// ✅ Chats.js
import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { useNavigate } from "react-router-dom";
import supabase from "../supabaseClient";
import './Chats.css';

export default function Chats() {
  const navigate = useNavigate();
  const [currentUserId, setCurrentUserId] = useState(null);
  const [chatUsers, setChatUsers] = useState([]);

  // ✅ โหลด user ปัจจุบัน
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("users")
          .select("id")
          .eq("auth_id", user.id)
          .single();
        setCurrentUserId(data?.id);
      }
    };
    getUser();
  }, []);

  // ✅ ฟังก์ชันดึงห้องแชท
  const fetchChats = async () => {
    if (!currentUserId) return;

    const { data, error } = await supabase
      .from("messages")
      .select("sender_id, receiver_id, message, created_at")
      .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching chats:", error);
      return;
    }

    // ✅ จัดกลุ่มตาม partnerId (ดึงข้อความล่าสุด)
    const partners = {};
    data.forEach((msg) => {
      const partnerId =
        msg.sender_id === currentUserId ? msg.receiver_id : msg.sender_id;
      if (
        !partners[partnerId] ||
        new Date(msg.created_at) > new Date(partners[partnerId].lastMessageAt)
      ) {
        partners[partnerId] = {
          lastMessage: msg.message,
          lastMessageAt: msg.created_at,
        };
      }
    });

    // ✅ แปลงเป็น array
    setChatUsers(
      Object.keys(partners).map((id) => ({
        id,
        lastMessage: partners[id].lastMessage,
        lastMessageAt: partners[id].lastMessageAt,
      }))
    );
  };

  // ✅ โหลดครั้งแรก + subscribe realtime
  useEffect(() => {
    if (!currentUserId) return;

    fetchChats();

    // realtime subscribe
    const channel = supabase
      .channel("chats-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => {
          fetchChats(); // โหลดใหม่เมื่อมีข้อความใหม่
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  return (
    <>
      <Navbar />
      <div style={styles.container} className="chats-container">
        <div className="chats-header">
          <h2 style={styles.title} className="chats-title">แชทของคุณ</h2>
          <p className="chats-subtitle">จัดการการสนทนากับผู้ใช้คนอื่น</p>
        </div>

        {chatUsers.length === 0 ? (
          <div style={styles.empty} className="chats-empty">
            <span style={{ fontSize: '48px', marginBottom: '16px' }}>💬</span>
            <p className="chats-empty-title">ยังไม่มีข้อความ</p>
            <p className="chats-empty-description">เริ่มต้นการสนทนาโดยรับภารกิจจากผู้ใช้คนอื่น</p>
            <button 
              className="chats-empty-button"
              onClick={() => navigate('/home')}
              style={{
                background: '#E06C31',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                cursor: 'pointer',
                marginTop: '16px'
              }}
            >
              ดูภารกิจ
            </button>
          </div>
        ) : (
          <div style={styles.list} className="chats-list">
            {chatUsers.map((chat) => (
              <div
                key={chat.id}
                style={styles.chatItem}
                className="chats-item"
                onClick={() => navigate(`/chats/${chat.id}`)}
              >
                <div style={styles.chatAvatar} className="chats-item-avatar">
                  👤
                </div>
                <div className="chats-item-content">
                  <p style={styles.chatName} className="chats-item-name">ผู้ใช้ {chat.id}</p>
                  <p style={styles.lastMsg} className="chats-item-message">{chat.lastMessage}</p>
                </div>
                <span style={styles.lastTime} className="chats-item-time">
                  {new Date(chat.lastMessageAt).toLocaleString("th-TH")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

const styles = {
  container: {
    padding: "20px",
    fontFamily: "Inter, sans-serif",
  },
  title: {
    fontSize: "20px",
    fontWeight: "600",
    marginBottom: "20px",
  },
  empty: {
    padding: "40px",
    textAlign: "center",
    color: "#6b7280",
        background: "#FFFFFF",
    borderRadius: "12px",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  chatItem: {
        background: "#FFFFFF",
    padding: "14px 18px",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    transition: "all 0.2s ease",
  },
  chatName: { fontWeight: "600", margin: 0 },
  lastMsg: { fontSize: "14px", color: "#374151", margin: 0 },
  lastTime: { fontSize: "12px", color: "#6b7280" },
};
