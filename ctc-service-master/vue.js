// ไฟล์: JS/vue.js

// ประกาศเป็นฟังก์ชันธรรมดา ที่ใครๆ ก็เรียกใช้ได้
export async function connectToXAMPP() {
  try {
    // ยิงไปที่ URL ของไฟล์ PHP (อย่าลืมเลข 8080 ที่เราตั้งค่าไว้)
    let response = await fetch('http://localhost:8080/repair_system/api.php');
    
    let data = await response.json();
    console.log("เชื่อมต่อสำเร็จ! ได้ข้อมูลมาแล้ว:", data);
    return data;

  } catch (error) {
    console.error("เชื่อมต่อไม่ได้! ลองเช็คดูว่าเปิด XAMPP หรือยัง?", error);
  }
}