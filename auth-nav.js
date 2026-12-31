
"use strict";

(() => {
    const API_URL = "https://blockhost-api.onrender.com";
    const SESSION_KEY = "blockhost_session_token";

    const signupButton = document.querySelector(
        'a[href="login.html"].btn.primary'
    );

    if (!signupButton) return;

    const nav = signupButton.parentElement;

    const adminButton = document.createElement("a");
    adminButton.className = "btn";
    adminButton.textContent = "Admin Panel";
    adminButton.href = "admin.html";
    adminButton.hidden = true;

    const logoutButton = document.createElement("button");
    logoutButton.className = "btn";
    logoutButton.type = "button";
    logoutButton.textContent = "Logout";
    logoutButton.hidden = true;

    nav.append(adminButton, logoutButton);

    async function updateNavigation() {
        const token = sessionStorage.getItem(SESSION_KEY);

        signupButton.hidden = false;
        signupButton.textContent = "Sign up";
        adminButton.hidden = true;
        logoutButton.hidden = true;

        if (!token) return;

        try {
            const response = await fetch(`${API_URL}/api/auth/me`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (!response.ok) {
                sessionStorage.removeItem(SESSION_KEY);
                return;
            }

            signupButton.hidden = true;
            logoutButton.hidden = false;

            const adminResponse = await fetch(
                `${API_URL}/api/admin/me`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (adminResponse.ok) {
                adminButton.hidden = false;
            }
        } catch (error) {
            console.error("Could not check BlockHost session:", error);
        }
    }

    logoutButton.addEventListener("click", async () => {
        const token = sessionStorage.getItem(SESSION_KEY);

        logoutButton.disabled = true;

        try {
            if (token) {
                await fetch(`${API_URL}/api/auth/logout`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
            }
        } catch (error) {
            console.error("Logout request failed:", error);
        } finally {
            sessionStorage.removeItem(SESSION_KEY);
            window.location.reload();
        }
    });

    updateNavigation();
})();
