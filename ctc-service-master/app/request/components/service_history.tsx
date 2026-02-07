"use client";

import Image from "next/image";
import { useState, useEffect, useMemo } from "react";
import Swal from 'sweetalert2'; // อย่าลืม npm install sweetalert2
// ... (Import Icons เดิมของคุณ) ...
import { FaPaperPlane } from "@react-icons/all-files/fa/FaPaperPlane";
import { FaClock } from "@react-icons/all-files/fa/FaClock";
import { FaUser } from "@react-icons/all-files/fa/FaUser";
import { FaPhone } from "@react-icons/all-files/fa/FaPhone";
import { FaBuilding } from "@react-icons/all-files/fa/FaBuilding";
import { FaTools } from "@react-icons/all-files/fa/FaTools";
import { FaEdit } from "@react-icons/all-files/fa/FaEdit";
import { FaSave } from "@react-icons/all-files/fa/FaSave";
import { FaCheckCircle } from "@react-icons/all-files/fa/FaCheckCircle";
import { FaSpinner } from "@react-icons/all-files/fa/FaSpinner";
import { FaTimesCircle } from "@react-icons/all-files/fa/FaTimesCircle";
import { FaThumbsUp } from "@react-icons/all-files/fa/FaThumbsUp";
import { FaStar } from "@react-icons/all-files/fa/FaStar";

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
  completedDate?: string;
  status: RequestStatus;
  reason?: string;
  tech_name?: string;
  tech_tel?: string;
};

const CATEGORIES = [
  { value: "networking", label: "เครือข่าย (Internet/Wifi)" },
  { value: "hardware", label: "ฮาร์ดแวร์/ซอฟต์แวร์ (คอมพิวเตอร์/โปรแกรม)" },
  { value: "printer", label: "เครื่องพิมพ์" },
  { value: "other", label: "อื่น ๆ" },
];

type ServiceHistoryProps = {
  currentUser: any; 
  onLogout: () => void;
};

