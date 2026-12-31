
"use strict";

const BlockHostAPI = (() => {
    const API_URL = "https://blockhost-api.onrender.com";
    const REQUEST_TIMEOUT = 45000;
    const DEMO_MODE = true;
    const STORAGE_PREFIX = "blockhost_demo_servers_";
    const SESSION_KEY = "blockhost_session_token";

    let sessionToken = null;
    let currentUsername = null;

    try {
        sessionToken = sessionStorage.getItem(SESSION_KEY);
    } catch (error) {
        console.warn("Could not restore BlockHost session:", error);
    }

    function saveSession(token, username) {
        sessionToken = token;
        currentUsername = username;

        try {
            sessionStorage.setItem(SESSION_KEY, token);
        } catch (error) {
            console.error("Could not save BlockHost session:", error);
        }

        window.dispatchEvent(new Event("blockhost:login"));
    }

    function clearSession() {
        sessionToken = null;
        currentUsername = null;

        try {
            sessionStorage.removeItem(SESSION_KEY);
        } catch (error) {
            console.error("Could not clear BlockHost session:", error);
        }

        window.dispatchEvent(new Event("blockhost:logout"));
    }

    function storageKey() {
        const username = String(currentUsername || "guest")
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "");

        return STORAGE_PREFIX + username;
    }

    function readDemoServers() {
        try {
            const saved = localStorage.getItem(storageKey());
            const parsed = saved ? JSON.parse(saved) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.error("Could not read demo servers:", error);
            return [];
        }
    }

    function saveDemoServers(servers) {
        try {
            localStorage.setItem(storageKey(), JSON.stringify(servers));
        } catch (error) {
            throw new Error("Demo servers could not be saved in this browser.");
        }
    }

    async function request(endpoint, options = {}) {
        const { auth = true, ...fetchOptions } = options;
        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            REQUEST_TIMEOUT
        );

        const headers = {
            ...(fetchOptions.headers || {})
        };

        if (fetchOptions.body && !headers["Content-Type"]) {
            headers["Content-Type"] = "application/json";
        }

        if (auth && sessionToken) {
            headers.Authorization = `Bearer ${sessionToken}`;
        }

        try {
            const response = await fetch(`${API_URL}${endpoint}`, {
                ...fetchOptions,
                headers,
                signal: controller.signal
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                const error = new Error(
                    data.error || `Server error (${response.status})`
                );

                error.status = response.status;
                throw error;
            }

            return data;
        } catch (error) {
            if (error.name === "AbortError") {
                throw new Error("The request took too long. Please try again.");
            }

            if (error instanceof TypeError) {
                throw new Error(
                    "The BlockHost server could not be reached. Please check the API connection and CORS settings."
                );
            }

            throw error;
        } finally {
            clearTimeout(timeout);
        }
    }

    async function login(username, password) {
        const result = await request("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({ username, password }),
            auth: false
        });

        if (!result.token || !result.user || !result.user.username) {
            throw new Error("The server returned an invalid login response.");
        }

        saveSession(result.token, result.user.username);
        return result.user;
    }

    async function oauthFinish(code, nonce) {
        const result = await request("/api/auth/oauth/exchange", {
            method: "POST",
            body: JSON.stringify({ code, nonce })
        });

        if (result.token) saveSession(result.token, result.user.username);
        return result;
    }

    async function restoreSession() {
        if (!sessionToken) {
            return null;
        }

        try {
            const result = await request("/api/auth/me");
            const user = result.user || result;

            if (!user || !user.username) {
                clearSession();
                return null;
            }

            currentUsername = user.username;
            return user;
        } catch (error) {
            if (error.status === 401) {
                console.warn("Session expired. Please log in again.");
                clearSession();
            } else {
                console.warn("Could not verify session:", error.message);
            }

            return null;
        }
    }

    async function register(username, email, password) {
        return request("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({
                username,
                email: email.trim(),
                password
            }),
            auth: false
        });
    }

    async function logout() {
        try {
            if (sessionToken) {
                await request("/api/auth/logout", {
                    method: "POST"
                });
            }
        } catch (error) {
            console.warn("Server logout request failed:", error.message);
        } finally {
            clearSession();
        }
    }

    function getCurrentUser() {
        if (!sessionToken || !currentUsername) {
            return null;
        }

        return { username: currentUsername };
    }

    async function dashboard() {
        if (DEMO_MODE) {
            return {
                servers: readDemoServers(),
                demoMode: true,
                nodeAvailable: false
            };
        }

        return request("/api/dashboard");
    }

    function normalizePlan(plan) {
        return {
            ...plan,
            price: plan.price_cents !== undefined
                ? Number(plan.price_cents) / 100
                : Number(plan.price || 0),

            memory: plan.memory_mb !== undefined
                ? Number(plan.memory_mb)
                : Number(plan.memory || 0),

            storage: plan.storage_gb !== undefined
                ? Number(plan.storage_gb)
                : Number(plan.storage || 0)
        };
    }

    async function fetchPlansForGame(game) {
        const result = await request(
            `/api/plans?game=${encodeURIComponent(game)}`,
            { auth: false }
        );

        return Array.isArray(result.plans)
            ? result.plans.map(normalizePlan)
            : [];
    }

    async function availablePlans(game) {
        if (game !== undefined && game !== null && game !== "") {
            if (!["minecraft", "rust"].includes(game)) {
                throw new Error("Please select Minecraft or Rust.");
            }

            return {
                plans: await fetchPlansForGame(game)
            };
        }

        const results = await Promise.allSettled([
            fetchPlansForGame("minecraft"),
            fetchPlansForGame("rust")
        ]);

        const successfulResults = results
            .filter(result => result.status === "fulfilled")
            .map(result => result.value);

        if (successfulResults.length === 0) {
            const firstError = results.find(
                result => result.status === "rejected"
            );

            throw firstError
                ? firstError.reason
                : new Error("Plans could not be loaded.");
        }

        return {
            plans: successfulResults.flat()
        };
    }

    async function createServer(name, game, plan, eulaAccepted) {
        if (DEMO_MODE) {
            if (!currentUsername) {
                throw new Error("Please log in first.");
            }

            if (!["minecraft", "rust"].includes(game)) {
                throw new Error("Invalid game selection.");
            }

            if (!plan || String(plan.game) !== game) {
                throw new Error("Please select a valid plan.");
            }

            if (game === "minecraft" && eulaAccepted !== true) {
                throw new Error("You must accept the Minecraft EULA.");
            }

            const server = {
                id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                name,
                game,
                planId: String(plan.id),
                planName: plan.name,
                priceCents: Number(plan.price_cents),
                memoryMb: Number(plan.memory_mb),
                storageGb: Number(plan.storage_gb),
                status: "offline",
                demo: true,
                createdAt: new Date().toISOString()
            };

            const servers = readDemoServers();
            servers.push(server);
            saveDemoServers(servers);

            return {
                success: true,
                demo: true,
                server,
                message: "Demo entry created locally. No real server exists."
            };
        }

        throw new Error("Real server creation is currently disabled.");
    }

    async function startServer(id) {
        if (DEMO_MODE) {
            throw new Error("This is a demo server. No real server can be started.");
        }

        return request(`/api/servers/${encodeURIComponent(id)}/start`, {
            method: "POST"
        });
    }

    async function stopServer(id) {
        if (DEMO_MODE) {
            throw new Error("This is a demo server. No real server can be stopped.");
        }

        return request(`/api/servers/${encodeURIComponent(id)}/stop`, {
            method: "POST"
        });
    }

    async function serverLogs(id) {
        if (DEMO_MODE) {
            return {
                demo: true,
                logs: [
                    "[BlockHost Demo] This is a simulated server entry.",
                    "[BlockHost Demo] No game server process is running.",
                    "[BlockHost Demo] No node is connected.",
                    "[BlockHost Demo] Real server features will be available later."
                ]
            };
        }

        return request(`/api/servers/${encodeURIComponent(id)}/logs`);
    }

    async function adminMe() {
        return request("/api/admin/me");
    }

    async function adminStats() {
        return request("/api/admin/stats");
    }

    async function adminPlans() {
        return request("/api/admin/plans");
    }

    async function adminCreatePlan(plan) {
        return request("/api/admin/plans", {
            method: "POST",
            body: JSON.stringify(plan)
        });
    }

    async function adminUpdatePlan(id, plan) {
        return request(`/api/admin/plans/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(plan)
        });
    }

    async function adminDeletePlan(id) {
        return request(`/api/admin/plans/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
    }

    async function adminPromos() {
        return request("/api/admin/promos");
    }

    async function adminCreatePromo(promo) {
        return request("/api/admin/promos", {
            method: "POST",
            body: JSON.stringify(promo)
        });
    }

    async function adminUpdatePromo(id, promo) {
        return request(`/api/admin/promos/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(promo)
        });
    }

    async function adminDeletePromo(id) {
        return request(`/api/admin/promos/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
    }

    async function adminSettings() {
        return request("/api/admin/settings");
    }

    async function adminSaveSettings(settings) {
        return request("/api/admin/settings", {
            method: "PUT",
            body: JSON.stringify(settings)
        });
    }

    async function adminChangePassword(data) {
        return request("/api/admin/change-admin-password", {
            method: "POST",
            body: JSON.stringify(data)
        });
    }

    return {
        login,
        register,
        oauthFinish,
        oauthCall: request,
        logout,
        restoreSession,
        getCurrentUser,
        dashboard,
        availablePlans,
        createServer,
        startServer,
        stopServer,
        serverLogs,
        adminMe,
        adminStats,
        adminPlans,
        adminCreatePlan,
        adminUpdatePlan,
        adminDeletePlan,
        adminPromos,
        adminCreatePromo,
        adminUpdatePromo,
        adminDeletePromo,
        adminSettings,
        adminSaveSettings,
        adminChangePassword
    };
})();
