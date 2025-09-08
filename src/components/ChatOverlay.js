import React, { useState, useEffect, useRef } from 'react';
import supabase from '../supabaseClient';

const ChatOverlay = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [chatUsers, setChatUsers] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [taskDetails, setTaskDetails] = useState(null); // เพิ่ม state สำหรับข้อมูลภารกิจ
    const chatEndRef = useRef(null);

    // Load current user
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

    // Fetch chat list and subscribe to changes
    useEffect(() => {
        if (!currentUserId) return;

        const fetchChats = async () => {
            const { data, error } = await supabase
                .from("messages")
                .select("task_id, sender_id, receiver_id, message, created_at")
                .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching chats:", error);
                return;
            }

            const partners = {};
            for (const msg of data) {
                const partnerId = msg.sender_id === currentUserId ? msg.receiver_id : msg.sender_id;
                const uniqueKey = `${partnerId}-${msg.task_id}`;
                if (!partners[uniqueKey] || new Date(msg.created_at) > new Date(partners[uniqueKey].lastMessageAt)) {
                    partners[uniqueKey] = {
                        partnerId,
                        taskId: msg.task_id,
                        lastMessage: msg.message,
                        lastMessageAt: msg.created_at,
                    };
                }
            }

            const uniqueChats = Object.values(partners);

            // Fetch usernames for each unique chat partner
            const userIdsToFetch = uniqueChats.map(chat => chat.partnerId);
            const { data: usersData, error: usersError } = await supabase
                .from('users')
                .select('id, username')
                .in('id', userIdsToFetch);
            
            if (usersError) {
                console.error("Error fetching chat partner usernames:", usersError);
                return;
            }

            const userMap = new Map(usersData.map(user => [user.id, user.username]));

            setChatUsers(
                uniqueChats.map(chat => ({
                    ...chat,
                    username: userMap.get(chat.partnerId) || `ผู้ใช้ ${chat.partnerId}`
                }))
            );
        };

        fetchChats();

        const channel = supabase
            .channel("chats-realtime")
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "messages" },
                () => {
                    fetchChats();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [currentUserId]);

    // Fetch messages for a specific chat room
    useEffect(() => {
        if (!currentUserId || !selectedChat) return;

        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from("messages")
                .select("*")
                .eq("task_id", selectedChat.taskId)
                .or(
                    `and(sender_id.eq.${currentUserId},receiver_id.eq.${selectedChat.partnerId}),and(sender_id.eq.${selectedChat.partnerId},receiver_id.eq.${currentUserId})`
                )
                .order("created_at", { ascending: true });

            if (!error) setMessages(data);
        };

        fetchMessages();

        const channel = supabase
            .channel("room-messages")
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "messages", filter: `task_id=eq.${selectedChat.taskId}` },
                () => {
                    fetchMessages();
                }
            )
            .subscribe();

        return () => supabase.removeChannel(channel);
    }, [currentUserId, selectedChat]);

    // Fetch task details when selectedChat changes
    useEffect(() => {
        if (!selectedChat?.taskId) {
            setTaskDetails(null);
            return;
        }

        const fetchTaskDetails = async () => {
            const { data, error } = await supabase
                .from("tasks")
                .select("id, title, deadline, image_urls")
                .eq("id", selectedChat.taskId)
                .single();

            if (!error) {
                setTaskDetails(data);
            } else {
                console.error("Error fetching task details:", error);
            }
        };

        fetchTaskDetails();
    }, [selectedChat]);

    // Auto-scroll to the latest message
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Handle sending a new message
    const handleSend = async () => {
        if (!newMessage.trim() || !currentUserId || !selectedChat) return;

        const { error } = await supabase.from("messages").insert({
            task_id: selectedChat.taskId,
            sender_id: currentUserId,
            receiver_id: selectedChat.partnerId,
            message: newMessage,
            created_at: new Date().toISOString(),
            is_read: false,
        });

        if (!error) setNewMessage("");
    };

    const handleBackToChatList = () => {
        setSelectedChat(null);
        setMessages([]);
        setTaskDetails(null);
    };

    // Helper function to format date
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
            return new Date(dateString).toLocaleDateString('th-TH', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return dateString;
        }
    };

    // Helper function to parse image URLs
    const toArray = (value) => {
        if (!value) return [];
        if (Array.isArray(value)) return value;
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [value];
        } catch {
            return [value];
        }
    };

    return (
        <div style={{ 
            position: 'fixed', 
            bottom: '20px', 
            right: '20px', 
            zIndex: 9999,
            fontFamily: 'Inter, sans-serif'
        }}>
            {!isOpen ? (
                <button
                    onClick={() => setIsOpen(true)}
                    style={{
                        backgroundColor: '#0077c2',
                        color: 'white',
                        border: 'none',
                        borderRadius: '50%',
                        width: '60px',
                        height: '60px',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '24px',
                    }}
                >
                    💬
                </button>
            ) : (
                <div style={{
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
                    width: '430px',
                    height: '570px',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                }}>
                    {/* Header */}
                    <div style={{
                        backgroundColor: '#0077c2',
                        color: 'white',
                        padding: '15px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <span style={{ fontWeight: 'bold' }}>
                            {selectedChat ? `💬 แชทกับ ${selectedChat.username}` : `💬 Support Chat`}
                        </span>
                        <button
                            onClick={() => {
                                if (selectedChat) {
                                    handleBackToChatList();
                                } else {
                                    setIsOpen(false);
                                }
                            }}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'white',
                                cursor: 'pointer',
                                fontSize: '20px',
                            }}
                        >
                            {selectedChat ? `←` : `✕`}
                        </button>
                    </div>
                    
                    {/* Task Details Card - ย้ายมาไว้ด้านบน */}
                    {selectedChat && taskDetails && (
                        <div style={{
                            background: '#f8fafc',
                            borderRadius: '0 0 12px 12px',
                            padding: '12px 20px',
                            border: '1px solid #e2e8f0',
                            borderTop: 'none',
                            display: 'flex',
                            gap: '12px',
                            alignItems: 'center'
                        }}>
                            {/* Task Image */}
                            {toArray(taskDetails.image_urls).length > 0 && (
                                <img
                                    src={toArray(taskDetails.image_urls)[0]}
                                    alt=""
                                    style={{
                                        width: '50px',
                                        height: '50px',
                                        borderRadius: '8px',
                                        objectFit: 'cover',
                                        flexShrink: 0
                                    }}
                                />
                            )}
                            
                            {/* Task Info */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <h4 style={{
                                    margin: '0 0 4px 0',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: '#374151',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                }}>
                                    {taskDetails.title}
                                </h4>
                                <p style={{
                                    margin: 0,
                                    fontSize: '12px',
                                    color: '#6b7280'
                                }}>
                                    กำหนดส่ง: {formatDate(taskDetails.deadline)}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Content - Main chat UI based on selectedChat state */}
                    <div style={{ 
                        flex: 1, 
                        padding: '10px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        overflowY: 'auto',
                    }}>
                        {selectedChat ? (
                            // Chat Room View
                            <>
                                <div style={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '8px',
                                    padding: '10px 0',
                                    overflowY: 'auto',
                                }}>
                                    {messages.length === 0 ? (
                                        <p style={{ color: '#9ca3af', textAlign: 'center' }}>ยังไม่มีข้อความ</p>
                                    ) : (
                                        messages.map((msg, idx) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    padding: "10px 14px",
                                                    borderRadius: "12px",
                                                    maxWidth: "70%",
                                                    alignSelf: msg.sender_id === currentUserId ? "flex-end" : "flex-start",
                                                    background: msg.sender_id === currentUserId ? "#0077c2" : "#e5e7eb",
                                                    color: msg.sender_id === currentUserId ? "#fff" : "#111827",
                                                }}
                                            >
                                                {msg.message}
                                            </div>
                                        ))
                                    )}
                                    <div ref={chatEndRef} />
                                </div>

                                {/* Input and Send button */}
                                <div style={{
                                    display: 'flex',
                                    marginTop: '12px',
                                    gap: '8px',
                                }}>
                                    <input
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        placeholder="พิมพ์ข้อความ..."
                                        style={{
                                            flex: 1,
                                            padding: "10px",
                                            border: "1px solid #d1d5db",
                                            borderRadius: "8px",
                                        }}
                                        onKeyPress={(e) => {
                                            if (e.key === 'Enter') {
                                                handleSend();
                                            }
                                        }}
                                    />
                                    <button onClick={handleSend} style={{
                                        padding: "10px 16px",
                                        border: "none",
                                        background: "#0077c2",
                                        color: "#fff",
                                        borderRadius: "8px",
                                        cursor: "pointer",
                                    }}>
                                        ➤
                                    </button>
                                </div>
                            </>
                        ) : (
                            // Chat List View
                            chatUsers.length === 0 ? (
                                <div style={{ 
                                    padding: "40px", 
                                    textAlign: "center", 
                                    color: "#6b7280", 
                                    background: "#f9fafb", 
                                    borderRadius: "12px",
                                    alignSelf: 'center',
                                    justifySelf: 'center',
                                    marginTop: 'auto',
                                    marginBottom: 'auto',
                                    width: '100%'
                                }}>
                                    <p>ยังไม่มีข้อความ</p>
                                </div>
                            ) : (
                                <div style={{ 
                                    display: "flex", 
                                    flexDirection: "column", 
                                    gap: "12px", 
                                    padding: '10px 0',
                                    overflowY: 'auto',
                                }}>
                                    {chatUsers.map((chat) => (
                                        <div
                                            key={`${chat.partnerId}-${chat.taskId}`}
                                            style={{
                                                background: "#f3f4f6",
                                                padding: "14px 18px",
                                                borderRadius: "10px",
                                                cursor: "pointer",
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                transition: "all 0.2s ease",
                                            }}
                                            onClick={() => setSelectedChat(chat)}
                                        >
                                            <div>
                                                <p style={{ fontWeight: "600", margin: 0 }}>{chat.username}</p>
                                                <p style={{ fontSize: "14px", color: "#374151", margin: 0 }}>{chat.lastMessage}</p>
                                            </div>
                                            <span style={{ fontSize: "12px", color: "#6b7280" }}>
                                                {new Date(chat.lastMessageAt).toLocaleString("th-TH")}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatOverlay;