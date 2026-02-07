"use client";

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import Swal from 'sweetalert2'; 

// Import Icons
import {
  FaStar, FaCheck, FaSignOutAlt, FaClock, FaCheckCircle,
  FaMapMarkerAlt, FaUser, FaUsers, FaList,
  FaChartBar, FaPhone, FaEnvelope, FaRedo, FaPlus, FaTrash,
  FaFileAlt, FaPrint, FaEdit, FaSave, FaUserFriends, FaBuilding,
  FaSearch, FaTimesCircle, FaTools, FaPowerOff 
} from "react-icons/fa";

// Charts
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

// --- Types ---
type JobStatus = "pending" | "approved" | "rejected" | "completed" | "failed" | "accepted" | "in_progress" | "declined";
type MechanicStatus = "active" | "inactive";

type Job = {
  id: string;
  title: string;
  customer: string;
  address: string;
  scheduled: string;
  status: JobStatus;
  details?: string;
  priority: "low" | "medium" | "high";
  estimatedHours: number;
  completedDate?: string;
  phone?: string;
  reason?: string;
  completed_at?: string;
  rawDate: string;
  tech_id?: number;
  mechanic_name?: string;
  mechanic_tel?: string;
  mechanic_email?: string;
};

type Mechanic = {
  id: number;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  status: MechanicStatus;
  joinDate?: string;
  completedJobs: number;
};

type User = {
  id: string;
  name: string;
  lname: string;
  tel: string;
  department: string;
};

