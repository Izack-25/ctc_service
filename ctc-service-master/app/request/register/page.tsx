"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FaPhone } from "@react-icons/all-files/fa/FaPhone";
import { FaUser } from "@react-icons/all-files/fa/FaUser";
import { FaBuilding } from "@react-icons/all-files/fa/FaBuilding";
import { FaArrowLeft } from "@react-icons/all-files/fa/FaArrowLeft";
import Swal from 'sweetalert2'; // ✅ 1. นำเข้า SweetAlert2

export default function RegisterPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    user_name: "",
    user_lname: "",
    tel: "",
    department: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); 

    // ✅ ตรวจสอบเบอร์โทรศัพท์
    const cleanTel = formData.tel.replace(/[- ]/g, "");

    // 1. เช็คว่าเป็นตัวเลขล้วน
    if (!/^\d+$/.test(cleanTel)) {
      setError("เบอร์โทรศัพท์ต้องเป็นตัวเลขเท่านั้น");
      return;
    }

    // 2. เช็คว่าครบ 10 หลัก และขึ้นต้นด้วย 0
    if (cleanTel.length !== 10 || !cleanTel.startsWith("0")) {
      setError("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้องและครบ 10 หลัก (เช่น 081xxxxxxx)");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('http://localhost:4000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, tel: cleanTel }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถลงทะเบียนได้');
      }
      
      // ✅ 3. ใช้ SweetAlert2 แทน alert เดิม
      Swal.fire({
        title: 'ลงทะเบียนสำเร็จ!',
        text: 'กรุณาเข้าสู่ระบบเพื่อใช้งาน',
        icon: 'success',
        confirmButtonText: 'ไปหน้าเข้าสู่ระบบ',
        confirmButtonColor: '#2563eb', // สีน้ำเงิน
        allowOutsideClick: false
      }).then((result) => {
        if (result.isConfirmed) {
          router.push("/request");
        }
      });
      
    } catch (err: any) {
      // แสดง Error ที่กล่องข้อความด้านบนเหมือนเดิม หรือจะใช้ Swal ก็ได้
      setError(err.message || "เกิดข้อผิดพลาด กรุณาลองใหม่");
      
      // ถ้าอยากให้เด้งแจ้งเตือนด้วย (Optional)
      Swal.fire({
        title: 'ลงทะเบียนไม่สำเร็จ',
        text: err.message || "เกิดข้อผิดพลาด",
        icon: 'error',
        confirmButtonText: 'ตกลง'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F3F3] flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-8 animate-fadeIn relative">

        <div className="absolute top-6 left-6">
            <Link 
              href="/" 
              className="flex items-center text-gray-400 hover:text-gray-900 transition-colors text-sm"
              title="กลับไปหน้าหลัก"
            >
              <FaArrowLeft className="mr-1" /> กลับ
            </Link>
        </div>

        <div className="text-center mb-8 mt-2">
          <div className="flex items-center justify-center mb-4">
            <Image src="/logo.png" alt="CTC Logo" width={50} height={50} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">ลงทะเบียนสมาชิกใหม่</h1>
          <p className="text-gray-500 text-sm">กรอกข้อมูลเพื่อเข้าใช้งานระบบแจ้งซ่อม</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg text-center animate-pulse">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ชื่อ</label>
              <div className="relative">
                <FaUser className="absolute left-3 top-3 text-gray-400" size={14} />
                <input
                  type="text"
                  required
                  placeholder="สมชาย"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                  value={formData.user_name}
                  onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">นามสกุล</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="ใจดี"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                  value={formData.user_lname}
                  onChange={(e) => setFormData({ ...formData, user_lname: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* เบอร์โทรศัพท์ */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">เบอร์โทรศัพท์ (ใช้สำหรับ Login)</label>
            <div className="relative">
              <FaPhone className="absolute left-3 top-3 text-gray-400" size={14} />
              <input
                type="tel"
                required
                maxLength={10} // ✅ บังคับพิมพ์ได้ไม่เกิน 10 ตัว
                placeholder="081xxxxxxx"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                value={formData.tel}
                onChange={(e) => {
                    // อนุญาตให้พิมพ์แค่ตัวเลขเท่านั้น
                    const val = e.target.value.replace(/\D/g, ''); 
                    setFormData({ ...formData, tel: val });
                }}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">* กรุณากรอกตัวเลขให้ครบ 10 หลัก</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">แผนก / หน่วยงาน</label>
            <div className="relative">
              <FaBuilding className="absolute left-3 top-3 text-gray-400" size={14} />
              <input
                type="text"
                required
                placeholder="เช่น แผนกไอที, ห้องธุรการ"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full mt-6 px-4 py-2.5 rounded-lg text-white font-medium transition-all duration-200 
              ${isLoading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'}`}
          >
            {isLoading ? 'กำลังบันทึก...' : 'ลงทะเบียน'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-500 text-sm">
            มีบัญชีอยู่แล้ว?{' '}
            <Link href="/request" className="text-blue-600 font-medium hover:text-blue-800 transition-colors inline-flex items-center gap-1">
              เข้าสู่ระบบ
            </Link>
          </p>
        </div>

      </div>

      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out;
        }
      `}</style>
    </div>
  );
}