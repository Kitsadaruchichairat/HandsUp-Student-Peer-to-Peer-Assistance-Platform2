import React, { useState, useEffect, useRef } from 'react';
import supabase from '../supabaseClient';

// ReportBox Component
const ReportBox = ({ onReportUser }) => {
  return (
    <div
      style={{
        // 🚩 แก้ไข: เปลี่ยนสีพื้นหลังเป็น #F3F4F6
        backgroundColor: '#F3F4F6', 
        borderTop: '1px solid #dee2e6', // เส้นคั่นบางๆ
        color: '#6c757d', // สีเทาเข้ม
        padding: '8px 20px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '8px',
        fontSize: '11px',
        textAlign: 'center',
      }}
    >
      <span style={{ fontWeight: '400', lineHeight: '1.3' }}>
        หากพบพฤติกรรมที่ไม่เหมาะสม
      </span>
      <button
        onClick={onReportUser}
        style={{
          background: 'none',
          border: 'none',
          color: '#dc3545', // สีแดงอ่อน
          textDecoration: 'underline',
          cursor: 'pointer',
          padding: 0,
          fontSize: '11px',
          fontWeight: '500',
        }}
      >
        รายงานผู้ใช้
      </button>
    </div>
  );
};

const ChatOverlay = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [chatUsers, setChatUsers] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [taskDetails, setTaskDetails] = useState(null);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [showTaskPopup, setShowTaskPopup] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showRewardPopup, setShowRewardPopup] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreator, setIsCreator] = useState(false);
  const [showOwnerConfirm, setShowOwnerConfirm] = useState(false);
  const chatEndRef = useRef(null);

  // ⭐ State ใหม่สำหรับระบบ Report
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportStep, setReportStep] = useState(1); // 1: เหตุผลหลัก, 2: เหตุผลย่อย
  const [reportReason, setReportReason] = useState('');
  const [reportSubReason, setReportSubReason] = useState('');
  const [reportCustomText, setReportCustomText] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // ⭐ เพิ่ม State ใหม่เพื่อแสดงป๊อปอัพสำเร็จหลังการรายงาน
  const [showReportSuccessPopup, setShowReportSuccessPopup] = useState(false);


  // --- Constants for styling ---
  const primaryGreen = '#10b981';

  // --- Utility Functions ---
  const formatDate = (dateString) => {
    if (!dateString) return '–';
    try {
      return new Date(dateString).toLocaleDateString('th-TH', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateString || '–';
    }
  };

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

  // ⭐ Handler ใหม่สำหรับระบบ Report
  const handleOpenReportModal = () => {
    setShowReportModal(true);
    setReportStep(1);
    setReportReason('');
    setReportSubReason('');
    setReportCustomText('');
  };

  const handleSelectReportReason = (reason) => {
    setReportReason(reason);
    if (reason === 'อื่นๆ') {
      setReportStep(2);
      setReportSubReason('');
      setReportCustomText('');
    } else {
      // ไม่ต้องทำอะไร รอให้กดปุ่มส่งรายงาน
    }
  };

  const handleSelectReportSubReason = (subReason) => {
    setReportSubReason(subReason);
  };
  
  // ⭐ โค้ดที่ได้รับการแก้ไข: เพิ่มการบันทึกข้อมูลลงในตาราง 'user_reports'
  const handleFinalReportSubmission = async (finalReason) => {
    if (isSubmittingReport) return;
    setIsSubmittingReport(true);
    
    let fullReason = finalReason || reportReason;
    if (reportSubReason && reportSubReason !== 'เหตุผลอื่น ๆ (โปรดระบุ)') {
      fullReason = `${fullReason} - ${reportSubReason}`;
    }
    if (reportCustomText) {
      fullReason = `${fullReason} - ${reportCustomText}`;
    }

    if (!fullReason.trim()) {
      alert('กรุณาเลือกหรือระบุเหตุผลในการรายงาน');
      setIsSubmittingReport(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_reports')
        .insert([
          {
            reporter_id: currentUserId,
            reported_user_id: selectedChat.partnerId,
            task_id: selectedChat.taskId,
            reason: fullReason,
            status: 'pending', // ตั้งค่าสถานะเริ่มต้น
          },
        ]);

      if (error) {
        console.error('Error submitting report:', error);
        alert('ไม่สามารถส่งรายงานได้ โปรดลองอีกครั้ง');
        setIsSubmittingReport(false);
        return;
      }
      
      console.log('Report successfully submitted:', data);

      // แสดง Pop-up สำเร็จหลังจากบันทึกข้อมูลเรียบร้อยแล้ว
      setShowReportSuccessPopup(true);

    } catch (e) {
      console.error('An unexpected error occurred:', e);
      alert('เกิดข้อผิดพลาดในการส่งรายงาน');
    } finally {
      setIsSubmittingReport(false);
      setShowReportModal(false);
      setReportStep(1);
      setReportReason('');
      setReportSubReason('');
      setReportCustomText('');
    }
  };
  

  // --- State Variables derived from other states ---
  const myConfirmed = !!confirmStatus?.helper_confirmed;
  const lastCompleteAt = confirmStatus?.helper_confirmed_at;

  // --- Effects ---
  useEffect(() => {
    const handler = (e) => {
      const payload = e.detail;
      if (!payload) return;
      setIsOpen(true);
      setSelectedChat({
        partnerId: payload.partnerId,
        taskId: payload.taskId,
        username: payload.partnerName || `ผู้ใช้ ${payload.partnerId}`,
      });
    };
    window.addEventListener('open-chat', handler);
    return () => window.removeEventListener('open-chat', handler);
  }, []);

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('users')
          .select('id')
          .eq('auth_id', user.id)
          .single();
        setCurrentUserId(data?.id);
      }
    };
    getUser();
  }, []);

  useEffect(() => {
    if (!currentUserId) return;

    const fetchChats = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('task_id, sender_id, receiver_id, message, created_at')
        .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching chats:', error);
        return;
      }

      const partners = {};
      for (const msg of data) {
        const partnerId =
          msg.sender_id === currentUserId ? msg.receiver_id : msg.sender_id;
        const uniqueKey = `${partnerId}-${msg.task_id}`;
        if (
          !partners[uniqueKey] ||
          new Date(msg.created_at) > new Date(partners[uniqueKey].lastMessageAt)
        ) {
          partners[uniqueKey] = {
            partnerId,
            taskId: msg.task_id,
            lastMessage: msg.message,
            lastMessageAt: msg.created_at,
          };
        }
      }

      const uniqueChats = Object.values(partners);
      const userIdsToFetch = uniqueChats.map((chat) => chat.partnerId);
      if (userIdsToFetch.length === 0) {
        setChatUsers([]);
        return;
      }
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, username')
        .in('id', userIdsToFetch);

      if (usersError) {
        console.error('Error fetching chat partner usernames:', usersError);
        return;
      }

      const userMap = new Map(usersData.map((u) => [u.id, u.username]));
      setChatUsers(
        uniqueChats.map((chat) => ({
          ...chat,
          username: userMap.get(chat.partnerId) || `ผู้ใช้ ${chat.partnerId}`,
        }))
      );
    };

    fetchChats();

    const channel = supabase
      .channel('chats-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          fetchChats();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId || !selectedChat) return;

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('task_id', selectedChat.taskId)
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${selectedChat.partnerId}),and(sender_id.eq.${selectedChat.partnerId},receiver_id.eq.${currentUserId})`
        )
        .order('created_at', { ascending: true });

      if (!error) setMessages(data || []);
    };

    fetchMessages();

    const channel = supabase
      .channel('room-messages')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `task_id=eq.${selectedChat.taskId}`,
        },
        () => {
          fetchMessages();
        }
      )
      .subscribe();

     return () => channel.unsubscribe();
  }, [currentUserId, selectedChat]);

  useEffect(() => {
    if (!selectedChat?.taskId || !currentUserId) {
      setTaskDetails(null);
      setConfirmStatus(null);
      return;
    }

    const fetchAll = async () => {
      setIsLoading(true);
      
      const helperIdToQuery = isCreator ? selectedChat.partnerId : currentUserId;

      const [{ data, error }, { data: cs, error: csErr }] = await Promise.all([
        supabase
          .from('tasks')
          .select('id, title, deadline, image_urls, faculty, description, creator_id, reward_points')
          .eq('id', selectedChat.taskId)
          .single(),
        supabase
          .from('task_confirmations')
          .select(
            'helper_confirmed, creator_confirmed, helper_confirmed_at, creator_confirmed_at, helper_id, task_id'
          )
          .eq('task_id', selectedChat.taskId)
          .eq('helper_id', helperIdToQuery)
          .maybeSingle(),
      ]);

      if (!error) {
        setTaskDetails(data);
        setIsCreator(data?.creator_id === currentUserId);
      }
      if (csErr) {
        console.error(csErr);
      } else {
        setConfirmStatus(cs || null);
      }

      setIsLoading(false);
    };

    fetchAll();

    const channel = supabase
      .channel('task-confirm')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task_confirmations',
          filter: `task_id=eq.${selectedChat.taskId}`,
        },
        (payload) => {
          const row = payload.new || payload.old;
          if (
            (row?.helper_id === currentUserId || row?.helper_id === selectedChat.partnerId) &&
            row?.task_id === selectedChat.taskId
          ) {
            setConfirmStatus(payload.new || null);
          }
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [selectedChat, currentUserId, isCreator]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // --- Handlers ---
  const handleSend = async () => {
    if (!newMessage.trim() || !currentUserId || !selectedChat) return;

    const { error } = await supabase.from('messages').insert({
      task_id: selectedChat.taskId,
      sender_id: currentUserId,
      receiver_id: selectedChat.partnerId,
      message: newMessage,
      created_at: new Date().toISOString(),
      is_read: false,
    });

    if (!error) setNewMessage('');
  };

  const handleBackToChatList = () => {
    setSelectedChat(null);
    setMessages([]);
    setTaskDetails(null);
    setConfirmStatus(null);
    setShowTaskPopup(false);
    setShowCompleteConfirm(false);
    setShowSuccessPopup(false);
    setShowRewardPopup(false);
  };

  const handleMarkComplete = async () => {
    try {
      if (!currentUserId || !selectedChat?.taskId) return;
      const now = new Date();
      const nowISO = now.toISOString();

      const { data: upserted, error: upErr } = await supabase
        .from('task_confirmations')
        .upsert(
          {
            task_id: selectedChat.taskId,
            helper_id: currentUserId,
            helper_confirmed: true,
            helper_confirmed_at: nowISO,
          },
          { onConflict: 'task_id,helper_id' }
        )
        .select()
        .single();

      if (upErr) throw upErr;
      setConfirmStatus(upserted);

      await supabase.from('messages').insert({
        task_id: selectedChat.taskId,
        sender_id: currentUserId,
        receiver_id: selectedChat.partnerId,
        message: `✓ ผู้ช่วยได้แจ้งเสร็จสิ้นภารกิจ "${
          taskDetails?.title || ''
        }" แล้ว`,
        created_at: nowISO,
        is_read: false,
      });

      await supabase.rpc('create_notifications', {
        helper_id: currentUserId,
        creator_id: taskDetails?.creator_id,
        task_id: selectedChat.taskId,
        task_title: taskDetails?.title || '',
      });

      setShowCompleteConfirm(false);
      setShowSuccessPopup(true);
    } catch (e) {
      console.error(e);
      alert('ส่งแจ้งเตือนไม่สำเร็จ');
    }
  };

  const handleConfirmAsOwner = async () => {
    try {
        if (!currentUserId || !selectedChat?.taskId || !isCreator) return;
        const now = new Date();
        const nowISO = now.toISOString();

        const { data: upserted, error: upErr } = await supabase
            .from('task_confirmations')
            .upsert(
                {
                    task_id: selectedChat.taskId,
                    helper_id: selectedChat.partnerId,
                    creator_confirmed: true,
                    creator_confirmed_at: nowISO,
                },
                { onConflict: 'task_id,helper_id' }
            )
            .select()
            .single();

        if (upErr) throw upErr;
        setConfirmStatus(upserted);

// ✅ เรียก RPC สร้าง notification ให้ "ผู้ช่วย"
   const { error: notifErr } = await supabase.rpc('owner_notify_helper_completed', {
    p_task_id: selectedChat.taskId,
     p_helper_id: selectedChat.partnerId,
   });
  if (notifErr) {
    console.error('RPC owner_notify_helper_completed error:', notifErr);
    // เลือกได้ว่าจะ alert หรือเงียบไว้
  }
  
        // ⭐ โค้ดที่แก้ไขใหม่: เรียกใช้ Supabase Function (RPC)
        try {
            // สมมติว่าคุณสร้างฟังก์ชันชื่อ 'update_helper_points' ใน Supabase
            const { error: rpcError } = await supabase.rpc('update_helper_points', {
                p_task_id: selectedChat.taskId, // ส่ง Task ID ไปด้วยเพื่อตรวจสอบสิทธิ์
                p_helper_id: selectedChat.partnerId,
                p_reward_points: taskDetails?.reward_points || 0,
            });

            if (rpcError) {
                console.error('Error calling RPC function:', rpcError);
                throw new Error('ไม่สามารถอัปเดตคะแนนได้');
            }

            console.log(`Successfully updated points via RPC for helper ${selectedChat.partnerId}`);
        } catch (pointsUpdateError) {
            console.error('Failed to update points:', pointsUpdateError);
            alert('อัปเดตคะแนนไม่สำเร็จ: ' + pointsUpdateError.message);
        }
        
        // ⭐ โค้ดที่แก้ไข: เพิ่มจำนวนแต้มลงในข้อความที่ส่ง
        await supabase.from('messages').insert({
            task_id: selectedChat.taskId,
            sender_id: currentUserId,
            receiver_id: selectedChat.partnerId,
            message: `✓ เจ้าของโพสต์ยืนยันภารกิจ "${taskDetails?.title || ''}" เสร็จสิ้นแล้วและมอบแต้ม ${taskDetails?.reward_points || 0} แต้มให้คุณ`,
            created_at: nowISO,
            is_read: false,
        });

        setShowOwnerConfirm(false);
        setShowRewardPopup(true);

    } catch (e) {
        console.error(e);
        alert('เกิดข้อผิดพลาดในการยืนยันภารกิจ');
    }
};

  // --- JSX Rendering Helpers ---
  
  const renderStatusBadge = () => {
    const helperDone = !!confirmStatus?.helper_confirmed;
    const creatorDone = !!confirmStatus?.creator_confirmed;
    const isBothDone = helperDone && creatorDone;

    const baseStyle = {
      fontSize: 12,
      fontWeight: 700,
      whiteSpace: 'nowrap',
    };

    if (isBothDone) {
      return (
        <span
          style={{
            ...baseStyle,
            color: '#166534',
          }}
        >
          เสร็จสิ้นทั้งสองฝ่าย
        </span>
      );
    }
    
    if (isCreator) {
      if (helperDone && !creatorDone) {
        return (
          <span
            style={{
              ...baseStyle,
              color: '#9a3412',
            }}
          >
            รอการยืนยันจากคุณ
          </span>
        );
      }
    } else { // It's a helper
      if (helperDone && !creatorDone) {
        return (
          <span
            style={{
              ...baseStyle,
              color: '#0369a1',
            }}
          >
            ยืนยันแล้ว • รอเจ้าของโพสต์
          </span>
        );
      }
    }

    // Default state: not confirmed
    return (
      <span
        style={{
          ...baseStyle,
          color: '#4b5563',
        }}
      >
        ยังไม่มีการยืนยัน
      </span>
    );
  };
  
  // ⭐ ปรับปรุงสไตล์ fixedModalStyle ให้ยืดหยุ่นขึ้น
  const fixedModalStyle = {
    backgroundColor: '#ffffff',
    borderRadius: '18px',
    padding: '28px',
    width: '380px',
    height: '380px',
    maxHeight: '380px',
    overflow: 'hidden',
    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.2)',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '15px',
  };

  const modalStyles = {
    modalOverlay: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10000,
      backdropFilter: 'blur(4px)',
    },
    modal: {
      backgroundColor: '#ffffff',
      borderRadius: '18px',
      padding: '28px',
      maxWidth: '380px',
      width: '90%',
      boxShadow: '0 25px 60px rgba(0, 0, 0, 0.2)',
      textAlign: 'center',
    },
    modalHeader: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      marginBottom: '10px',
    },
    modalIcon: {
      width: '55px',
      height: '55px',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '24px',
      marginBottom: '14px',
      color: '#ffffff',
    },
    modalTitle: {
      fontSize: '19px',
      fontWeight: '700',
      color: '#1f2937',
      margin: 0,
    },
    modalMessage: {
      fontSize: '15px',
      color: '#6b7280',
      marginBottom: '15px',
      lineHeight: '1.5',
      textAlign: 'center',
    },
    modalButtonGroup: {
      display: 'flex',
      gap: '10px',
      justifyContent: 'center',
      width: '100%',
    },
    modalCancelButton: {
      padding: '10px 16px',
      borderRadius: '8px',
      border: '1px solid #d1d5db',
      background: '#fff',
      cursor: 'pointer',
      color: '#374151',
      fontFamily: 'inherit',
    },
    modalConfirmButton: {
      padding: '10px 16px',
      borderRadius: '8px',
      border: '0',
      background: '#0ea5e9',
      color: '#fff',
      fontWeight: '700',
      cursor: 'pointer',
      fontFamily: 'inherit',
    },
    modalSuccessButton: {
      padding: '10px 16px',
      borderRadius: '10px',
      border: 'none',
      background: primaryGreen,
      color: '#fff',
      cursor: 'pointer',
      fontWeight: '700',
      fontFamily: 'inherit',
    },
  };

  const popupStyle = {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    backdropFilter: 'blur(4px)',
  };

  const popupContentStyle = {
    background: '#fff',
    width: '500px',
    height: '580px',
    borderRadius: '12px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  };

  const popupHeaderStyle = {
    padding: '16px 20px',
    borderBottom: '1px solid #e5e7eb',
    fontWeight: 700,
    color: '#111827',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  };

  const popupBodyStyle = {
    padding: 20,
    overflowY: 'auto',
    flex: 1,
  };

  const popupFooterStyle = {
    padding: '16px 20px',
    borderTop: '1px solid #e5e7eb',
    background: '#fff',
    display: 'flex',
    gap: 10,
    justifyContent: 'flex-end',
    position: 'sticky',
    bottom: 0,
    borderRadius: '0 0 12px 12px',
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9999,
        fontFamily: 'Inter, sans-serif',
      }}
    >
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            backgroundColor: '#E06C31',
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
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
            width: '430px',
            height: '570px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              backgroundColor: '#E06C31',
              color: 'white',
              padding: '15px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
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

          {/* Task Details Card + ReportBox ชิดกัน */}
          {selectedChat && taskDetails && !isLoading && (
            <>
            <div
                style={{
                    // 🚩 แก้ไข: เปลี่ยนสีพื้นหลังเป็น #F3F4F6
                    background: '#F3F4F6',
                    borderRadius: '0 0 0 0',
                    padding: '12px 20px',
                    border: '1px solid #e2e8f0',
                    borderTop: 'none',
                    borderBottom: 'none',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                }}
            >
                {toArray(taskDetails.image_urls).length > 0 && (
                    <img
                        src={toArray(taskDetails.image_urls)[0]}
                        alt=""
                        style={{
                            width: 50,
                            height: 50,
                            borderRadius: 8,
                            objectFit: 'cover',
                            flexShrink: 0,
                        }}
                    />
                )}
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <h4
                        style={{
                            margin: '0',
                            fontSize: 14,
                            fontWeight: 600,
                            color: '#374151',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {taskDetails.title}
                    </h4>
                    <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>
                        กำหนดส่ง: {formatDate(taskDetails.deadline)}
                    </p>
                    <p style={{ margin: '0', fontSize: 12, color: '#6b7280' }}>
                        สถานะ: {renderStatusBadge()}
                    </p>
                </div>
                {/* ปุ่ม/สถานะสำหรับเจ้าของภารกิจ */}
                {isCreator && (
                    <>
                        {confirmStatus?.helper_confirmed && !confirmStatus?.creator_confirmed && (
                            <button
                                onClick={() => setShowOwnerConfirm(true)}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: 9999,
                                    border: `1px solid ${primaryGreen}`,
                                    backgroundColor: primaryGreen,
                                    color: '#fff',
                                    fontSize: 12,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                ยืนยันภารกิจ
                            </button>
                        )}
                        {confirmStatus?.creator_confirmed && (
                            <button
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: 9999,
                                    border: `1px solid ${primaryGreen}`,
                                    backgroundColor: primaryGreen,
                                    color: '#fff',
                                    fontSize: 12,
                                    fontWeight: 700,
                                    cursor: 'default',
                                    whiteSpace: 'nowrap',
                                }}
                                disabled
                            >
                                ยืนยันแล้ว
                            </button>
                        )}
                    </>
                )}
                {/* ปุ่มสำหรับผู้ช่วย */}
                {!isCreator && (
                    <button
                        onClick={() => setShowTaskPopup(true)}
                        style={{
                            padding: '6px 12px',
                            borderRadius: 9999,
                            border: `1px solid ${primaryGreen}`,
                            backgroundColor: primaryGreen,
                            color: '#fff',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: myConfirmed ? 'default' : 'pointer',
                            whiteSpace: 'nowrap',
                            transition: 'background-color 0.2s',
                        }}
                        disabled={myConfirmed}
                    >
                        {myConfirmed ? 'ยืนยันแล้ว' : 'แจ้งเสร็จสิ้นภารกิจ'}
                    </button>
                )}
            </div>
            
            {/* ReportBox ชิดกับ Task Details */}
            <div
              style={{
                border: '1px solid #e2e8f0',
                borderTop: 'none',
                borderRadius: '0 0 12px 12px',
              }}
            >
              {/* ReportBox ใช้สีพื้นหลัง #F3F4F6 แล้ว */}
              <ReportBox onReportUser={handleOpenReportModal} />
            </div>
            </>
          )}

          {/* Content */}
          <div
            style={{
              flex: 1,
              padding: '10px 20px',
              display: 'flex',
              flexDirection: 'column',
              overflowY: 'auto',
            }}
          >
            {selectedChat ? (
              <>
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    padding: '10px 0',
                    overflowY: 'auto',
                  }}
                >
                  {messages.length === 0 ? (
                    <p style={{ color: '#9ca3af', textAlign: 'center' }}>
                      ยังไม่มีข้อความ
                    </p>
                  ) : (
                    messages.map((msg, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '12px',
                          maxWidth: '70%',
                          alignSelf:
                            msg.sender_id === currentUserId
                              ? 'flex-end'
                              : 'flex-start',
                          background:
                            msg.sender_id === currentUserId ? '#E06C31' : '#e5e7eb',
                          color:
                            msg.sender_id === currentUserId ? '#fff' : '#111827',
                        }}
                      >
                        {msg.message}
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div style={{ display: 'flex', marginTop: '12px', gap: '8px' }}>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="พิมพ์ข้อความ..."
                    style={{
                      flex: 1,
                      padding: '10px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSend();
                    }}
                  />
                  <button
                    onClick={handleSend}
                    style={{
                      padding: '10px 16px',
                      border: 'none',
                      background: '#E06C31',
                      color: '#fff',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    ➤
                  </button>
                </div>
              </>
            ) : chatUsers.length === 0 ? (
              <div
                style={{
                  padding: '40px',
                  textAlign: 'center',
                  color: '#6b7280',
                  background: '#FFFFFF',
                  borderRadius: '12px',
                  alignSelf: 'center',
                  justifySelf: 'center',
                  marginTop: 'auto',
                  marginBottom: 'auto',
                  width: '100%',
                }}
              >
                <p>ยังไม่มีข้อความ</p>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '10px 0',
                  overflowY: 'auto',
                }}
              >
                {chatUsers.map((chat) => (
                  <div
                    key={`${chat.partnerId}-${chat.taskId}`}
                    style={{
                      // 🚩 แก้ไข: เปลี่ยนสีพื้นหลังเป็น #F3F4F6
                      background: '#F3F4F6', 
                      padding: '14px 18px',
                      borderRadius: '10px', // ปรับมุมเล็กน้อย
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      transition: 'all 0.2s ease',
                      // 🚩 แก้ไข: เปลี่ยนสีขอบเป็น #E5E7EB
                      border: '1px solid #E5E7EB', 
                    }}
                    onClick={() => setSelectedChat(chat)}
                  >
                    <div>
                      <p style={{ fontWeight: 600, margin: 0 }}>{chat.username}</p>
                      <p style={{ fontSize: 14, color: '#374151', margin: 0 }}>
                        {chat.lastMessage}
                      </p>
                    </div>
                    <span style={{ fontSize: 12, color: '#6b7280' }}>
                      {new Date(chat.lastMessageAt).toLocaleString('th-TH')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* ป๊อปอัพรายละเอียดภารกิจ */}
          {showTaskPopup && taskDetails && (
            <div style={popupStyle}>
              <div style={popupContentStyle}>
                <div style={popupHeaderStyle}>
                  <div>รายละเอียดภารกิจ</div>
                  <button
                    onClick={() => setShowTaskPopup(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '20px',
                      cursor: 'pointer',
                      color: '#6b7280',
                    }}
                  >
                    ✕
                  </button>
                </div>
                <div style={popupBodyStyle}>
                  {toArray(taskDetails.image_urls).length > 0 && (
                    <img
                      src={toArray(taskDetails.image_urls)[0]}
                      alt=""
                      style={{
                        width: '100%',
                        height: 260,
                        objectFit: 'cover',
                        borderRadius: 10,
                      }}
                    />
                  )}
                  <div
                    style={{
                      marginTop: 16,
                      fontWeight: 700,
                      color: '#1f2937',
                      fontSize: 18,
                    }}
                  >
                    {taskDetails.title || '–'}
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      fontSize: 14,
                      color: '#374151',
                    }}
                  >
                    <div>
                      คณะ: <b>{taskDetails.faculty || '–'}</b>
                    </div>
                    <div>
                      รายละเอียด: <b>{taskDetails.description || '–'}</b>
                    </div>
                    <div>
                      กำหนดส่ง: <b>{formatDate(taskDetails.deadline)}</b>
                    </div>
                    {lastCompleteAt && (
                      <div>
                        ยืนยันเสร็จสิ้นเมื่อ:{' '}
                        <b>{formatDate(lastCompleteAt)}</b>
                      </div>
                    )}
                    <div>สถานะ: {renderStatusBadge()}</div>
                  </div>
                </div>
                {!myConfirmed && taskDetails?.creator_id !== currentUserId && (
                  <div style={popupFooterStyle}>
                    <button
                      onClick={() => setShowTaskPopup(false)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 10,
                        border: '1px solid #d1d5db',
                        background: '#fff',
                        color: '#374151',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      ยกเลิก
                    </button>
                    <button
                      onClick={() => setShowCompleteConfirm(true)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 10,
                        border: 'none',
                        background: primaryGreen,
                        color: '#fff',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                    >
                      แจ้งเสร็จสิ้นภารกิจ
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {showCompleteConfirm && (
            <div style={modalStyles.modalOverlay}>
              <div style={fixedModalStyle} onClick={(e) => e.stopPropagation()}>
                <div style={modalStyles.modalHeader}>
                  <div style={{ ...modalStyles.modalIcon, backgroundColor: '#f59e0b' }}>
                    ⚠
                  </div>
                  <h3 style={modalStyles.modalTitle}>ยืนยันการเสร็จสิ้นภารกิจ</h3>
                </div>
                <p style={modalStyles.modalMessage}>
                  คุณต้องการแจ้งเสร็จสิ้นภารกิจ "{taskDetails?.title}" หรือไม่?
                </p>
                <div style={modalStyles.modalButtonGroup}>
                  <button
                    onClick={() => setShowCompleteConfirm(false)}
                    style={modalStyles.modalCancelButton}
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={handleMarkComplete}
                    style={modalStyles.modalConfirmButton}
                  >
                    ยืนยัน
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {showOwnerConfirm && (
            <div style={modalStyles.modalOverlay}>
              <div style={fixedModalStyle} onClick={(e) => e.stopPropagation()}>
                <div style={modalStyles.modalHeader}>
                  <div style={{ ...modalStyles.modalIcon, backgroundColor: primaryGreen }}>
                    ✓
                  </div>
                  <h3 style={modalStyles.modalTitle}>ยืนยันและมอบแต้ม</h3>
                </div>
                <p style={modalStyles.modalMessage}>
                  คุณต้องการยืนยันว่าภารกิจ "{taskDetails?.title}" ได้เสร็จสิ้นแล้วใช่หรือไม่? การยืนยันนี้จะทำให้คุณมอบแต้มให้กับผู้ช่วยในภารกิจนี้
                </p>
                <div style={modalStyles.modalButtonGroup}>
                  <button
                    onClick={() => setShowOwnerConfirm(false)}
                    style={modalStyles.modalCancelButton}
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={handleConfirmAsOwner}
                    style={{
                      ...modalStyles.modalConfirmButton,
                      background: primaryGreen,
                    }}
                  >
                    ยืนยัน
                  </button>
                </div>
              </div>
            </div>
          )}

          {showSuccessPopup && (
            <div style={modalStyles.modalOverlay}>
              <div style={fixedModalStyle} onClick={(e) => e.stopPropagation()}>
                <div style={modalStyles.modalHeader}>
                  <div style={{ ...modalStyles.modalIcon, backgroundColor: primaryGreen }}>
                    ✓
                  </div>
                  <h3 style={modalStyles.modalTitle}>สำเร็จ!</h3>
                </div>
                <p style={modalStyles.modalMessage}>
                  คุณได้ทำภารกิจ "{taskDetails?.title}" เสร็จสิ้นแล้ว
                  <br />
                  รอการยืนยันจากเจ้าของโพสต์
                </p>
                <div style={modalStyles.modalButtonGroup}>
                  <button
                    onClick={() => {
                      setShowSuccessPopup(false);
                    }}
                    style={modalStyles.modalSuccessButton}
                  >
                    ตกลง
                  </button>
                </div>
              </div>
            </div>
          )}

          {showRewardPopup && (
            <div style={modalStyles.modalOverlay}>
              <div style={fixedModalStyle} onClick={(e) => e.stopPropagation()}>
                <div style={modalStyles.modalHeader}>
                  <div style={{ ...modalStyles.modalIcon, backgroundColor: primaryGreen }}>
                    ✓
                  </div>
                  <h3 style={modalStyles.modalTitle}>ส่งมอบแต้มสำเร็จ</h3>
                </div>
                <p style={{
                    fontSize: '15px',
                    color: '#4b5563',
                    lineHeight: '1.5',
                    textAlign: 'center',
                    fontWeight: 600,
                    margin: '0',
                    whiteSpace: 'pre-line'
                }}>
                    คุณยืนยันว่าภารกิจ "{taskDetails?.title}" ได้เสร็จสิ้นเรียบร้อยแล้ว{"\n"}
                    <span style={{ fontSize: '18px', color: '#1f2937' }}>
                        + {taskDetails?.reward_points || 0} แต้ม
                    </span>
                </p>
                <button
                    onClick={() => {
                      setShowRewardPopup(false);
                    }}
                    style={modalStyles.modalSuccessButton}
                  >
                    ตกลง
                  </button>
              </div>
            </div>
          )}

          {/* ⭐ ป๊อปอัพใหม่สำหรับระบบรายงาน ⭐ */}
          {showReportModal && (
            <div style={modalStyles.modalOverlay}>
              <div
                style={{
                  ...modalStyles.modal,
                  maxWidth: '500px',
                  padding: '20px',
                  textAlign: 'left',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ ...modalStyles.modalTitle, marginBottom: 0 }}>
                    กรุณาเลือกเหตุผล
                  </h3>
                  <button
                    onClick={() => {
                      setShowReportModal(false);
                      setReportStep(1);
                      setReportReason('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '24px',
                      cursor: 'pointer',
                      color: '#6b7280',
                      padding: 0,
                    }}
                  >
                    ✕
                  </button>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    marginTop: '20px',
                  }}
                >
                  {reportStep === 1 ? (
                    <>
                      {/* รายการเหตุผลหลัก */}
                      <button
                        onClick={() => handleSelectReportReason('การฉ้อโกง หรือไม่มอบแต้มตามที่ตกลง')}
                        style={{
                          ...reportModalButtonStyles.primary,
                          fontWeight: reportReason === 'การฉ้อโกง หรือไม่มอบแต้มตามที่ตกลง' ? 'bold' : 'normal',
                        }}
                      >
                        การฉ้อโกง หรือไม่มอบแต้มตามที่ตกลง
                      </button>
                      <button
                        onClick={() => handleSelectReportReason('ไม่ทำภารกิจให้สำเร็จตามที่ตกลงไว้')}
                        style={{
                          ...reportModalButtonStyles.primary,
                          fontWeight: reportReason === 'ไม่ทำภารกิจให้สำเร็จตามที่ตกลงไว้' ? 'bold' : 'normal',
                        }}
                      >
                        ไม่ทำภารกิจให้สำเร็จตามที่ตกลงไว้
                      </button>
                      <button
                        onClick={() => handleSelectReportReason('การใช้คำพูดไม่เหมาะสม หรือการล่วงละเมิด')}
                        style={{
                          ...reportModalButtonStyles.primary,
                          fontWeight: reportReason === 'การใช้คำพูดไม่เหมาะสม หรือการล่วงละเมิด' ? 'bold' : 'normal',
                        }}
                      >
                        การใช้คำพูดไม่เหมาะสม หรือการล่วงละเมิด
                      </button>
                      <button
                        onClick={() => handleSelectReportReason('อื่นๆ')}
                        style={{
                          ...reportModalButtonStyles.primary,
                          fontWeight: reportReason === 'อื่นๆ' ? 'bold' : 'normal',
                        }}
                      >
                        อื่นๆ
                      </button>
                      {/* ⭐ เพิ่มปุ่มส่งรายงานสำหรับขั้นตอนที่ 1 ⭐ */}
                      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '15px' }}>
                        <button
                          onClick={() => {
                            if (reportReason && reportReason !== 'อื่นๆ') {
                              handleFinalReportSubmission(reportReason);
                            } else if (reportReason === 'อื่นๆ') {
                              setReportStep(2);
                            } else {
                              alert('กรุณาเลือกเหตุผลในการรายงาน');
                            }
                          }}
                          style={{
                            ...reportModalButtonStyles.submit,
                            flex: 'unset',
                            width: '50%',
                          }}
                        >
                          {isSubmittingReport ? 'กำลังส่ง...' : 'ส่งรายงาน'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* รายการเหตุผลย่อยสำหรับ "อื่นๆ" */}
                      <button
                        onClick={() => handleSelectReportSubReason('สแปม หรือโพสต์ซ้ำ ๆ รบกวนผู้อื่น')}
                        style={{
                          ...reportModalButtonStyles.secondary,
                          fontWeight: reportSubReason === 'สแปม หรือโพสต์ซ้ำ ๆ รบกวนผู้อื่น' ? 'bold' : 'normal',
                        }}
                      >
                        สแปม หรือโพสต์ซ้ำ ๆ รบกวนผู้อื่น
                      </button>
                      <button
                        onClick={() => handleSelectReportSubReason('สร้างบัญชีปลอม หรือแอบอ้างเป็นผู้อื่น')}
                        style={{
                          ...reportModalButtonStyles.secondary,
                          fontWeight: reportSubReason === 'สร้างบัญชีปลอม หรือแอบอ้างเป็นผู้อื่น' ? 'bold' : 'normal',
                        }}
                      >
                        สร้างบัญชีปลอม หรือแอบอ้างเป็นผู้อื่น
                      </button>
                      <button
                        onClick={() => handleSelectReportSubReason('เผยแพร่ข้อมูลไม่เหมาะสม เช่น รูป/ข้อความที่ไม่เกี่ยวข้องกับภารกิจ')}
                        style={{
                          ...reportModalButtonStyles.secondary,
                          fontWeight: reportSubReason === 'เผยแพร่ข้อมูลไม่เหมาะสม เช่น รูป/ข้อความที่ไม่เกี่ยวข้องกับภารกิจ' ? 'bold' : 'normal',
                        }}
                      >
                        เผยแพร่ข้อมูลไม่เหมาะสม เช่น รูป/ข้อความที่ไม่เกี่ยวข้องกับภารกิจ
                      </button>
                      <button
                        onClick={() => handleSelectReportSubReason('มีพฤติกรรมเอาเปรียบระบบ เช่น ใช้หลายบัญชีเพื่อเก็บแต้ม')}
                        style={{
                          ...reportModalButtonStyles.secondary,
                          fontWeight: reportSubReason === 'มีพฤติกรรมเอาเปรียบระบบ เช่น ใช้หลายบัญชีเพื่อเก็บแต้ม' ? 'bold' : 'normal',
                        }}
                      >
                        มีพฤติกรรมเอาเปรียบระบบ เช่น ใช้หลายบัญชีเพื่อเก็บแต้ม
                      </button>
                      <textarea
                        value={reportCustomText}
                        onChange={(e) => setReportCustomText(e.target.value)}
                        placeholder="เหตุผลอื่น ๆ (โปรดระบุ)"
                        rows="3"
                        style={{
                          ...reportModalButtonStyles.textarea,
                          marginTop: '10px',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                        <button
                          onClick={() => setReportStep(1)}
                          style={reportModalButtonStyles.back}
                        >
                          ย้อนกลับ
                        </button>
                        <button
                          onClick={() => handleFinalReportSubmission()}
                          style={reportModalButtonStyles.submit}
                          disabled={isSubmittingReport}
                        >
                          {isSubmittingReport ? 'กำลังส่ง...' : 'ส่งรายงาน'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ⭐ ป๊อปอัพแจ้งเตือนสำเร็จหลังการรายงาน ⭐ */}
          {showReportSuccessPopup && (
            <div style={modalStyles.modalOverlay}>
              <div style={fixedModalStyle} onClick={(e) => e.stopPropagation()}>
                <div style={modalStyles.modalHeader}>
                  <div style={{ ...modalStyles.modalIcon, backgroundColor: primaryGreen }}>
                    ✓
                  </div>
                  <h3 style={modalStyles.modalTitle}>รายงานสำเร็จ</h3>
                </div>
                <p style={modalStyles.modalMessage}>
                  ระบบได้รับรายงานของคุณแล้ว
                  <br />
                  และจะดำเนินการตรวจสอบโดยเร็วที่สุด
                </p>
                <div style={modalStyles.modalButtonGroup}>
                  <button
                    onClick={() => setShowReportSuccessPopup(false)}
                    style={modalStyles.modalSuccessButton}
                  >
                    ตกลง
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ⭐ Styles ใหม่สำหรับ Report Modal
const reportModalButtonStyles = {
  primary: {
    padding: '12px 16px',
    borderRadius: '10px',
    background: '#fff', // เปลี่ยนเป็นสีขาว
    border: '1px solid #e5e7eb',
    color: '#1f2937',
    fontSize: '15px',
    fontWeight: '600',
    textAlign: 'left',
    width: '100%',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  secondary: {
    padding: '12px 16px',
    borderRadius: '10px',
    background: '#fff',
    border: '1px solid #d1d5db',
    color: '#374151',
    fontSize: '15px',
    textAlign: 'left',
    width: '100%',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  textarea: {
    width: '100%',
    padding: '10px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '15px',
    boxSizing: 'border-box',
  },
  back: {
    padding: '10px 16px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    background: '#fff',
    cursor: 'pointer',
    color: '#374151',
    fontWeight: '600',
  },
  submit: {
    flex: 1,
    padding: '10px 16px',
    borderRadius: '8px',
    border: 'none',
    background: '#dc3545',
    color: '#fff',
    fontWeight: '700',
    cursor: 'pointer',
  },
};

export default ChatOverlay;