import React from 'react';
import { Outlet } from 'react-router-dom';
import ChatWidget from './ChatWidget';  // อันนี้คือปุ่มแชท + กล่องแชทที่ผมส่งตัวอย่างไปก่อนหน้า

export default function UserLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* ส่วน Navbar หรือ Header ถ้ามี */}
      <Outlet />  {/* ตรงนี้คือเนื้อหาหน้าแต่ละหน้า */}

      {/* ปุ่มแชทจะติดทุกหน้า */}
      <ChatWidget />
    </div>
  );
}
