"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaUser } from "@react-icons/all-files/fa/FaUser";
import { FaLock } from "@react-icons/all-files/fa/FaLock";
import { FaSignInAlt } from "@react-icons/all-files/fa/FaSignInAlt";
import { FaEye } from "@react-icons/all-files/fa/FaEye";
import { FaEyeSlash } from "@react-icons/all-files/fa/FaEyeSlash";
import { FaArrowLeft } from "@react-icons/all-files/fa/FaArrowLeft";

// ✅ 1. นำเข้า SweetAlert2
import Swal from 'sweetalert2';

export default function MechanicLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [rememberMe, setRememberMe] = useState(false);

  // Modal State (สำหรับลืมรหัสผ่าน)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTel, setResetTel] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    const savedTel = localStorage.getItem('mechanic_saved_tel');
    if (savedTel) {
      setUsername(savedTel);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('http://localhost:4000/mechanic/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tel: username, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        if (rememberMe) {
          localStorage.setItem('mechanic_saved_tel', username);
        } else {
          localStorage.removeItem('mechanic_saved_tel');
        }
        localStorage.setItem('currentMechanic', JSON.stringify(data.mechanic));
        
        // ✅ 2. ใช้ SweetAlert2 แทน alert เดิม
        Swal.fire({
          title: 'เข้าสู่ระบบสำเร็จ!',
          text: `ยินดีต้อนรับ`,
          icon: 'success',
          timer: 1500, // ปิดเองใน 1.5 วินาที
          showConfirmButton: false
        }).then(() => {
          // ทำงานหลังจาก Alert ปิด
          window.location.href = '/mechanic'; 
        });

      } else {
        // ✅ แจ้งเตือน Error
        Swal.fire({
          title: 'เข้าสู่ระบบไม่สำเร็จ',
          text: data.error || "เบอร์โทรศัพท์หรือรหัสผ่านไม่ถูกต้อง",
          icon: 'error',
          confirmButtonText: 'ตกลง',
          confirmButtonColor: '#d33'
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้",
        icon: 'error',
        confirmButtonText: 'ตกลง'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTel || !resetEmail) {
        // ✅ แจ้งเตือนแบบเล็ก (Toast)
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000
        });
        Toast.fire({
            icon: 'warning',
            title: 'กรุณากรอกข้อมูลให้ครบถ้วน'
        });
        return;
    }
    setResetLoading(true);

    try {
        const res = await fetch('http://localhost:4000/mechanic/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tel: resetTel, email: resetEmail })
        });
        const data = await res.json();

        if (res.ok) {
            Swal.fire({
                title: 'รีเซ็ตรหัสผ่านสำเร็จ!',
                text: data.message, // รหัสใหม่คือ 1234
                icon: 'success',
                confirmButtonColor: '#3085d6',
            });
            setShowResetModal(false);
            setResetTel("");
            setResetEmail("");
        } else {
            Swal.fire({
                title: 'ไม่พบข้อมูล',
                text: data.error || "ข้อมูลไม่ถูกต้อง",
                icon: 'error',
                confirmButtonColor: '#d33'
            });
        }
    } catch (error) {
        Swal.fire({
            title: 'Error',
            text: "เกิดข้อผิดพลาดในการเชื่อมต่อ",
            icon: 'error'
        });
    } finally {
        setResetLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F3F3F3] items-center justify-center">
      
      {/* Modal ลืมรหัสผ่าน (UI เดิม + ฟังก์ชันใหม่) */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-sm p-6 relative border border-gray-200">
                <button onClick={() => setShowResetModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">✕</button>
                <h3 className="text-xl font-bold text-gray-900 mb-2">ตั้งค่ารหัสผ่านใหม่</h3>
                <p className="text-sm text-gray-500 mb-4">กรุณากรอกข้อมูลเพื่อยืนยันตัวตน ระบบจะรีเซ็ตรหัสเป็น <span className="font-bold text-gray-900">1234</span></p>
                
                <form onSubmit={handleResetPassword} className="space-y-3">
                    <div>
                        <label className="text-xs font-bold text-gray-600">เบอร์โทรศัพท์</label>
                        <input type="tel" value={resetTel} onChange={e => setResetTel(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2 mt-1 focus:ring-2 focus:ring-gray-900 outline-none" placeholder="08xxxxxxxx" required />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-600">อีเมลที่ลงทะเบียน</label>
                        <input type="email" value={resetEmail} onChange={e => setResetEmail(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2 mt-1 focus:ring-2 focus:ring-gray-900 outline-none" placeholder="example@email.com" required />
                    </div>
                    <button type="submit" disabled={resetLoading} className="w-full bg-gray-900 text-white py-2.5 rounded-lg font-bold hover:bg-gray-800 transition mt-2">
                        {resetLoading ? "กำลังตรวจสอบ..." : "ยืนยันการรีเซ็ต"}
                    </button>
                </form>
            </div>
        </div>
      )}

      {/* --- ส่วน UI หลัก --- */}
      <div className="w-full max-w-md p-6">
        <div className="bg-white rounded-lg border border-gray-200 p-8 shadow-lg relative">
          
          <div className="absolute top-6 left-6">
            <Link 
              href="/" 
              className="flex items-center text-gray-400 hover:text-gray-900 transition-colors text-sm"
              title="กลับไปหน้าหลัก"
            >
              <FaArrowLeft className="mr-1" /> กลับ
            </Link>
          </div>

          <div className="text-center mb-8 mt-4">
            <div className="flex items-center justify-center mb-4">
              <Image src="/logo.png" alt="CTC Logo" width={50} height={50} />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">เข้าสู่ระบบช่าง</h1>
            <p className="text-gray-500">สำหรับเจ้าหน้าที่เทคนิค</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                เบอร์โทรศัพท์
              </label>
              <div className="relative">
                <FaUser className="absolute left-4 top-3 text-gray-400" size={16} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="กรุณากรอกเบอร์โทรศัพท์"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  required
                />
              </div>
            </div>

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

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900 cursor-pointer"
                />
                <span className="ml-2 text-sm text-gray-600 select-none">จำชื่อผู้ใช้งาน</span>
              </label>
              
              <button 
                type="button"
                onClick={() => setShowResetModal(true)}
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors font-medium"
              >
                ลืมรหัสผ่าน?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 px-4 py-2.5 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FaSignInAlt size={16} />
              {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
            </button>
          </form>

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