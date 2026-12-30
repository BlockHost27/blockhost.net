
"use strict";

const BlockHostAdmin = (() => {
    const $ = id => document.getElementById(id);

    let isAdmin = false;
    let editingPlanId = null;
    let editingPromoId = null;
    let activePage = "overview";
    let toastTimer = null;

    const pages = [
        { id: "overview", label: "Overview", icon: "▦" },
        { id: "plans", label: "Server Plans", icon: "◈" },
        { id: "promos", label: "Promo Codes", icon: "％" },
        { id: "settings", label: "Website Settings", icon: "⚙" },
        { id: "security", label: "Security", icon: "♙" }
    ];

    function message(id, text, type = "info") {
        const element = $(id);
        if (!element) return;

        element.textContent = text || "";
        element.className = `admin-message ${type}`;
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function formatPrice(cents) {
        return new Intl.NumberFormat("en-IE", {
            style: "currency",
            currency: "EUR"
        }).format(Number(cents || 0) / 100);
    }

    function showToast(text, type = "success") {
        let toast = $("adminToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "adminToast";
            toast.className = "admin-toast";
            document.body.appendChild(toast);
        }

        toast.textContent = text;
        toast.dataset.type = type;
        toast.classList.add("visible");

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove("visible");
        }, 3200);
    }

    function installAdminStyles() {
        if ($("blockhostAdminStyles")) return;

        const style = document.createElement("style");
        style.id = "blockhostAdminStyles";

        style.textContent = `
            #adminView {
                min-height: calc(100vh - 82px);
                padding-bottom: 50px;
            }

            #adminView .admin-layout {
                display: grid;
                grid-template-columns: 235px minmax(0, 1fr);
                gap: 22px;
                align-items: start;
                margin-top: 20px;
            }

            #adminView .admin-sidebar {
                position: sticky;
                top: 18px;
                min-height: 610px;
                padding: 18px;
                background: #111a28;
                border: 1px solid #26364d;
                border-radius: 15px;
            }

            #adminView .admin-sidebar-brand {
                display: flex;
                align-items: center;
                gap: 11px;
                padding: 5px 3px 20px;
                border-bottom: 1px solid #ffffff12;
            }

            #adminView .admin-sidebar-logo {
                width: 38px;
                height: 38px;
                display: grid;
                place-items: center;
                border-radius: 11px;
                color: white;
                font-size: 17px;
                font-weight: 900;
                background: linear-gradient(145deg,#65a5ff,#2862d7);
            }

            #adminView .admin-sidebar-brand div:last-child {
                display: grid;
                gap: 1px;
            }

            #adminView .admin-sidebar-brand strong {
                color: #edf4ff;
                font-size: 13px;
            }

            #adminView .admin-sidebar-brand small {
                color: #7e91ac;
                font-size: 10px;
            }

            #adminView .admin-nav-label {
                margin: 22px 0 9px 8px;
                color: #71839e;
                font-size: 9px;
                font-weight: 800;
                letter-spacing: 1.5px;
                text-transform: uppercase;
            }

            #adminView .admin-nav {
                display: grid;
                gap: 5px;
            }

            #adminView .admin-nav button {
                width: 100%;
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 11px 12px;
                border: 1px solid transparent;
                border-radius: 8px;
                background: transparent;
                color: #94a5bc;
                text-align: left;
                font-size: 11px;
                font-weight: 650;
                transition: .18s ease;
            }

            #adminView .admin-nav button:hover {
                color: #e8f1ff;
                background: #1a2a40;
            }

            #adminView .admin-nav button.active {
                color: #b9d4ff;
                background: #1b3558;
                border-color: #315b91;
            }

            #adminView .admin-nav-icon {
                width: 19px;
                text-align: center;
                font-size: 15px;
            }

            #adminView .admin-sidebar-bottom {
                margin-top: 35px;
                padding: 13px 10px;
                border: 1px solid #2b493d;
                border-radius: 9px;
                background: #14251f;
            }

            #adminView .admin-sidebar-bottom strong {
                display: block;
                color: #79dfa8;
                font-size: 10px;
            }

            #adminView .admin-sidebar-bottom small {
                display: block;
                margin-top: 4px;
                color: #8da99b;
                font-size: 9px;
                line-height: 1.5;
            }

            #adminView .admin-main {
                min-width: 0;
            }

            #adminView .admin-topline {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                margin-bottom: 20px;
            }

            #adminView .admin-topline h1 {
                color: #edf4ff;
                font-size: 25px;
                letter-spacing: -.8px;
            }

            #adminView .admin-topline p {
                margin-top: 4px;
                color: #8293ac;
                font-size: 11px;
            }

            #adminView .admin-live {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 7px 10px;
                border: 1px solid #276a4b;
                border-radius: 30px;
                background: #142b20;
                color: #79dfa8;
                font-size: 9px;
                font-weight: 800;
                letter-spacing: .8px;
                white-space: nowrap;
            }

            #adminView .admin-live i {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: #29cf7a;
            }

            #adminView .admin-page {
                display: none;
                animation: adminFadeIn .2s ease;
            }

            #adminView .admin-page.active {
                display: block;
            }

            @keyframes adminFadeIn {
                from { opacity: 0; transform: translateY(5px); }
                to { opacity: 1; transform: translateY(0); }
            }

            #adminView .admin-page-heading {
                margin-bottom: 15px;
            }

            #adminView .admin-page-heading h2 {
                color: #e8f0fc;
                font-size: 17px;
            }

            #adminView .admin-page-heading p {
                margin-top: 4px;
                color: #8293ac;
                font-size: 11px;
            }

            #adminView #adminStats {
                display: grid;
                grid-template-columns: repeat(5,minmax(0,1fr));
                gap: 11px;
                margin: 0 0 18px;
            }

            #adminView #adminStats .stat {
                min-width: 0;
                min-height: 105px;
                padding: 15px;
                background: linear-gradient(145deg,#172337,#111a28);
                border: 1px solid #2a3b54;
                border-radius: 12px;
            }

            #adminView #adminStats .stat > div:first-child {
                display: grid;
                gap: 12px;
                margin: 0;
            }

            #adminView #adminStats .stat span {
                color: #91a2ba;
                font-size: 10px;
            }

            #adminView #adminStats .stat b {
                color: #edf4ff;
                font-size: 25px;
                letter-spacing: -.7px;
            }

            #adminView .console-card {
                margin: 0 0 15px;
                padding: 20px;
                background: linear-gradient(145deg,#151f2e,#111925);
                border: 1px solid #293950;
                border-radius: 13px;
            }

            #adminView .console-head {
                padding-bottom: 15px;
                margin-bottom: 15px;
                border-bottom: 1px solid #ffffff12;
            }

            #adminView .console-head h2 {
                color: #e9f1ff;
                font-size: 15px;
            }

            #adminView .console-head p {
                color: #8293ac;
                font-size: 11px;
            }

            #adminView .console-form {
                display: grid;
                grid-template-columns: repeat(2,minmax(0,1fr));
                gap: 11px;
                margin: 12px 0;
            }

            #adminView .console-form input,
            #adminView .console-form select {
                width: 100%;
                min-width: 0;
                padding: 12px;
                color: #e7edf7;
                background: #0a111c;
                border: 1px solid #2a3b54;
                border-radius: 8px;
                font: 11px system-ui;
                outline: none;
                transition: border-color .15s, box-shadow .15s;
            }

            #adminView .console-form input:focus,
            #adminView .console-form select:focus {
                border-color: #4789fa;
                box-shadow: 0 0 0 3px #4789fa20;
            }

            #adminView .console-form button {
                min-height: 38px;
                padding: 10px 14px;
                border: 1px solid #477fdb;
                border-radius: 8px;
                background: #397df0;
                color: white;
                font-size: 11px;
                font-weight: 750;
                transition: filter .15s;
            }

            #adminView .console-form button:hover {
                filter: brightness(1.12);
            }

            #adminView .console-form button.open-panel {
                border-color: #354c6a;
                background: #1b2b40;
                color: #c4d6ef;
            }

            #adminView .console-form button.stop {
                border-color: #803b45;
                background: #522831;
                color: #ffb3b8;
            }

            #adminView .admin-list-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                padding: 14px;
                background: #0d1521;
                border: 1px solid #293950;
                border-radius: 9px;
                transition: border-color .15s;
            }

            #adminView .admin-list-row:hover {
                border-color: #3a5273;
            }

            #adminView .admin-list-row > div:first-child {
                display: grid;
                gap: 5px;
                min-width: 0;
            }

            #adminView .admin-list-row strong {
                color: #e7effc;
                font-size: 12px;
            }

            #adminView .admin-list-row small {
                color: #8c9db5;
                font-size: 10px;
                line-height: 1.5;
            }

            #adminView .admin-row-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
            }

            #adminView .admin-row-actions button {
                min-width: 58px;
                justify-content: center;
                padding: 8px 11px;
                font-size: 10px;
            }

            #adminView .admin-message {
                min-height: 17px;
                margin-top: 9px;
                font-size: 11px;
            }

            #adminView .admin-message.info {
                color: #9dbdf0;
            }

            #adminView .admin-message.success {
                color: #79dfa8;
            }

            #adminView .admin-message.error {
                color: #ff929a;
            }

            #adminView .admin-empty {
                padding: 22px;
                border: 1px dashed #344760;
                border-radius: 9px;
                color: #8b9bb4;
                text-align: center;
                font-size: 11px;
            }

            #adminView .admin-section-note {
                margin-top: 14px;
                padding: 12px 14px;
                border: 1px solid #344d70;
                border-radius: 8px;
                background: #14233a;
                color: #a9c5ed;
                font-size: 10px;
                line-height: 1.6;
            }

            #adminView #adminPasswordForm {
                grid-template-columns: 1fr;
                max-width: 520px;
            }

            #adminView #adminPasswordForm button {
                justify-self: start;
            }

            #adminView .admin-back {
                margin: 20px 0 0;
            }

            .admin-toast {
                position: fixed;
                z-index: 3000;
                right: 24px;
                bottom: 24px;
                max-width: calc(100vw - 32px);
                padding: 13px 17px;
                color: #eaf3ff;
                background: #19283c;
                border: 1px solid #3b5575;
                border-radius: 9px;
                box-shadow: 0 15px 40px #0008;
                font-size: 11px;
                opacity: 0;
                pointer-events: none;
                transform: translateY(8px);
                transition: .2s ease;
            }

            .admin-toast.visible {
                opacity: 1;
                transform: translateY(0);
            }

            .admin-toast[data-type="error"] {
                border-color: #8c414a;
            }

            @media(max-width: 1050px) {
                #adminView #adminStats {
                    grid-template-columns: repeat(3,minmax(0,1fr));
                }
            }

            @media(max-width: 760px) {
                #adminView .admin-layout {
                    grid-template-columns: 1fr;
                    gap: 13px;
                }

                #adminView .admin-sidebar {
                    position: static;
                    min-height: 0;
                    padding: 12px;
                }

                #adminView .admin-sidebar-brand {
                    padding-bottom: 11px;
                }

                #adminView .admin-nav-label,
                #adminView .admin-sidebar-bottom {
                    display: none;
                }

                #adminView .admin-nav {
                    display: flex;
                    gap: 6px;
                    overflow-x: auto;
                    padding-top: 10px;
                    scrollbar-width: thin;
                }

                #adminView .admin-nav button {
                    flex: 0 0 auto;
                    width: auto;
                    white-space: nowrap;
                    padding: 9px 11px;
                }

                #adminView .admin-topline h1 {
                    font-size: 21px;
                }
            }

            @media(max-width: 520px) {
                #adminView #adminStats {
                    grid-template-columns: repeat(2,minmax(0,1fr));
                }

                #adminView .console-card {
                    padding: 14px;
                }

                #adminView .console-form {
                    grid-template-columns: 1fr;
                }

                #adminView .admin-list-row {
                    align-items: stretch;
                    flex-direction: column;
                }

                #adminView .admin-row-actions button {
                    flex: 1;
                }

                #adminView .admin-topline {
                    align-items: flex-start;
                }
            }
        `;

        document.head.appendChild(style);
    }

    function buildAdminLayout() {
        const view = $("adminView");
        const overview = view?.querySelector(".overview");

        if (!view || !overview || $("adminWorkspace")) return;

        const heading = overview.querySelector(".section-head");
        const stats = $("adminStats");
        const cards = [...overview.querySelectorAll(":scope > .console-card")];
        const adminMessage = $("adminMessage");

        const layout = document.createElement("div");
        layout.className = "admin-layout";
        layout.id = "adminWorkspace";

        const sidebar = document.createElement("aside");
        sidebar.className = "admin-sidebar";

        sidebar.innerHTML = `
            <div class="admin-sidebar-brand">
                <div class="admin-sidebar-logo">B</div>
                <div>
                    <strong>BlockHost Admin</strong>
                    <small>Management center</small>
                </div>
            </div>
            <div class="admin-nav-label">Workspace</div>
            <nav class="admin-nav" aria-label="Admin navigation">
                ${pages.map(page => `
                    <button type="button"
                        data-admin-page="${page.id}"
                        class="${page.id === "overview" ? "active" : ""}">
                        <span class="admin-nav-icon">${page.icon}</span>
                        <span>${page.label}</span>
                    </button>
                `).join("")}
            </nav>
            <div class="admin-sidebar-bottom">
                <strong>● Admin access active</strong>
                <small>Changes made here affect your BlockHost configuration.</small>
            </div>
        `;

        const main = document.createElement("section");
        main.className = "admin-main";

        const top = document.createElement("div");
        top.className = "admin-topline";
        top.innerHTML = `
            <div>
                <h1 id="adminPageTitle">Overview</h1>
                <p id="adminPageDescription">Monitor and manage your BlockHost platform.</p>
            </div>
            <span class="admin-live"><i></i> ADMIN SESSION</span>
        `;

        main.appendChild(top);

        const pageOverview = document.createElement("section");
        pageOverview.className = "admin-page active";
        pageOverview.dataset.page = "overview";

        if (heading) pageOverview.appendChild(heading);
        if (stats) pageOverview.appendChild(stats);

        const overviewNote = document.createElement("div");
        overviewNote.className = "admin-section-note";
        overviewNote.textContent =
            "Welcome to your BlockHost control center. Use the navigation to manage plans, promotions, website settings and account security.";
        pageOverview.appendChild(overviewNote);

        main.appendChild(pageOverview);

        const pageMap = [
            { id: "plans", index: 0 },
            { id: "promos", index: 1 },
            { id: "settings", index: 2 },
            { id: "security", index: 3 }
        ];

        pageMap.forEach(item => {
            const page = document.createElement("section");
            page.className = "admin-page";
            page.dataset.page = item.id;

            const card = cards[item.index];

            if (card) {
                page.appendChild(card);
            } else {
                page.innerHTML = `<div class="admin-empty">This section is not available.</div>`;
            }

            main.appendChild(page);
        });

        if (adminMessage) {
            adminMessage.classList.add("admin-message");
            main.appendChild(adminMessage);
        }

        layout.append(sidebar, main);

        overview.replaceChildren(layout);

        sidebar.querySelectorAll("[data-admin-page]").forEach(button => {
            button.addEventListener("click", () => {
                showPage(button.dataset.adminPage);
            });
        });
    }

    function showPage(pageId) {
        if (!pages.some(page => page.id === pageId)) return;

        activePage = pageId;

        document.querySelectorAll("#adminView .admin-page").forEach(page => {
            page.classList.toggle("active", page.dataset.page === pageId);
        });

        document.querySelectorAll("#adminView [data-admin-page]").forEach(button => {
            const active = button.dataset.adminPage === pageId;
            button.classList.toggle("active", active);
            button.setAttribute("aria-current", active ? "page" : "false");
        });

        const page = pages.find(item => item.id === pageId);
        const title = $("adminPageTitle");
        const description = $("adminPageDescription");

        if (title) title.textContent = page.label;

        const descriptions = {
            overview: "Monitor and manage your BlockHost platform.",
            plans: "Create, edit and manage your hosting packages.",
            promos: "Manage discount codes and promotional campaigns.",
            settings: "Update the public information shown on your website.",
            security: "Protect your administrator account."
        };

        if (description) description.textContent = descriptions[pageId];

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function showAdminView() {
        $("homeView").hidden = true;
        $("authView").hidden = true;
        $("panelView").hidden = true;
        $("adminView").hidden = false;

        showPage(activePage);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function showHomeView() {
        $("adminView").hidden = true;
        $("homeView").hidden = false;
        $("authView").hidden = true;
        $("panelView").hidden = true;
    }

    async function checkAccess() {
        const button = $("adminOpenBtn");

        try {
            const result = await BlockHostAPI.adminMe();
            isAdmin = result.admin === true;

            if (button) button.hidden = !isAdmin;

            if (isAdmin && $("adminWelcome")) {
                $("adminWelcome").textContent =
                    `Logged in as ${result.username}`;
            }
        } catch {
            isAdmin = false;
            if (button) button.hidden = true;
        }

        return isAdmin;
    }

    async function open() {
        if (!await checkAccess()) {
            showToast("Administrator access required.", "error");
            return;
        }

        showAdminView();
        await refresh();
    }

    function close() {
        showHomeView();
    }

    async function refresh() {
        message("adminMessage", "Loading admin data...");

        try {
            await Promise.all([
                loadStats(),
                loadPlans(),
                loadPromos(),
                loadSettings()
            ]);

            message("adminMessage", "");
        } catch (error) {
            message("adminMessage", error.message, "error");
        }
    }

    async function loadStats() {
        const stats = await BlockHostAPI.adminStats();

        $("adminUsers").textContent = stats.users ?? 0;
        $("adminServers").textContent = stats.servers ?? 0;
        $("adminPlansCount").textContent = stats.plans ?? 0;
        $("adminPromosCount").textContent = stats.promoCodes ?? 0;
        $("adminNodeStatus").textContent =
            stats.nodeAvailable ? "Online" : "Offline";
    }

    async function loadPlans() {
        const result = await BlockHostAPI.adminPlans();
        const plans = Array.isArray(result.plans) ? result.plans : [];
        const list = $("adminPlanList");

        list.replaceChildren();

        if (plans.length === 0) {
            const empty = document.createElement("div");
            empty.className = "admin-empty";
            empty.textContent = "No server plans yet. Create your first plan above.";
            list.appendChild(empty);
            return;
        }

        plans.forEach(plan => {
            const row = document.createElement("div");
            row.className = "admin-list-row";

            const info = document.createElement("div");
            info.innerHTML = `
                <strong>${escapeHTML(plan.name)}</strong>
                <small>
                    ${escapeHTML(plan.game)} ·
                    ${formatPrice(plan.price_cents)} ·
                    ${escapeHTML(plan.memory_mb)} MB RAM ·
                    ${escapeHTML(plan.storage_gb)} GB storage
                </small>
                <small>${Number(plan.active) === 1 ? "● Active" : "○ Inactive"}</small>
            `;

            const actions = document.createElement("div");
            actions.className = "admin-row-actions";

            const edit = document.createElement("button");
            edit.type = "button";
            edit.className = "open-panel";
            edit.textContent = "Edit";
            edit.addEventListener("click", () => editPlan(plan));

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "stop";
            remove.textContent = "Delete";
            remove.addEventListener("click", () => deletePlan(plan.id));

            actions.append(edit, remove);
            row.append(info, actions);
            list.appendChild(row);
        });
    }

    function editPlan(plan) {
        editingPlanId = Number(plan.id);

        $("adminPlanId").value = plan.id;
        $("adminPlanGame").value = plan.game;
        $("adminPlanName").value = plan.name;
        $("adminPlanDescription").value = plan.description || "";
        $("adminPlanPrice").value =
            (Number(plan.price_cents) / 100).toFixed(2);
        $("adminPlanMemory").value = plan.memory_mb;
        $("adminPlanStorage").value = plan.storage_gb;

        $("adminPlanSubmit").textContent = "Save changes";
        $("adminPlanCancel").hidden = false;

        showPage("plans");
        $("adminPlanForm").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    function resetPlanForm() {
        editingPlanId = null;
        $("adminPlanForm").reset();
        $("adminPlanId").value = "";
        $("adminPlanSubmit").textContent = "Create plan";
        $("adminPlanCancel").hidden = true;
        message("adminPlanMessage", "");
    }

    async function submitPlan(event) {
        event.preventDefault();

        const price = Number($("adminPlanPrice").value);

        const plan = {
            game: $("adminPlanGame").value,
            name: $("adminPlanName").value.trim(),
            description: $("adminPlanDescription").value.trim(),
            priceCents: Math.round(price * 100),
            memoryMb: Number($("adminPlanMemory").value),
            storageGb: Number($("adminPlanStorage").value)
        };

        if (
            !["minecraft", "rust"].includes(plan.game) ||
            !plan.name ||
            !Number.isFinite(price) ||
            price < 0 ||
            !Number.isSafeInteger(plan.priceCents) ||
            !Number.isInteger(plan.memoryMb) ||
            plan.memoryMb < 512 ||
            !Number.isInteger(plan.storageGb) ||
            plan.storageGb < 1
        ) {
            message("adminPlanMessage", "Please enter valid plan values.", "error");
            return;
        }

        const submit = $("adminPlanSubmit");
        submit.disabled = true;

        try {
            if (editingPlanId !== null) {
                const existing = await BlockHostAPI.adminPlans();
                const current = existing.plans.find(
                    item => Number(item.id) === editingPlanId
                );

                if (!current) throw new Error("Plan not found.");

                plan.active = Number(current.active) === 1;

                await BlockHostAPI.adminUpdatePlan(editingPlanId, plan);
                showToast("Server plan updated.");
            } else {
                await BlockHostAPI.adminCreatePlan(plan);
                showToast("Server plan created.");
            }

            resetPlanForm();
            await Promise.all([loadPlans(), loadStats()]);
        } catch (error) {
            message("adminPlanMessage", error.message, "error");
        } finally {
            submit.disabled = false;
        }
    }

    async function deletePlan(id) {
        if (!confirm("Delete this server plan? This cannot be undone.")) return;

        try {
            await BlockHostAPI.adminDeletePlan(id);
            await Promise.all([loadPlans(), loadStats()]);
            showToast("Server plan deleted.");
        } catch (error) {
            message("adminPlanMessage", error.message, "error");
        }
    }

    async function loadPromos() {
        const result = await BlockHostAPI.adminPromos();
        const promos = Array.isArray(result.promos) ? result.promos : [];
        const list = $("adminPromoList");

        list.replaceChildren();

        if (promos.length === 0) {
            const empty = document.createElement("div");
            empty.className = "admin-empty";
            empty.textContent = "No promo codes yet. Create your first promotion above.";
            list.appendChild(empty);
            return;
        }

        promos.forEach(promo => {
            const row = document.createElement("div");
            row.className = "admin-list-row";

            const info = document.createElement("div");
            info.innerHTML = `
                <strong>${escapeHTML(promo.code)}</strong>
                <small>
                    ${escapeHTML(promo.discount_percent)}% discount ·
                    ${escapeHTML(promo.uses)} uses
                </small>
                <small>${Number(promo.active) === 1 ? "● Active" : "○ Inactive"}</small>
            `;

            const actions = document.createElement("div");
            actions.className = "admin-row-actions";

            const edit = document.createElement("button");
            edit.type = "button";
            edit.className = "open-panel";
            edit.textContent = "Edit";
            edit.addEventListener("click", () => editPromo(promo));

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "stop";
            remove.textContent = "Delete";
            remove.addEventListener("click", () => deletePromo(promo.id));

            actions.append(edit, remove);
            row.append(info, actions);
            list.appendChild(row);
        });
    }

    function editPromo(promo) {
        editingPromoId = Number(promo.id);

        $("adminPromoId").value = promo.id;
        $("adminPromoCode").value = promo.code;
        $("adminPromoCode").disabled = true;
        $("adminPromoDiscount").value = promo.discount_percent;
        $("adminPromoMaxUses").value = promo.max_uses ?? "";

        $("adminPromoExpiry").value = promo.expires_at
            ? String(promo.expires_at).slice(0, 10)
            : "";

        $("adminPromoSubmit").textContent = "Save changes";
        $("adminPromoCancel").hidden = false;

        showPage("promos");
        $("adminPromoForm").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    function resetPromoForm() {
        editingPromoId = null;
        $("adminPromoForm").reset();
        $("adminPromoId").value = "";
        $("adminPromoCode").disabled = false;
        $("adminPromoSubmit").textContent = "Create promo";
        $("adminPromoCancel").hidden = true;
        message("adminPromoMessage", "");
    }

    async function submitPromo(event) {
        event.preventDefault();

        const maxUsesValue = $("adminPromoMaxUses").value;
        const expiryValue = $("adminPromoExpiry").value;

        const promo = {
            code: $("adminPromoCode").value.trim().toUpperCase(),
            discountPercent: Number($("adminPromoDiscount").value),
            maxUses: maxUsesValue === "" ? null : Number(maxUsesValue),
            expiresAt: expiryValue
                ? new Date(`${expiryValue}T23:59:59.000Z`).toISOString()
                : null
        };

        if (
            !/^[A-Z0-9_-]{3,30}$/.test(promo.code) ||
            !Number.isInteger(promo.discountPercent) ||
            promo.discountPercent < 1 ||
            promo.discountPercent > 100 ||
            (
                promo.maxUses !== null &&
                (!Number.isInteger(promo.maxUses) || promo.maxUses < 1)
            )
        ) {
            message("adminPromoMessage", "Please enter valid promo values.", "error");
            return;
        }

        const submit = $("adminPromoSubmit");
        submit.disabled = true;

        try {
            if (editingPromoId !== null) {
                const result = await BlockHostAPI.adminPromos();
                const current = result.promos.find(
                    item => Number(item.id) === editingPromoId
                );

                if (!current) throw new Error("Promo code not found.");

                promo.active = Number(current.active) === 1;

                await BlockHostAPI.adminUpdatePromo(editingPromoId, promo);
                showToast("Promo code updated.");
            } else {
                await BlockHostAPI.adminCreatePromo(promo);
                showToast("Promo code created.");
            }

            resetPromoForm();
            await Promise.all([loadPromos(), loadStats()]);
        } catch (error) {
            message("adminPromoMessage", error.message, "error");
        } finally {
            submit.disabled = false;
        }
    }

    async function deletePromo(id) {
        if (!confirm("Delete this promo code? This cannot be undone.")) return;

        try {
            await BlockHostAPI.adminDeletePromo(id);
            await Promise.all([loadPromos(), loadStats()]);
            showToast("Promo code deleted.");
        } catch (error) {
            message("adminPromoMessage", error.message, "error");
        }
    }

    async function loadSettings() {
        const result = await BlockHostAPI.adminSettings();
        const settings = result.settings || {};

        $("adminSiteName").value = settings.siteName || "";
        $("adminDescription").value = settings.description || "";
        $("adminAnnouncement").value = settings.announcement || "";
    }

    async function saveSettings(event) {
        event.preventDefault();

        const settings = {
            siteName: $("adminSiteName").value.trim(),
            description: $("adminDescription").value.trim(),
            announcement: $("adminAnnouncement").value.trim()
        };

        const submit = $("adminSettingsForm").querySelector(
            'button[type="submit"]'
        );

        submit.disabled = true;

        try {
            await BlockHostAPI.adminSaveSettings(settings);
            message("adminSettingsMessage", "Settings saved successfully.", "success");
            showToast("Website settings saved.");
        } catch (error) {
            message("adminSettingsMessage", error.message, "error");
        } finally {
            submit.disabled = false;
        }
    }

    async function changePassword(event) {
        event.preventDefault();

        const currentPassword = $("adminCurrentPassword").value;
        const newPassword = $("adminNewPassword").value;
        const founderKey = $("adminFounderKey").value;

        if (newPassword.length < 16 || newPassword.length > 128) {
            message(
                "adminPasswordMessage",
                "The new password must contain 16–128 characters.",
                "error"
            );
            return;
        }

        try {
            await BlockHostAPI.adminChangePassword({
                currentPassword,
                newPassword,
                founderKey
            });

            $("adminPasswordForm").reset();

            message(
                "adminPasswordMessage",
                "Password changed. Please log in again with your new password.",
                "success"
            );

            showToast("Password changed. Logging out.");
            await BlockHostAPI.logout();
        } catch (error) {
            message("adminPasswordMessage", error.message, "error");
        }
    }

    function initialize() {
        installAdminStyles();
        buildAdminLayout();

        $("adminOpenBtn").addEventListener("click", open);
        $("adminBackBtn").addEventListener("click", close);

        $("adminPlanForm").addEventListener("submit", submitPlan);
        $("adminPlanCancel").addEventListener("click", resetPlanForm);

        $("adminPromoForm").addEventListener("submit", submitPromo);
        $("adminPromoCancel").addEventListener("click", resetPromoForm);

        $("adminSettingsForm").addEventListener("submit", saveSettings);
        $("adminPasswordForm").addEventListener("submit", changePassword);

        window.addEventListener("blockhost:login", checkAccess);

        window.addEventListener("blockhost:logout", () => {
            isAdmin = false;
            $("adminOpenBtn").hidden = true;
            $("adminView").hidden = true;
            showHomeView();
        });
    }

    initialize();

    return {
        open,
        close,
        checkAccess,
        refresh,
        showPage
    };
})();
