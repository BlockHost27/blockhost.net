
"use strict";

(() => {
    const API_URL = "https://blockhost-api.onrender.com";
    const SESSION_KEY = "blockhost_session_token";

    const signupButton = document.querySelector('a[href="login.html"]');

    if (!signupButton) {
        console.error("BlockHost: Sign-up button not found.");
        return;
    }

    const nav = signupButton.parentElement;

    const style = document.createElement("style");
    style.textContent = "[hidden] { display: none !important; }";
    document.head.appendChild(style);

    const adminButton = document.createElement("a");
    adminButton.className = "btn";
    adminButton.textContent = "Admin Panel";
    adminButton.href = "#";
    adminButton.hidden = true;

    const logoutButton = document.createElement("button");
    logoutButton.className = "btn";
    logoutButton.type = "button";
    logoutButton.textContent = "Logout";
    logoutButton.hidden = true;

    nav.append(adminButton, logoutButton);

    async function updateNavigation() {
        const token = sessionStorage.getItem(SESSION_KEY);

        signupButton.hidden = true;
        adminButton.hidden = true;
        logoutButton.hidden = true;

        if (!token) {
            signupButton.hidden = false;
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/auth/me`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (!response.ok) {
                sessionStorage.removeItem(SESSION_KEY);
                signupButton.hidden = false;
                return;
            }

            logoutButton.hidden = false;

            const adminResponse = await fetch(`${API_URL}/api/admin/me`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (adminResponse.ok) {
                const result = await adminResponse.json();
                if (result.admin === true) {
                    adminButton.hidden = false;
                }
            }
        } catch (error) {
            console.error("BlockHost authentication error:", error);
            signupButton.hidden = false;
        }
    }

    logoutButton.addEventListener("click", async () => {
        const token = sessionStorage.getItem(SESSION_KEY);

        try {
            if (token) {
                await fetch(`${API_URL}/api/auth/logout`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
        } finally {
            sessionStorage.removeItem(SESSION_KEY);
            window.location.reload();
        }
    });

    adminButton.addEventListener("click", event => {
        event.preventDefault();

        // Die Admin-Oberfläche wird erst nach Integration
        // in die eigentliche App geöffnet.
        alert("The admin panel still needs to be connected to the website.");
    });

    window.addEventListener("blockhost:login", updateNavigation);
    window.addEventListener("blockhost:logout", updateNavigation);

    updateNavigation();
})();
