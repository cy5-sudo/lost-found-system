/* =========================================
   LOST & FOUND SYSTEM
   ADMIN.JS
========================================= */

const API_URL = "https://script.google.com/macros/s/AKfycbwnFBR_-3YDH2D9M5z9DItIrRNC_2v50Gm47b2tgUGcBfgcLCKFl9UyrrRAtGZ19FU8/exec";

const TOKEN_KEY = "lost_found_admin_token";

let adminItemsData = [];

/* =========================================
   API REQUEST
========================================= */

async function adminRequest(data) {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        throw new Error("ไม่สามารถเชื่อมต่อระบบได้ (" + response.status + ")");
    }

    const result = await response.json();

    if (!result.success) {
        const message = result.message || "เกิดข้อผิดพลาด";

        if (
            message.toLowerCase().includes("session") ||
            message.includes("หมดอายุ") ||
            message.includes("เข้าสู่ระบบ")
        ) {
            sessionExpired();
        }

        throw new Error(message);
    }

    return result;
}

/* =========================================
   HELPER
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];
    });
}

function showMessage(elementId, message, type = "error") {
    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;
    element.className = type === "success"
        ? "success-message"
        : "error-message";
}

function getToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}

function sessionExpired() {
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin();
}

/* =========================================
   LOGIN / LOGOUT
========================================= */

function showLogin() {
    const loginSection = document.getElementById("loginSection");
    const dashboardSection = document.getElementById("dashboardSection");

    if (loginSection) loginSection.style.display = "";
    if (dashboardSection) dashboardSection.style.display = "none";

    const username = document.getElementById("adminUsername");
    const password = document.getElementById("adminPassword");

    if (username) username.value = "";
    if (password) password.value = "";
}

function showDashboard() {
    const loginSection = document.getElementById("loginSection");
    const dashboardSection = document.getElementById("dashboardSection");

    if (loginSection) loginSection.style.display = "none";
    if (dashboardSection) dashboardSection.style.display = "";

    loadAdminItems();
}

async function loginAdmin(event) {
    if (event) event.preventDefault();

    const username = document.getElementById("adminUsername").value.trim();
    const password = document.getElementById("adminPassword").value;
    const button = document.getElementById("loginButton");

    if (!username || !password) {
        showMessage("adminMessage", "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน");
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = "กำลังเข้าสู่ระบบ...";
    }

    try {
        const result = await adminRequest({
            action: "adminLogin",
            username: username,
            password: password
        });

        if (!result.token) {
            throw new Error("ระบบไม่ได้ส่งรหัสยืนยันการเข้าสู่ระบบ");
        }

        sessionStorage.setItem(TOKEN_KEY, result.token);
        showDashboard();

    } catch (error) {
        showMessage("adminMessage", error.message);

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "เข้าสู่ระบบ";
        }
    }
}

async function logoutAdmin() {
    const token = getToken();

    try {
        if (token) {
            await adminRequest({
                action: "adminLogout",
                token: token
            });
        }
    } catch (error) {
        console.warn("Logout:", error.message);
    }

    sessionStorage.removeItem(TOKEN_KEY);
    adminItemsData = [];
    showLogin();
}

/* =========================================
   LOAD ITEMS
========================================= */

async function loadAdminItems() {
    const container = document.getElementById("adminItems");

    if (!container) return;

    container.textContent = "กำลังโหลดข้อมูล...";

    try {
        const result = await adminRequest({
            action: "adminList",
            token: getToken()
        });

        adminItemsData = Array.isArray(result.items)
            ? result.items
            : [];

        updateStatistics();
        displayAdminItems();

    } catch (error) {
        container.innerHTML = "";

        const message = document.createElement("p");
        message.className = "error-message";
        message.textContent = error.message;

        container.appendChild(message);
    }
}

/* =========================================
   STATISTICS
========================================= */

function updateStatistics() {
    const total = adminItemsData.length;

    const count = function (status) {
        return adminItemsData.filter(item => item.status === status).length;
    };

    const values = {
        totalCount: total,
        pendingCount: count("pending"),
        approvedCount: count("approved"),
        returnedCount: count("returned"),
        rejectedCount: count("rejected")
    };

    Object.keys(values).forEach(id => {
        const element = document.getElementById(id);
        if (element) element.textContent = values[id];
    });
}

/* =========================================
   DISPLAY ITEMS
========================================= */

