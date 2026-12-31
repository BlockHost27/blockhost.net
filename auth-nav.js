
"use strict";

(() => {
    async function updateNavigation() {
        const nav = document.querySelector("header nav");

        if (!nav || !window.BlockHostAPI) {
            return;
        }

        const signupButton = nav.querySelector('a[href="login.html"]');

        if (!signupButton) {
            return;
        }

        nav.querySelector("#adminPanelLink")?.remove();
        nav.querySelector("#logoutButton")?.remove();

        let user = null;

        try {
            user = await BlockHostAPI.restoreSession();
        } catch (error) {
            console.error("Session validation failed:", error);
        }

        const loggedIn = Boolean(user);

        signupButton.hidden = loggedIn;

        if (!loggedIn) {
            return;
        }

        try {
            const adminResult = await BlockHostAPI.adminMe();

            if (adminResult.admin === true) {
                const adminButton = document.createElement("a");

                adminButton.id = "adminPanelLink";
                adminButton.className = "btn";
                adminButton.href = "admin.html";
                adminButton.textContent = "Admin Panel";

                nav.insertBefore(adminButton, signupButton);
            }
        } catch (error) {
            // Normal users do not have admin access.
        }

        const logoutButton = document.createElement("button");

        logoutButton.id = "logoutButton";
        logoutButton.className = "btn";
        logoutButton.type = "button";
        logoutButton.textContent = "Logout";

        logoutButton.addEventListener("click", async () => {
            logoutButton.disabled = true;
            logoutButton.textContent = "Logging out...";

            await BlockHostAPI.logout();

            window.location.reload();
        });

        nav.appendChild(logoutButton);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            updateNavigation
        );
    } else {
        updateNavigation();
    }

    window.addEventListener("blockhost:login", updateNavigation);
    window.addEventListener("blockhost:logout", updateNavigation);
})();
