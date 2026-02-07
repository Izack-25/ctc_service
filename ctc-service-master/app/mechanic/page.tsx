"use client";

import Image from 'next/image';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2'; 

// Import Icons
import { 
    FaStar, FaCheck, FaHistory, FaSignOutAlt, FaClock, 
    FaCheckCircle, FaSpinner, FaTimesCircle, FaMapMarkerAlt, 
    FaUser, FaCalendarAlt, FaThumbsUp, FaPlay, FaTrash, 
    FaSearch, FaPhone, FaRedo, FaEnvelope, FaTools, FaEdit, FaSave
} from "react-icons/fa";

type JobStatus = "pending" | "accepted" | "in_progress" | "completed" | "declined";
type PageTab = "active" | "history";

type Job = {
    id: string;
    title: string;
    customer: string;
    address: string;
    scheduled: string;
    status: JobStatus;
    details?: string;
    reason?: string;
    tech_id?: number;
    phone?: string;
    completed_at?: string;
};

export default function MechanicDashboard() {
    const router = useRouter();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [currentMechanic, setCurrentMechanic] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const [filter, setFilter] = useState<"all" | JobStatus>("all");
    const [query, setQuery] = useState("");
    
    // Modals
    const [modalOpen, setModalOpen] = useState(false);
    const [modalClosing, setModalClosing] = useState(false);
    const [modalReason, setModalReason] = useState("");
    const [modalJobId, setModalJobId] = useState<string | null>(null);
    
    // State สำหรับแก้ไขโปรไฟล์
    const [profileModalOpen, setProfileModalOpen] = useState(false);
    const [profileData, setProfileData] = useState({
        name: "", lname: "", tel: "", email: "", password: ""
    });

    const [tab, setTab] = useState<PageTab>("active");

    useEffect(() => {
        const storedMechanic = localStorage.getItem('currentMechanic');
        if (!storedMechanic) {
            router.push('/mechanic/login');
            return;
        }
        const mech = JSON.parse(storedMechanic);
        setCurrentMechanic(mech);
        fetchJobs(mech.tech_id || mech.id); 
    }, []);

    useEffect(() => {
        setFilter("all");
        setQuery("");
    }, [tab]);

    const fetchJobs = async (mechanicId?: number) => {
        let idToSend = mechanicId;
        if (!idToSend) {
            const stored = localStorage.getItem('currentMechanic');
            if (stored) {
                const m = JSON.parse(stored);
                idToSend = m.tech_id || m.id;
            }
        }
        if (!idToSend) return;

        try {
            const res = await fetch(`http://localhost:4000/mechanic/jobs?id=${idToSend}`);
            const data = await res.json();

            if (Array.isArray(data)) {
                const mappedJobs = data.map((item: any) => ({
                    id: item.id || `N-${item.n_topic_id}` || `S-${item.sys_topic_id}`,
                    title: item.title || item.issue,
                    customer: item.customer || `${item.user_name} ${item.user_lname}`,
                    address: item.address || item.department || "ไม่ระบุ",
                    scheduled: new Date(item.created_at).toLocaleString('th-TH'),
                    status: item.status,
                    details: item.details || item.net_report || item.sys_report,
                    reason: item.reason,
                    tech_id: item.tech_id,
                    phone: item.tel || "-",
                    completed_at: item.completed_at ? new Date(item.completed_at).toLocaleString('th-TH') : undefined
                }));
                setJobs(mappedJobs);
            }
        } catch (error) {
            console.error("Error fetching jobs:", error);
        } finally {
            setLoading(false);
        }
    };

    async function updateStatus(id: string, status: JobStatus, reason: string = "", isReopen: boolean = false) {
        if (!currentMechanic) return;
        
        // ถ้าเป็นการกดซ่อมใหม่ (จากสถานะ Completed -> In Progress)
        if (isReopen && status === 'in_progress') {
            const result = await Swal.fire({
                title: 'ยืนยันการเปิดงานซ่อมใหม่?',
                text: "สถานะงานจะเปลี่ยนกลับเป็น 'กำลังดำเนินการ' เพื่อให้คุณเริ่มงานใหม่",
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'ยืนยัน',
                cancelButtonText: 'ยกเลิก'
            });

            if (!result.isConfirmed) return;
        }

        // ถ้าเป็นการกดซ่อมใหม่ (จากสถานะ Declined -> In Progress) 
        if (isReopen && status === 'pending') { // แก้ไข: ตรงนี้ถ้าส่ง pending มาต้องเปลี่ยนเป็น in_progress ตามที่ตกลง
             // แต่ใน JSX ด้านล่างคุณส่ง in_progress มาแล้ว ดังนั้นส่วนนี้อาจไม่ได้ใช้
             // แต่ถ้าจะให้ชัวร์ ควรแก้ logic ให้รองรับการส่ง in_progress จาก Declined ด้วย
        }
        
        // Logic เพิ่มเติม: ถ้ามาจาก Declined และต้องการ Reopen -> ให้ไป in_progress (ตามที่แก้ใน JSX)
        // ซึ่ง JSX ส่ง in_progress มาแล้ว ดังนั้นจะเข้าเงื่อนไขแรก (Completed -> In Progress) ได้เลย
        // แต่เพื่อความชัดเจน แยก message ก็ได้ครับ

        const finalReason = (isReopen) ? "" : reason;

        try {
            const res = await fetch('http://localhost:4000/mechanic/jobs/update', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: id,
                    status: status,
                    reason: finalReason,
                    tech_id: currentMechanic.tech_id
                })
            });
            if (res.ok) {
                const updatedCompletedAt = status === 'completed' 
                    ? new Date().toLocaleString('th-TH') 
                    : (status === 'in_progress' || status === 'pending' ? undefined : jobs.find(j => j.id === id)?.completed_at);

                setJobs((prev) => prev.map((j) => (j.id === id ? { 
                    ...j, 
                    status, 
                    reason: finalReason,
                    tech_id: currentMechanic.tech_id,
                    completed_at: updatedCompletedAt
                } : j)));

                const Toast = Swal.mixin({
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 2000,
                    timerProgressBar: true,
                });
                
                let msg = "อัปเดตสถานะเรียบร้อย";
                if (status === 'accepted') msg = "รับงานเรียบร้อย";
                if (status === 'completed') msg = "งานเสร็จสิ้นแล้ว!";
                if (status === 'declined') msg = "บันทึกสถานะไม่สำเร็จแล้ว";
                if (status === 'pending') msg = "เปิดงานซ่อมใหม่เรียบร้อย";
                if (isReopen && status === 'in_progress') msg = "เปิดงานซ่อมใหม่เรียบร้อย (กำลังดำเนินการ)";
                if (status === 'in_progress' && !isReopen) msg = "เริ่มดำเนินการซ่อม";

                Toast.fire({ icon: 'success', title: msg });

            } else {
                Swal.fire('Error', 'เกิดข้อผิดพลาดในการอัปเดตสถานะ', 'error');
            }
        } catch (error) {
            Swal.fire('Error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
        }
    }

    const handleOpenProfileModal = () => {
        if (currentMechanic) {
            setProfileData({
                name: currentMechanic.tech_name,
                lname: currentMechanic.tech_lname,
                tel: currentMechanic.tech_tel,
                email: currentMechanic.tech_email || "",
                password: currentMechanic.tech_pass
            });
        }
        setProfileModalOpen(true);
    };

    const handleSaveProfile = async () => {
        if (!currentMechanic) return;

        // Validation เบอร์โทร
        const cleanTel = profileData.tel.replace(/[- ]/g, "");
        if (!/^\d+$/.test(cleanTel)) {
            Swal.fire('ข้อมูลไม่ถูกต้อง', 'เบอร์โทรศัพท์ต้องเป็นตัวเลขเท่านั้น', 'warning');
            return;
        }
        if (cleanTel.length !== 10 || !cleanTel.startsWith("0")) {
            Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก (เช่น 081xxxxxxx)', 'warning');
            return;
        }

        // ✅ Validation อีเมล (ต้องมี @ และ .)
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(profileData.email)) {
            Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกอีเมลให้ถูกต้อง (เช่น example@mail.com)', 'warning');
            return;
        }

        try {
            const res = await fetch('http://localhost:4000/mechanic/profile/update', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: currentMechanic.tech_id,
                    ...profileData,
                    tel: cleanTel
                })
            });

            const data = await res.json();

            if (res.ok) {
                const updatedMechanic = {
                    ...currentMechanic,
                    tech_name: profileData.name,
                    tech_lname: profileData.lname,
                    tech_tel: cleanTel,
                    tech_email: profileData.email,
                    tech_pass: profileData.password
                };
                setCurrentMechanic(updatedMechanic);
                localStorage.setItem('currentMechanic', JSON.stringify(updatedMechanic));
                
                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกข้อมูลเรียบร้อย',
                    showConfirmButton: false,
                    timer: 1500
                });
                setProfileModalOpen(false);
            } else {
                Swal.fire('บันทึกไม่สำเร็จ', data.error || 'เกิดข้อผิดพลาด', 'error');
            }
        } catch (error) {
            Swal.fire('Error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
        }
    };

    function openFailModal(jobId: string) {
        setModalJobId(jobId);
        setModalReason("");
        setModalClosing(false);
        setModalOpen(true);
    }

    function closeModal() {
        setModalClosing(true);
        setTimeout(() => {
            setModalOpen(false);
            setModalClosing(false);
        }, 300);
    }

    function submitFailReason() {
        if (!modalReason.trim()) {
            Swal.fire({
                title: 'กรุณาระบุเหตุผล',
                text: 'คุณจำเป็นต้องระบุสาเหตุที่ไม่สำเร็จก่อนบันทึก',
                icon: 'warning',
                confirmButtonText: 'ตกลง',
                confirmButtonColor: '#d33'
            });
            return;
        }

        if (modalJobId) {
            updateStatus(modalJobId, "declined", modalReason);
            closeModal();
            setModalJobId(null);
            setModalReason("");
        }
    }

    function logout() {
        Swal.fire({
            title: 'คุณต้องการออกจากระบบ?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'ใช่, ออกจากระบบ',
            cancelButtonText: 'ยกเลิก'
        }).then((result) => {
            if (result.isConfirmed) {
                localStorage.removeItem('currentMechanic');
                router.replace('/mechanic/login');
            }
        });
    }

    const getVisibleJobs = () => {
        if (!currentMechanic) return [];
        return jobs.filter(j => {
            if (j.status === 'pending') return true; 
            return j.tech_id === currentMechanic.tech_id; 
        });
    };

    const visibleJobs = getVisibleJobs();

    function filteredJobs() {
        return visibleJobs.filter((j) => {
            if (query) {
                const q = query.toLowerCase();
                const match = 
                    j.title.toLowerCase().includes(q) ||
                    j.customer.toLowerCase().includes(q) ||
                    j.id.toLowerCase().includes(q);
                if (!match) return false;
            }

            if (tab === "history") {
                return j.status === "completed" || j.status === "declined";
            } else {
                if (filter === "all") {
                    return j.status !== "completed" && j.status !== "declined";
                } else {
                    return j.status === filter;
                }
            }
        });
    }

    const activeJobs = visibleJobs.filter(j => j.status !== "completed" && j.status !== "declined");
    
    const counts = {
        total: visibleJobs.length,
        activeTotal: activeJobs.length,
        historyTotal: visibleJobs.length - activeJobs.length,
        pending: visibleJobs.filter((j) => j.status === "pending").length,
        accepted: visibleJobs.filter((j) => j.status === "accepted").length,
        in_progress: visibleJobs.filter((j) => j.status === "in_progress").length,
        completed: visibleJobs.filter((j) => j.status === "completed").length,
        declined: visibleJobs.filter((j) => j.status === "declined").length,
    };

    if (loading) return <div className="flex h-screen items-center justify-center font-bold text-gray-500">กำลังโหลดข้อมูล...</div>;

    return (
        <div className="flex min-h-screen bg-[#F3F3F3]">
            {/* Modal เหตุผลไม่สำเร็จ */}
            {modalOpen && (
                <div className={`fixed inset-0 bg-white-20 bg-opacity-50 backdrop-blur-sm z-40 ${modalClosing ? 'animate-fadeOut' : 'animate-fadeIn'}`} onClick={() => closeModal()} />
            )}
            {modalOpen && (
                <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${modalClosing ? 'animate-slideDown' : 'animate-slideUp'}`}>
                    <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><FaTimesCircle className="text-red-500" /> เหตุผลที่ไม่สำเร็จ</h2>
                        <textarea value={modalReason} onChange={(e) => setModalReason(e.target.value)} placeholder="กรุณาใส่เหตุผล..." className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-red-500 mb-4 resize-none" rows={4} />
                        <div className="flex gap-2">
                            <button onClick={() => closeModal()} className="flex-1 px-4 py-2 rounded-lg bg-gray-200 text-gray-800 font-medium hover:bg-gray-300 transition-all duration-200">ยกเลิก</button>
                            <button onClick={submitFailReason} className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-all duration-200 flex items-center justify-center gap-2"><FaCheck size={14} /> ยืนยัน</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal แก้ไขโปรไฟล์ */}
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
                            <div><label className="text-sm font-bold text-gray-600">อีเมล</label><input type="email" value={profileData.email} onChange={(e) => setProfileData({...profileData, email: e.target.value})} className="w-full border rounded-lg p-2 mt-1" /></div>
                            <div><label className="text-sm font-bold text-gray-600">รหัสผ่าน</label><input type="text" value={profileData.password} onChange={(e) => setProfileData({...profileData, password: e.target.value})} className="w-full border rounded-lg p-2 mt-1" placeholder="ตั้งรหัสผ่านใหม่" /></div>
                        </div>
                        <div className="flex gap-2 mt-6">
                            <button onClick={() => setProfileModalOpen(false)} className="flex-1 py-2.5 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300">ยกเลิก</button>
                            <button onClick={handleSaveProfile} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 flex items-center justify-center gap-2"><FaSave /> บันทึก</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Sidebar */}
            <div className="p-4">
                <div className="flex flex-col bg-white rounded-lg border border-gray-100 w-1.5/12 px-2 py-3 min-h-full fixed h-[95vh]">
                    <Image className='mx-auto' src="/logo.png" alt="CTC Logo" width={40} height={40} />
                    <span className="mx-auto font-bold">Mechanic</span>
                    <span className="mx-auto font-bold text-xs text-gray-500">ระบบจัดการงานช่าง</span>
                    <hr className="text-gray-200 my-2" />
                    <ul className="flex flex-col gap-2 text-sm">
                        <li onClick={() => setTab("active")} className={`px-4 py-2 rounded-lg cursor-pointer transition-all duration-200 flex items-center gap-2 ${tab === "active" ? "bg-gray-900 text-white" : "hover:bg-gray-100"}`}><FaStar /> งานที่ได้รับมอบหมาย</li>
                        <li onClick={() => setTab("history")} className={`px-4 py-2 rounded-lg cursor-pointer transition-all duration-200 flex items-center gap-2 ${tab === "history" ? "bg-gray-900 text-white" : "hover:bg-gray-100"}`}><FaHistory /> ประวัติการซ่อม</li>
                    </ul>
                    <div className='mt-auto flex flex-col gap-2'>
                        <hr className="text-gray-200 my-2" />
                        <button onClick={logout} className="px-4 py-2 rounded-lg hover:bg-red-100 hover:text-red-500 cursor-pointer text-center transition-all duration-200 flex items-center justify-center gap-2"><FaSignOutAlt /> ออกจากระบบ</button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex flex-1 flex-col ml-[13%] p-6 overflow-y-auto max-h-screen">
                <span><span className='text-gray-500'>Page </span>/ Mechanic</span><br />
                <span className='text-xl font-bold'>Mechanic Dashboard</span>
                
                {/* Header Profile with Edit Button */}
                <div className="mb-6 mt-4 p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center relative group">
                    <div>
                        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <span className="bg-blue-100 text-blue-600 p-2 rounded-full"><FaUser size={14}/></span>
                            ยินดีต้อนรับ, {currentMechanic?.tech_name} {currentMechanic?.tech_lname}
                            <button onClick={handleOpenProfileModal} className="ml-2 text-gray-400 hover:text-blue-600 transition-colors" title="แก้ไขข้อมูลส่วนตัว">
                                <FaEdit size={16} />
                            </button>
                        </h2>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-600 mt-2 ml-10">
                            <span className="flex items-center gap-1">
                                <FaPhone size={12} className="text-green-500"/> {currentMechanic?.tech_tel}
                            </span>
                            <span className="flex items-center gap-1">
                                <FaEnvelope size={12} className="text-orange-500"/> {currentMechanic?.tech_email || "-"}
                            </span>
                        </div>
                    </div>
                    <div className="hidden md:block">
                        <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-bold flex items-center gap-1">
                            <FaCheckCircle size={10} /> Online
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-4 gap-4 mb-8">
                    <div className="bg-gray-900 w-full flex flex-col p-5 rounded-xl"><span className='flex justify-center items-center gap-x-2 font-medium text-gray-400 text-center'><FaStar /> งานทั้งหมด</span><span className='text-8xl text-white text-center'>{counts.total}</span></div>
                    <div className="bg-green-600 w-full flex flex-col p-5 rounded-xl"><span className='flex justify-center items-center gap-x-2 font-medium text-gray-200 text-center'><FaCheck /> งานที่เสร็จสิ้น</span><span className='text-8xl text-white text-center'>{counts.completed}</span></div>
                    <div className="bg-yellow-500 w-full flex flex-col p-5 rounded-xl"><span className='flex justify-center items-center gap-x-2 font-medium text-gray-200 text-center'><FaSpinner /> งานที่กำลังดำเนินการ</span><span className='text-8xl text-white text-center'>{counts.in_progress}</span></div>
                    <div className="bg-red-500 w-full flex flex-col p-5 rounded-xl"><span className='flex justify-center items-center gap-x-2 font-medium text-gray-200 text-center'><FaClock /> งานรอดำเนินการ</span><span className='text-8xl text-white text-center'>{counts.pending}</span></div>
                </div>

                {tab === "active" && (
                    <div className="flex gap-2 mb-6 flex-wrap">
                        <button onClick={() => setFilter("all")} className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${filter === "all" ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 hover:bg-gray-100'}`}><FaStar size={14} /> ทั้งหมด ({counts.total})</button>
                        <button onClick={() => setFilter("pending")} className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${filter === "pending" ? 'bg-red-500 text-white' : 'bg-white border border-gray-200 hover:bg-gray-100'}`}><FaClock size={14} /> ยังไม่ได้ทำ ({counts.pending})</button>
                        <button onClick={() => setFilter("accepted")} className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${filter === "accepted" ? 'bg-green-600 text-white' : 'bg-white border border-gray-200 hover:bg-gray-100'}`}><FaThumbsUp size={14} /> รับงาน ({counts.accepted})</button>
                        <button onClick={() => setFilter("in_progress")} className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${filter === "in_progress" ? 'bg-yellow-500 text-white' : 'bg-white border border-gray-200 hover:bg-gray-100'}`}><FaSpinner size={14} /> กำลังทำ ({counts.in_progress})</button>
                        <button onClick={() => setFilter("completed")} className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${filter === "completed" ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 hover:bg-gray-100'}`}><FaCheckCircle size={14} /> เสร็จแล้ว ({counts.completed})</button>
                        <button onClick={() => setFilter("declined")} className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${filter === "declined" ? 'bg-gray-500 text-white' : 'bg-white border border-gray-200 hover:bg-gray-100'}`}><FaTimesCircle size={14} /> ไม่สำเร็จ ({counts.declined})</button>
                    </div>
                )}
                {tab === "history" && (
                    <div className="mb-6 flex gap-2">
                        <span className="px-4 py-2 rounded-lg text-xl font-bold">ประวัติการซ่อมทั้งหมด ({counts.historyTotal})</span>
                    </div>
                )}

                <div className="mb-6 flex gap-2">
                    <div className="flex-1 relative">
                        <input 
                            placeholder="ค้นหา by id, ชื่อ, ลูกค้า" 
                            value={query} 
                            onChange={(e) => setQuery(e.target.value)} 
                            className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                        <FaSearch className="absolute right-3 top-3 text-gray-400" size={16} />
                    </div>
                    <button onClick={() => setQuery("")} className="px-4 py-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-100 transition-all duration-200">ล้าง</button>
                </div>

                {filteredJobs().length === 0 && <div className="text-center text-gray-500 py-8">ไม่พบงาน</div>}

                <div className="grid gap-3">
                    {filteredJobs().map((job) => (
                        <div key={job.id} className="bg-white border border-gray-200 rounded-lg p-4 flex gap-4 hover:shadow-md transition-all duration-200">
                            <div className="flex-1">
                                <div className="font-bold text-lg mb-2 flex items-center gap-2">{job.title} — <span className="text-gray-500 text-sm">{job.id}</span></div>
                                <div className="text-gray-600 text-sm flex items-center gap-3 mb-2 flex-wrap">
                                    <span className="flex items-center gap-1"><FaUser size={14} /> {job.customer}</span>
                                    <span className="flex items-center gap-1 text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded-full"><FaPhone size={12} /> {job.phone}</span>
                                    <span className="flex items-center gap-1"><FaMapMarkerAlt size={14} /> {job.address}</span>
                                </div>
                                <div className="text-gray-500 text-sm flex items-center gap-1 mb-2">
                                    <span className="flex items-center gap-1"><FaCalendarAlt size={13} /> แจ้ง: {job.scheduled}</span>
                                    {job.status === 'completed' && job.completed_at && (
                                        <span className="flex items-center gap-1 text-green-600 ml-3 font-medium bg-green-50 px-2 py-0.5 rounded-full">
                                            <FaCheckCircle size={13} /> เสร็จ: {job.completed_at}
                                        </span>
                                    )}
                                </div>
                                {job.details && <div className="text-gray-700 text-sm mt-2">{job.details}</div>}
                                {job.status === "declined" && job.reason && (
                                    <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200">
                                        <div className="text-red-700 font-medium text-xs mb-1">เหตุผล:</div>
                                        <div className="text-red-600 text-sm">{job.reason}</div>
                                    </div>
                                )}
                            </div>
                            <div className="text-right min-w-max">
                                <div className="mb-4">
                                    <span className={`px-4 py-1 rounded-full font-bold ${getStatusText(job.status)} flex items-center gap-2 justify-center ${getStatusBg(job.status)}`}>
                                        {getStatusIcon(job.status)} {readableStatus(job.status)}
                                    </span>
                                </div>
                                <div className="flex gap-2 flex-col">
                                    {job.status === "pending" && (
                                        <button onClick={() => updateStatus(job.id, "accepted")} className="px-3 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 transition-all duration-200 flex items-center justify-center gap-2"><FaThumbsUp size={14} /> รับงาน</button>
                                    )}
                                    {job.status === "accepted" && (
                                        <>
                                            <button onClick={() => updateStatus(job.id, "in_progress")} className="px-3 py-2 rounded-lg bg-yellow-500 text-white font-medium hover:bg-yellow-600 transition-all duration-200 flex items-center justify-center gap-2"><FaPlay size={14} /> เริ่มงาน</button>
                                        </>
                                    )}
                                    {job.status === "in_progress" && (
                                        <>
                                            <button onClick={() => updateStatus(job.id, "completed")} className="px-3 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-all duration-200 flex items-center justify-center gap-2"><FaCheckCircle size={14} /> เสร็จสิ้น</button>
                                            <button onClick={() => openFailModal(job.id)} className="px-3 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-all duration-200 flex items-center justify-center gap-2"><FaTimesCircle size={14} /> ไม่สำเร็จ</button>
                                        </>
                                    )}
                                    {job.status === "completed" && (
                                        <button onClick={() => updateStatus(job.id, "in_progress", "", true)} className="px-3 py-2 rounded-lg bg-yellow-500 text-white font-medium hover:bg-yellow-600 transition-all duration-200 flex items-center justify-center gap-2">
                                            <FaRedo size={14} /> เริ่มซ่อมใหม่
                                        </button>
                                    )}
                                    {/* ✅ ปุ่มซ่อมใหม่เมื่อถูกปฏิเสธ (ส่ง isReopen = true) */}
                                    {job.status === "declined" && (
                                        <button onClick={() => updateStatus(job.id, "in_progress", "", true)} className="px-3 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-all duration-200 flex items-center justify-center gap-2">
                                            <FaRedo size={14} /> ซ่อมใหม่
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* CSS Animations */}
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
    )
}

function readableStatus(s: JobStatus) {
  switch (s) {
    case "pending": return "ยังไม่ได้ทำ";
    case "accepted": return "รับงาน";
    case "in_progress": return "กำลังทำ";
    case "completed": return "เสร็จแล้ว";
    case "declined": return "ไม่สำเร็จ";
  }
}

function getStatusBg(s: JobStatus) {
  switch (s) {
    case "pending": return "bg-red-200";
    case "accepted": return "bg-green-200";
    case "in_progress": return "bg-yellow-200";
    case "completed": return "bg-blue-200";
    case "declined": return "bg-gray-200";
  }
}

function getStatusText(s: JobStatus) {
  switch (s) {
    case "pending": return "text-red-900";
    case "accepted": return "text-green-900";
    case "in_progress": return "text-yellow-900";
    case "completed": return "text-blue-900";
    case "declined": return "text-gray-900";
  }
}

function getStatusIcon(s: JobStatus) {
  switch (s) {
    case "pending": return <FaClock size={14} />;
    case "accepted": return <FaThumbsUp size={14} />;
    case "in_progress": return <FaSpinner size={14} />;
    case "completed": return <FaCheck size={14} />;
    case "declined": return <FaTimesCircle size={14} />;
  }
}