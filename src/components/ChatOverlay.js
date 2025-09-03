import React, { useState } from 'react';

const ChatOverlay = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div style={{ 
      position: 'fixed', 
      bottom: '20px', 
      right: '20px', 
      zIndex: 9999,
      fontFamily: 'Inter, sans-serif'
    }}>
      {!isOpen ? (
        // ไอคอนแชท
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
            fontFamily: 'Inter, sans-serif'
          }}
        >
          💬
        </button>
      ) : (
        // หน้าต่างแชท
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
          width: '430px',
          height: '570px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: 'Inter, sans-serif'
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
            <span style={{ fontWeight: 'bold' }}>💬 Support Chat</span>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: 'none',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                fontSize: '20px'
              }}
            >
              ✕
            </button>
          </div>
          
          {/* Content */}
          <div style={{ 
            flex: 1, 
            padding: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#666'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '10px' }}>💬</div>
              <p>ระบบแชทจะมาเร็วๆ นี้!</p>
              <p style={{ fontSize: '14px' }}>Handsup Support</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatOverlay;