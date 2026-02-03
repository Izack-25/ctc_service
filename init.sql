-- 1. สร้างตาราง addmin (ผู้ดูแลระบบ)
-- หมายเหตุ: ใช้ชื่อ 'addmin' ตามใน Diagram (ปกติมักใช้ admin)
CREATE TABLE addmin (
    add_id INT PRIMARY KEY AUTO_INCREMENT,
    add_name VARCHAR(100),
    add_lname VARCHAR(100),
    add_tel VARCHAR(20)
);

-- 2. สร้างตาราง technician (ช่างเทคนิค)
CREATE TABLE technician (
    tech_id INT PRIMARY KEY AUTO_INCREMENT,
    tech_name VARCHAR(100),
    tech_lname VARCHAR(100),
    tech_pass VARCHAR(255), -- ควรเก็บเป็น Hash password
    tech_tel VARCHAR(20)
);

-- 3. สร้างตาราง user (ผู้ใช้งาน)
CREATE TABLE user (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    user_name VARCHAR(100),
    user_lname VARCHAR(100),
    tel VARCHAR(20),
    department VARCHAR(100)
);

-- 4. สร้างตาราง net_topics (หัวข้อแจ้งซ่อม/ปัญหาเกี่ยวกับ Network)
CREATE TABLE net_topics (
    n_topic_id INT PRIMARY KEY AUTO_INCREMENT,
    issue TEXT,
    net_report TEXT,
    status VARCHAR(50), -- เช่น 'Pending', 'In Progress', 'Done'
    
    -- Foreign Keys (ความสัมพันธ์)
    user_id INT,
    tech_id INT,
    
    CONSTRAINT fk_net_user FOREIGN KEY (user_id) REFERENCES user(user_id),
    CONSTRAINT fk_net_tech FOREIGN KEY (tech_id) REFERENCES technician(tech_id)
);

-- 5. สร้างตาราง system_topics (หัวข้อแจ้งซ่อม/ปัญหาเกี่ยวกับ System)
CREATE TABLE system_topics (
    sys_topic_id INT PRIMARY KEY AUTO_INCREMENT,
    issue TEXT,
    sys_report TEXT,
    status VARCHAR(50),
    
    -- Foreign Keys (ความสัมพันธ์)
    user_id INT,
    tech_id INT,
    
    CONSTRAINT fk_sys_user FOREIGN KEY (user_id) REFERENCES user(user_id),
    CONSTRAINT fk_sys_tech FOREIGN KEY (tech_id) REFERENCES technician(tech_id)
);