const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors()); 
app.use(bodyParser.json()); 

// 1. Database Connection (Docker)
const db = mysql.createPool({
    host: 'db',                
    user: 'root',
    password: 'rootpassword',
    database: 'repair_system',
    dateStrings: true,        
    waitForConnections: true,  
    connectionLimit: 10,      
    queueLimit: 0,            
    enableKeepAlive: true,    
    keepAliveInitialDelay: 0
});

db.getConnection((err, connection) => {
    if (err) console.error('❌ Database connection failed:', err.message);
    else {
        console.log('✅ Connected to database successfully (Docker Mode).');
        connection.release();
    }
});

function handleDuplicateError(err, res) {
    console.error("❌ Database Error:", err);
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
        const msg = err.sqlMessage || "";
        if (msg.includes('tech_tel')) return res.status(400).json({ error: 'เบอร์โทรศัพท์นี้มีผู้ใช้งานแล้ว' });
        if (msg.includes('tech_email')) return res.status(400).json({ error: 'อีเมลนี้มีผู้ใช้งานแล้ว' });
        return res.status(400).json({ error: 'ข้อมูลนี้มีอยู่ในระบบแล้ว' });
    }
    return res.status(500).json({ error: 'เกิดข้อผิดพลาดจากระบบ: ' + err.message });
}

app.get('/', (req, res) => res.send('API is Running... (Repair System v2.3 Fixed)'));

// --- Auth ---
app.post('/register', (req, res) => {
    const { user_name, user_lname, tel, department } = req.body;
    db.query(`INSERT INTO user (user_name, user_lname, tel, department) VALUES (?, ?, ?, ?)`, 
        [user_name, user_lname, tel, department], 
        (err) => {
            if (err) return res.status(500).json({ error: 'เบอร์โทรศัพท์นี้มีผู้ใช้งานแล้ว' });
            res.json({ success: true });
        }
    );
});

app.post('/login', (req, res) => {
    const { tel } = req.body;
    db.query('SELECT * FROM user WHERE tel = ?', [tel], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) res.json({ success: true, user: results[0] });
        else res.status(401).json({ success: false, error: 'ไม่พบเบอร์โทรศัพท์' });
    });
});

app.post('/admin/login', (req, res) => {
    const { tel, password } = req.body;
    db.query('SELECT * FROM admin WHERE add_tel = ? AND password = ?', [tel, password], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) res.json({ success: true, admin: results[0] });
        else res.status(401).json({ success: false, error: 'ข้อมูลไม่ถูกต้อง' });
    });
});

app.post('/mechanic/login', (req, res) => {
    const { tel, password } = req.body;
    db.query('SELECT * FROM technician WHERE tech_tel = ? AND tech_pass = ?', [tel, password], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) {
            if (results[0].tech_status === 'inactive') return res.status(403).json({ error: 'บัญชีถูกระงับ' });
            res.json({ success: true, mechanic: results[0] });
        } else res.status(401).json({ success: false, error: 'ข้อมูลไม่ถูกต้อง' });
    });
});

// --- User Routes ---
app.post('/user/request', (req, res) => {
    const { user_id, category, issue, details } = req.body;
    const table = category === 'networking' ? 'net_topics' : 'system_topics';
    const reportCol = category === 'networking' ? 'net_report' : 'sys_report';
    const sql = `INSERT INTO ${table} (user_id, issue, ${reportCol}, status, created_at) VALUES (?, ?, ?, 'pending', DATE_ADD(NOW(), INTERVAL 7 HOUR))`;
    db.query(sql, [user_id, issue, details], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id: result.insertId });
    });
});

app.get('/user/jobs', (req, res) => {
    const userId = req.query.id;
    const sql = (tbl) => `SELECT t.*, tech.tech_name, tech.tech_lname, tech.tech_tel FROM ${tbl} t LEFT JOIN technician tech ON t.tech_id = tech.tech_id WHERE t.user_id = ?`;
    db.query(sql('net_topics'), [userId], (err, net) => {
        db.query(sql('system_topics'), [userId], (err2, sys) => {
            const all = [
                ...(net || []).map(j => ({ ...j, id: `N-${j.n_topic_id}`, title: j.issue, details: j.net_report, tech_name: j.tech_name ? `${j.tech_name} ${j.tech_lname}` : null })), 
                ...(sys || []).map(j => ({ ...j, id: `S-${j.sys_topic_id}`, title: j.issue, details: j.sys_report, tech_name: j.tech_name ? `${j.tech_name} ${j.tech_lname}` : null }))
            ];
            all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            res.json(all);
        });
    });
});

