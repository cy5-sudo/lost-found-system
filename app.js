
/* ====================================
   LOST & FOUND SYSTEM
   APP.JS
==================================== */

const API_URL = "https://script.google.com/macros/s/AKfycbwnFBR_-3YDH2D9M5z9DItIrRNC_2v50Gm47b2tgUGcBfgcLCKFl9UyrrRAtGZ19FU8/exec";

/* ====================================
   ป้องกัน HTML Injection
==================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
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

/* ====================================
   โหลดรายการที่อนุมัติแล้ว
==================================== */

async function loadItems() {
    const container = document.getElementById("itemsList");

    if (!container) return;

    container.innerHTML = "<p>กำลังโหลดรายการสิ่งของ...</p>";

    try {
        const response = await fetch(
            API_URL + "?action=publicList"
        );

        if (!response.ok) {
            throw new Error("ไม่สามารถเชื่อมต่อระบบได้");
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || "โหลดข้อมูลไม่สำเร็จ");
        }

        displayItems(result.items || []);

    } catch (error) {
        container.innerHTML =
            "<p class='error-message'>ไม่สามารถโหลดรายการได้ กรุณาลองใหม่อีกครั้ง</p>";

        console.error("Load items error:", error);
    }
}

/* ====================================
   แสดงรายการสิ่งของ
==================================== */

function displayItems(items) {
    const container = document.getElementById("itemsList");

    if (!container) return;

    if (!Array.isArray(items) || items.length === 0) {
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

                <p>
                    ${escapeHTML(
                        item.description || "ไม่มีรายละเอียดเพิ่มเติม"
                    )}
                </p>

                <p>
                    สถานที่:
                    ${escapeHTML(item.location || "-")}
                </p>

                <p>
                    วันที่:
                    ${escapeHTML(item.itemDate || "-")}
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

/* ====================================
   เปลี่ยนประเภทการแจ้ง
==================================== */

function selectType(type) {
    const itemType = document.getElementById("itemType");

    if (!itemType) return;

    itemType.value = type;
    updateTypeDisplay(type);

    const form = document.getElementById("reportForm");

    if (form) {
        form.scrollIntoView({ behavior: "smooth" });
    }
}

function updateTypeDisplay(type) {
    const title = document.getElementById("formTitle");
    const locationLabel = document.getElementById("locationLabel");
    const dateLabel = document.getElementById("dateLabel");

    if (title) {
        title.textContent = type === "found"
            ? "📦 ฉันเก็บของได้"
            : "🔍 ฉันทำของหาย";
    }

    if (locationLabel) {
        locationLabel.textContent = type === "found"
            ? "สถานที่ที่เก็บสิ่งของได้ *"
            : "สถานที่ที่ทำสิ่งของหาย *";
    }

    if (dateLabel) {
        dateLabel.textContent = type === "found"
            ? "วันที่เก็บสิ่งของได้ *"
            : "วันที่ทำสิ่งของหาย *";
    }

    const foundButton = document.getElementById("foundButton");
    const lostButton = document.getElementById("lostButton");

    if (foundButton) {
        foundButton.classList.toggle("active", type === "found");
    }

    if (lostButton) {
        lostButton.classList.toggle("active", type === "lost");
    }
}

/* ====================================
   เปลี่ยนประเภทโดยไม่เลื่อนหน้า
==================================== */

function selectTypeWithoutScroll(type) {
    const itemType = document.getElementById("itemType");

    if (itemType) {
        itemType.value = type;
    }

    updateTypeDisplay(type);
}

/* ====================================
   อ่านรูปภาพเป็น Base64
==================================== */

function readImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            const result = String(reader.result || "");
            resolve(result.split(",")[1]);
        };

        reader.onerror = () => {
            reject(new Error("อ่านรูปภาพไม่สำเร็จ"));
        };

        reader.readAsDataURL(file);
    });
}

/* ====================================
   ส่งข้อมูลแจ้งสิ่งของ
==================================== */

async function submitReport(event) {
    event.preventDefault();

    const form = event.target;
    const button = document.getElementById("submitButton");
    const message = document.getElementById("formMessage");

    if (!button || !message) return;

    button.disabled = true;
    button.textContent = "กำลังส่งข้อมูล...";
    message.textContent = "";

    try {
        const fileInput = document.getElementById("itemImage");
        const file = fileInput && fileInput.files
            ? fileInput.files[0]
            : null;

        const data = {
            action: "submit",
            type: document.getElementById("itemType").value,
            itemName: document.getElementById("itemName").value.trim(),
            description: document.getElementById("description").value.trim(),
            location: document.getElementById("location").value.trim(),
            itemDate: document.getElementById("itemDate").value,
            reporterName: document.getElementById("reporterName").value.trim(),
            contact: document.getElementById("contact").value.trim()
        };

        if (file) {
            if (![
                "image/jpeg",
                "image/png",
                "image/webp"
            ].includes(file.type)) {
                throw new Error("รองรับเฉพาะรูปภาพ JPG, PNG และ WEBP");
            }

            if (file.size > 5 * 1024 * 1024) {
                throw new Error("รูปภาพต้องมีขนาดไม่เกิน 5 MB");
            }

            data.imageMime = file.type;
            data.imageBase64 = await readImage(file);
        }

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error("ไม่สามารถเชื่อมต่อระบบบันทึกข้อมูลได้");
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || "ไม่สามารถส่งข้อมูลได้");
        }

        message.textContent =
            "ส่งประกาศเรียบร้อยแล้ว! กรุณารอผู้ดูแลระบบตรวจสอบและอนุมัติ";

        message.className = "success-message";

        form.reset();

        selectTypeWithoutScroll("found");

    } catch (error) {
        message.textContent =
            error.message || "เกิดข้อผิดพลาด กรุณาลองใหม่";

        message.className = "error-message";

        console.error("Submit report error:", error);

    } finally {
        button.disabled = false;
        button.textContent = "ลงประกาศ";
    }
}

/* ====================================
   เริ่มต้นระบบ
==================================== */

document.addEventListener("DOMContentLoaded", () => {

    loadItems();

    const form = document.getElementById("reportForm");

    if (form) {
        form.addEventListener("submit", submitReport);
    }

    selectTypeWithoutScroll("found");

});