export default function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"summary" | "jobs" | "mechanics" | "report" | "users">("summary");

  const [jobs, setJobs] = useState<Job[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [jobFilter, setJobFilter] = useState<string>("all");
  
  const [query, setQuery] = useState("");

  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [reportType, setReportType] = useState<"net_topics" | "system_topics">("net_topics");

  // Modals
  const [mechanicModalOpen, setMechanicModalOpen] = useState(false);
  const [addMechanicModalOpen, setAddMechanicModalOpen] = useState(false);
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [adminProfileModalOpen, setAdminProfileModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);

  const [selectedMechanic, setSelectedMechanic] = useState<Mechanic | null>(null);
  // ✅ เพิ่ม status ใน FormData
  const [mechanicFormData, setMechanicFormData] = useState<{name: string, email: string, phone: string, specialty: string, status: MechanicStatus}>({ 
      name: "", email: "", phone: "", specialty: "ช่างซ่อมทั่วไป", status: "active" 
  });

  const [newMechanicData, setNewMechanicData] = useState({
    name: "", lname: "", tel: "", email: "", password: "", specialty: "ช่างซ่อมทั่วไป"
  });

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userFormData, setUserFormData] = useState({ name: "", lname: "", tel: "", department: "" });

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [lastUpdated, setLastUpdated] = useState("");

  const [currentAdmin, setCurrentAdmin] = useState<any>(null);
  const [adminFormData, setAdminFormData] = useState({ name: "", lname: "", tel: "", password: "" });

  useEffect(() => {
    const storedAdmin = localStorage.getItem('currentAdmin');
    if (storedAdmin) {
      try {
        const admin = JSON.parse(storedAdmin);
        setCurrentAdmin(admin);
      } catch (e) {
        console.error("Failed to parse admin data");
      }
    }

    fetchData();
    setLastUpdated(new Date().toLocaleTimeString('th-TH'));
  }, []);

  useEffect(() => {
    setQuery("");
    setJobFilter("all");
  }, [activeTab]);

  const fetchData = async () => {
    try {
      const mechRes = await fetch('http://localhost:4000/admin/mechanics');
      const mechData = await mechRes.json();
      let mappedMechs: Mechanic[] = [];
      
      if (Array.isArray(mechData)) {
        mappedMechs = mechData.map((m: any) => ({
          id: m.tech_id,
          name: `${m.tech_name} ${m.tech_lname}`,
          phone: m.tech_tel || "",
          email: m.tech_email || "",
          specialty: m.tech_specialty || "ช่างซ่อมทั่วไป",
          status: m.tech_status || "active",
          completedJobs: m.completed_jobs || 0
        }));
        setMechanics(mappedMechs);
      }

      const jobsRes = await fetch('http://localhost:4000/admin/jobs');
      const jobsData = await jobsRes.json();
      if (Array.isArray(jobsData)) {
        const mappedJobs: Job[] = jobsData.map((j: any) => {
          const foundMech = mappedMechs.find(m => m.id === j.tech_id);
          const mechanicTel = j.tech_tel || (foundMech ? foundMech.phone : "-");
          const mechanicEmail = foundMech ? foundMech.email : "-";

          return {
            id: j.id,
            title: j.title,
            customer: j.customer || `${j.user_name} ${j.user_lname}`,
            address: j.address || j.department || "ไม่ระบุ",
            scheduled: new Date(j.created_at).toLocaleString('th-TH'),
            rawDate: j.created_at,
            status: j.status as JobStatus,
            details: j.details || j.net_report || j.sys_report || "-",
            priority: (j.priority || "medium") as "low" | "medium" | "high",
            estimatedHours: Number(j.estimatedHours) || 0,
            phone: j.tel || "-",
            reason: j.reason,
            completed_at: j.completed_at ? new Date(j.completed_at).toLocaleString('th-TH') : undefined,
            tech_id: j.tech_id,
            mechanic_name: j.tech_name ? `${j.tech_name} ${j.tech_lname}` : undefined,
            mechanic_tel: mechanicTel,
            mechanic_email: mechanicEmail
          };
        });
        setJobs(mappedJobs);
      }

      const usersRes = await fetch('http://localhost:4000/admin/users');
      const usersData = await usersRes.json();
      if (Array.isArray(usersData)) {
        const mappedUsers: User[] = usersData.map((u: any) => ({
          id: u.user_id,
          name: u.user_name,
          lname: u.user_lname,
          tel: u.tel,
          department: u.department
        }));
        setUsers(mappedUsers);
      }

    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const stats = useMemo(() => {
    return {
      all: jobs.length,
      total: jobs.length,
      pending: jobs.filter(j => j.status === 'pending').length,
      accepted: jobs.filter(j => j.status === 'accepted').length,
      in_progress: jobs.filter(j => j.status === 'in_progress').length,
      completed: jobs.filter(j => j.status === 'completed').length,
      declined: jobs.filter(j => j.status === 'declined').length,
      approved: jobs.filter(j => j.status === 'accepted' || j.status === 'in_progress').length
    };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const statusMatch = jobFilter === 'all' ? true : job.status === jobFilter;
      if (!query) return statusMatch;
      const q = query.toLowerCase();
      const searchMatch = 
        job.title.toLowerCase().includes(q) ||
        job.customer.toLowerCase().includes(q) ||
        job.id.toLowerCase().includes(q) || 
        (job.details && job.details.toLowerCase().includes(q));
      return statusMatch && searchMatch;
    });
  }, [jobs, jobFilter, query]);

  const chartData = useMemo(() => {
    const timeSlots = { '08:00': 0, '10:00': 0, '12:00': 0, '14:00': 0, '16:00': 0 };
    jobs.forEach(job => {
      const timePart = job.scheduled.split(' ')[1];
      if (timePart) {
        const hour = parseInt(timePart.split(':')[0], 10);
        if (hour < 10) timeSlots['08:00']++;
        else if (hour < 12) timeSlots['10:00']++;
        else if (hour < 14) timeSlots['12:00']++;
        else if (hour < 16) timeSlots['14:00']++;
        else timeSlots['16:00']++;
      }
    });
    return [
      { name: '08:00-10:00', jobs: timeSlots['08:00'] },
      { name: '10:00-12:00', jobs: timeSlots['10:00'] },
      { name: '12:00-14:00', jobs: timeSlots['12:00'] },
      { name: '14:00-16:00', jobs: timeSlots['14:00'] },
      { name: '16:00+', jobs: timeSlots['16:00'] },
    ];
  }, [jobs]);

  const reportData = useMemo(() => {
    return jobs.filter(job => {
      const jobMonth = job.rawDate.slice(0, 7);
      const isMonthMatch = jobMonth === reportMonth;
      let isTypeMatch = false;
      if (reportType === 'net_topics') isTypeMatch = job.id.startsWith('N');
      if (reportType === 'system_topics') isTypeMatch = job.id.startsWith('S');
      return isMonthMatch && isTypeMatch;
    });
  }, [jobs, reportMonth, reportType]);

  const reportStats = useMemo(() => {
    const total = reportData.length;
    const completed = reportData.filter(j => j.status === 'completed').length;
    const failed = reportData.filter(j => j.status === 'declined').length;
    const pending = total - completed - failed;
    return { total, completed, failed, pending };
  }, [reportData]);

  const handlePrint = () => {
    window.print();
  };

  const handleOpenUserModal = (user: User) => {
    setSelectedUser(user);
    setUserFormData({
      name: user.name,
      lname: user.lname,
      tel: user.tel,
      department: user.department
    });
    setUserModalOpen(true);
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    const cleanTel = userFormData.tel.replace(/[- ]/g, "");
    if (!/^\d+$/.test(cleanTel) || cleanTel.length !== 10 || !cleanTel.startsWith("0")) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้องและครบ 10 หลัก', 'warning');
        return;
    }
    try {
      const res = await fetch('http://localhost:4000/admin/users/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedUser.id, ...userFormData, tel: cleanTel })
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === selectedUser.id ? { ...u, ...userFormData, tel: cleanTel } : u));
        setUserModalOpen(false);
        Swal.fire('สำเร็จ', 'บันทึกข้อมูลผู้ใช้เรียบร้อย', 'success');
      } else {
        Swal.fire('ผิดพลาด', data.error || 'บันทึกไม่สำเร็จ', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
    }
  };

  const handleDeleteUser = async (id: string) => {
    Swal.fire({
        title: 'ยืนยันการลบผู้ใช้?',
        text: "หากมีประวัติการซ่อมอาจลบไม่ได้",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'ลบข้อมูล'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`http://localhost:4000/admin/users/delete/${id}`, {
                    method: 'DELETE'
                });
                const data = await res.json();
                if (res.ok) {
                    setUsers(prev => prev.filter(u => u.id !== id));
                    Swal.fire('ลบสำเร็จ', 'ลบผู้ใช้งานเรียบร้อย', 'success');
                } else {
                    Swal.fire('ลบไม่สำเร็จ', data.error || 'อาจมีงานค้างในระบบ', 'error');
                }
            } catch (err) {
                Swal.fire('Error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
            }
        }
    });
  };

  const handleOpenAdminProfile = () => {
    if (currentAdmin) {
      setAdminFormData({
        name: currentAdmin.add_name || "",
        lname: currentAdmin.add_lname || "",
        tel: currentAdmin.add_tel || "",
        password: currentAdmin.password || ""
      });
      setAdminProfileModalOpen(true);
    }
  };

  const handleSaveAdminProfile = async () => {
    if (!currentAdmin) return;
    const cleanTel = adminFormData.tel.replace(/[- ]/g, "");
    if (!/^\d+$/.test(cleanTel) || cleanTel.length !== 10 || !cleanTel.startsWith("0")) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้องและครบ 10 หลัก', 'warning');
        return;
    }
    try {
      const res = await fetch('http://localhost:4000/admin/profile/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: currentAdmin.add_id, ...adminFormData, tel: cleanTel })
      });
      const data = await res.json();
      if (res.ok) {
        const updatedAdmin = { ...currentAdmin, add_name: adminFormData.name, add_lname: adminFormData.lname, add_tel: cleanTel, password: adminFormData.password };
        setCurrentAdmin(updatedAdmin);
        localStorage.setItem('currentAdmin', JSON.stringify(updatedAdmin));
        Swal.fire('สำเร็จ', 'แก้ไขข้อมูลส่วนตัวสำเร็จ', 'success');
        setAdminProfileModalOpen(false);
      } else {
        Swal.fire('ผิดพลาด', data.error || 'แก้ไขไม่สำเร็จ', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
    }
  };

  const handleOpenMechanicModal = (mechanic: Mechanic) => {
    setSelectedMechanic(mechanic);
    setMechanicFormData({
      name: mechanic.name || "",
      email: mechanic.email || "",
      phone: mechanic.phone || "",
      specialty: "ช่างซ่อมทั่วไป",
      status: mechanic.status // ✅ เก็บสถานะเดิมไว้
    });
    setMechanicModalOpen(true);
  };

  const handleAddMechanic = async () => {
    if (!newMechanicData.name || !newMechanicData.tel || !newMechanicData.password) {
      Swal.fire('ข้อมูลไม่ครบ', 'กรุณากรอกข้อมูลสำคัญให้ครบ (ชื่อ, เบอร์, รหัสผ่าน)', 'warning');
      return;
    }
    const cleanTel = newMechanicData.tel.replace(/[- ]/g, "");
    if (!/^\d+$/.test(cleanTel) || cleanTel.length !== 10 || !cleanTel.startsWith("0")) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก', 'warning');
        return;
    }
    // ✅ Validation อีเมล
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newMechanicData.email)) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกอีเมลให้ถูกต้อง (เช่น example@mail.com)', 'warning');
        return;
    }

    try {
      const payload = { ...newMechanicData, tel: cleanTel, specialty: "ช่างซ่อมทั่วไป" };
      const res = await fetch('http://localhost:4000/admin/mechanics/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        Swal.fire('สำเร็จ', 'เพิ่มช่างใหม่เรียบร้อยแล้ว', 'success');
        setAddMechanicModalOpen(false);
        setNewMechanicData({ name: "", lname: "", tel: "", email: "", password: "", specialty: "ช่างซ่อมทั่วไป" });
        fetchData();
      } else {
        Swal.fire('ผิดพลาด', data.error || 'เพิ่มข้อมูลไม่สำเร็จ', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
    }
  };

  const handleUpdateMechanic = async () => {
    if (!selectedMechanic) return;

    // ✅ เช็คว่ามีการแก้ไขข้อมูลหรือไม่ (เทียบกับข้อมูลเดิม)
    const isNameChanged = mechanicFormData.name !== selectedMechanic.name;
    const isEmailChanged = mechanicFormData.email !== selectedMechanic.email;
    const isPhoneChanged = mechanicFormData.phone !== selectedMechanic.phone;
    const isStatusChanged = mechanicFormData.status !== selectedMechanic.status;

    if (!isNameChanged && !isEmailChanged && !isPhoneChanged && !isStatusChanged) {
        // ถ้าไม่มีการเปลี่ยนแปลง ปิด Modal เลย ไม่ต้องแจ้งเตือน
        setMechanicModalOpen(false);
        return;
    }

    const cleanTel = mechanicFormData.phone.replace(/[- ]/g, "");
    if (!/^\d+$/.test(cleanTel) || cleanTel.length !== 10 || !cleanTel.startsWith("0")) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก', 'warning');
        return;
    }

    // ✅ Validation อีเมล
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(mechanicFormData.email)) {
        Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกอีเมลให้ถูกต้อง (เช่น example@mail.com)', 'warning');
        return;
    }

    try {
      // ✅ ส่งข้อมูลไปอัปเดต (รวมทั้ง status ด้วย)
      const payload = { 
          id: selectedMechanic.id, 
          ...mechanicFormData, 
          phone: cleanTel, 
          specialty: "ช่างซ่อมทั่วไป",
          status: mechanicFormData.status // ส่งสถานะใหม่ไปด้วย
      };

      const res = await fetch('http://localhost:4000/admin/mechanics/edit', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setMechanics(prev => prev.map(m => m.id === selectedMechanic.id ? { 
            ...m, 
            ...mechanicFormData, 
            phone: cleanTel, 
            specialty: "ช่างซ่อมทั่วไป",
            status: mechanicFormData.status 
        } : m));
        setMechanicModalOpen(false);
        Swal.fire('สำเร็จ', 'บันทึกข้อมูลเรียบร้อย', 'success');
      } else {
        Swal.fire('ผิดพลาด', data.error || 'บันทึกไม่สำเร็จ', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
    }
  };

  // ✅ แก้ไขปุ่ม Toggle Status: แค่เปลี่ยน State (ยังไม่ส่ง API)
  const handleToggleMechanicStatus = () => {
    const newStatus = mechanicFormData.status === "active" ? "inactive" : "active";
    setMechanicFormData({ ...mechanicFormData, status: newStatus });
  };

  const handleDeleteMechanic = async (id: number) => {
    Swal.fire({
        title: 'ยืนยันการลบช่าง?',
        text: "คุณแน่ใจหรือไม่ที่จะลบข้อมูลช่างคนนี้ถาวร?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'ลบข้อมูล'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const res = await fetch(`http://localhost:4000/admin/mechanics/delete/${id}`, {
                    method: 'DELETE'
                });
                const data = await res.json();
                if (res.ok) {
                    setMechanics(prev => prev.filter(m => m.id !== id));
                    Swal.fire('ลบสำเร็จ', 'ลบข้อมูลเรียบร้อย', 'success');
                } else {
                    Swal.fire('ผิดพลาด', data.error || 'ลบไม่สำเร็จ', 'error');
                }
            } catch (err) {
                Swal.fire('Error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', 'error');
            }
        }
    });
  };

  const handleOpenJobModal = (job: Job) => {
    setSelectedJob(job);
    setJobModalOpen(true);
  };

  const handleJobAction = async (action: 'approve' | 'reject' | 'complete' | 'delete' | 'reopen') => {
    if (!selectedJob) return;

    if (action === 'delete') {
        const confirmResult = await Swal.fire({
            title: 'ลบงานนี้?',
            text: "คุณแน่ใจหรือไม่ที่จะลบงานนี้?",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'ยืนยันลบ'
        });
        if (!confirmResult.isConfirmed) return;
    }

    if (action === 'reopen') {
        const confirmResult = await Swal.fire({
            title: 'เปิดงานซ่อมใหม่?',
            text: "ยืนยันที่จะเปิดงานซ่อมนี้ใหม่หรือไม่?",
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'ยืนยัน'
        });
        if (!confirmResult.isConfirmed) return;
    }

    let newStatus = selectedJob.status;
    let shouldClearReason = false;

    if (action === 'approve') newStatus = 'approved';
    else if (action === 'reject') newStatus = 'declined';
    else if (action === 'complete') newStatus = 'completed';
    else if (action === 'reopen') {
      newStatus = 'in_progress';
      shouldClearReason = true;
    }

    try {
      if (action === 'delete') {
        await fetch('http://localhost:4000/admin/jobs/update', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: selectedJob.id, status: 'delete' })
        });
        setJobs(prev => prev.filter(j => j.id !== selectedJob.id));
        setJobModalOpen(false);
        Swal.fire('สำเร็จ', 'ลบงานเรียบร้อยแล้ว', 'success');
        return;
      }

      const bodyPayload: any = { id: selectedJob.id, status: newStatus };
      if (shouldClearReason) bodyPayload.reason = "";

      const res = await fetch('http://localhost:4000/admin/jobs/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });

      if (res.ok) {
        const updatedCompletedAt = newStatus === 'completed'
          ? new Date().toLocaleString('th-TH')
          : (shouldClearReason ? undefined : selectedJob.completed_at);

        setJobs(prev => prev.map(j => j.id === selectedJob.id ? {
          ...j,
          status: newStatus as JobStatus,
          reason: shouldClearReason ? "" : j.reason,
          completed_at: updatedCompletedAt as string
        } : j));
        setJobModalOpen(false);
        Swal.fire('สำเร็จ', 'อัปเดตสถานะเรียบร้อย', 'success');
      }
    } catch (err) {
      Swal.fire('Error', 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
    }
  };

  const handleLogout = () => {
    Swal.fire({
        title: 'ยืนยันการออกจากระบบ?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'ออกจากระบบ'
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('currentAdmin');
            router.push('/admin/login');
        }
    });
  };

  const getButtonLabel = (key: string) => {
    switch (key) {
      case 'all': return 'ทั้งหมด';
      case 'pending': return 'รอรับงาน';
      case 'accepted': return 'รับงานแล้ว';
      case 'in_progress': return 'กำลังดำเนินการ';
      case 'completed': return 'เสร็จสิ้น';
      case 'declined': return 'ไม่สำเร็จ';
      default: return key;
    }
  }

  const getCount = (key: string) => {
    return (stats as any)[key] || 0;
  }

  const getStatusThai = (status: string) => {
    switch (status) {
      case 'pending': return 'รอรับงาน';
      case 'accepted': return 'รับงานแล้ว';
      case 'in_progress': return 'กำลังดำเนินการ';
      case 'completed': return 'เสร็จสิ้น';
      case 'declined': return 'ไม่สำเร็จ';
      case 'approved': return 'อนุมัติแล้ว';
      default: return status;
    }
  }

  const getFilterButtonStyle = (key: string, isActive: boolean) => {
    if (!isActive) return "bg-white text-gray-600 border-gray-200 hover:bg-gray-50";
    switch (key) {
      case 'all': return "bg-gray-800 text-white border-gray-800";
      case 'pending': return "bg-red-500 text-white border-red-500";
      case 'accepted': return "bg-green-600 text-white border-green-600";
      case 'in_progress': return "bg-yellow-500 text-white border-yellow-500";
      case 'completed': return "bg-blue-600 text-white border-blue-600";
      case 'declined': return "bg-gray-500 text-white border-gray-500";
      default: return "bg-gray-800 text-white";
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F3F3F3] font-sans text-gray-800">
      <style jsx global>{`
        @media print {
          @page { margin: 10mm; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { background: white; font-size: 12px; }
          .print-container { padding: 0; margin: 0; width: 100%; box-shadow: none; border: none; }
          .report-table th, .report-table td { border: 1px solid #ccc; padding: 8px; vertical-align: top; }
          .report-table { width: 100%; border-collapse: collapse; }
        }
      `}</style>

      {/* --- Modal แก้ไขผู้ใช้ (User) --- */}
      {userModalOpen && selectedUser && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setUserModalOpen(false)} />
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden animate-slideUp">
            <div className="bg-blue-600 p-4 flex justify-between items-center">
              <h3 className="text-white font-bold text-lg flex items-center gap-2"><FaEdit /> แก้ไขข้อมูลผู้ใช้</h3>
              <button onClick={() => setUserModalOpen(false)} className="text-white hover:text-gray-200">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">ชื่อ</label><input type="text" value={userFormData.name} onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">นามสกุล</label><input type="text" value={userFormData.lname} onChange={(e) => setUserFormData({ ...userFormData, lname: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
              </div>
              <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">เบอร์โทรศัพท์</label>
              <input 
                type="tel" 
                maxLength={10}
                value={userFormData.tel} 
                onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, ''); 
                    setUserFormData({ ...userFormData, tel: val });
                }} 
                className="w-full p-2.5 border border-gray-300 rounded-lg" 
              />
              </div>
              <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">แผนก</label><input type="text" value={userFormData.department} onChange={(e) => setUserFormData({ ...userFormData, department: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
            </div>
            <div className="p-4 bg-gray-50 border-t flex gap-3 justify-end">
              <button onClick={() => setUserModalOpen(false)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg">ยกเลิก</button>
              <button onClick={handleUpdateUser} className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-md">บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {/* --- Modal Admin Profile --- */}
      {adminProfileModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setAdminProfileModalOpen(false)} />
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden animate-slideUp">
            <div className="bg-gray-900 p-4 flex justify-between items-center">
              <h3 className="text-white font-bold text-lg flex items-center gap-2"><FaEdit /> แก้ไขข้อมูลส่วนตัว</h3>
              <button onClick={() => setAdminProfileModalOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">ชื่อ</label><input type="text" value={adminFormData.name} onChange={(e) => setAdminFormData({ ...adminFormData, name: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">นามสกุล</label><input type="text" value={adminFormData.lname} onChange={(e) => setAdminFormData({ ...adminFormData, lname: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
              </div>
              <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">เบอร์โทรศัพท์</label>
              <input 
                type="tel" 
                maxLength={10}
                value={adminFormData.tel} 
                onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, ''); 
                    setAdminFormData({ ...adminFormData, tel: val });
                }}
                className="w-full p-2.5 border border-gray-300 rounded-lg" 
              />
              </div>
              <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">รหัสผ่าน</label><input type="text" value={adminFormData.password} onChange={(e) => setAdminFormData({ ...adminFormData, password: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" placeholder="ตั้งรหัสผ่านใหม่" /></div>
            </div>
            <div className="p-4 bg-gray-50 border-t flex gap-3 justify-end">
              <button onClick={() => setAdminProfileModalOpen(false)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg">ยกเลิก</button>
              <button onClick={handleSaveAdminProfile} className="px-6 py-2 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800 shadow-md">บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {/* ... Other Modals ... */}
      {addMechanicModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setAddMechanicModalOpen(false)} />
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden animate-slideUp">
            <div className="bg-blue-600 p-4 flex justify-between items-center">
              <h3 className="text-white font-bold text-lg flex items-center gap-2"><FaPlus /> เพิ่มช่างใหม่</h3>
              <button onClick={() => setAddMechanicModalOpen(false)} className="text-blue-100 hover:text-white">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">ชื่อ</label><input type="text" value={newMechanicData.name} onChange={(e) => setNewMechanicData({ ...newMechanicData, name: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">นามสกุล</label><input type="text" value={newMechanicData.lname} onChange={(e) => setNewMechanicData({ ...newMechanicData, lname: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">เบอร์โทร *</label>
                <input 
                    type="tel" 
                    maxLength={10}
                    value={newMechanicData.tel} 
                    onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, ''); 
                        setNewMechanicData({ ...newMechanicData, tel: val });
                    }}
                    className="w-full p-2.5 border border-gray-300 rounded-lg" required 
                />
                </div>
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">รหัสผ่าน *</label><input type="text" value={newMechanicData.password} onChange={(e) => setNewMechanicData({ ...newMechanicData, password: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" placeholder="ตั้งรหัสผ่าน" required /></div>
              </div>
              <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">อีเมล</label><input type="email" value={newMechanicData.email} onChange={(e) => setNewMechanicData({ ...newMechanicData, email: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
            </div>
            <div className="p-4 bg-gray-50 border-t flex gap-3 justify-end">
              <button onClick={() => setAddMechanicModalOpen(false)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg">ยกเลิก</button>
              <button onClick={handleAddMechanic} className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-md">เพิ่มข้อมูล</button>
            </div>
          </div>
        </div>
      )}

      {mechanicModalOpen && selectedMechanic && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMechanicModalOpen(false)} />
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden animate-slideUp">
            <div className="bg-gray-900 p-4 flex justify-between items-center">
              <h3 className="text-white font-bold text-lg">แก้ไขข้อมูลช่าง</h3>
              <button onClick={() => setMechanicModalOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">ชื่อ-นามสกุล</label><input type="text" value={mechanicFormData.name} onChange={(e) => setMechanicFormData({ ...mechanicFormData, name: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">เบอร์โทร</label>
                <input 
                    type="tel" 
                    maxLength={10}
                    value={mechanicFormData.phone} 
                    onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, ''); 
                        setMechanicFormData({ ...mechanicFormData, phone: val });
                    }}
                    className="w-full p-2.5 border border-gray-300 rounded-lg" 
                />
                </div>
                <div><label className="text-xs text-gray-500 font-bold uppercase block mb-1">อีเมล</label><input type="email" value={mechanicFormData.email} onChange={(e) => setMechanicFormData({ ...mechanicFormData, email: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-lg" /></div>
              </div>
              <div className="pt-2 border-t mt-4">
                <div className="flex items-center justify-between mb-3"><span className="text-sm font-bold text-gray-700">สถานะการทำงาน</span><span className={`text-xs px-2 py-1 rounded-full font-bold ${mechanicFormData.status === 'active' ? 'text-green-600 bg-green-100' : 'text-red-600 bg-red-100'}`}>{mechanicFormData.status.toUpperCase()}</span></div>
                {/* ✅ แก้ไขปุ่ม Toggle Status: แค่เปลี่ยน State (ยังไม่ส่ง API) */}
                <button 
                    type="button"
                    onClick={handleToggleMechanicStatus} 
                    className={`w-full py-2.5 rounded-lg text-sm font-bold transition-colors border flex items-center justify-center gap-2 ${mechanicFormData.status === 'active' ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' : 'bg-green-50 text-green-600 border-green-200 hover:bg-green-100'}`}
                >
                    <FaPowerOff /> {mechanicFormData.status === 'active' ? 'ปิดการใช้งาน (Suspend)' : 'เปิดการใช้งาน (Activate)'}
                </button>
              </div>
            </div>
            <div className="p-4 bg-gray-50 border-t flex gap-3 justify-end">
              <button onClick={() => setMechanicModalOpen(false)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg">ยกเลิก</button>
              <button onClick={handleUpdateMechanic} className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-md">บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {jobModalOpen && selectedJob && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm no-print" onClick={() => setJobModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b flex justify-between items-center bg-gray-50">
              <div>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded text-white ${selectedJob.status === 'pending' ? 'bg-yellow-500' : selectedJob.status === 'completed' ? 'bg-green-500' : (selectedJob.status === 'accepted' || selectedJob.status === 'in_progress') ? 'bg-blue-500' : 'bg-red-500'}`}>{getStatusThai(selectedJob.status)}</span>
                <h2 className="text-xl font-bold mt-1">{selectedJob.title}</h2>
              </div>
              <button onClick={() => setJobModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-xs text-gray-500">ผู้แจ้ง</p>
                  <p className="font-medium">{selectedJob.customer}</p>
                  <p className="text-xs text-blue-600 mt-1 font-medium bg-blue-50 inline-block px-2 py-0.5 rounded-full"><FaPhone size={10} className="inline mr-1" />{selectedJob.phone}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded"><p className="text-xs text-gray-500">สถานที่</p><p className="font-medium">{selectedJob.address}</p></div>
              </div>
              <div className="bg-gray-50 p-3 rounded text-sm"><p className="text-xs text-gray-500 mb-1">รายละเอียด</p><p>{selectedJob.details}</p></div>
              
              {/* ✅ ส่วนแสดงช่างผู้รับผิดชอบ */}
              {selectedJob.mechanic_name && selectedJob.mechanic_name !== "-" && (
                 <div className="mt-2 mb-2 p-2 bg-blue-50 rounded-lg border border-blue-100 flex flex-col gap-1 text-sm text-blue-800">
                    <div className="flex items-center gap-2 font-bold"><FaTools size={14} /> ผู้รับผิดชอบ: {selectedJob.mechanic_name}</div>
                    <div className="flex gap-4 pl-6 text-xs text-gray-600">
                        <span className="flex items-center gap-1"><FaPhone size={10} /> {selectedJob.mechanic_tel}</span>
                        {selectedJob.mechanic_email !== "-" && <span className="flex items-center gap-1"><FaEnvelope size={10} /> {selectedJob.mechanic_email}</span>}
                    </div>
                 </div>
              )}

              {selectedJob.status === 'declined' && selectedJob.reason && (
                <div className="bg-red-50 p-3 rounded text-sm border border-red-100 text-red-600"><span className="font-bold text-xs">หมายเหตุ:</span> {selectedJob.reason}</div>
              )}
              <div className="flex flex-wrap gap-2 justify-end pt-4 border-t">
                <button onClick={() => handleJobAction('delete')} className="mr-auto text-red-500 hover:bg-red-50 px-3 py-2 rounded text-sm font-medium transition">ลบงานนี้</button>
                {selectedJob.status === 'declined' && (
                  <button onClick={() => handleJobAction('reopen')} className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg font-medium text-sm shadow flex items-center gap-2"><FaRedo size={12} /> ซ่อมใหม่</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Sidebar --- */}
      <div className="hidden md:flex p-4 fixed h-full z-10 no-print">
        <div className="flex flex-col bg-white rounded-xl border border-gray-200 w-64 p-4 h-full shadow-lg">
          <div className="flex items-center gap-3 mb-8 px-2">
            <Image src="/logo.png" alt="Logo" width={40} height={40} className="w-10 h-10 object-contain" />
            <div><h1 className="font-bold text-lg leading-tight">CTC Admin</h1><p className="text-xs text-gray-400">Version 1.0</p></div>
          </div>
          <ul className="space-y-1">
            <li onClick={() => setActiveTab('summary')} className={`cursor-pointer px-4 py-3 rounded-lg flex items-center gap-3 font-medium transition-all ${activeTab === 'summary' ? 'bg-gray-900 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><FaStar size={18} /> ภาพรวม (Dashboard)</li>
            <li onClick={() => setActiveTab('jobs')} className={`cursor-pointer px-4 py-3 rounded-lg flex items-center gap-3 font-medium transition-all ${activeTab === 'jobs' ? 'bg-gray-900 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><FaList size={18} /> งานซ่อม (Jobs)</li>
            <li onClick={() => setActiveTab('mechanics')} className={`cursor-pointer px-4 py-3 rounded-lg flex items-center gap-3 font-medium transition-all ${activeTab === 'mechanics' ? 'bg-gray-900 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><FaUsers size={18} /> ช่างเทคนิค (Techs)</li>
            <li onClick={() => setActiveTab('users')} className={`cursor-pointer px-4 py-3 rounded-lg flex items-center gap-3 font-medium transition-all ${activeTab === 'users' ? 'bg-gray-900 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><FaUserFriends size={18} /> ผู้ใช้งาน (Users)</li>
            <li onClick={() => setActiveTab('report')} className={`cursor-pointer px-4 py-3 rounded-lg flex items-center gap-3 font-medium transition-all ${activeTab === 'report' ? 'bg-gray-900 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}><FaFileAlt size={18} /> รายงาน (Reports)</li>
          </ul>
          <div className="mt-auto pt-4 border-t border-gray-100">
            <button onClick={handleLogout} className="w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 font-medium text-red-500 hover:bg-red-50 transition-colors"><FaSignOutAlt size={18} /> ออกจากระบบ</button>
          </div>
        </div>
      </div>

      {/* --- Main Content --- */}
      <div className="flex-1 md:ml-72 p-6 md:p-8 overflow-x-hidden print-container">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {activeTab === 'summary' && "Dashboard ภาพรวม"}
              {activeTab === 'jobs' && "รายการแจ้งซ่อมทั้งหมด"}
              {activeTab === 'mechanics' && "จัดการข้อมูลช่าง"}
              {activeTab === 'users' && "จัดการข้อมูลผู้ใช้งาน"}
              {activeTab === 'report' && "พิมพ์รายงานสรุปผล"}
            </h1>
            <p className="text-gray-500 text-sm mt-1">อัปเดตข้อมูลล่าสุด: {lastUpdated}</p>
          </div>

          <div className="flex items-center gap-3 bg-white p-2 rounded-full shadow-sm border border-gray-200 px-4">
            <div className="flex flex-col items-end mr-2">
              <span className="text-sm font-bold text-gray-800">{currentAdmin ? `${currentAdmin.add_name} ${currentAdmin.add_lname}` : "Admin User"}</span>
              <span className="text-[10px] text-gray-500">Administrator</span>
            </div>
            <button onClick={handleOpenAdminProfile} className="bg-gray-100 hover:bg-blue-50 text-gray-500 hover:text-blue-600 p-2 rounded-full transition-colors" title="แก้ไขข้อมูลส่วนตัว">
              <FaEdit size={14} />
            </button>
          </div>
        </div>

        {/* View: Summary */}
        {activeTab === 'summary' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[{ label: "งานทั้งหมด", value: stats.total, color: "bg-gray-800", icon: FaList }, { label: "รอรับงาน", value: stats.pending, color: "bg-yellow-500", icon: FaClock }, { label: "อนุมัติแล้ว", value: stats.approved, color: "bg-blue-600", icon: FaCheck }, { label: "เสร็จสิ้น", value: stats.completed, color: "bg-green-600", icon: FaCheckCircle },].map((stat, i) => (<div key={i} className={`${stat.color} rounded-xl p-5 text-white shadow-lg relative overflow-hidden group`}> <stat.icon className="absolute right-[-10px] bottom-[-10px] text-white opacity-10 w-24 h-24 group-hover:scale-110 transition-transform" /> <p className="text-gray-200 text-sm font-medium mb-1">{stat.label}</p> <h3 className="text-4xl font-bold">{stat.value}</h3> </div>))}
            </div>
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><FaChartBar className="text-blue-500" /> สถิติการแจ้งซ่อม</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} />
                    <Tooltip cursor={{ fill: '#f9fafb' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="jobs" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={40} name="จำนวนงาน" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* View: Jobs */}
        {activeTab === 'jobs' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Search Input */}
            <div className="mb-6 flex gap-2">
              <div className="flex-1 relative">
                <input 
                  placeholder="ค้นหาตามรหัสงาน, ชื่อผู้แจ้ง, หรือหัวข้อ..." 
                  value={query} 
                  onChange={(e) => setQuery(e.target.value)} 
                  className="w-full px-10 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                />
                <FaSearch className="absolute right-3 top-3 text-gray-400" size={16} />
              </div>
              {query && (
                  <button onClick={() => setQuery("")} className="px-4 py-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 transition-all">ล้าง</button>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2">
              {['all', 'pending', 'accepted', 'in_progress', 'completed', 'declined'].map(status => (
                <button
                  key={status}
                  onClick={() => setJobFilter(status)}
                  className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap border transition-all ${getFilterButtonStyle(status, jobFilter === status)}`}
                >
                  {getButtonLabel(status)} <span className="ml-2 bg-white/20 px-2 py-0.5 rounded-full text-xs">{getCount(status)}</span>
                </button>
              ))}
            </div>
            
            <div className="grid gap-4 mt-4">
              {filteredJobs.length === 0 ? (
                  <div className="text-center text-gray-500 py-10 bg-white rounded-xl border border-gray-200">ไม่พบงานที่ค้นหา</div>
              ) : (
                  filteredJobs.map((job) => (
                    <div key={job.id} className="bg-white rounded-xl p-5 border border-gray-200 hover:shadow-lg transition-shadow flex flex-col md:flex-row justify-between gap-4 group">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${job.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : job.status === 'completed' ? 'bg-green-100 text-green-700' : (job.status === 'accepted' || job.status === 'in_progress') ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>{getStatusThai(job.status)}</span>
                          <h3 className="font-bold text-lg text-gray-800">{job.title}</h3>
                        </div>
                        <p className="text-gray-600 text-sm mb-3 line-clamp-1">{job.details}</p>
                        
                        {/* ✅ เพิ่มส่วนแสดงหมายเหตุ */}
                        {job.status === 'declined' && job.reason && (
                          <p className="text-xs text-red-500 mb-2 font-medium">
                            หมายเหตุ: {job.reason}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-4 text-xs text-gray-500 items-center"><span className="flex items-center gap-1"><FaUser /> {job.customer}</span><span className="flex items-center gap-1 text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded-full"><FaPhone size={10} /> {job.phone}</span><span className="flex items-center gap-1"><FaMapMarkerAlt /> {job.address}</span><span className="flex items-center gap-1"><FaClock /> แจ้ง: {job.scheduled}</span>{job.status === 'completed' && job.completed_at && (<span className="flex items-center gap-1 text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full"><FaCheckCircle size={10} /> เสร็จ: {job.completed_at}</span>)}</div>
                      </div>
                      <div className="flex items-center"><button onClick={() => handleOpenJobModal(job)} className="px-4 py-2 bg-gray-50 hover:bg-blue-50 text-gray-700 hover:text-blue-600 font-medium text-sm rounded-lg border border-gray-200 transition-colors">รายละเอียด</button></div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* View: Mechanics */}
        {activeTab === 'mechanics' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-end"><button onClick={() => setAddMechanicModalOpen(true)} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-md flex items-center gap-2 transition-all"><FaPlus /> เพิ่มช่างใหม่</button></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {mechanics.map((mech) => (
                <div key={mech.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300 group">
                  <div className={`h-2 w-full ${mech.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 text-2xl group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors"><FaUser /></div>
                      <div className="flex gap-2"><button onClick={() => handleOpenMechanicModal(mech)} className="text-sm text-gray-400 hover:text-blue-600 bg-transparent hover:bg-gray-50 px-3 py-1 rounded-md transition-colors border border-transparent hover:border-gray-200">แก้ไข</button><button onClick={() => handleDeleteMechanic(mech.id)} className="text-sm text-gray-400 hover:text-red-600 bg-transparent hover:bg-red-50 px-3 py-1 rounded-md transition-colors border border-transparent hover:border-red-200" title="ลบข้อมูล"><FaTrash /></button></div>
                    </div>
                    <h3 className="font-bold text-lg text-gray-800">{mech.name}</h3>
                    <p className="text-sm text-blue-600 font-medium mb-4">{mech.specialty}</p>
                    <div className="space-y-2 text-sm text-gray-600 mb-6"><div className="flex items-center gap-2"><FaPhone size={12} /> {mech.phone}</div><div className="flex items-center gap-2"><FaEnvelope size={12} /> {mech.email}</div></div>
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100"><div><span className="block text-xl font-bold text-gray-800">{mech.completedJobs}</span><span className="text-xs text-gray-400">งานที่สำเร็จ</span></div><span className={`px-3 py-1 rounded-full text-xs font-bold ${mech.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{mech.status === 'active' ? 'พร้อมทำงาน' : 'พักงาน'}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ✅ View: Users (แบบตาราง Table - สีฟ้าตามธีม) */}
        {activeTab === 'users' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2"><FaUserFriends className="text-blue-500" /> รายชื่อผู้ใช้งานในระบบ</h3>
                <span className="text-xs bg-gray-200 text-gray-600 px-3 py-1 rounded-full font-bold">{users.length} คน</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-100 text-gray-700 font-bold uppercase text-xs">
                    <tr>
                      <th className="p-4">รหัส</th>
                      <th className="p-4">ชื่อ-นามสกุล</th>
                      <th className="p-4">เบอร์โทรศัพท์</th>
                      <th className="p-4">แผนก/สาขา</th>
                      <th className="p-4 text-center">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map((user, index) => (
                      <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-4 text-gray-500">#{user.id}</td>
                        <td className="p-4 font-bold text-gray-800 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs"><FaUser /></div>
                          {user.name} {user.lname}
                        </td>
                        <td className="p-4 text-gray-600">{user.tel}</td>
                        <td className="p-4">
                          <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-md text-xs font-bold flex items-center gap-1 w-fit"><FaBuilding size={10} />{user.department}</span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => handleOpenUserModal(user)} className="p-2 bg-white border border-gray-200 rounded-lg text-gray-500 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm" title="แก้ไข">
                              <FaEdit />
                            </button>
                            <button onClick={() => handleDeleteUser(user.id)} className="p-2 bg-white border border-gray-200 rounded-lg text-gray-500 hover:text-red-600 hover:border-red-200 transition-all shadow-sm" title="ลบ">
                              <FaTrash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-gray-400">ไม่พบข้อมูลผู้ใช้งาน</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* View: Report */}
        {activeTab === 'report' && (
          <div className="animate-fadeIn">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-wrap items-center gap-4 no-print">
              <div className="flex flex-col"><span className="text-xs text-gray-500 font-bold mb-1">เลือกเดือน</span><input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div className="flex flex-col"><span className="text-xs text-gray-500 font-bold mb-1">เลือกประเภท</span><select value={reportType} onChange={(e) => setReportType(e.target.value as any)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"><option value="net_topics">Network (ซ่อมเน็ต)</option><option value="system_topics">System (ฮาร์ดแวร์/ซอฟต์แวร์)</option></select></div>
              <button onClick={handlePrint} className="ml-auto flex items-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-lg hover:bg-gray-800 transition-colors shadow-md font-bold text-sm"><FaPrint /> พิมพ์รายงาน / บันทึก PDF</button>
            </div>
            <div className="bg-white p-8 rounded-xl shadow-lg print-container border border-gray-200">
              <div className="text-center mb-8 border-b pb-4"><div className="flex items-center justify-center gap-2 mb-2"><Image src="/logo.png" alt="Logo" width={50} height={50} /><h1 className="text-2xl font-bold">รายงานสรุปการแจ้งซ่อม (Maintenance Report)</h1></div><p className="text-gray-600">ประจำเดือน: <span className="font-bold text-black">{new Date(reportMonth).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}</span> | ประเภท: <span className="font-bold text-black">{reportType === 'net_topics' ? 'Network (ระบบเครือข่าย)' : 'System (ฮาร์ดแวร์/ซอฟต์แวร์)'}</span></p></div>
              <table className="report-table w-full text-sm text-left mb-8"><thead className="bg-gray-100 text-gray-900 font-bold uppercase"><tr><th className="p-3 border w-32">วันที่แจ้ง</th><th className="p-3 border w-48">ผู้แจ้ง / สถานที่</th><th className="p-3 border">รายละเอียดงาน</th><th className="p-3 border w-40">ช่างที่รับซ่อม</th><th className="p-3 border text-center w-32">สถานะ</th><th className="p-3 border w-40">หมายเหตุ</th></tr></thead><tbody>{reportData.length === 0 ? (<tr><td colSpan={6} className="p-4 text-center text-gray-500">ไม่มีข้อมูลในเดือนนี้</td></tr>) : (reportData.map((job, index) => (<tr key={index} className="border-b"><td className="p-3 border align-top">{job.scheduled}</td>
              {/* ✅ เพิ่มเบอร์โทรผู้แจ้ง */}
              <td className="p-3 border align-top">
                <div className="font-bold">{job.customer}</div>
                <div className="text-xs text-gray-500 mt-1 flex items-center gap-1"><FaPhone size={10}/> {job.phone}</div>
                <div className="text-xs text-gray-500 mt-1 flex items-center gap-1"><FaMapMarkerAlt size={10} /> {job.address}</div>
              </td>
              <td className="p-3 border align-top"><div className="font-bold text-gray-800">{job.title}</div><div className="text-xs text-gray-600 mt-1">{job.details}</div></td>
              {/* ✅ เพิ่มเบอร์โทรและอีเมลช่าง */}
              <td className="p-3 border align-top">
                <div>{job.mechanic_name || "-"}</div>
                {job.mechanic_tel && job.mechanic_tel !== "-" && (
                    <div className="text-xs text-gray-500 flex items-center gap-1 mt-1"><FaPhone size={10}/> {job.mechanic_tel}</div>
                )}
                {job.mechanic_email && job.mechanic_email !== "-" && (
                    <div className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5"><FaEnvelope size={9}/> {job.mechanic_email}</div>
                )}
              </td>
              <td className="p-3 border text-center align-top"><div className="flex flex-col items-center gap-1"><span className={`px-2 py-1 rounded text-xs font-bold ${job.status === 'completed' ? 'bg-green-100 text-green-800' : job.status === 'declined' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{getStatusThai(job.status)}</span>{job.status === 'completed' && job.completed_at && (<span className="text-[10px] text-green-700 font-medium">เสร็จ: {job.completed_at}</span>)}</div></td><td className="p-3 border align-top text-red-600">{job.reason || "-"}</td></tr>)))}</tbody></table>
              <div className="flex justify-end mt-4"><div className="bg-gray-50 p-4 rounded-lg border border-gray-200 w-64"><h3 className="font-bold text-gray-900 border-b pb-2 mb-2">สรุปผลการดำเนินงาน</h3><div className="flex justify-between mb-1"><span>ทั้งหมด:</span> <span className="font-bold">{reportStats.total} งาน</span></div><div className="flex justify-between mb-1 text-green-700"><span>สำเร็จ:</span> <span className="font-bold">{reportStats.completed} งาน</span></div><div className="flex justify-between mb-1 text-red-700"><span>ไม่สำเร็จ:</span> <span className="font-bold">{reportStats.failed} งาน</span></div><div className="flex justify-between text-yellow-700"><span>รอดำเนินการ:</span> <span className="font-bold">{reportStats.pending} งาน</span></div></div></div>
              <div className="text-center text-xs text-gray-400 mt-12 print-only">เอกสารนี้ถูกสร้างโดยระบบ CTC Service Management เมื่อ {new Date().toLocaleString('th-TH')}</div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}