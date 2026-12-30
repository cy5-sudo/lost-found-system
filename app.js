
// ====================================
// LOST & FOUND SYSTEM
// ====================================

const API_URL = "https://script.google.com/macros/s/AKfycbwnFBR_-3YDH2D9M5z9DItIrRNC_2v50Gm47b2tgUGcBfgcLCKFl9UyrrRAtGZ19FU8/exec";

// โหลดรายการที่อนุมัติแล้ว
async function loadItems() {
  const container = document.getElementById("itemsList");

  try {
    container.innerHTML = "กำลังโหลดข้อมูล...";

    const response = await fetch(
      API_URL + "?action=publicList"
    );

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.message);
    }

    displayItems(result.items || []);

  } catch (error) {
    container.innerHTML =
      "<p>ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่</p>";
    console.error(error);
  }
}

// แสดงรายการ
function displayItems(items) {
  const container = document.getElementById("itemsList");

  if (!items.length) {
    container.innerHTML =
      "<p>ยังไม่มีรายการที่ได้รับอนุมัติ</p>";
    return;
  }

  container.innerHTML = items.map(item => `
    <article class="item-card">
      ${item.imageURL ? `
        <img src="${escapeAttribute(item.imageURL)}"
             alt="รูปสิ่งของ"
             loading="lazy">
      ` : ""}

      <div class="item-content">
        <span class="item-type">
          ${item.type === "found" ? "ฉันเก็บของได้" : "ฉันทำของหาย"}
        </span>

        <h3>${escapeHTML(item.itemName)}</h3>

        <p>${escapeHTML(item.description || "")}</p>

        <p>สถานที่: ${escapeHTML(item.location || "-")}</p>

        <span class="item-status">
          ${item.status === "returned" ? "รับคืนแล้ว" : "อนุมัติแล้ว"}
        </span>
      </div>
    </article>
  `).join("");
}

// ป้องกัน HTML injection
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function escapeAttribute(value) {
  return escapeHTML(value);
}

// เปลี่ยนประเภทแบบฟอร์ม
function selectType(type) {
  document.getElementById("itemType").value = type;

  document.getElementById("formTitle").textContent =
    type === "found" ? "ฉันเก็บของได้" : "ฉันทำของหาย";

  document.getElementById("reportForm").scrollIntoView({
    behavior: "smooth"
  });
}

// ส่งข้อมูล
async function submitReport(event) {
  event.preventDefault();

  const form = event.target;
  const button = document.getElementById("submitButton");
  const message = document.getElementById("formMessage");

  button.disabled = true;
  button.textContent = "กำลังส่งข้อมูล...";
  message.textContent = "";

  try {
    const file = document.getElementById("itemImage").files[0];

    const data = {
      action: "submit",
      type: document.getElementById("itemType").value,
      itemName: document.getElementById("itemName").value,
      description: document.getElementById("description").value,
      location: document.getElementById("location").value,
      itemDate: document.getElementById("itemDate").value,
      reporterName: document.getElementById("reporterName").value,
      contact: document.getElementById("contact").value
    };

    if (file) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("รองรับเฉพาะ JPG, PNG และ WEBP");
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error("รูปภาพต้องมีขนาดไม่เกิน 5 MB");
      }

      data.imageMime = file.type;
      data.imageBase64 = await readImage(file);
    }

    const response = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.message);
    }

    message.textContent =
      "ส่งข้อมูลสำเร็จ! กรุณารอ Admin อนุมัติก่อนเผยแพร่";

    message.className = "success-message";

    form.reset();

  } catch (error) {
    message.textContent = error.message || "เกิดข้อผิดพลาด";
    message.className = "error-message";

  } finally {
    button.disabled = false;
    button.textContent = "ส่งข้อมูล";
  }
}

// อ่านรูปภาพเป็น Base64
function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(reader.result.split(",")[1]);
    };

    reader.onerror = () => reject(
      new Error("อ่านรูปภาพไม่สำเร็จ")
    );

    reader.readAsDataURL(file);
  });
}

// เริ่มต้น
document.addEventListener("DOMContentLoaded", () => {
  loadItems();

  document.getElementById("reportForm")
    .addEventListener("submit", submitReport);
});
