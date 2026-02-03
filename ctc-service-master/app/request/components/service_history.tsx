"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import { FaMapMarkerAlt } from "@react-icons/all-files/fa/FaMapMarkerAlt";
import { FaPaperPlane } from "@react-icons/all-files/fa/FaPaperPlane";
import { FaClock } from "@react-icons/all-files/fa/FaClock";
import { FaUser } from "@react-icons/all-files/fa/FaUser";
import { FaPhone } from "@react-icons/all-files/fa/FaPhone";
import { FaBuilding } from "@react-icons/all-files/fa/FaBuilding";
import { FaTools } from "@react-icons/all-files/fa/FaTools";
import { FaEdit } from "@react-icons/all-files/fa/FaEdit";
import { FaSave } from "@react-icons/all-files/fa/FaSave";

// --- Types ---
type RequestStatus = "pending" | "confirmed" | "in_progress" | "completed" | "declined" | "accepted";

type ServiceRequest = {
  id: string;
  name: string;
  phone: string;
  address: string;
  description: string;
  category: string;
  requestDate: string;
  status: RequestStatus;
  reason?: string;
  tech_name?: string;
  tech_tel?: string;
};

const CATEGORIES = [
  { value: "networking", label: "เครือข่าย (Internet/Wifi)" },
  { value: "hardware", label: "ฮาร์ดแวร์ (คอมพิวเตอร์/อุปกรณ์)" },
  { value: "software", label: "ซอฟต์แวร์ (โปรแกรม/ไวรัส)" },
  { value: "printer", label: "เครื่องพิมพ์" },
  { value: "surveillance", label: "ระบบกล้องวงจรปิด" },
  { value: "other", label: "อื่น ๆ" },
];

// ✅ กำหนด Props ให้ตรงกับที่หน้าแม่ส่งมา (แก้ตัวแดง)
type ServiceHistoryProps = {
  currentUser: any; 
  onLogout: () => void;
};

