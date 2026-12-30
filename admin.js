```javascript
/* =========================================
   LOST & FOUND - ADMIN SYSTEM
========================================= */

const API_URL = "https://script.google.com/macros/s/AKfycbwnFBR_-3YDH2D9M5z9DItIrRNC_2v50Gm47b2tgUGcBfgcLCKFl9UyrrRAtGZ19FU8/exec";

const TOKEN_KEY = "lost_found_admin_token";

let adminItems = [];

// =========================================
// เรียกใช้งาน API
// =========================================

async function adminRequest(data) {
  const response = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify(data)
  });

  const result = await response.json();

  if (!result.success) {
    if (
      result.message &&
      result.message.includes("Session")
    ) {
      logoutAdmin();
    }

    throw new Error(result.message || "เกิดข้อผิดพลาด");
  }

  return result;
}

// =========================================
// ป้องกัน HTML Injection
// =========================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// =========================================
// แสดงข้อความ
// =========================================

function showMessage(message, type = "error") {
  const element = document.getElementById("adminMessage");

  if (!element) return;

  element.textContent = message;
  element.className =
    type === "success"
      ? "success-message"
      : "error-message";
}

// =========================================
// สลับหน้า Login / Dashboard
// =========================================

function showDashboard() {
  document.getElementById("loginSection").hidden = true;
  document.getElementById("dashboardSection").hidden = false;
  document.getElementById("logoutButton").hidden = false;
}

function showLogin() {
  document.getElementById("loginSection").hidden = false;
  document.getElementById("dashboardSection").hidden = true;
  document.getElementById("logoutButton").hidden = true;
}

// =========================================
// เข้าสู่ระบบ
// =========================================

async function loginAdmin(event) {
  event.preventDefault();

  const button = document.getElementById("loginButton");
  const username = document.getElementById("adminUsername").value.trim();
  const password = document.getElementById("adminPassword").value;

  button.disabled = true;
  button.textContent = "กำลังเข้าสู่ระบบ...";

  showMessage("");

  try {
    const result = await adminRequest({
      action: "adminLogin",
      username: username,
      password: password
    });

    if (!result.token) {
      throw new Error("ไม่พบ Session Token");
    }

    sessionStorage.setItem(TOKEN_KEY, result.token);

    document.getElementById("adminPassword").value = "";

    showDashboard();

    await loadAdminItems();

  } catch (error) {
    showMessage(error.message || "เข้าสู่ระบบไม่สำเร็จ");

  } finally {
    button.disabled = false;
    button.textContent = "เข้าสู่ระบบ";
  }
}

// =========================================
// ออกจากระบบ
// =========================================

async function logoutAdmin() {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (token) {
    try {
      await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
          action: "adminLogout",
          token: token
        })
      });
    } catch (error) {
      console.error(error);
    }
  }

  sessionStorage.removeItem(TOKEN_KEY);

  adminItems = [];

  showLogin();

  document.getElementById("adminLoginForm").reset();
  showMessage("ออกจากระบบแล้ว", "success");
}

// =========================================
// โหลดรายการทั้งหมด
// =========================================

async function loadAdminItems() {
  const container = document.getElementById("adminItems");

  container.innerHTML = "กำลังโหลดข้อมูล...";

  try {
    const token = sessionStorage.getItem(TOKEN_KEY);

    if (!token) {
      throw new Error("กรุณาเข้าสู่ระบบใหม่");
    }

    const result = await adminRequest({
      action: "adminList",
      token: token
    });

    adminItems = result.items || [];

    updateStatistics();
    displayAdminItems();

  } catch (error) {
    container.innerHTML = `
      <p class="error-message">
        ${escapeHTML(error.message)}
      </p>
    `;
  }
}

// =========================================
// สรุปจำนวนรายการ
// =========================================

function updateStatistics() {
  const count = status =>
    adminItems.filter(item => item.status === status).length;

  document.getElementById("totalCount").textContent =
    adminItems.length;

  document.getElementById("pendingCount").textContent =
    count("pending");

  document.getElementById("approvedCount").textContent =
    count("approved");

  document.getElementById("returnedCount").textContent =
    count("returned");

  document.getElementById("rejectedCount").textContent =
    count("rejected");
}

// =========================================
// ชื่อสถานะภาษาไทย
// =========================================

function statusText(status) {
  const statuses = {
    pending: "รอตรวจสอบ",
    approved: "อนุมัติให้แสดงแล้ว",
    returned: "ส่งคืนเจ้าของแล้ว",
    rejected: "ไม่อนุมัติ"
  };

  return statuses[status] || status;
}

// =========================================
// แสดงรายการทั้งหมด
// =========================================

function displayAdminItems() {
  const container = document.getElementById("adminItems");

  const filter = document.getElementById("statusFilter").value;

  const items = filter === "all"
    ? adminItems
    : adminItems.filter(item => item.status === filter);

  if (!items.length) {
    container.innerHTML = `
      <div class="admin-empty">
        <div style="font-size:42px">📭</div>
        <h3>ไม่พบรายการ</h3>
        <p>ยังไม่มีข้อมูลในสถานะนี้</p>
      </div>
    `;
    return;
  }

  container.innerHTML = items.map(item => `
    <article class="admin-item-card">

      <!-- ส่วนรูปภาพ -->
      <div class="admin-item-image">
        ${
          item.imageURL
            ? `
              <img
                class="admin-item-image-photo"
                src="${escapeHTML(item.imageURL)}"
                alt="รูปสิ่งของ"
                loading="lazy"
              >
            `
            : `
              <div class="admin-no-image">
                ไม่มีรูปภาพ
              </div>
            `
        }
      </div>

      <!-- ส่วนรายละเอียด -->
      <div class="admin-item-content">

        <div class="admin-item-top">
          <span class="item-type">
            ${item.type === "found" ? "📦 ฉันเก็บของได้" : "🔍 ฉันทำของหาย"}
          </span>

          <span class="admin-status status-${escapeHTML(item.status)}">
            ${escapeHTML(statusText(item.status))}
          </span>
        </div>

        <h3>${escapeHTML(item.itemName)}</h3>

        <p>${escapeHTML(item.description || "-")}</p>

        <p>
          <strong>สถานที่:</strong>
          ${escapeHTML(item.location || "-")}
        </p>

        <p>
          <strong>วันที่:</strong>
          ${escapeHTML(item.itemDate || "-")}
        </p>

        <!-- ข้อมูลผู้แจ้ง -->
        <div class="admin-contact">
          <h4>ข้อมูลผู้แจ้ง (สำหรับผู้ดูแลระบบเท่านั้น)</h4>

          <p>
            <strong>ชื่อ:</strong>
            ${escapeHTML(item.reporterName || "-")}
          </p>

          <p>
            <strong>ช่องทางติดต่อ:</strong>
            ${escapeHTML(item.contact || "-")}
          </p>
        </div>

        <!-- หมายเหตุ -->
        <label for="note-${escapeHTML(item.id)}">
          หมายเหตุผู้ดูแลระบบ
        </label>

        <textarea
          id="note-${escapeHTML(item.id)}"
          rows="2"
          placeholder="บันทึกหมายเหตุ..."
        >${escapeHTML(item.adminNote || "")}</textarea>

        <!-- ปุ่มจัดการ -->
        <div class="admin-actions">

          <button
            type="button"
            class="admin-action-button approve-button"
            data-id="${escapeHTML(item.id)}"
            data-status="approved"
          >
            อนุมัติประกาศ
          </button>

          <button
            type="button"
            class="admin-action-button returned-button"
            data-id="${escapeHTML(item.id)}"
            data-status="returned"
          >
            ส่งคืนเจ้าของแล้ว
          </button>

          <button
            type="button"
            class="admin-action-button reject-button"
            data-id="${escapeHTML(item.id)}"
            data-status="rejected"
          >
            ไม่อนุมัติ
          </button>

          <button
            type="button"
            class="admin-action-button delete-button"
            data-id="${escapeHTML(item.id)}"
            data-action="delete"
          >
            ลบรายการ
          </button>

        </div>
      </div>
    </article>
  `).join("");
}

// =========================================
// เปลี่ยนสถานะ
// =========================================

async function updateItemStatus(id, status) {
  const item = adminItems.find(item => item.id === id);

  if (!item) return;

  const noteElement = document.getElementById("note-" + id);
  const adminNote = noteElement ? noteElement.value : "";

  const message = {
    approved: "ยืนยันอนุมัติประกาศนี้ให้แสดงบนเว็บไซต์หรือไม่?",
    returned: "ยืนยันว่ารายการนี้ส่งคืนเจ้าของเรียบร้อยแล้วหรือไม่?",
    rejected: "ยืนยันไม่อนุมัติประกาศนี้หรือไม่?"
  };

  if (!confirm(message[status])) return;

  try {
    await adminRequest({
      action: "adminUpdate",
      token: sessionStorage.getItem(TOKEN_KEY),
      id: id,
      status: status,
      adminNote: adminNote
    });

    alert("บันทึกสถานะเรียบร้อยแล้ว");

    await loadAdminItems();

  } catch (error) {
    alert(error.message || "บันทึกไม่สำเร็จ");
  }
}

// =========================================
// ลบรายการ
// =========================================

async function deleteItem(id) {
  if (!confirm("คุณต้องการลบประกาศนี้ใช่หรือไม่? การลบไม่สามารถย้อนกลับได้")) {
    return;
  }

  try {
    await adminRequest({
      action: "adminDelete",
      token: sessionStorage.getItem(TOKEN_KEY),
      id: id
    });

    alert("ลบรายการเรียบร้อยแล้ว");

    await loadAdminItems();

  } catch (error) {
    alert(error.message || "ลบรายการไม่สำเร็จ");
  }
}

// =========================================
// คลิกปุ่มจัดการรายการ
// =========================================

function handleAdminItemClick(event) {
  const button = event.target.closest("button[data-id]");

  if (!button) return;

  const id = button.dataset.id;

  if (button.dataset.action === "delete") {
    deleteItem(id);
    return;
  }

  if (button.dataset.status) {
    updateItemStatus(id, button.dataset.status);
  }
}

// =========================================
// เริ่มต้นระบบ
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

  document.getElementById("adminLoginForm")
    .addEventListener("submit", loginAdmin);

  document.getElementById("logoutButton")
    .addEventListener("click", logoutAdmin);

  document.getElementById("refreshButton")
    .addEventListener("click", loadAdminItems);

  document.getElementById("statusFilter")
    .addEventListener("change", displayAdminItems);

  document.getElementById("adminItems")
    .addEventListener("click", handleAdminItemClick);

  const token = sessionStorage.getItem(TOKEN_KEY);

  if (token) {
    showDashboard();
    await loadAdminItems();
  } else {
    showLogin();
  }

});
```
