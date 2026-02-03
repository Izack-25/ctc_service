"use client";

import { useState, useEffect } from "react";
import LoginForm from "./components/loginform"; 
import ServiceHistory from "./components/service_history";

export default function RequestServicePage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true); // ✅ เพิ่มตัวโหลดกันหน้ากระพริบ

  // ✅ 1. เพิ่ม useEffect เพื่อกู้คืนข้อมูลเมื่อกดรีเฟรช
  useEffect(() => {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('currentUser');
      }
    }
    setIsLoading(false);
  }, []);

  const handleLoginSuccess = (user: any) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user)); // ✅ บันทึกลงเครื่อง
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser'); // ✅ ลบจากเครื่อง
  };

  // ✅ 2. แสดงหน้าโหลดก่อน (เพื่อไม่ให้เด้งไปหน้า Login แวบนึง)
  if (isLoading) {
    return <div className="flex h-screen items-center justify-center text-gray-500">กำลังโหลด...</div>;
  }

  if (!currentUser) {
    return <LoginForm onLoginSuccess={handleLoginSuccess} />;
  }

  // ถ้า ServiceHistory ยังตัวแดง ให้ไปแก้ไฟล์ที่ 2 ต่อครับ
  return <ServiceHistory currentUser={currentUser} onLogout={handleLogout} />;
}