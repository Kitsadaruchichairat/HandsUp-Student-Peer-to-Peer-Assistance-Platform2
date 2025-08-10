import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Rewards from './pages/Rewards'
import Profile from './pages/Profile'
import PostTask from './pages/PostTask'
import VerifyCitizen from './pages/verify'
import AdminLogin from './pages/AdminLogin'
import AdminRewards from './pages/AdminRewards'
import AdminHome from './pages/AdminHome'
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/home" element={<Home />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/post-task" element={<PostTask />} />
        <Route path="/verify" element={<VerifyCitizen />} />
        <Route path="/Admin" element={<AdminLogin />} />
        <Route path="/HomeAdmin" element={<AdminHome />} />
        <Route path="/admin/rewards" element={<AdminRewards />} />
      </Routes>
    </BrowserRouter>
  )
}
