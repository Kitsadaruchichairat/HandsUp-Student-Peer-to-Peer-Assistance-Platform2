import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Rewards from './pages/Rewards';
import Profile from './pages/Profile';
import PostTask from './pages/PostTask';
import VerifyCitizen from './pages/verify';
import AdminLogin from './pages/AdminLogin';
import AdminLayout from './components/AdminLayout';
import AdminHome from './pages/AdminHome';
import AdminRewards from './pages/AdminRewards';
import AdminReport from './pages/AdminReport';
import EditPost from './pages/EditPost';  // เพิ่มการนำเข้า EditPost
import MyTasks from './pages/MyTasks';
import TaskAccept from './pages/TaskAccept';  // เพิ่มการนำเข้า TaskAccept
import Chats from './pages/Chats';
import ChatRoom from './pages/ChatRoom';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Routes สำหรับผู้ใช้งานทั่วไป */}
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/home" element={<Home />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/post-task" element={<PostTask />} />
        <Route path="/vrify" element={<VerifyCitizen />} />
e        <Route path="/editpost/:id" element={<EditPost />} />
        <Route path="/my-tasks" element={<MyTasks/>} />
        <Route path="/task-accept/:id" element={<TaskAccept />} />
         
         {/* 👉 เพิ่มเส้นทางสำหรับแชท */}
        <Route path="/chats" element={<Chats />} />
        <Route path="/chats/:userId" element={<ChatRoom />} />

        {/* Routes สำหรับ Admin Login */}
        <Route path="/Admin" element={<AdminLogin />} />

        {/* Routes ที่ใช้ AdminLayout และมี Sidebar */}
        <Route element={<AdminLayout />}>
          <Route path="/HomeAdmin" element={<AdminHome />} />
          <Route path="/admin/rewards" element={<AdminRewards />} />
          <Route path="/admin/report" element={<AdminReport />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