app.put('/user/profile/update', (req, res) => {
    const { id, name, lname, tel, department } = req.body;
    db.query(`SELECT user_id FROM user WHERE tel = ? AND user_id != ?`, [tel, id], (err, results) => {
        if (results.length > 0) return res.status(400).json({ error: 'เบอร์นี้มีคนใช้แล้ว' });
        db.query(`UPDATE user SET user_name = ?, user_lname = ?, tel = ?, department = ? WHERE user_id = ?`, 
            [name, lname, tel, department, id], 
            (err) => res.json({ success: true })
        );
    });
});

// --- Admin Routes ---
app.get('/admin/jobs', (req, res) => {
    const sql = (tbl) => `SELECT t.*, u.user_name, u.user_lname, u.department, u.tel, tech.tech_name, tech.tech_lname FROM ${tbl} t LEFT JOIN \`user\` u ON t.user_id = u.user_id LEFT JOIN technician tech ON t.tech_id = tech.tech_id ORDER BY t.created_at DESC`;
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

app.get('/admin/mechanics', (req, res) => {
    // ❌ ไม่มี specialty ใน SELECT แล้ว
    const sql = `SELECT t.*, (SELECT COUNT(*) FROM net_topics n WHERE n.tech_id = t.tech_id AND n.status = 'completed') + (SELECT COUNT(*) FROM system_topics s WHERE s.tech_id = t.tech_id AND s.status = 'completed') as completed_jobs FROM technician t`;
    db.query(sql, (err, results) => res.json(results));
});

app.post('/admin/mechanics/add', (req, res) => {
    const { name, lname, tel, email, password } = req.body; 
    const sql = `INSERT INTO technician (tech_name, tech_lname, tech_tel, tech_email, tech_pass, tech_status) VALUES (?, ?, ?, ?, ?, 'active')`;
    db.query(sql, [name, lname, tel, email, password], (err) => {
        if (err) return handleDuplicateError(err, res);
        res.json({ success: true });
    });
});

// ✅ แก้ไขส่วน Edit: รับ status มาอัปเดตพร้อมกันเลย และลบ specialty ออก
app.put('/admin/mechanics/edit', (req, res) => {
    const { id, name, phone, email, status } = req.body; 
    const [fname, lname] = name ? name.trim().split(' ') : ['', ''];
    
    // อัปเดตทั้งข้อมูลและสถานะในคำสั่งเดียว
    const sql = `UPDATE technician SET tech_name = ?, tech_lname = ?, tech_tel = ?, tech_email = ?, tech_status = ? WHERE tech_id = ?`;
    
    db.query(sql, [fname, lname || '', phone, email, status, id], (err) => {
        if (err) return handleDuplicateError(err, res);
        res.json({ success: true });
    });
});

app.delete('/admin/mechanics/delete/:id', (req, res) => {
    const { id } = req.params;
    db.query(`DELETE FROM technician WHERE tech_id = ?`, [id], (err) => {
        if (err && err.errno === 1451) return res.status(400).json({ error: 'ลบไม่ได้เพราะช่างมีงานค้าง' });
        res.json({ success: true });
    });
});

app.put('/admin/profile/update', (req, res) => {
    const { id, name, lname, tel, password } = req.body;
    db.query(`SELECT add_id FROM admin WHERE add_tel = ? AND add_id != ?`, [tel, id], (err, results) => {
        if (results.length > 0) return res.status(400).json({ error: 'เบอร์นี้มีคนใช้แล้ว' });
        db.query(`UPDATE admin SET add_name = ?, add_lname = ?, add_tel = ?, password = ? WHERE add_id = ?`, 
            [name, lname, tel, password, id], 
            (err) => res.json({ success: true })
        );
    });
});

app.put('/admin/jobs/update', (req, res) => {
    const { id, status, reason } = req.body;
    if (status === 'delete') {
        const table = id.startsWith('N') ? 'net_topics' : 'system_topics';
        const pk = id.startsWith('N') ? 'n_topic_id' : 'sys_topic_id';
        db.query(`DELETE FROM ${table} WHERE ${pk} = ?`, [id.substring(2)], (err) => res.json({ success: true }));
        return;
    }
    const table = id.startsWith('N') ? 'net_topics' : 'system_topics';
    const pk = id.startsWith('N') ? 'n_topic_id' : 'sys_topic_id';
    let sql = `UPDATE ${table} SET status = ?`;
    let params = [status];
    if (reason) { sql += `, reason = ?`; params.push(reason); }
    sql += ` WHERE ${pk} = ?`;
    params.push(id.substring(2));
    db.query(sql, params, (err) => res.json({ success: !err }));
});

// --- Mechanic Routes ---
app.get('/mechanic/jobs', (req, res) => {
    const techId = req.query.id;
    if (!techId) return res.json([]);

    // ❌ ลบการเช็ค specialty ออกถาวร
    const baseSql = (tbl) => `
        SELECT t.*, u.user_name, u.user_lname, u.department, u.tel 
        FROM ${tbl} t 
        LEFT JOIN user u ON t.user_id = u.user_id 
    `;

    // ช่างทุกคนเห็นงาน Pending ทั้งหมด
    let sqlNet = baseSql('net_topics') + ` WHERE t.status = 'pending' OR t.tech_id = ? ORDER BY t.created_at DESC`;
    let sqlSys = baseSql('system_topics') + ` WHERE t.status = 'pending' OR t.tech_id = ? ORDER BY t.created_at DESC`;

    db.query(sqlNet, [techId], (errNet, netJobs) => {
        if (errNet) return res.status(500).json({ error: errNet.message });

        db.query(sqlSys, [techId], (errSys, sysJobs) => {
            if (errSys) return res.status(500).json({ error: errSys.message });

            const all = [
                ...(netJobs || []).map(j => ({ ...j, id: `N-${j.n_topic_id}`, title: j.issue, details: j.net_report })),
                ...(sysJobs || []).map(j => ({ ...j, id: `S-${j.sys_topic_id}`, title: j.issue, details: j.sys_report }))
            ];
            all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            res.json(all);
        });
    });
});

app.put('/mechanic/jobs/update', (req, res) => {
    const { id, status, reason, tech_id } = req.body;
    const table = id.startsWith('N') ? 'net_topics' : 'system_topics';
    const pk = id.startsWith('N') ? 'n_topic_id' : 'sys_topic_id';
    let sql = `UPDATE ${table} SET status = ?`;
    let params = [status];
    if (status === 'completed') sql += `, completed_at = DATE_ADD(NOW(), INTERVAL 7 HOUR)`;
    else if (status === 'in_progress') sql += `, completed_at = NULL, reason = NULL`;
    if (status === 'accepted') { sql += `, tech_id = ?`; params.push(tech_id); }
    if (reason) { sql += `, reason = ?`; params.push(reason); }
    sql += ` WHERE ${pk} = ?`; 
    params.push(id.substring(2));
    db.query(sql, params, (err) => res.json({ success: !err }));
});

app.put('/mechanic/profile/update', (req, res) => {
    const { id, name, lname, tel, email, password } = req.body;
    const sql = `UPDATE technician SET tech_name = ?, tech_lname = ?, tech_tel = ?, tech_email = ?, tech_pass = ? WHERE tech_id = ?`;
    db.query(sql, [name, lname, tel, email, password, id], (err) => {
        if (err) return handleDuplicateError(err, res);
        res.json({ success: true });
    });
});

// --- Admin User Management ---
app.get('/admin/users', (req, res) => {
    db.query('SELECT * FROM user ORDER BY user_id DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.put('/admin/users/update', (req, res) => {
    const { id, name, lname, tel, department } = req.body;
    db.query(`SELECT user_id FROM user WHERE tel = ? AND user_id != ?`, [tel, id], (err, results) => {
        if (results.length > 0) return res.status(400).json({ error: 'เบอร์โทรศัพท์นี้มีผู้ใช้งานแล้ว' });
        const sql = `UPDATE user SET user_name = ?, user_lname = ?, tel = ?, department = ? WHERE user_id = ?`;
        db.query(sql, [name, lname, tel, department, id], (err) => res.json({ success: true }));
    });
});

app.delete('/admin/users/delete/:id', (req, res) => {
    const { id } = req.params;
    db.query(`DELETE FROM user WHERE user_id = ?`, [id], (err) => {
        if (err && err.errno === 1451) return res.status(400).json({ error: 'ลบไม่ได้เนื่องจากผู้ใช้นี้มีประวัติการแจ้งซ่อม' });
        res.json({ success: true });
    });
});

app.post('/mechanic/reset-password', (req, res) => {
    const { tel, email } = req.body;
    
    // เช็คว่ามี เบอร์ และ อีเมล นี้คู่กันจริงไหม
    db.query('SELECT * FROM technician WHERE tech_tel = ? AND tech_email = ?', [tel, email], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (results.length === 0) {
            return res.status(400).json({ error: 'ไม่พบข้อมูล! ตรวจสอบเบอร์โทรและอีเมลอีกครั้ง' });
        }

        // ถ้ามีจริง ให้แก้รหัสเป็น '1234'
        const defaultPass = '1234';
        db.query('UPDATE technician SET tech_pass = ? WHERE tech_tel = ?', [defaultPass, tel], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: updateErr.message });
            res.json({ success: true, message: `รีเซ็ตรหัสผ่านสำเร็จ! รหัสใหม่คือ: ${defaultPass}` });
        });
    });
});

app.listen(4000, () => console.log('🚀 Server running on port 4000 (Docker Mode - Clean)'));