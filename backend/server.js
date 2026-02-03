const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors()); // อนุญาตให้หน้าเว็บ (Frontend) ข้ามโดเมนมาเรียกใช้ API ได้
app.use(bodyParser.json()); // แปลงข้อมูลที่ส่งมาแบบ JSON ให้อ่านได้

// ==========================================
// 1. การตั้งค่าฐานข้อมูล (Connection Pool)
// ==========================================
// ใช้ createPool (มัดท่อ) แทน createConnection (ท่อเดียว) เพื่อความเสถียรและรองรับคนใช้พร้อมกันได้เยอะ
const db = mysql.createPool({
    host: 'db',                // ชื่อ Service ใน Docker Compose
    user: 'root',
    password: 'rootpassword',
    database: 'repair_system',
    dateStrings: true,         // บังคับให้วันที่เป็นตัวหนังสือ (แก้ปัญหาเวลาเพี้ยน)
    waitForConnections: true,  // ถ้าท่อเต็ม ให้รอคิว
    connectionLimit: 10,       // รองรับสูงสุด 10 การเชื่อมต่อพร้อมกันต่อ 1 pool
    queueLimit: 0,             // คิวรอได้ไม่จำกัด
    enableKeepAlive: true,     // เช็คชีพจรการเชื่อมต่อตลอดเวลา
    keepAliveInitialDelay: 0
});

// ตรวจสอบการเชื่อมต่อตอนเริ่ม Server
db.getConnection((err, connection) => {
    if (err) console.error('❌ Database connection failed:', err.message);
    else {
        console.log('✅ Connected to database successfully (via Pool).');
        connection.release(); // สำคัญมาก! ใช้เสร็จต้องคืนท่อกลับเข้ากองกลาง
    }
});

// ==========================================
// 2. ฟังก์ชันช่วยงาน (Helper Functions)
// ==========================================

// ฟังก์ชันแปลง Error ภาษาคอมฯ เป็นภาษาคนที่เข้าใจง่าย (เช่น ข้อมูลซ้ำ)
function handleDuplicateError(err, res) {
    console.error("❌ Database Error:", err);
    
    // รหัส 1062 คือข้อมูลซ้ำ (Duplicate Entry)
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
        const msg = err.sqlMessage || "";
        if (msg.includes('tech_tel')) return res.status(400).json({ error: 'เบอร์โทรศัพท์นี้มีผู้ใช้งานแล้ว กรุณาเปลี่ยนเบอร์ใหม่' });
        if (msg.includes('tech_email')) return res.status(400).json({ error: 'อีเมลนี้มีผู้ใช้งานแล้ว กรุณาเปลี่ยนอีเมลใหม่' });
        return res.status(400).json({ error: 'ข้อมูลนี้ (เบอร์หรืออีเมล) มีอยู่ในระบบแล้ว' });
    }
    // Error อื่นๆ
    return res.status(500).json({ error: 'เกิดข้อผิดพลาดจากระบบ: ' + err.message });
}

// เช็คสถานะ Server
app.get('/', (req, res) => res.send('API is Running... (Repair System v2.0)'));

// ==========================================
// 3. ระบบยืนยันตัวตน (Login & Register)
// ==========================================

// สมัครสมาชิก (User)
app.post('/register', (req, res) => {
    const { user_name, user_lname, tel, department } = req.body;
    if (!user_name || !user_lname || !tel || !department) return res.status(400).json({ error: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
    
    db.query(`INSERT INTO user (user_name, user_lname, tel, department) VALUES (?, ?, ?, ?)`, 
        [user_name, user_lname, tel, department], 
        (err) => {
            if (err) return res.status(500).json({ error: 'ลงทะเบียนไม่สำเร็จ หรือเบอร์โทรศัพท์นี้มีผู้ใช้งานแล้ว' });
            res.json({ success: true, message: 'ลงทะเบียนสำเร็จ' });
        }
    );
});

// Login ผู้แจ้งซ่อม (ใช้แค่เบอร์)
app.post('/login', (req, res) => {
    const { tel } = req.body;
    db.query('SELECT * FROM user WHERE tel = ?', [tel], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) res.json({ success: true, user: results[0] });
        else res.status(401).json({ success: false, error: 'ไม่พบเบอร์โทรศัพท์' });
    });
});

