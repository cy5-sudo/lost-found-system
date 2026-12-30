```javascript
// ====================================
// LOST & FOUND SYSTEM
// ====================================

const API_URL = "https://script.google.com/macros/s/AKfycbwnFBR_-3YDH2D9M5z9DItIrRNC_2v50Gm47b2tgUGcBfgcLCKFl9UyrrRAtGZ19FU8/exec";

// ====================================
// โหลดรายการที่อนุมัติแล้ว
// ====================================

async function loadItems() {
  const container = document.getElementById("itemsList");

  try {
    container.innerHTML = "<p>กำลังโหลดรายการสิ่งของ...</p>";

    const response = await fetch(
      API_URL + "?action=publicList"
    );

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.message || "โหลดข้อมูลไม่สำเร็จ");
    }

    displayItems(result.items || []);

  } catch (error) {
    container.innerHTML =
      "<p>ไม่สามารถโหลดรายการได้ กรุณาลองใหม่อีกครั้ง</p>";
    console.error(error);
  }
}

// ====================================
// แสดงรายการสิ่งของ
// ====================================

function displayItems(items) {
  const container = document.getElementById("itemsList");

  if (!items.length) {
    container.innerHTML =
      "<p>ยังไม่มีรายการสิ่งของที่ได้รับอนุมัติ</p>";
    return;
  }

  container.innerHTML = items.map(item => `
    <article class="item-card">

      ${item.imageURL ? `
        <img
          src="${escapeAttribute(item.imageURL)}"
          alt="รูปสิ่งของ"
          loading="lazy">
      ` : ""}

      <div class="item-content">

        <span class="item-type">
          ${item.type === "found"
            ? "📦 ฉันเก็บของได้"
            : "🔍 ฉันทำของหาย"}
        </span>

        <h3>${escapeHTML(item.itemName)}</h3>

        <p>${escapeHTML(item.description || "ไม่มีรายละเอียดเพิ่มเติม")}</p>

        <p>
          สถานที่:
          ${escapeHTML(item.location || "-")}
        </p>

        <span class="item-status">
          ${item.status === "returned"
            ? "ส่งคืนเจ้าของแล้ว"
            : "ประกาศแล้ว"}
        </span>

      </div>
    </article>
  `).join("");
}

// ====================================
// ป้องกัน HTML Injection
// ====================================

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

// ====================================
// เปลี่ยนประเภทการแจ้ง
// ====================================

function selectType(type) {
  document.getElementById("itemType").value = type;

  document.getElementById("formTitle").textContent =
    type === "found"
      ? "📦 ฉันเก็บของได้"
      : "🔍 ฉันทำของหาย";

  const locationLabel = document.getElementById("locationLabel");
  const dateLabel = document.getElementById("dateLabel");

  if (locationLabel) {
    locationLabel.textContent =
      type === "found"
        ? "สถานที่ที่เก็บสิ่งของได้ *"
        : "สถานที่ที่ทำสิ่งของหาย *";
  }

  if (dateLabel) {
    dateLabel.textContent =
      type === "found"
        ? "วันที่เก็บสิ่งของได้ *"
        : "วันที่ทำสิ่งของหาย *";
  }

  document.getElementById("reportForm").scrollIntoView({
    behavior: "smooth"
  });
}

// ====================================
// ส่งข้อมูล
// ====================================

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
      throw new Error(result.message || "ไม่สามารถส่งข้อมูลได้");
    }

    message.textContent =
      "ส่งประกาศเรียบร้อยแล้ว! กรุณารอผู้ดูแลระบบตรวจสอบและอนุมัติ";

    message.className = "success-message";

    form.reset();

    document.getElementById("itemType").value = "found";

    const foundButton = document.getElementById("foundButton");
    const lostButton = document.getElementById("lostButton");

    if (foundButton && lostButton) {
      foundButton.classList.add("active");
      lostButton.classList.remove("active");
    }

    selectTypeWithoutScroll("found");

  } catch (error) {
    message.textContent = error.message || "เกิดข้อผิดพลาด กรุณาลองใหม่";
    message.className = "error-message";

  } finally {
    button.disabled = false;
    button.textContent = "ลงประกาศ";
  }
}

// ====================================
// เปลี่ยนประเภทโดยไม่เลื่อนหน้า
// ====================================

function selectTypeWithoutScroll(type) {
  document.getElementById("itemType").value = type;

  document.getElementById("formTitle").textContent =
    type === "found"
      ? "📦 ฉันเก็บของได้"
      : "🔍 ฉันทำของหาย";

  const locationLabel = document.getElementById("locationLabel");
  const dateLabel = document.getElementById("dateLabel");

  if (locationLabel) {
    locationLabel.textContent =
      type === "found"
        ? "สถานที่ที่เก็บสิ่งของได้ *"
        : "สถานที่ที่ทำสิ่งของหาย *";
  }

  if (dateLabel) {
    dateLabel.textContent =
      type === "found"
        ? "วันที่เก็บสิ่งของได้ *"
        : "วันที่ทำสิ่งของหาย *";
  }
}

// ====================================
// อ่านรูปภาพเป็น Base64
// ====================================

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

// ====================================
// เริ่มต้นระบบ
// ====================================

document.addEventListener("DOMContentLoaded", () => {
  loadItems();

  document.getElementById("reportForm")
    .addEventListener("submit", submitReport);
});
```
