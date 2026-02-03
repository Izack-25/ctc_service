"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FaPhone } from "@react-icons/all-files/fa/FaPhone"; // ✅ เปลี่ยนไอคอนเป็นโทรศัพท์
import { FaLock } from "@react-icons/all-files/fa/FaLock";
import { FaSignInAlt } from "@react-icons/all-files/fa/FaSignInAlt";
import { FaEye } from "@react-icons/all-files/fa/FaEye";
import { FaEyeSlash } from "@react-icons/all-files/fa/FaEyeSlash";
import { FaArrowLeft } from "@react-icons/all-files/fa/FaArrowLeft";

export default function AdminLoginPage() {
  const router = useRouter();
  const [tel, setTel] = useState(""); // ✅ เปลี่ยนจาก username เป็น tel
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // ✅ ส่งค่า tel และ password ไปที่ API
      const res = await fetch('http://localhost:4000/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tel, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        // ✅ Login สำเร็จ: บันทึกข้อมูล
        localStorage.setItem('currentAdmin', JSON.stringify(data.admin));
        
        // ✅ ใช้ replace เพื่อป้องกันปัญหาติดหน้า Login เมื่อกด Back
        router.replace('/admin/dashboard');
      } else {
        alert(data.error || "เบอร์โทรศัพท์หรือรหัสผ่านไม่ถูกต้อง");
      }
    } catch (err) {
      console.error(err);
      alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F3F3F3] items-center justify-center">
      <div className="w-full max-w-md p-6">
        <div className="bg-white rounded-lg border border-gray-200 p-8 shadow-lg relative">
          
          {/* ✅ ปุ่มกลับหน้าหลัก */}
          <div className="absolute top-6 left-6">
            <Link 
              href="/" 
              className="flex items-center text-gray-400 hover:text-gray-900 transition-colors text-sm"
              title="กลับไปหน้าหลัก"
            >
              <FaArrowLeft className="mr-1" /> กลับ
            </Link>
          </div>

          {/* Header */}
          <div className="text-center mb-8 mt-4">
            <div className="flex items-center justify-center mb-4">
              <Image src="/logo.png" alt="CTC Logo" width={50} height={50} />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">เข้าสู่ระบบผู้ดูแล</h1>
            <p className="text-gray-500">ระบบจัดการงานและช่าง</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Phone Field (เปลี่ยนจาก Username) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                เบอร์โทรศัพท์
              </label>
              <div className="relative">
                {/* ใช้ FaPhone แทน FaUser ให้สื่อความหมาย */}
                <FaPhone className="absolute left-4 top-3 text-gray-400" size={16} />
                <input
                  type="tel"
                  value={tel}
                  onChange={(e) => setTel(e.target.value)}
                  placeholder="0xxxxxxxxx"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                รหัสผ่าน
              </label>
              <div className="relative">
                <FaLock className="absolute left-4 top-3 text-gray-400" size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรุณากรอกรหัสผ่าน"
                  className="w-full pl-10 pr-12 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 px-4 py-2.5 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FaSignInAlt size={16} />
              {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              © 2026 CTC Service Management. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}