// Login แอดมิน (เบอร์ + รหัส)
app.post('/admin/login', (req, res) => {
    const { tel, password } = req.body;
    db.query('SELECT * FROM admin WHERE add_tel = ? AND password = ?', [tel, password], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) res.json({ success: true, admin: results[0] });
        else res.status(401).json({ success: false, error: 'เบอร์โทรหรือรหัสผ่านไม่ถูกต้อง' });
    });
});

// Login ช่าง (เบอร์ + รหัส + เช็คสถานะ)
app.post('/mechanic/login', (req, res) => {
    const { tel, password } = req.body;
    db.query('SELECT * FROM technician WHERE tech_tel = ? AND tech_pass = ?', [tel, password], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) {
            if (results[0].tech_status === 'inactive') return res.status(403).json({ error: 'บัญชีถูกระงับการใช้งาน' });
            res.json({ success: true, mechanic: results[0] });
        } else res.status(401).json({ success: false, error: 'ข้อมูลไม่ถูกต้อง' });
    });
});

// ==========================================
// 4. ส่วนของผู้ใช้งานทั่วไป (User Routes)
// ==========================================

// ส่งใบแจ้งซ่อมใหม่
app.post('/user/request', (req, res) => {
    const { user_id, category, issue, details } = req.body;
    const table = category === 'networking' ? 'net_topics' : 'system_topics';
    const reportCol = category === 'networking' ? 'net_report' : 'sys_report';
    
    // บันทึกเวลา +7 ชั่วโมงให้ตรงเวลาไทย
    const sql = `INSERT INTO ${table} (user_id, issue, ${reportCol}, status, created_at) VALUES (?, ?, ?, 'pending', DATE_ADD(NOW(), INTERVAL 7 HOUR))`;
    
    db.query(sql, [user_id, issue, details], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id: result.insertId });
    });
});

// ดูประวัติการแจ้งซ่อมของตัวเอง
app.get('/user/jobs', (req, res) => {
    const userId = req.query.id;
    // ดึงงานพร้อมชื่อช่างที่รับผิดชอบ
    const sql = (tbl) => `
        SELECT t.*, tech.tech_name, tech.tech_lname, tech.tech_tel 
        FROM ${tbl} t
        LEFT JOIN technician tech ON t.tech_id = tech.tech_id
        WHERE t.user_id = ?`;

    db.query(sql('net_topics'), [userId], (err, net) => {
        if (err) return res.status(500).json({ error: err.message });
        
        db.query(sql('system_topics'), [userId], (err2, sys) => {
            if (err2) return res.status(500).json({ error: err2.message });
            
            // รวมงาน 2 ประเภทเข้าด้วยกันและเรียงตามเวลาล่าสุด
            const all = [
                ...(net || []).map(j => ({ ...j, id: `N-${j.n_topic_id}`, title: j.issue, details: j.net_report, tech_name: j.tech_name ? `${j.tech_name} ${j.tech_lname}` : null })), 
                ...(sys || []).map(j => ({ ...j, id: `S-${j.sys_topic_id}`, title: j.issue, details: j.sys_report, tech_name: j.tech_name ? `${j.tech_name} ${j.tech_lname}` : null }))
            ];
            all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); 
            res.json(all);
        });
    });
});

// แก้ไขข้อมูลส่วนตัวผู้ใช้
app.put('/user/profile/update', (req, res) => {
    const { id, name, lname, tel, department } = req.body;
    if (!id || !name || !lname || !tel || !department) return res.status(400).json({ error: 'ข้อมูลไม่ครบ' });

    // เช็คเบอร์ซ้ำ
    db.query(`SELECT user_id FROM user WHERE tel = ? AND user_id != ?`, [tel, id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) return res.status(400).json({ error: 'เบอร์โทรศัพท์นี้มีผู้ใช้งานแล้ว' });

        db.query(`UPDATE user SET user_name = ?, user_lname = ?, tel = ?, department = ? WHERE user_id = ?`, 
            [name, lname, tel, department, id], 
            (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ success: true });
            }
        );
    });
});

// ==========================================
// 5. ส่วนของผู้ดูแลระบบ (Admin Routes)
// ==========================================

// ดูงานทั้งหมดในระบบ (Join ข้อมูล User และ Technician)
app.get('/admin/jobs', (req, res) => {
    const sql = (tbl) => `
        SELECT t.*, u.user_name, u.user_lname, u.department, u.tel, tech.tech_name, tech.tech_lname 
        FROM ${tbl} t 
        LEFT JOIN \`user\` u ON t.user_id = u.user_id 
        LEFT JOIN technician tech ON t.tech_id = tech.tech_id 
        ORDER BY t.created_at DESC`;
    
    db.query(sql('net_topics'), (err, net) => {
        db.query(sql('system_topics'), (err2, sys) => {
            const all = [
                ...(net || []).map(j => ({ ...j, id: `N-${j.n_topic_id}`, title: j.issue, details: j.net_report })),
                ...(sys || []).map(j => ({ ...j, id: `S-${j.sys_topic_id}`, title: j.issue, details: j.sys_report }))
            ];
            all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            res.json(all);
        });
    });
});

