"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FaPhone } from "@react-icons/all-files/fa/FaPhone";
import { FaArrowLeft } from "@react-icons/all-files/fa/FaArrowLeft"; 
import Swal from 'sweetalert2'; // ✅ นำเข้า SweetAlert2

type LoginFormProps = {
  onLoginSuccess: (user: any) => void;
};

export default function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const [phoneInput, setPhoneInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function handlePhoneSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phoneInput.trim()) return;
    setLoading(true);

    try {
      const res = await fetch('http://localhost:4000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tel: phoneInput }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        // ✅ ใช้ SweetAlert2 แทน alert
        Swal.fire({
            title: 'เข้าสู่ระบบสำเร็จ!',
            text: 'ยินดีต้อนรับเข้าสู่ระบบแจ้งซ่อม',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
        }).then(() => {
            onLoginSuccess(data.user);
        });
      } else {
        // ✅ แจ้งเตือนเมื่อไม่พบเบอร์
        Swal.fire({
            title: 'ไม่พบข้อมูล',
            text: data.error || "เบอร์โทรศัพท์นี้ยังไม่ได้ลงทะเบียน",
            icon: 'warning',
            confirmButtonText: 'ตกลง',
            confirmButtonColor: '#f59e0b' // สีเหลืองส้ม
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: 'Error',
        text: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้",
        icon: 'error',
        confirmButtonText: 'ตกลง'
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F3F3] flex items-center justify-center p-4">
      {/* ✅ เพิ่ม relative เพื่อให้ปุ่มกลับอ้างอิงตำแหน่งได้ */}
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-8 animate-fadeIn relative">
        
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

        <div className="text-center mb-8 mt-4">
          <div className="flex items-center justify-center mb-4">
            <Image src="/logo.png" alt="CTC Logo" width={50} height={50} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">แจ้งเรื่องซ่อม</h1>
          <p className="text-gray-500 text-sm">เข้าสู่ระบบด้วยเบอร์โทรศัพท์</p>
        </div>

        <form onSubmit={handlePhoneSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              เบอร์โทรศัพท์
            </label>
            <div className="relative">
              <FaPhone className="absolute left-4 top-3 text-gray-400" size={16} />
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="081-xxxx-xxxx"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 px-4 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-all duration-200 disabled:bg-gray-400">
            {loading ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบ"}
          </button>

          <div className="flex justify-center mt-4 text-sm">
            <span className="text-gray-500 mr-2">ยังไม่มีบัญชี?</span>
            <Link href="/request/register" className="text-blue-600 hover:text-blue-800 font-medium">
              ลงทะเบียนที่นี่
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}