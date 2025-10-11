// ✅ ChatRoom.js
import React, { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import { useParams } from "react-router-dom";
import supabase from "../supabaseClient";
import './ChatRoom.css';

export default function ChatRoom() {
  const { userId } = useParams(); // id ของคู่สนทนา
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const chatEndRef = useRef(null);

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

  // ✅ โหลดข้อความ
  useEffect(() => {
    if (!currentUserId) return;

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${currentUserId})`
        )
        .order("created_at", { ascending: true });

      if (!error) setMessages(data);
    };

    fetchMessages();

    // ✅ realtime subscribe
    const channel = supabase
      .channel("room-messages")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => {
          fetchMessages();
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [currentUserId, userId]);

  // ✅ ส่งข้อความ
  const handleSend = async () => {
    if (!newMessage.trim() || !currentUserId) return;

    const { error } = await supabase.from("messages").insert({
      sender_id: currentUserId,
      receiver_id: userId,
      message: newMessage,          // ✅ ensure column = message
      created_at: new Date().toISOString(),
      is_read: false,
    });

    if (!error) setNewMessage("");
  };

  // ✅ เลื่อนอัตโนมัติไปข้อความล่าสุด
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <>
      <Navbar />
      <div style={styles.container} className="chatroom-container">
        <div className="chatroom-header">
          <button 
            onClick={() => window.history.back()}
            className="chatroom-back-button"
            style={{
              background: '#FFF2E6',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              padding: '8px 12px',
              cursor: 'pointer',
              marginRight: '12px'
            }}
          >
            ← กลับ
          </button>
          <h2 style={styles.title} className="chatroom-title">ห้องแชทกับ User {userId}</h2>
        </div>

        <div style={styles.chatBox} className="chatroom-messages">
          {messages.length === 0 ? (
            <div className="chatroom-empty">
              <span style={{ fontSize: '48px', marginBottom: '16px' }}>💬</span>
              <p className="chatroom-empty-title">ยังไม่มีข้อความ</p>
              <p className="chatroom-empty-description">เริ่มต้นการสนทนาโดยส่งข้อความแรก</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  ...styles.message,
                  alignSelf:
                    msg.sender_id === currentUserId
                      ? "flex-end"
                      : "flex-start",
                  background:
                    msg.sender_id === currentUserId ? "#E06C31" : "#e5e7eb",
                  color: msg.sender_id === currentUserId ? "#fff" : "#111827",
                }}
                className={`chatroom-message ${msg.sender_id === currentUserId ? 'sent' : 'received'}`}
              >
                <div className="chatroom-message-text">{msg.message}</div>
                <div className="chatroom-message-time">
                  {new Date(msg.created_at).toLocaleTimeString('th-TH', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </div>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        <div style={styles.inputRow} className="chatroom-input-container">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="พิมพ์ข้อความ..."
            style={styles.input}
            className="chatroom-input"
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          />
          <button onClick={handleSend} style={styles.sendBtn} className="chatroom-send-button">
            ➤
          </button>
        </div>
      </div>
    </>
  );
}

const styles = {
  container: {
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    height: "100vh",
  },
  title: { fontSize: "18px", fontWeight: "600", marginBottom: "12px" },
  chatBox: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    padding: "10px",
    background: "#FFF2E6",
    borderRadius: "12px",
    overflowY: "auto",
  },
  message: {
    padding: "10px 14px",
    borderRadius: "12px",
    maxWidth: "70%",
  },
  inputRow: {
    display: "flex",
    marginTop: "12px",
    gap: "8px",
  },
  input: {
    flex: 1,
    padding: "10px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
  },
  sendBtn: {
    padding: "10px 16px",
    border: "none",
    background: "#E06C31",
    color: "#fff",
    borderRadius: "8px",
    cursor: "pointer",
  },
};
