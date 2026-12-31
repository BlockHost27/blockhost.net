
"use strict";

const BlockHostAdmin = (() => {
    const $ = id => document.getElementById(id);

    let editingPlanId = null;
    let editingPromoId = null;
    let initialized = false;

    const pageNames = {
        overview: "Admin Dashboard",
        plans: "Server Plans",
        promos: "Promo Codes",
        settings: "Website Settings",
        security: "Security"
    };

    function showMessage(id, text) {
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

    function navigate(page) {
        if (!pageNames[page]) return;

        document.querySelectorAll("[data-section]").forEach(section => {
            section.classList.toggle(
                "active",
                section.dataset.section === page
            );
        });

        document.querySelectorAll("[data-page]").forEach(button => {
            const active = button.dataset.page === page;
            button.classList.toggle("active", active);
            button.setAttribute("aria-current", active ? "page" : "false");
        });

        $("pageTitle").textContent = pageNames[page];
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function checkAccess() {
        try {
            const user = await BlockHostAPI.adminMe();

            if (!user || user.admin !== true) {
                window.location.replace("index.html");
                return false;
            }

            $("adminWelcome").textContent = user.username || "Admin";
            return true;
        } catch (error) {
            window.location.replace("login.html");
            return false;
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

        if (!plans.length) {
            const empty = document.createElement("div");
            empty.className = "empty-state";
            empty.textContent = "No server plans yet.";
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
                    €${(Number(plan.price_cents) / 100).toFixed(2)} / month
                </small>
                <small>
                    ${escapeHTML(plan.memory_mb)} MB RAM ·
                    ${escapeHTML(plan.storage_gb)} GB Storage
                </small>
                <small>
                    ${Number(plan.active) === 1 ? "Active" : "Inactive"}
                </small>
            `;

            const actions = document.createElement("div");
            actions.className = "row-actions";

            const edit = document.createElement("button");
            edit.type = "button";
            edit.textContent = "Edit";
            edit.addEventListener("click", () => editPlan(plan));

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "delete";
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

        $("adminPlanSubmit").textContent = "Save Changes";
        $("adminPlanCancel").hidden = false;

        navigate("plans");
        $("adminPlanForm").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    function resetPlanForm() {
        editingPlanId = null;
        $("adminPlanForm").reset();
        $("adminPlanId").value = "";
        $("adminPlanSubmit").textContent = "Create Plan";
        $("adminPlanCancel").hidden = true;
        showMessage("adminPlanMessage", "");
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
            plan.name.length < 2 ||
            plan.name.length > 50 ||
            plan.description.length > 500 ||
            !Number.isFinite(price) ||
            !Number.isSafeInteger(plan.priceCents) ||
            plan.priceCents < 0 ||
            plan.priceCents > 100000000 ||
            !Number.isInteger(plan.memoryMb) ||
            plan.memoryMb < 512 ||
            plan.memoryMb > 1048576 ||
            !Number.isInteger(plan.storageGb) ||
            plan.storageGb < 1 ||
            plan.storageGb > 10000
        ) {
            showMessage(
                "adminPlanMessage",
                "Please check the game, price, RAM and storage values. RAM must be at least 512 MB."
            );
            return;
        }

        const submitButton = $("adminPlanSubmit");
        submitButton.disabled = true;

        try {
            if (editingPlanId !== null) {
                const result = await BlockHostAPI.adminPlans();
                const current = result.plans.find(
                    item => Number(item.id) === editingPlanId
                );

                if (!current) throw new Error("Plan not found.");

                plan.active = Number(current.active) === 1;

                await BlockHostAPI.adminUpdatePlan(editingPlanId, plan);

                showMessage(
                    "adminPlanMessage",
                    "Plan successfully updated."
                );
            } else {
                await BlockHostAPI.adminCreatePlan(plan);

                showMessage(
                    "adminPlanMessage",
                    "Plan successfully created."
                );
            }

            resetPlanForm();
            await Promise.all([loadPlans(), loadStats()]);
        } catch (error) {
            showMessage("adminPlanMessage", error.message);
        } finally {
            submitButton.disabled = false;
        }
    }

    async function deletePlan(id) {
        if (!confirm("Are you sure you want to delete this server plan?")) {
            return;
        }

        try {
            await BlockHostAPI.adminDeletePlan(id);
            await Promise.all([loadPlans(), loadStats()]);
            showMessage("adminMessage", "Plan deleted.");
        } catch (error) {
            showMessage("adminMessage", error.message);
        }
    }

    async function loadPromos() {
        const result = await BlockHostAPI.adminPromos();
        const promos = Array.isArray(result.promos) ? result.promos : [];
        const list = $("adminPromoList");

        list.replaceChildren();

        if (!promos.length) {
            const empty = document.createElement("div");
            empty.className = "empty-state";
            empty.textContent = "No promo codes yet.";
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
                <small>
                    ${promo.max_uses == null
                        ? "Unlimited uses"
                        : `${escapeHTML(promo.max_uses)} maximum uses`}
                </small>
                <small>
                    ${Number(promo.active) === 1 ? "Active" : "Inactive"}
                </small>
            `;

            const actions = document.createElement("div");
            actions.className = "row-actions";

            const edit = document.createElement("button");
            edit.type = "button";
            edit.textContent = "Edit";
            edit.addEventListener("click", () => editPromo(promo));

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "delete";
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

        $("adminPromoSubmit").textContent = "Save Changes";
        $("adminPromoCancel").hidden = false;

        navigate("promos");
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
        $("adminPromoSubmit").textContent = "Create Promo Code";
        $("adminPromoCancel").hidden = true;
        showMessage("adminPromoMessage", "");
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
            showMessage(
                "adminPromoMessage",
                "Please check the code, discount and maximum usage values."
            );
            return;
        }

        const submitButton = $("adminPromoSubmit");
        submitButton.disabled = true;

        try {
            if (editingPromoId !== null) {
                const result = await BlockHostAPI.adminPromos();
                const current = result.promos.find(
                    item => Number(item.id) === editingPromoId
                );

                if (!current) throw new Error("Promo code not found.");

                promo.active = Number(current.active) === 1;

                await BlockHostAPI.adminUpdatePromo(editingPromoId, promo);

                showMessage(
                    "adminPromoMessage",
                    "Promo code successfully updated."
                );
            } else {
                await BlockHostAPI.adminCreatePromo(promo);

                showMessage(
                    "adminPromoMessage",
                    "Promo code successfully created."
                );
            }

            resetPromoForm();
            await Promise.all([loadPromos(), loadStats()]);
        } catch (error) {
            showMessage("adminPromoMessage", error.message);
        } finally {
            submitButton.disabled = false;
        }
    }

    async function deletePromo(id) {
        if (!confirm("Are you sure you want to delete this promo code?")) {
            return;
        }

        try {
            await BlockHostAPI.adminDeletePromo(id);
            await Promise.all([loadPromos(), loadStats()]);
            showMessage("adminMessage", "Promo code deleted.");
        } catch (error) {
            showMessage("adminMessage", error.message);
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
            showMessage(
                "adminSettingsMessage",
                "Settings successfully saved."
            );
        } catch (error) {
            showMessage("adminSettingsMessage", error.message);
        }
    }

    async function changePassword(event) {
        event.preventDefault();

        const currentPassword = $("adminCurrentPassword").value;
        const newPassword = $("adminNewPassword").value;
        const founderKey = $("adminFounderKey").value;

        if (newPassword.length < 16 || newPassword.length > 128) {
            showMessage(
                "adminPasswordMessage",
                "The new password must be between 16 and 128 characters."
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

            showMessage(
                "adminPasswordMessage",
                "Password changed. You will be logged out."
            );

            await BlockHostAPI.logout();
            window.location.replace("login.html");
        } catch (error) {
            showMessage("adminPasswordMessage", error.message);
        }
    }

    async function refresh() {
        showMessage("adminMessage", "Loading admin data...");

        try {
            await Promise.all([
                loadStats(),
                loadPlans(),
                loadPromos(),
                loadSettings()
            ]);

            showMessage("adminMessage", "");
        } catch (error) {
            showMessage("adminMessage", error.message);
        }
    }

    async function initialize() {
        if (initialized) return;
        initialized = true;

        if (!await checkAccess()) return;

        document.querySelectorAll("[data-page]").forEach(button => {
            button.addEventListener("click", () => {
                navigate(button.dataset.page);
            });
        });

        $("adminPlanForm").addEventListener("submit", submitPlan);
        $("adminPlanCancel").addEventListener("click", resetPlanForm);

        $("adminPromoForm").addEventListener("submit", submitPromo);
        $("adminPromoCancel").addEventListener("click", resetPromoForm);

        $("adminSettingsForm").addEventListener("submit", saveSettings);
        $("adminPasswordForm").addEventListener("submit", changePassword);

        await refresh();
    }

    initialize();

    return {
        refresh,
        navigate
    };
})();
