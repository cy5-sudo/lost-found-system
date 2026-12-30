
/* =========================================
   LOST & FOUND SYSTEM
   ADMIN.JS - COMPLETE VERSION
========================================= */

const API_URL = "https://script.google.com/macros/s/AKfycbwnFBR_-3YDH2D9M5z9DItIrRNC_2v50Gm47b2tgUGcBfgcLCKFl9UyrrRAtGZ19FU8/exec";

const TOKEN_KEY = "lost_found_admin_token";

let adminItemsData = [];

/* =========================================
   HELPER FUNCTIONS
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}

function showMessage(id, message, type = "error") {
    const element = document.getElementById(id);

    if (!element) return;

    element.textContent = message;
    element.className = type === "success"
        ? "success-message"
        : "error-message";
}

/* =========================================
   API CONNECTION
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
        throw new Error("เชื่อมต่อระบบไม่สำเร็จ HTTP " + response.status);
    }

    const result = await response.json();

    if (!result.success) {
        throw new Error(result.message || "เกิดข้อผิดพลาด");
    }

    return result;
}

/* =========================================
   SHOW LOGIN PAGE
========================================= */

function showLogin() {
    const login = document.getElementById("loginSection");
    const dashboard = document.getElementById("dashboardSection");
    const logoutButton = document.getElementById("logoutButton");

    if (login) {
        login.hidden = false;
        login.style.display = "";
    }

    if (dashboard) {
        dashboard.hidden = true;
        dashboard.style.display = "none";
    }

    if (logoutButton) {
        logoutButton.hidden = true;
    }
}

/* =========================================
   SHOW DASHBOARD
========================================= */

function showDashboard() {
    const login = document.getElementById("loginSection");
    const dashboard = document.getElementById("dashboardSection");
    const logoutButton = document.getElementById("logoutButton");

    if (login) {
        login.hidden = true;
        login.style.display = "none";
    }

    if (dashboard) {
        dashboard.hidden = false;
        dashboard.style.display = "";
    }

    if (logoutButton) {
        logoutButton.hidden = false;
    }

    loadAdminItems();
}

/* =========================================
   LOGIN
========================================= */

async function loginAdmin(event) {
    event.preventDefault();

    const username = document.getElementById("adminUsername");
    const password = document.getElementById("adminPassword");
    const button = document.getElementById("loginButton");

    if (!username || !password || !button) return;

    const user = username.value.trim();
    const pass = password.value;

    if (!user || !pass) {
        showMessage("adminMessage", "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน");
        return;
    }

    button.disabled = true;
    button.textContent = "กำลังเข้าสู่ระบบ...";

    try {
        const result = await adminRequest({
            action: "adminLogin",
            username: user,
            password: pass
        });

        if (!result.token) {
            throw new Error("ไม่พบรหัสยืนยันการเข้าสู่ระบบ");
        }

        sessionStorage.setItem(TOKEN_KEY, result.token);

        showMessage("adminMessage", "", "success");

        password.value = "";

        showDashboard();

    } catch (error) {
        showMessage("adminMessage", error.message);
        console.error("Login error:", error);

    } finally {
        button.disabled = false;
        button.textContent = "เข้าสู่ระบบ";
    }
}

/* =========================================
   LOGOUT
========================================= */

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
   LOAD ADMIN ITEMS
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
        console.error("Load admin items:", error);

        container.textContent = error.message;

        if (getToken()) {
            const message = String(error.message).toLowerCase();

            if (
                message.includes("session") ||
                message.includes("token") ||
                message.includes("หมดอายุ") ||
                message.includes("unauthorized")
            ) {
                sessionStorage.removeItem(TOKEN_KEY);
                showLogin();
                showMessage(
                    "adminMessage",
                    "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่"
                );
            }
        }
    }
}

/* =========================================
   UPDATE STATISTICS
========================================= */

function updateStatistics() {
    const count = status => adminItemsData.filter(
        item => item.status === status
    ).length;

    const values = {
        totalCount: adminItemsData.length,
        pendingCount: count("pending"),
        approvedCount: count("approved"),
        returnedCount: count("returned"),
        rejectedCount: count("rejected")
    };

    Object.entries(values).forEach(([id, value]) => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    });
}

/* =========================================
   STATUS LABEL
========================================= */

function getStatusLabel(status) {
    const labels = {
        pending: "รอตรวจสอบ",
        approved: "อนุมัติแล้ว",
        returned: "ส่งคืนแล้ว",
        rejected: "ไม่อนุมัติ"
    };

    return labels[status] || status || "-";
}

/* =========================================
   DISPLAY ADMIN ITEMS
========================================= */

