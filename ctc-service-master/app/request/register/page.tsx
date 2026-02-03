"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FaPhone } from "@react-icons/all-files/fa/FaPhone";
import { FaUser } from "@react-icons/all-files/fa/FaUser";
import { FaBuilding } from "@react-icons/all-files/fa/FaBuilding";
import { FaArrowLeft } from "@react-icons/all-files/fa/FaArrowLeft";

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
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch('http://localhost:4000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถลงทะเบียนได้');
      }
      
      alert("ลงทะเบียนสำเร็จ! กรุณาเข้าสู่ระบบ");
      router.push("/request");
      
    } catch (err: any) {
      setError(err.message || "เกิดข้อผิดพลาด กรุณาลองใหม่");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F3F3] flex items-center justify-center p-4 font-sans">
      {/* ✅ เพิ่ม class 'relative' เพื่อให้ปุ่มกลับอ้างอิงตำแหน่งจากกล่องนี้ */}
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-8 animate-fadeIn relative">

        {/* ✅ ปุ่มกลับหน้าหลัก (วางมุมซ้ายบน) */}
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
        <div className="text-center mb-8 mt-2"> {/* เพิ่ม mt-2 นิดหน่อยไม่ให้โลโก้ชิดขอบเกินไป */}
          <div className="flex items-center justify-center mb-4">
            <Image src="/logo.png" alt="CTC Logo" width={50} height={50} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">ลงทะเบียนสมาชิกใหม่</h1>
          <p className="text-gray-500 text-sm">กรอกข้อมูลเพื่อเข้าใช้งานระบบแจ้งซ่อม</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* ชื่อ - นามสกุล */}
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
                placeholder="081-xxx-xxxx"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                value={formData.tel}
                onChange={(e) => setFormData({ ...formData, tel: e.target.value })}
              />
            </div>
          </div>

          {/* แผนก / หน่วยงาน */}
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

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full mt-6 px-4 py-2.5 rounded-lg text-white font-medium transition-all duration-200 
              ${isLoading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'}`}
          >
            {isLoading ? 'กำลังบันทึก...' : 'ลงทะเบียน'}
          </button>
        </form>

        {/* Link Back to Login */}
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