export default function ServiceHistory({ currentUser, onLogout }: ServiceHistoryProps) {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [activeTab, setActiveTab] = useState<"form" | "history">("form");
  const [showForm, setShowForm] = useState(false);
  const [formClosing, setFormClosing] = useState(false);
  const [successMessage, setSuccessMessage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // State แก้ไขโปรไฟล์
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileData, setProfileData] = useState({
      name: "", lname: "", tel: "", department: ""
  });

  const [formData, setFormData] = useState({
    address: "",
    description: "",
    category: "networking",
  });

  // ใช้ currentUser จาก Props โดยตรงได้เลย (ไม่ต้องสร้าง State user ซ้ำซ้อน)
  const user = currentUser;

  useEffect(() => {
    if (user) {
      fetchHistory(user.user_id);
    }
  }, [user]);

  const fetchHistory = async (userId: any) => {
    if (!userId) return;
    try {
      const res = await fetch(`http://localhost:4000/user/jobs?id=${userId}`);
      const data = await res.json();
      
      if (Array.isArray(data)) {
        const formattedData = data.map((item: any) => ({
          id: item.id,
          name: `${item.user_name || ""} ${item.user_lname || ""}`,
          phone: item.tel || "",
          address: "ดูในรายละเอียด", 
          description: item.details || item.title,
          category: item.type === 'networking' ? 'networking' : 'hardware',
          requestDate: new Date(item.created_at).toLocaleString('th-TH'),
          status: item.status,
          reason: item.reason,
          tech_name: item.tech_name,
          tech_tel: item.tech_tel
        }));
        setRequests(formattedData);
      }
    } catch (err) {
      console.error("Error fetching history:", err);
    }
  };

  function closeForm() {
    setFormClosing(true);
    setTimeout(() => {
      setShowForm(false);
      setFormClosing(false);
      setFormData({ address: "", description: "", category: "networking" });
    }, 300);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setIsLoading(true);

    try {
      const res = await fetch('http://localhost:4000/user/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
           user_id: user.user_id,
           category: formData.category,
           issue: `แจ้งซ่อม ${getCategoryLabel(formData.category)}`,
           details: `สถานที่: ${formData.address}\nอาการ: ${formData.description}`
        }),
      });

      if (res.ok) {
        setSuccessMessage(true);
        fetchHistory(user.user_id);
        setTimeout(() => {
          setSuccessMessage(false);
          setShowForm(false);
          setFormData({ address: "", description: "", category: "networking" });
          setActiveTab("history");
        }, 2000);
      } else {
        alert("บันทึกไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
      alert("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    } finally {
      setIsLoading(false);
    }
  }

  const handleOpenProfileModal = () => {
      if (user) {
          setProfileData({
              name: user.user_name,
              lname: user.user_lname,
              tel: user.tel,
              department: user.department
          });
      }
      setProfileModalOpen(true);
  };

  const handleSaveProfile = async () => {
      if (!user) return;
      try {
          const res = await fetch('http://localhost:4000/user/profile/update', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  id: user.user_id,
                  ...profileData
              })
          });

          const data = await res.json();

          if (res.ok) {
              // อัปเดตข้อมูลใน LocalStorage ผ่านหน้าแม่ (แต่วิธีนี้เรา Reload หน้าเอาง่ายกว่าเพื่อให้หน้าแม่รู้ด้วย)
              alert("บันทึกข้อมูลเรียบร้อย กรุณาเข้าสู่ระบบใหม่เพื่ออัปเดตข้อมูล");
              onLogout(); // บังคับ Logout ให้ Login ใหม่เพื่อโหลดข้อมูลใหม่
              setProfileModalOpen(false);
          } else {
              alert(data.error || "บันทึกไม่สำเร็จ");
          }
      } catch (error) {
          alert("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
      }
  };

  function getCategoryLabel(category: string) {
    return CATEGORIES.find((c) => c.value === category)?.label || category;
  }

  function getStatusLabel(status: RequestStatus) {
    switch (status) {
      case "pending": return "รอยืนยัน";
      case "accepted": return "รับงานแล้ว";
      case "confirmed": return "ยืนยันแล้ว";
      case "in_progress": return "กำลังซ่อม";
      case "completed": return "เสร็จเรียบร้อย";
      case "declined": return "ยกเลิก/ซ่อมไม่ได้";
      default: return status;
    }
  }

  function getStatusColor(status: RequestStatus) {
    switch (status) {
      case "pending": return "bg-red-100 text-red-700";
      case "accepted": return "bg-blue-100 text-blue-700";
      case "in_progress": return "bg-yellow-100 text-yellow-700";
      case "completed": return "bg-green-100 text-green-700";
      case "declined": return "bg-gray-200 text-gray-600";
      default: return "bg-gray-100 text-gray-700";
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F3F3F3]">
      
      {/* Modal แก้ไขโปรไฟล์ผู้ใช้ */}
      {profileModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setProfileModalOpen(false)} />
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-md z-10 p-6 animate-slideUp">
                  <div className="flex justify-between items-center mb-6">
                      <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><FaEdit className="text-blue-600"/> แก้ไขข้อมูลส่วนตัว</h2>
                      <button onClick={() => setProfileModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                  </div>
                  <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                          <div><label className="text-sm font-bold text-gray-600">ชื่อ</label><input type="text" value={profileData.name} onChange={(e) => setProfileData({...profileData, name: e.target.value})} className="w-full border rounded-lg p-2 mt-1" /></div>
                          <div><label className="text-sm font-bold text-gray-600">นามสกุล</label><input type="text" value={profileData.lname} onChange={(e) => setProfileData({...profileData, lname: e.target.value})} className="w-full border rounded-lg p-2 mt-1" /></div>
                      </div>
                      <div><label className="text-sm font-bold text-gray-600">เบอร์โทรศัพท์</label><input type="tel" value={profileData.tel} onChange={(e) => setProfileData({...profileData, tel: e.target.value})} className="w-full border rounded-lg p-2 mt-1" /></div>
                      <div><label className="text-sm font-bold text-gray-600">แผนก/สาขา</label><input type="text" value={profileData.department} onChange={(e) => setProfileData({...profileData, department: e.target.value})} className="w-full border rounded-lg p-2 mt-1" /></div>
                  </div>
                  <div className="flex gap-2 mt-6">
                      <button onClick={() => setProfileModalOpen(false)} className="flex-1 py-2.5 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300">ยกเลิก</button>
                      <button onClick={handleSaveProfile} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 flex items-center justify-center gap-2"><FaSave /> บันทึก</button>
                  </div>
              </div>
          </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <>
          <div className={`fixed inset-0 bg-opacity-50 backdrop-blur-sm z-40 ${formClosing ? "animate-fadeOut" : "animate-fadeIn"}`} onClick={() => closeForm()}/>
          <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${formClosing ? "animate-slideDown" : "animate-slideUp"}`}>
            <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full p-8" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-2xl font-bold mb-6">แจ้งเรื่องซ่อม</h2>

              {successMessage && (
                <div className="mb-4 p-4 bg-green-100 border border-green-300 rounded-lg text-green-700">
                  ✓ บันทึกข้อมูลสำเร็จ!
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-นามสกุล</label>
                    <input type="text" value={`${user?.user_name} ${user?.user_lname}`} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">เบอร์โทรศัพท์</label>
                    <input type="tel" value={user?.tel} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ที่อยู่ / แผนก</label>
                  <input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="เช่น ตึก A ห้องคอม 2" className="w-full px-3 py-2 border border-gray-300 rounded-lg" required />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">หมวดหมู่</label>
                  <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                    {CATEGORIES.map((cat) => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">รายละเอียดสาเหตุ</label>
                  <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="เช่น เน็ตหลุดบ่อย, คอมเปิดไม่ติด" className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none" rows={4} required />
                </div>

                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => closeForm()} className="flex-1 px-4 py-2.5 rounded-lg bg-gray-200 text-gray-800 font-medium hover:bg-gray-300">ยกเลิก</button>
                  <button type="submit" disabled={isLoading} className="flex-1 px-4 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 flex items-center justify-center gap-2">
                    {isLoading ? 'กำลังส่ง...' : <><FaPaperPlane size={16} /> ส่งแบบฟอร์ม</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Sidebar */}
      <div className="p-4">
        <div className="flex flex-col bg-white rounded-lg border border-gray-100 w-64 px-2 py-3 min-h-full">
          <Image className="mx-auto" src="/logo.png" alt="CTC Logo" width={40} height={40} />
          <span className="mx-auto font-bold text-gray-900">CTC Service</span>
          <span className="mx-auto font-bold text-xs text-gray-500">ระบบแจ้งซ่อม</span>
          <hr className="text-gray-200 my-4" />
          
          <div className="flex-1">
            <div className="mb-4 px-3 py-3 bg-blue-50 rounded-lg border border-blue-100 shadow-sm relative group">
               <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-blue-800 font-bold text-sm">
                      <FaUser /> ข้อมูลผู้ใช้งาน
                  </div>
                  <button onClick={handleOpenProfileModal} className="text-gray-400 hover:text-blue-600 transition-colors" title="แก้ไขข้อมูลส่วนตัว">
                      <FaEdit size={14} />
                  </button>
               </div>
               <div className="text-sm font-medium text-gray-700 truncate">{user?.user_name} {user?.user_lname}</div>
               <div className="text-xs text-gray-500 mt-1 flex items-center gap-1"><FaPhone size={10}/> {user?.tel}</div>
               <div className="text-xs text-gray-500 mt-1 flex items-center gap-1"><FaBuilding size={10}/> {user?.department}</div>
            </div>

            <ul className="flex flex-col gap-2 text-sm">
              <li><button onClick={() => {setActiveTab("form"); setShowForm(true);}} className={`w-full px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 ${activeTab === "form" ? "bg-blue-600 text-white" : "bg-white border text-gray-700 hover:bg-gray-50"}`}><FaPaperPlane size={14} /> แจ้งเรื่องใหม่</button></li>
              <li><button onClick={() => setActiveTab("history")} className={`w-full px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 ${activeTab === "history" ? "bg-green-600 text-white" : "bg-white border text-gray-700 hover:bg-gray-50"}`}><FaClock size={14} /> ประวัติการแจ้ง</button></li>
            </ul>
          </div>
          <div className="mt-auto pt-4 border-t border-gray-200">
            <button onClick={onLogout} className="w-full px-4 py-2 rounded-lg text-red-600 hover:bg-red-50 text-sm font-medium">ออกจากระบบ</button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col ml-4 p-6 overflow-y-auto max-h-screen">
        <span className="text-gray-500 text-sm">Page / Service Request</span>
        <h1 className="text-3xl font-bold text-gray-900 mt-1">แจ้งความประสงค์ขอรับการซ่อม</h1>
        <p className="text-gray-500 mb-8 mt-1">จัดการเรื่องแจ้งซ่อมของท่าน</p>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-8 border-b border-gray-200 pb-1">
          <button onClick={() => {setActiveTab("form"); setShowForm(true);}} className={`px-6 py-2.5 rounded-t-lg font-medium flex items-center gap-2 ${activeTab === "form" ? "bg-white border border-gray-200 border-b-white text-blue-600" : "text-gray-500"}`}><FaPaperPlane size={14} /> แจ้งเรื่องใหม่</button>
          <button onClick={() => setActiveTab("history")} className={`px-6 py-2.5 rounded-t-lg font-medium flex items-center gap-2 ${activeTab === "history" ? "bg-white border border-gray-200 border-b-white text-green-600" : "text-gray-500"}`}><FaClock size={14} /> ประวัติการแจ้ง</button>
        </div>

        {/* Form Tab Landing */}
        {activeTab === "form" && !showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-12 text-center animate-fadeIn shadow-sm">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6"><FaPaperPlane size={40} className="text-blue-600" /></div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">แจ้งเรื่องซ่อมใหม่</h3>
            <p className="text-gray-500 mb-8">พบปัญหาการใช้งาน แจ้งเรื่องซ่อมได้ทันทีผ่านระบบออนไลน์</p>
            <button onClick={() => setShowForm(true)} className="px-8 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 shadow-lg">เริ่มแจ้งเรื่อง</button>
          </div>
        )}

        {/* History Tab */}
        {activeTab === "history" && (
          <div className="animate-fadeIn">
            <h2 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2"><FaClock className="text-green-600"/> ประวัติการแจ้ง ({requests.length})</h2>
            {requests.length === 0 ? (
              <div className="text-center text-gray-500 py-12 bg-white rounded-lg border border-gray-200">ยังไม่มีการแจ้งเรื่องซ่อม</div>
            ) : (
              <div className="grid gap-4">
                {requests.map((request) => (
                  <div key={request.id} className="bg-white border border-gray-200 rounded-lg p-5 hover:shadow-md transition-all duration-200">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{request.description.split('\n')[0] || "แจ้งซ่อม"}</h3> 
                        <p className="text-sm text-gray-500 mt-1">เลขที่: <span className="font-mono">{request.id}</span> | วันที่: {request.requestDate}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${getStatusColor(request.status)}`}>{getStatusLabel(request.status)}</span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-md text-sm text-gray-700 mt-2 mb-2 whitespace-pre-line">
                        <div className="font-semibold text-xs text-gray-500 mb-1">รายละเอียด:</div>
                        {request.description}
                    </div>
                    
                    {request.tech_name && (
                       <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-md">
                          <div className="text-xs font-bold text-blue-700 mb-1 flex items-center gap-1"><FaTools /> ช่างผู้รับผิดชอบ</div>
                          <div className="text-sm text-gray-700 font-medium">{request.tech_name}</div>
                          {request.tech_tel && (
                             <div className="text-sm text-gray-500 mt-1 flex items-center gap-1"><FaPhone size={12}/> {request.tech_tel}</div>
                          )}
                       </div>
                    )}

                    {request.status === 'declined' && request.reason && (
                        <div className="bg-red-50 p-3 rounded-md text-sm text-red-600 border border-red-100 mt-2">
                            หมายเหตุ: {request.reason}
                        </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      
      <style jsx global>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes slideDown { from { transform: translateY(0); opacity: 1; } to { transform: translateY(20px); opacity: 0; } }
        .animate-fadeIn { animation: fadeIn 0.3s ease-in-out; }
        .animate-fadeOut { animation: fadeOut 0.3s ease-in-out; }
        .animate-slideUp { animation: slideUp 0.3s ease-out; }
        .animate-slideDown { animation: slideDown 0.3s ease-in; }
      `}</style>
    </div>
  );
}