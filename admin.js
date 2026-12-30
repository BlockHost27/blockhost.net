
"use strict";

const BlockHostAdmin = (() => {
    const $ = id => document.getElementById(id);

    let isAdmin = false;
    let editingPlanId = null;
    let editingPromoId = null;
    let currentPage = "overview";
    let initialized = false;

    const pages = [
        {
            id: "overview",
            label: "Overview",
            icon: "⌂",
            description: "Your hosting platform at a glance."
        },
        {
            id: "plans",
            label: "Server plans",
            icon: "▦",
            description: "Create and manage your hosting packages."
        },
        {
            id: "promos",
            label: "Promo codes",
            icon: "%",
            description: "Manage discounts and promotional campaigns."
        },
        {
            id: "settings",
            label: "Website settings",
            icon: "⚙",
            description: "Control your public website information."
        },
        {
            id: "security",
            label: "Security",
            icon: "◇",
            description: "Protect your administrator account."
        }
    ];

    function message(id, text) {
        const element = $(id);
        if (element) element.textContent = text || "";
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

    function injectStyles() {
        if ($("blockhostAdminStyles")) return;

        const style = document.createElement("style");
        style.id = "blockhostAdminStyles";

        style.textContent = `
            #adminView {
                width: 100%;
                min-height: 100vh;
                padding: 0 !important;
                margin: 0 !important;
                background: #090e18;
                color: #e7edf7;
            }

            #adminView,
            #adminView * {
                box-sizing: border-box;
            }

            #adminView .admin-shell {
                min-height: 100vh;
                width: 100%;
                display: flex;
                flex-direction: column;
                background:
                    radial-gradient(ellipse at 75% 0%, rgba(52, 105, 190, .10), transparent 35%),
                    #090e18;
            }

            #adminView .admin-topbar {
                min-height: 76px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 20px;
                padding: 0 34px;
                border-bottom: 1px solid #202b3e;
                background: rgba(13, 20, 32, .94);
            }

            #adminView .admin-brand {
                display: flex;
                align-items: center;
                gap: 13px;
                min-width: 0;
            }

            #adminView .admin-brand-mark {
                width: 39px;
                height: 39px;
                border-radius: 12px;
                display: grid;
                place-items: center;
                color: white;
                font-size: 19px;
                font-weight: 900;
                background: linear-gradient(145deg, #579cff, #3265d7);
                box-shadow: 0 5px 20px rgba(58, 119, 239, .25);
            }

            #adminView .admin-brand-copy strong {
                display: block;
                font-size: 15px;
                letter-spacing: -.3px;
                color: #f3f6fc;
            }

            #adminView .admin-brand-copy span {
                display: block;
                margin-top: 3px;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 1.6px;
                color: #7185a5;
            }

            #adminView .admin-topbar-right {
                display: flex;
                align-items: center;
                gap: 17px;
            }

            #adminView .admin-live {
                display: flex;
                align-items: center;
                gap: 8px;
                color: #91a1b9;
                font-size: 12px;
            }

            #adminView .admin-live-dot {
                width: 7px;
                height: 7px;
                border-radius: 50%;
                background: #29cf7a;
                box-shadow: 0 0 12px rgba(41, 207, 122, .65);
            }

            #adminView #adminBackBtn {
                border: 1px solid #2a3850;
                background: #141e2e;
                color: #dce6f6;
                border-radius: 9px;
                padding: 10px 14px;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                transition: .2s ease;
            }

            #adminView #adminBackBtn:hover {
                background: #1d2b40;
                border-color: #4789fa;
            }

            #adminView .admin-layout {
                width: 100%;
                flex: 1;
                display: grid;
                grid-template-columns: 248px minmax(0, 1fr);
            }

            #adminView .admin-sidebar {
                padding: 27px 17px;
                border-right: 1px solid #202b3e;
                background: rgba(12, 19, 30, .72);
            }

            #adminView .admin-sidebar-label {
                padding: 0 12px;
                margin: 0 0 13px;
                color: #647995;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 1.7px;
                text-transform: uppercase;
            }

            #adminView .admin-nav {
                display: grid;
                gap: 6px;
            }

            #adminView .admin-nav-button {
                width: 100%;
                min-height: 45px;
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 0 12px;
                border: 1px solid transparent;
                border-radius: 9px;
                background: transparent;
                color: #91a1b9;
                text-align: left;
                font: inherit;
                font-size: 13px;
                font-weight: 650;
                cursor: pointer;
                transition: .18s ease;
            }

            #adminView .admin-nav-button:hover {
                background: #151f30;
                color: #e8effb;
            }

            #adminView .admin-nav-button.active {
                color: #dceaff;
                border-color: rgba(71, 137, 250, .25);
                background: rgba(71, 137, 250, .13);
                box-shadow: inset 3px 0 #4789fa;
            }

            #adminView .admin-nav-icon {
                width: 22px;
                height: 22px;
                display: grid;
                place-items: center;
                border-radius: 6px;
                background: rgba(143, 164, 195, .08);
                font-size: 15px;
            }

            #adminView .admin-nav-button.active .admin-nav-icon {
                background: rgba(71, 137, 250, .18);
                color: #78adff;
            }

            #adminView .admin-sidebar-bottom {
                margin-top: 35px;
                padding: 15px 13px;
                border: 1px solid #26344a;
                border-radius: 11px;
                background: rgba(20, 31, 48, .65);
            }

            #adminView .admin-sidebar-bottom strong {
                display: block;
                margin-bottom: 6px;
                color: #dce6f6;
                font-size: 12px;
            }

            #adminView .admin-sidebar-bottom p {
                margin: 0;
                color: #8192ad;
                font-size: 11px;
                line-height: 1.6;
            }

            #adminView .admin-main {
                width: 100%;
                min-width: 0;
                padding: 35px clamp(20px, 4vw, 58px) 55px;
            }

            #adminView .admin-page-heading {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 20px;
                margin-bottom: 28px;
            }

            #adminView .admin-page-eyebrow {
                margin-bottom: 9px;
                color: #6f9ff0;
                font-size: 10px;
                font-weight: 850;
                letter-spacing: 1.8px;
            }

            #adminView .admin-page-heading h1 {
                margin: 0;
                color: #f1f5fc;
                font-size: clamp(25px, 3vw, 34px);
                line-height: 1.15;
                letter-spacing: -1.2px;
            }

            #adminView .admin-page-heading p {
                margin: 9px 0 0;
                color: #899bb5;
                font-size: 13px;
                line-height: 1.6;
            }

            #adminView .admin-page-content {
                display: none;
                animation: adminFadeIn .2s ease;
            }

            #adminView .admin-page-content.active {
                display: block;
            }

            @keyframes adminFadeIn {
                from { opacity: 0; transform: translateY(5px); }
                to { opacity: 1; transform: translateY(0); }
            }

            #adminView .admin-overview-intro {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 18px;
                margin-bottom: 20px;
            }

            #adminView .admin-overview-intro h2 {
                margin: 0;
                color: #edf3fd;
                font-size: 16px;
            }

            #adminView .admin-overview-intro p {
                margin: 5px 0 0;
                color: #8395b0;
                font-size: 12px;
            }

            #adminView .admin-access-tag {
                padding: 7px 10px;
                border: 1px solid rgba(41, 207, 122, .22);
                border-radius: 7px;
                background: rgba(41, 207, 122, .08);
                color: #63dda0;
                font-size: 10px;
                font-weight: 850;
                letter-spacing: 1px;
                white-space: nowrap;
            }

            #adminView #adminStats {
                display: grid !important;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                gap: 13px;
                margin: 0 0 24px;
            }

            #adminView #adminStats .stat {
                min-width: 0;
                padding: 19px 17px;
                border: 1px solid #25334a;
                border-radius: 12px;
                background: linear-gradient(145deg, #151f30, #111a28);
                box-shadow: 0 8px 25px rgba(0, 0, 0, .10);
            }

            #adminView #adminStats .stat span {
                display: block;
                margin-bottom: 13px;
                color: #8c9db6;
                font-size: 11px;
                font-weight: 650;
            }

            #adminView #adminStats .stat b {
                display: block;
                color: #f1f5fc;
                font-size: 27px;
                line-height: 1;
                letter-spacing: -.8px;
            }

            #adminView .admin-panel-card {
                margin-bottom: 18px;
                padding: 24px;
                border: 1px solid #26354c;
                border-radius: 13px;
                background: linear-gradient(145deg, #141e2e, #111a28);
                box-shadow: 0 10px 30px rgba(0, 0, 0, .10);
            }

            #adminView .admin-panel-card h2,
            #adminView .admin-panel-card h3 {
                color: #edf3fd;
            }

            #adminView .admin-panel-card > h2,
            #adminView .admin-panel-card > h3 {
                margin-top: 0;
            }

            #adminView .admin-panel-card form {
                margin-top: 18px;
            }

            #adminView .admin-panel-card label {
                color: #a9b8ce;
                font-size: 12px;
                font-weight: 650;
            }

            #adminView .admin-panel-card input,
            #adminView .admin-panel-card select,
            #adminView .admin-panel-card textarea {
                width: 100%;
                min-height: 43px;
                margin-top: 7px;
                padding: 11px 12px;
                border: 1px solid #2b3b54;
                border-radius: 8px;
                outline: none;
                background: #0c1421;
                color: #e7edf7;
                font: inherit;
                font-size: 13px;
                transition: border-color .2s, box-shadow .2s;
            }

            #adminView .admin-panel-card textarea {
                min-height: 95px;
                resize: vertical;
            }

            #adminView .admin-panel-card input:focus,
            #adminView .admin-panel-card select:focus,
            #adminView .admin-panel-card textarea:focus {
                border-color: #4789fa;
                box-shadow: 0 0 0 3px rgba(71, 137, 250, .12);
            }

            #adminView .admin-panel-card input:disabled {
                opacity: .55;
                cursor: not-allowed;
            }

            #adminView .admin-panel-card button {
                min-height: 39px;
                padding: 9px 15px;
                border: 1px solid #344763;
                border-radius: 8px;
                background: #1b2a40;
                color: #e7effc;
                font: inherit;
                font-size: 12px;
                font-weight: 750;
                cursor: pointer;
                transition: .18s ease;
            }

            #adminView .admin-panel-card button:hover {
                border-color: #4789fa;
                background: #233b5d;
            }

            #adminView .admin-panel-card button[type="submit"] {
                border-color: #4789fa;
                background: #3478e8;
                color: white;
            }

            #adminView .admin-panel-card button[type="submit"]:hover {
                background: #4789fa;
            }

            #adminView .admin-panel-card button.stop {
                border-color: rgba(239, 98, 107, .3);
                background: rgba(239, 98, 107, .09);
                color: #ff9299;
            }

            #adminView .admin-panel-card button.stop:hover {
                background: rgba(239, 98, 107, .17);
            }

            #adminView .admin-panel-card button[hidden] {
                display: none !important;
            }

            #adminView .admin-panel-card form button {
                margin-top: 13px;
                margin-right: 7px;
            }

            #adminView .admin-list-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 18px;
                padding: 15px 0;
                border-bottom: 1px solid #27364b;
            }

            #adminView .admin-list-row:last-child {
                border-bottom: 0;
            }

            #adminView .admin-list-row strong {
                display: block;
                color: #eaf1fc;
                font-size: 13px;
            }

            #adminView .admin-list-row small {
                display: block;
                margin-top: 5px;
                color: #899bb5;
                font-size: 11px;
                line-height: 1.5;
            }

            #adminView .admin-row-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                flex-shrink: 0;
            }

            #adminView .admin-row-actions button {
                min-height: 32px;
                padding: 6px 11px;
                font-size: 11px;
            }

            #adminView #adminMessage,
            #adminView .admin-panel-card [role="status"] {
                color: #9bb9ed;
                font-size: 12px;
                line-height: 1.6;
            }

            #adminView .admin-empty-state {
                padding: 22px 0;
                color: #8395b0;
                font-size: 12px;
            }

            #adminView .admin-page-content[data-page="security"] .admin-panel-card {
                max-width: 680px;
            }

            #adminView .admin-security-note {
                margin: 0 0 17px;
                padding: 12px 14px;
                border: 1px solid rgba(245, 181, 68, .2);
                border-radius: 8px;
                background: rgba(245, 181, 68, .07);
                color: #d8b978;
                font-size: 11px;
                line-height: 1.6;
            }

            #adminView .admin-mobile-nav {
                display: none;
            }

            @media (max-width: 1100px) {
                #adminView #adminStats {
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                }
            }

            @media (max-width: 760px) {
                #adminView .admin-topbar {
                    min-height: 67px;
                    padding: 0 16px;
                }

                #adminView .admin-live {
                    display: none;
                }

                #adminView .admin-layout {
                    display: block;
                }

                #adminView .admin-sidebar {
                    padding: 12px 14px;
                    border-right: 0;
                    border-bottom: 1px solid #202b3e;
                }

                #adminView .admin-sidebar-label,
                #adminView .admin-sidebar-bottom {
                    display: none;
                }

                #adminView .admin-nav {
                    display: flex;
                    gap: 7px;
                    overflow-x: auto;
                    padding-bottom: 2px;
                }

                #adminView .admin-nav-button {
                    width: auto;
                    min-width: max-content;
                    min-height: 39px;
                    padding: 0 11px;
                    font-size: 11px;
                }

                #adminView .admin-nav-button.active {
                    box-shadow: inset 0 -2px #4789fa;
                }

                #adminView .admin-nav-icon {
                    width: 18px;
                    height: 18px;
                }

                #adminView .admin-main {
                    padding: 25px 16px 40px;
                }

                #adminView .admin-page-heading {
                    margin-bottom: 22px;
                }

                #adminView #adminStats {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 9px;
                }

                #adminView #adminStats .stat {
                    padding: 15px;
                }

                #adminView #adminStats .stat b {
                    font-size: 23px;
                }

                #adminView .admin-panel-card {
                    padding: 18px;
                }
            }

            @media (max-width: 430px) {
                #adminView .admin-brand-copy span {
                    font-size: 9px;
                }

                #adminView #adminBackBtn {
                    padding: 9px 10px;
                    font-size: 10px;
                }

                #adminView .admin-list-row {
                    align-items: flex-start;
                    flex-direction: column;
                    gap: 10px;
                }

                #adminView .admin-row-actions {
                    width: 100%;
                }

                #adminView .admin-row-actions button {
                    flex: 1;
                }

                #adminView .admin-access-tag {
                    display: none;
                }
            }
        `;

        document.head.appendChild(style);
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function buildAdminLayout() {
        const adminView = $("adminView");
        if (!adminView || adminView.dataset.redesigned === "true") return;

        injectStyles();

        const originalHead = adminView.querySelector(".section-head");
        const originalStats = $("adminStats");
        const originalMessage = $("adminMessage");

        const planCard = $("adminPlanForm")?.closest(".console-card");
        const promoCard = $("adminPromoForm")?.closest(".console-card");
        const settingsCard = $("adminSettingsForm")?.closest(".console-card");
        const securityCard = $("adminPasswordForm")?.closest(".console-card");

        const shell = createElement("div", "admin-shell");
        const topbar = createElement("header", "admin-topbar");

        const brand = createElement("div", "admin-brand");
        const brandMark = createElement("div", "admin-brand-mark", "B");
        const brandCopy = createElement("div", "admin-brand-copy");
        brandCopy.innerHTML = `
            <strong>BlockHost</strong>
            <span>CONTROL CENTER</span>
        `;
        brand.append(brandMark, brandCopy);

        const topbarRight = createElement("div", "admin-topbar-right");
        const live = createElement("div", "admin-live");
        live.innerHTML = '<span class="admin-live-dot"></span><span>Admin environment</span>';

        const backButton = $("adminBackBtn");
        if (backButton) {
            backButton.textContent = "← Website";
        }

        topbarRight.append(live);
        if (backButton) topbarRight.append(backButton);
        topbar.append(brand, topbarRight);

        const layout = createElement("div", "admin-layout");
        const sidebar = createElement("aside", "admin-sidebar");
        const sidebarLabel = createElement("div", "admin-sidebar-label", "Workspace");
        const nav = createElement("nav", "admin-nav");
        nav.setAttribute("aria-label", "Admin navigation");

        pages.forEach(page => {
            const button = createElement("button", "admin-nav-button");
            button.type = "button";
            button.dataset.page = page.id;
            button.innerHTML = `
                <span class="admin-nav-icon">${page.icon}</span>
                <span>${page.label}</span>
            `;
            button.addEventListener("click", () => navigate(page.id));
            nav.appendChild(button);
        });

        const sidebarBottom = createElement("div", "admin-sidebar-bottom");
        sidebarBottom.innerHTML = `
            <strong>BlockHost Admin</strong>
            <p>Manage your hosting platform, plans and website configuration from one place.</p>
        `;

        sidebar.append(sidebarLabel, nav, sidebarBottom);

        const main = createElement("main", "admin-main");
        const heading = createElement("div", "admin-page-heading");
        heading.id = "adminPageHeading";

        const headingCopy = createElement("div");
        headingCopy.innerHTML = `
            <div class="admin-page-eyebrow">BLOCKHOST / ADMINISTRATION</div>
            <h1 id="adminPageTitle">Overview</h1>
            <p id="adminPageDescription">Your hosting platform at a glance.</p>
        `;
        heading.appendChild(headingCopy);

        const overviewPage = createElement("section", "admin-page-content active");
        overviewPage.dataset.page = "overview";

        const overviewIntro = createElement("div", "admin-overview-intro");
        const introCopy = createElement("div");
        introCopy.innerHTML = `
            <h2>Platform overview</h2>
            <p id="adminWelcome">Administrator area</p>
        `;

        const accessTag = createElement("span", "admin-access-tag", "ADMIN ACCESS");
        overviewIntro.append(introCopy, accessTag);

        if (originalHead) originalHead.remove();
        if (originalStats) originalStats.remove();
        if (originalMessage) originalMessage.remove();

        overviewPage.append(overviewIntro);
        if (originalStats) overviewPage.append(originalStats);

        const statusArea = createElement("div", "admin-status-area");
        if (originalMessage) statusArea.append(originalMessage);
        overviewPage.append(statusArea);

        const pageMap = {
            plans: planCard,
            promos: promoCard,
            settings: settingsCard,
            security: securityCard
        };

        const contentPages = [overviewPage];

        Object.entries(pageMap).forEach(([pageId, card]) => {
            const page = createElement("section", "admin-page-content");
            page.dataset.page = pageId;

            if (card) {
                card.classList.add("admin-panel-card");

                if (pageId === "security") {
                    const note = createElement("div", "admin-security-note");
                    note.textContent =
                        "Changing your password will sign you out. You will need to log in again using your new password.";
                    card.insertBefore(note, card.querySelector("form"));
                }

                page.appendChild(card);
            } else {
                const empty = createElement("div", "admin-panel-card");
                empty.textContent = "This section is not available in the current page structure.";
                page.appendChild(empty);
            }

            contentPages.push(page);
        });

        const content = createElement("div", "admin-content-pages");
        contentPages.forEach(page => content.appendChild(page));

        main.append(heading, content);
        layout.append(sidebar, main);
        shell.append(topbar, layout);

        adminView.replaceChildren(shell);
        adminView.dataset.redesigned = "true";

        navigate("overview");
    }

    function navigate(pageId) {
        if (!pages.some(page => page.id === pageId)) return;

        currentPage = pageId;

        document.querySelectorAll("#adminView .admin-page-content").forEach(page => {
            page.classList.toggle("active", page.dataset.page === pageId);
        });

        document.querySelectorAll("#adminView .admin-nav-button").forEach(button => {
            const active = button.dataset.page === pageId;
            button.classList.toggle("active", active);
            button.setAttribute("aria-current", active ? "page" : "false");
        });

        const page = pages.find(item => item.id === pageId);
        const title = $("adminPageTitle");
        const description = $("adminPageDescription");

        if (title) title.textContent = page.label;
        if (description) description.textContent = page.description;

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function showAdminView() {
        $("homeView").hidden = true;
        $("authView").hidden = true;
        $("panelView").hidden = true;
        $("adminView").hidden = false;

        navigate("overview");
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
                $("adminWelcome").textContent = `Logged in as ${result.username}`;
            }
        } catch {
            isAdmin = false;
            if (button) button.hidden = true;
        }

        return isAdmin;
    }

    async function open() {
        if (!await checkAccess()) {
            message("adminMessage", "Administrator access required.");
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
            message("adminMessage", error.message);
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
            list.appendChild(createElement(
                "div",
                "admin-empty-state",
                "No server plans created yet. Create your first plan above."
            ));
            return;
        }

        plans.forEach(plan => {
            const row = createElement("div", "admin-list-row");

            const info = createElement("div");
            info.innerHTML = `
                <strong>${escapeHTML(plan.name)}</strong>
                <small>
                    ${escapeHTML(plan.game)} ·
                    €${(Number(plan.price_cents) / 100).toFixed(2)} / month ·
                    ${escapeHTML(plan.memory_mb)} MB RAM ·
                    ${escapeHTML(plan.storage_gb)} GB storage
                </small>
                <small>${Number(plan.active) === 1 ? "● Active" : "○ Inactive"}</small>
            `;

            const actions = createElement("div", "admin-row-actions");

            const edit = createElement("button", "", "Edit");
            edit.type = "button";
            edit.addEventListener("click", () => editPlan(plan));

            const remove = createElement("button", "stop", "Delete");
            remove.type = "button";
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
        $("adminPlanPrice").value = (Number(plan.price_cents) / 100).toFixed(2);
        $("adminPlanMemory").value = plan.memory_mb;
        $("adminPlanStorage").value = plan.storage_gb;

        $("adminPlanSubmit").textContent = "Save changes";
        $("adminPlanCancel").hidden = false;

        $("adminPlanForm").scrollIntoView({ behavior: "smooth", block: "center" });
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
            !Number.isFinite(price) ||
            !Number.isSafeInteger(plan.priceCents) ||
            !Number.isInteger(plan.memoryMb) ||
            !Number.isInteger(plan.storageGb)
        ) {
            message("adminPlanMessage", "Please enter valid plan values.");
            return;
        }

        try {
            if (editingPlanId !== null) {
                const existing = await BlockHostAPI.adminPlans();
                const current = existing.plans.find(
                    item => Number(item.id) === editingPlanId
                );

                if (!current) throw new Error("Plan not found.");

                plan.active = Number(current.active) === 1;

                await BlockHostAPI.adminUpdatePlan(editingPlanId, plan);
                message("adminPlanMessage", "Plan updated successfully.");
            } else {
                await BlockHostAPI.adminCreatePlan(plan);
                message("adminPlanMessage", "Plan created successfully.");
            }

            resetPlanForm();
            await loadPlans();
            await loadStats();
        } catch (error) {
            message("adminPlanMessage", error.message);
        }
    }

    async function deletePlan(id) {
        if (!confirm("Are you sure you want to delete this server plan?")) return;

        try {
            await BlockHostAPI.adminDeletePlan(id);
            await loadPlans();
            await loadStats();
            message("adminPlanMessage", "Plan deleted successfully.");
        } catch (error) {
            message("adminPlanMessage", error.message);
        }
    }

    async function loadPromos() {
        const result = await BlockHostAPI.adminPromos();
        const promos = Array.isArray(result.promos) ? result.promos : [];
        const list = $("adminPromoList");

        list.replaceChildren();

        if (promos.length === 0) {
            list.appendChild(createElement(
                "div",
                "admin-empty-state",
                "No promo codes created yet. Create your first discount above."
            ));
            return;
        }

        promos.forEach(promo => {
            const row = createElement("div", "admin-list-row");

            const info = createElement("div");
            info.innerHTML = `
                <strong>${escapeHTML(promo.code)}</strong>
                <small>
                    ${escapeHTML(promo.discount_percent)}% discount ·
                    ${escapeHTML(promo.uses)} uses
                    ${promo.max_uses == null ? "" : ` / ${escapeHTML(promo.max_uses)} max uses`}
                </small>
                <small>${Number(promo.active) === 1 ? "● Active" : "○ Inactive"}</small>
            `;

            const actions = createElement("div", "admin-row-actions");

            const edit = createElement("button", "", "Edit");
            edit.type = "button";
            edit.addEventListener("click", () => editPromo(promo));

            const remove = createElement("button", "stop", "Delete");
            remove.type = "button";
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

        $("adminPromoForm").scrollIntoView({ behavior: "smooth", block: "center" });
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
            !Number.isInteger(promo.discountPercent) ||
            promo.discountPercent < 1 ||
            promo.discountPercent > 100 ||
            (promo.maxUses !== null &&
                (!Number.isInteger(promo.maxUses) || promo.maxUses < 1))
        ) {
            message("adminPromoMessage", "Please enter valid promo values.");
            return;
        }

        try {
            if (editingPromoId !== null) {
                const result = await BlockHostAPI.adminPromos();
                const current = result.promos.find(
                    item => Number(item.id) === editingPromoId
                );

                if (!current) throw new Error("Promo code not found.");

                promo.active = Number(current.active) === 1;

                await BlockHostAPI.adminUpdatePromo(editingPromoId, promo);
                message("adminPromoMessage", "Promo code updated successfully.");
            } else {
                await BlockHostAPI.adminCreatePromo(promo);
                message("adminPromoMessage", "Promo code created successfully.");
            }

            resetPromoForm();
            await loadPromos();
            await loadStats();
        } catch (error) {
            message("adminPromoMessage", error.message);
        }
    }

    async function deletePromo(id) {
        if (!confirm("Are you sure you want to delete this promo code?")) return;

        try {
            await BlockHostAPI.adminDeletePromo(id);
            await loadPromos();
            await loadStats();
            message("adminPromoMessage", "Promo code deleted successfully.");
        } catch (error) {
            message("adminPromoMessage", error.message);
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

        try {
            await BlockHostAPI.adminSaveSettings(settings);
            message("adminSettingsMessage", "Website settings saved successfully.");
        } catch (error) {
            message("adminSettingsMessage", error.message);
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
                "Your new password must be between 16 and 128 characters."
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
                "Password changed successfully. Please log in again."
            );

            await BlockHostAPI.logout();
        } catch (error) {
            message("adminPasswordMessage", error.message);
        }
    }

    function initialize() {
        if (initialized) return;
        initialized = true;

        buildAdminLayout();

        $("adminOpenBtn")?.addEventListener("click", open);
        $("adminBackBtn")?.addEventListener("click", close);

        $("adminPlanForm")?.addEventListener("submit", submitPlan);
        $("adminPlanCancel")?.addEventListener("click", resetPlanForm);

        $("adminPromoForm")?.addEventListener("submit", submitPromo);
        $("adminPromoCancel")?.addEventListener("click", resetPromoForm);

        $("adminSettingsForm")?.addEventListener("submit", saveSettings);
        $("adminPasswordForm")?.addEventListener("submit", changePassword);

        window.addEventListener("blockhost:login", checkAccess);

        window.addEventListener("blockhost:logout", () => {
            isAdmin = false;

            if ($("adminOpenBtn")) $("adminOpenBtn").hidden = true;
            if ($("adminView")) $("adminView").hidden = true;
        });

        checkAccess();
    }

    initialize();

    return {
        open,
        close,
        checkAccess,
        refresh,
        navigate
    };
})();