export default function ServiceHistory({ currentUser, onLogout }: ServiceHistoryProps) {
  const [user, setUser] = useState<any>(currentUser);
  
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [activeTab, setActiveTab] = useState<"form" | "history">("form");
  const [showForm, setShowForm] = useState(false);
  const [formClosing, setFormClosing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [filter, setFilter] = useState<string>("all");

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileData, setProfileData] = useState({
      name: "", lname: "", tel: "", department: ""
  });

  const [formData, setFormData] = useState({
    address: "",
    description: "",
    category: "networking",
  });

  // ✅ แก้ไข: ลบ useEffect ที่เช็ค LocalStorage แล้ว Redirect ออกไปเลย
  // เพราะหน้านี้ถูกควบคุมโดยไฟล์แม่ (RequestServicePage) แล้ว
  useEffect(() => {
    if (currentUser) {
      setUser(currentUser);
      fetchHistory(currentUser.user_id);
    }
  }, [currentUser]);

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
          completedDate: item.completed_at ? new Date(item.completed_at).toLocaleString('th-TH') : undefined,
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
        Swal.fire({
            title: 'บันทึกสำเร็จ!',
            text: 'ส่งเรื่องแจ้งซ่อมเรียบร้อยแล้ว',
            icon: 'success',
            timer: 2000,
            showConfirmButton: false
        });
        
        fetchHistory(user.user_id);
        setShowForm(false);
        setFormData({ address: "", description: "", category: "networking" });
        setActiveTab("history");
      } else {
        Swal.fire('บันทึกไม่สำเร็จ', 'กรุณาลองใหม่อีกครั้ง', 'error');
      }
    } catch (err) {
      Swal.fire('Error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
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

    // Validation เบอร์โทร
    const cleanTel = profileData.tel.replace(/[- ]/g, "");
    if (!/^\d+$/.test(cleanTel)) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'เบอร์โทรศัพท์ต้องเป็นตัวเลขเท่านั้น', 'warning');
        return;
    }
    if (cleanTel.length !== 10 || !cleanTel.startsWith("0")) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก', 'warning');
        return;
    }

    try {
      const res = await fetch('http://localhost:4000/user/profile/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            id: user.user_id,
            ...profileData,
            tel: cleanTel
        })
      });

      const data = await res.json();

      if (res.ok) {
          const updatedUser = {
            ...user,
            user_name: profileData.name,
            user_lname: profileData.lname,
            tel: cleanTel,
            department: profileData.department
          };
          
          setUser(updatedUser); 
          // ✅ ใช้ Key 'user_data' ให้ตรงกันกับไฟล์หน้าหลัก
          localStorage.setItem('user_data', JSON.stringify(updatedUser)); 
          
          Swal.fire({
            title: 'บันทึกเรียบร้อย',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
          });
          setProfileModalOpen(false);
      } else {
          Swal.fire('บันทึกไม่สำเร็จ', data.error, 'error');
      }
    } catch (error) {
        Swal.fire('Error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
    }
  };

  const handleLogout = () => {
    Swal.fire({
        title: 'ยืนยันการออกจากระบบ?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'ออกจากระบบ',
        cancelButtonText: 'ยกเลิก'
    }).then((result) => {
        if (result.isConfirmed) {
            onLogout();
        }
    });
  };

  function getCategoryLabel(category: string) {
    return CATEGORIES.find((c) => c.value === category)?.label || category;
  }

  function getStatusLabel(status: RequestStatus) {
    switch (status) {
      case "pending": return "รอรับงาน";
      case "accepted": return "รับงานแล้ว";
      case "confirmed": return "ยืนยันแล้ว";
      case "in_progress": return "กำลังซ่อม";
      case "completed": return "เสร็จเรียบร้อย";
      case "declined": return "ไม่สำเร็จ";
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

  const counts = useMemo(() => {
    return {
      all: requests.length,
      pending: requests.filter(r => r.status === 'pending').length,
      accepted: requests.filter(r => r.status === 'accepted').length,
      in_progress: requests.filter(r => r.status === 'in_progress').length,
      completed: requests.filter(r => r.status === 'completed').length,
      declined: requests.filter(r => r.status === 'declined').length
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter(r => r.status === filter);
  }, [requests, filter]);

  const getFilterButtonStyle = (key: string, isActive: boolean) => {
    if (!isActive) return "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50";
    switch (key) {
      case 'all': return "bg-gray-800 text-white border-gray-800";
      case 'pending': return "bg-red-500 text-white border-red-500";
      case 'accepted': return "bg-blue-600 text-white border-blue-600";
      case 'in_progress': return "bg-yellow-500 text-white border-yellow-500";
      case 'completed': return "bg-green-600 text-white border-green-600";
      case 'declined': return "bg-gray-500 text-white border-gray-500";
      default: return "bg-gray-800 text-white";
    }
  };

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
                      <div>
                          <label className="text-sm font-bold text-gray-600">เบอร์โทรศัพท์</label>
                          <input 
                            type="tel" 
                            maxLength={10} 
                            value={profileData.tel} 
                            onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, ''); 
                                setProfileData({...profileData, tel: val});
                            }} 
                            className="w-full border rounded-lg p-2 mt-1" 
                          />
                          <p className="text-xs text-gray-400 mt-1">* กรอกตัวเลขให้ครบ 10 หลัก</p>
                      </div>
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
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-นามสกุล</label><input type="text" value={`${user?.user_name} ${user?.user_lname}`} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">เบอร์โทรศัพท์</label><input type="tel" value={user?.tel} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" /></div>
                </div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">ที่อยู่ / แผนก</label><input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="เช่น ตึก A ห้องคอม 2" className="w-full px-3 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">หมวดหมู่</label><select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg">{CATEGORIES.map((cat) => <option key={cat.value} value={cat.value}>{cat.label}</option>)}</select></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">รายละเอียดสาเหตุ</label><textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="เช่น เน็ตหลุดบ่อย, คอมเปิดไม่ติด" className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none" rows={4} required /></div>
                <div className="flex gap-3 pt-4"><button type="button" onClick={() => closeForm()} className="flex-1 px-4 py-2.5 rounded-lg bg-gray-200 text-gray-800 font-medium hover:bg-gray-300">ยกเลิก</button><button type="submit" disabled={isLoading} className="flex-1 px-4 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 flex items-center justify-center gap-2">{isLoading ? 'กำลังส่ง...' : <><FaPaperPlane size={16} /> ส่งแบบฟอร์ม</>}</button></div>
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
                  <div className="flex items-center gap-2 text-blue-800 font-bold text-sm"><FaUser /> ข้อมูลผู้ใช้งาน</div>
                  <button onClick={handleOpenProfileModal} className="text-gray-400 hover:text-blue-600 transition-colors" title="แก้ไขข้อมูลส่วนตัว"><FaEdit size={14} /></button>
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
            <button onClick={handleLogout} className="w-full px-4 py-2 rounded-lg text-red-600 hover:bg-red-50 text-sm font-medium">ออกจากระบบ</button>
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
            
            {/* Filter Bar */}
            <div className="flex gap-2 mb-6 flex-wrap overflow-x-auto pb-2">
                <button onClick={() => setFilter("all")} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${getFilterButtonStyle('all', filter === 'all')}`}><FaStar size={12}/> ทั้งหมด ({counts.all})</button>
                <button onClick={() => setFilter("pending")} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${getFilterButtonStyle('pending', filter === 'pending')}`}><FaClock size={12}/> รอรับงาน ({counts.pending})</button>
                <button onClick={() => setFilter("accepted")} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${getFilterButtonStyle('accepted', filter === 'accepted')}`}><FaThumbsUp size={12}/> รับงานแล้ว ({counts.accepted})</button>
                <button onClick={() => setFilter("in_progress")} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${getFilterButtonStyle('in_progress', filter === 'in_progress')}`}><FaSpinner size={12}/> กำลังดำเนินการ ({counts.in_progress})</button>
                <button onClick={() => setFilter("completed")} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${getFilterButtonStyle('completed', filter === 'completed')}`}><FaCheckCircle size={12}/> เสร็จสิ้น ({counts.completed})</button>
                <button onClick={() => setFilter("declined")} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${getFilterButtonStyle('declined', filter === 'declined')}`}><FaTimesCircle size={12}/> ไม่สำเร็จ ({counts.declined})</button>
            </div>

            {filteredRequests.length === 0 ? (
              <div className="text-center text-gray-500 py-12 bg-white rounded-lg border border-gray-200">ไม่พบรายการแจ้งซ่อมในหมวดนี้</div>
            ) : (
              <div className="grid gap-4">
                {filteredRequests.map((request) => (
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
                    
                    {request.status === 'completed' && request.completedDate && (
                      <div className="mt-2 text-xs text-green-600 font-medium flex items-center gap-1">
                          <FaCheckCircle /> ดำเนินการเสร็จสิ้นเมื่อ: {request.completedDate}
                      </div>
                    )}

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