function displayAdminItems() {
    const container = document.getElementById("adminItems");

    if (!container) return;

    const filter = document.getElementById("statusFilter");
    const selectedStatus = filter ? filter.value : "all";

    let items = adminItemsData;

    if (selectedStatus !== "all") {
        items = items.filter(item => item.status === selectedStatus);
    }

    if (items.length === 0) {
        container.innerHTML = "<p class='empty-message'>ไม่พบรายการ</p>";
        return;
    }

    container.innerHTML = items.map(item => {
        const id = escapeHTML(item.id);
        const type = item.type === "lost" ? "ของหาย" : "ของที่พบ";

        const statusNames = {
            pending: "รอตรวจสอบ",
            approved: "อนุมัติแล้ว",
            rejected: "ไม่อนุมัติ",
            returned: "ส่งคืนเจ้าของแล้ว"
        };

        const statusName = statusNames[item.status] || item.status;

        const image = item.imageURL
            ? `<img src="${escapeHTML(item.imageURL)}"
                    alt="รูปภาพสิ่งของ"
                    class="admin-item-image"
                    loading="lazy">`
            : "";

        return `
            <div class="admin-item-card" data-id="${id}">

                ${image}

                <div class="admin-item-details">

                    <h3>${escapeHTML(item.itemName)}</h3>

                    <p><strong>ประเภท:</strong> ${type}</p>

                    <p><strong>รายละเอียด:</strong>
                        ${escapeHTML(item.description)}
                    </p>

                    <p><strong>สถานที่:</strong>
                        ${escapeHTML(item.location)}
                    </p>

                    <p><strong>วันที่:</strong>
                        ${escapeHTML(item.itemDate)}
                    </p>

                    <p><strong>ผู้แจ้ง:</strong>
                        ${escapeHTML(item.reporterName)}
                    </p>

                    <p><strong>ช่องทางติดต่อ:</strong>
                        ${escapeHTML(item.contact)}
                    </p>

                    <p><strong>สถานะ:</strong>
                        ${escapeHTML(statusName)}
                    </p>

                    <label>หมายเหตุผู้ดูแลระบบ</label>

                    <textarea
                        class="admin-note"
                        data-note-id="${id}"
                        placeholder="ระบุหมายเหตุ">${escapeHTML(item.adminNote || "")}</textarea>

                    <div class="admin-actions">

                        <button type="button"
                            data-action="approve"
                            data-id="${id}">
                            อนุมัติ
                        </button>

                        <button type="button"
                            data-action="reject"
                            data-id="${id}">
                            ไม่อนุมัติ
                        </button>

                        <button type="button"
                            data-action="returned"
                            data-id="${id}">
                            ส่งคืนแล้ว
                        </button>

                        <button type="button"
                            data-action="delete"
                            data-id="${id}">
                            ลบรายการ
                        </button>

                    </div>

                </div>
            </div>
        `;
    }).join("");
}

/* =========================================
   UPDATE STATUS
========================================= */

async function updateItemStatus(id, status) {
    const item = adminItemsData.find(
        data => String(data.id) === String(id)
    );

    if (!item) {
        alert("ไม่พบรายการที่ต้องการ");
        return;
    }

    const noteElement = document.querySelector(
        `.admin-note[data-note-id="${CSS.escape(String(id))}"]`
    );

    const adminNote = noteElement ? noteElement.value.trim() : "";

    const statusNames = {
        approved: "อนุมัติรายการ",
        rejected: "ไม่อนุมัติรายการ",
        returned: "ทำเครื่องหมายว่าส่งคืนแล้ว"
    };

    if (!confirm("ยืนยันการ" + statusNames[status] + "ใช่หรือไม่?")) {
        return;
    }

    try {
        await adminRequest({
            action: "adminUpdate",
            token: getToken(),
            id: id,
            status: status,
            adminNote: adminNote
        });

        alert("บันทึกสถานะเรียบร้อยแล้ว");
        await loadAdminItems();

    } catch (error) {
        alert("บันทึกไม่สำเร็จ: " + error.message);
    }
}

/* =========================================
   DELETE ITEM
========================================= */

async function deleteItem(id) {
    if (!confirm("คุณต้องการลบรายการนี้ใช่หรือไม่?")) {
        return;
    }

    try {
        await adminRequest({
            action: "adminDelete",
            token: getToken(),
            id: id
        });

        alert("ลบรายการเรียบร้อยแล้ว");
        await loadAdminItems();

    } catch (error) {
        alert("ลบไม่สำเร็จ: " + error.message);
    }
}

/* =========================================
   BUTTON EVENTS
========================================= */

function handleAdminItemClick(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (!id) return;

    if (action === "approve") {
        updateItemStatus(id, "approved");
    }

    if (action === "reject") {
        updateItemStatus(id, "rejected");
    }

    if (action === "returned") {
        updateItemStatus(id, "returned");
    }

    if (action === "delete") {
        deleteItem(id);
    }
}

/* =========================================
   INITIALIZE
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("adminLoginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", loginAdmin);
    }

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", logoutAdmin);
    }

    const refreshButton = document.getElementById("refreshButton");

    if (refreshButton) {
        refreshButton.addEventListener("click", loadAdminItems);
    }

    const statusFilter = document.getElementById("statusFilter");

    if (statusFilter) {
        statusFilter.addEventListener("change", displayAdminItems);
    }

    const adminItems = document.getElementById("adminItems");

    if (adminItems) {
        adminItems.addEventListener("click", handleAdminItemClick);
    }

    if (getToken()) {
        showDashboard();
    } else {
        showLogin();
    }

});