// ดูรายชื่อช่าง + สถิติงานที่เสร็จ
app.get('/admin/mechanics', (req, res) => {
    const sql = `
        SELECT t.*,
        (SELECT COUNT(*) FROM net_topics n WHERE n.tech_id = t.tech_id AND n.status = 'completed') +
        (SELECT COUNT(*) FROM system_topics s WHERE s.tech_id = t.tech_id AND s.status = 'completed') as completed_jobs
        FROM technician t`;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// เพิ่มช่างใหม่
app.post('/admin/mechanics/add', (req, res) => {
    const { name, lname, tel, email, password, specialty } = req.body;
    const sql = `INSERT INTO technician (tech_name, tech_lname, tech_tel, tech_email, tech_pass, tech_specialty, tech_status) VALUES (?, ?, ?, ?, ?, ?, 'active')`;
    db.query(sql, [name, lname, tel, email, password, specialty], (err) => {
        if (err) return handleDuplicateError(err, res);
        res.json({ success: true, message: 'เพิ่มข้อมูลสำเร็จ' });
    });
});

// แก้ไขข้อมูลช่าง
app.put('/admin/mechanics/edit', (req, res) => {
    const { id, name, phone, email, specialty } = req.body;
    const [fname, lname] = name ? name.trim().split(' ') : ['', ''];
    const sql = `UPDATE technician SET tech_name = ?, tech_lname = ?, tech_tel = ?, tech_email = ?, tech_specialty = ? WHERE tech_id = ?`;
    db.query(sql, [fname, lname || '', phone, email, specialty, id], (err) => {
        if (err) return handleDuplicateError(err, res);
        res.json({ success: true });
    });
});

// เปลี่ยนสถานะช่าง (เปิด/ปิดการใช้งาน)
app.put('/admin/mechanics/update', (req, res) => {
    const { id, status } = req.body;
    db.query(`UPDATE technician SET tech_status = ? WHERE tech_id = ?`, [status, id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ลบช่าง (ป้องกันการลบถ้ามีงานค้าง)
app.delete('/admin/mechanics/delete/:id', (req, res) => {
    const { id } = req.params;
    db.query(`DELETE FROM technician WHERE tech_id = ?`, [id], (err) => {
        if (err) {
            if (err.errno === 1451) return res.status(400).json({ error: 'ไม่สามารถลบได้เนื่องจากช่างคนนี้มีประวัติงานซ่อมในระบบ' });
            return res.status(500).json({ error: err.message });
        }
        res.json({ success: true });
    });
});

// ✅ แก้ไขข้อมูลส่วนตัวแอดมิน (Admin Profile)
app.put('/admin/profile/update', (req, res) => {
    const { id, name, lname, tel, password } = req.body;
    if (!id || !name || !lname || !tel || !password) return res.status(400).json({ error: 'ข้อมูลไม่ครบ' });

    db.query(`SELECT add_id FROM admin WHERE add_tel = ? AND add_id != ?`, [tel, id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) return res.status(400).json({ error: 'เบอร์โทรศัพท์นี้มีผู้ใช้งานแล้ว' });

        db.query(`UPDATE admin SET add_name = ?, add_lname = ?, add_tel = ?, password = ? WHERE add_id = ?`, 
            [name, lname, tel, password, id], 
            (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ success: true });
            }
        );
    });
});

// อัปเดตสถานะงานโดย Admin (อนุมัติ / ปฏิเสธ / ลบ)
app.put('/admin/jobs/update', (req, res) => {
    const { id, status, reason } = req.body;
    
    // กรณีสั่งลบงาน
    if (status === 'delete') {
        const table = id.startsWith('N') ? 'net_topics' : 'system_topics';
        const pk = id.startsWith('N') ? 'n_topic_id' : 'sys_topic_id';
        db.query(`DELETE FROM ${table} WHERE ${pk} = ?`, [id.substring(2)], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        });
        return;
    }

    // กรณีเปลี่ยนสถานะ
    const table = id.startsWith('N') ? 'net_topics' : 'system_topics';
    const pk = id.startsWith('N') ? 'n_topic_id' : 'sys_topic_id';
    let sql = `UPDATE ${table} SET status = ?`;
    let params = [status];

    if (status === 'completed') sql += `, completed_at = DATE_ADD(NOW(), INTERVAL 7 HOUR)`;
    else if (status === 'in_progress') sql += `, completed_at = NULL, reason = NULL`;
    
    if (reason !== undefined) { sql += `, reason = ?`; params.push(reason); }
    
    sql += ` WHERE ${pk} = ?`;
    params.push(id.substring(2));

    db.query(sql, params, (err) => res.json({ success: !err }));
});

// ==========================================
// 6. ส่วนของช่างซ่อม (Mechanic Routes)
// ==========================================

// ดึงงานให้ช่าง (ระบบคัดกรองอัตโนมัติ)
app.get('/mechanic/jobs', (req, res) => {
    const techId = req.query.id;
    if (!techId) return res.json([]);

    db.query('SELECT tech_specialty FROM technician WHERE tech_id = ?', [techId], (err, techResult) => {
        if (err) return res.status(500).json({ error: err.message });
        if (techResult.length === 0) return res.json([]);

        const specialty = techResult[0].tech_specialty;
        const baseSql = (tbl) => `SELECT t.*, u.user_name, u.user_lname, u.department, u.tel FROM ${tbl} t LEFT JOIN \`user\` u ON t.user_id = u.user_id `;

        let sqlNet = baseSql('net_topics') + ` WHERE t.tech_id = ?`; 
        let sqlSys = baseSql('system_topics') + ` WHERE t.tech_id = ?`;

        // Logic: ช่างสายไหน จะเห็นงานว่าง (Pending) สายนั้นด้วย
        if (specialty === 'ช่างซ่อมอินเตอร์เน็ต') sqlNet += ` OR t.status = 'pending'`;
        else sqlSys += ` OR t.status = 'pending'`;

        sqlNet += ` ORDER BY t.created_at DESC`;
        sqlSys += ` ORDER BY t.created_at DESC`;

        db.query(sqlNet, [techId], (errNet, netJobs) => {
            db.query(sqlSys, [techId], (errSys, sysJobs) => {
                const all = [
                    ...(netJobs || []).map(j => ({ ...j, id: `N-${j.n_topic_id}`, title: j.issue, details: j.net_report })),
                    ...(sys || []).map(j => ({ ...j, id: `S-${j.sys_topic_id}`, title: j.issue, details: j.sys_report }))
                ];
                all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                res.json(all);
            });
        });
    });
});

// ช่างกดรับงาน (Accepted) หรือ ปิดงาน (Completed)
app.put('/mechanic/jobs/update', (req, res) => {
    const { id, status, reason, tech_id } = req.body;
    const table = id.startsWith('N') ? 'net_topics' : 'system_topics';
    const pk = id.startsWith('N') ? 'n_topic_id' : 'sys_topic_id';
    
    let sql = `UPDATE ${table} SET status = ?`;
    let params = [status];

    if (status === 'completed') sql += `, completed_at = DATE_ADD(NOW(), INTERVAL 7 HOUR)`;
    else if (status === 'in_progress') sql += `, completed_at = NULL, reason = NULL`;
    
    // ถ้ารับงาน -> ฝัง ID ช่างลงไปในงานนั้น (ตีตราจอง)
    if (status === 'accepted') { sql += `, tech_id = ?`; params.push(tech_id); }
    if (reason) { sql += `, reason = ?`; params.push(reason); }
    
    sql += ` WHERE ${pk} = ?`; 
    params.push(id.substring(2));
    
    db.query(sql, params, (err) => res.json({ success: !err }));
});

// ช่างแก้ไขโปรไฟล์ตัวเอง
app.put('/mechanic/profile/update', (req, res) => {
    const { id, name, lname, tel, email, password } = req.body;
    if (!id || !name || !lname || !tel || !password) return res.status(400).json({ error: 'ข้อมูลไม่ครบ' });

    const sql = `UPDATE technician SET tech_name = ?, tech_lname = ?, tech_tel = ?, tech_email = ?, tech_pass = ? WHERE tech_id = ?`;
    db.query(sql, [name, lname, tel, email, password, id], (err) => {
        if (err) return handleDuplicateError(err, res);
        res.json({ success: true });
    });
});

app.listen(3000, () => console.log('🚀 Server running on port 3000'));