function displayAdminItems() {
    const container = document.getElementById("adminItems");

    if (!container) return;

    const filter = document.getElementById("statusFilter");
    const selectedStatus = filter ? filter.value : "all";

    let items = adminItemsData;

    if (selectedStatus !== "all") {
        items = items.filter(
            item => item.status === selectedStatus
        );
    }

    if (items.length === 0) {
        container.innerHTML =
            "<div class='admin-empty'>ไม่พบรายการสิ่งของ</div>";
        return;
    }

    container.innerHTML = items.map(item => {
        const id = escapeHTML(item.id);
        const type = item.type === "found"
            ? "📦 เก็บของได้"
            : "🔍 ทำของหาย";

        const imageHTML = item.imageURL
            ? `
                <div class="admin-item-image">
                    <img
                        src="${escapeHTML(item.imageURL)}"
                        alt="รูปสิ่งของ"
                        loading="lazy"
                        onerror="this.style.display='none'">
                </div>
            `
            : `
                <div class="admin-item-image">
                    <div class="admin-no-image">
                        ไม่มีรูปภาพ
                    </div>
                </div>
            `;

        return `
            <article class="admin-item-card" data-id="${id}">

                ${imageHTML}

                <div class="admin-item-content">

                    <div class="admin-item-top">
                        <h3>${escapeHTML(item.itemName)}</h3>

                        <span class="admin-status status-${escapeHTML(item.status)}">
                            ${escapeHTML(getStatusLabel(item.status))}
                        </span>
                    </div>

                    <p><strong>ประเภท:</strong> ${type}</p>

                    <p>
                        <strong>รายละเอียด:</strong>
                        ${escapeHTML(item.description || "-")}
                    </p>

                    <p>
                        <strong>สถานที่:</strong>
                        ${escapeHTML(item.location || "-")}
                    </p>

                    <p>
                        <strong>วันที่:</strong>
                        ${escapeHTML(item.itemDate || "-")}
                    </p>

                    <div class="admin-contact">
                        <p>
                            <strong>ผู้แจ้ง:</strong>
                            ${escapeHTML(item.reporterName || "-")}
                        </p>

                        <p>
                            <strong>ช่องทางติดต่อ:</strong>
                            ${escapeHTML(item.contact || "-")}
                        </p>
                    </div>

                    <label for="note-${id}">
                        หมายเหตุผู้ดูแลระบบ
                    </label>

                    <textarea
                        id="note-${id}"
                        class="admin-note"
                        placeholder="ระบุหมายเหตุ">${escapeHTML(item.adminNote || "")}</textarea>

                    <div class="admin-actions">

                        <button
                            type="button"
                            class="admin-action-button approve-button"
                            data-action="approve"
                            data-id="${id}">
                            อนุมัติ
                        </button>

                        <button
                            type="button"
                            class="admin-action-button reject-button"
                            data-action="reject"
                            data-id="${id}">
                            ไม่อนุมัติ
                        </button>

                        <button
                            type="button"
                            class="admin-action-button returned-button"
                            data-action="returned"
                            data-id="${id}">
                            ส่งคืนแล้ว
                        </button>

                        <button
                            type="button"
                            class="admin-action-button delete-button"
                            data-action="delete"
                            data-id="${id}">
                            ลบรายการ
                        </button>

                    </div>

                </div>

            </article>
        `;
    }).join("");
}

/* =========================================
   UPDATE ITEM STATUS
========================================= */

async function updateItemStatus(id, status) {
    const item = adminItemsData.find(
        data => String(data.id) === String(id)
    );

    if (!item) {
        alert("ไม่พบรายการนี้");
        return;
    }

    const noteElement = document.getElementById("note-" + id);
    const adminNote = noteElement ? noteElement.value.trim() : "";

    const labels = {
        approved: "อนุมัติรายการนี้",
        rejected: "ไม่อนุมัติรายการนี้",
        returned: "ทำเครื่องหมายว่าส่งคืนแล้ว"
    };

    if (!confirm("ยืนยัน" + labels[status] + "ใช่หรือไม่?")) {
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
        alert("ไม่สามารถบันทึกได้: " + error.message);
    }
}

/* =========================================
   DELETE ITEM
========================================= */

async function deleteItem(id) {
    if (!confirm("ต้องการลบรายการนี้ใช่หรือไม่?")) {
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
        alert("ลบรายการไม่สำเร็จ: " + error.message);
    }
}

/* =========================================
   HANDLE BUTTON ACTIONS
========================================= */

function handleAdminItemClick(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (!id) return;

    if (action === "approve") {
        updateItemStatus(id, "approved");
    } else if (action === "reject") {
        updateItemStatus(id, "rejected");
    } else if (action === "returned") {
        updateItemStatus(id, "returned");
    } else if (action === "delete") {
        deleteItem(id);
    }
}

/* =========================================
   INITIALIZE
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("adminLoginForm");

    const logoutButton = document.getElementById("logoutButton");

    const refreshButton = document.getElementById("refreshButton");

    const statusFilter = document.getElementById("statusFilter");

    const adminItems = document.getElementById("adminItems");

    if (loginForm) {
        loginForm.addEventListener("submit", loginAdmin);
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", logoutAdmin);
    }

    if (refreshButton) {
        refreshButton.addEventListener("click", loadAdminItems);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", displayAdminItems);
    }

    if (adminItems) {
        adminItems.addEventListener("click", handleAdminItemClick);
    }

    // ตรวจสอบว่ามีเซสชัน Admin หรือไม่
    if (getToken()) {
        showDashboard();
    } else {
        showLogin();
    }

});
