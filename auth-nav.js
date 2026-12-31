
(() => {
  const API_URL = "https://blockhost-api.onrender.com";
  const SESSION_KEY = "blockhost_session_token";

  async function checkEndpoint(path, token) {
    const response = await fetch(`${API_URL}${path}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    return response.json();
  }

  function createButton(text, href, id) {
    const link = document.createElement("a");
    link.id = id;
    link.className = "btn";
    link.href = href;
    link.textContent = text;
    return link;
  }

  async function updateNavigation() {
    const nav = document.querySelector("header nav");
    if (!nav) return;

    const signupButton = nav.querySelector('a[href="login.html"]');
    if (!signupButton) return;

    // Alte dynamische Buttons entfernen
    nav.querySelector("#adminPanelLink")?.remove();
    nav.querySelector("#logoutButton")?.remove();

    const token = sessionStorage.getItem(SESSION_KEY);

    if (!token) {
      signupButton.hidden = false;
      return;
    }

    try {
      // Prüfen, ob der Benutzer angemeldet ist
      await checkEndpoint("/api/auth/me", token);

      signupButton.hidden = true;

      // Prüfen, ob der Benutzer Administrator ist
      let isAdmin = false;

      try {
        const adminResult = await checkEndpoint("/api/admin/me", token);
        isAdmin = adminResult.admin === true;
      } catch {
        isAdmin = false;
      }

      if (isAdmin) {
        const adminButton = createButton(
          "Admin Panel",
          "admin.html",
          "adminPanelLink"
        );

        nav.insertBefore(adminButton, signupButton);
      }

      const logoutButton = document.createElement("button");
      logoutButton.id = "logoutButton";
      logoutButton.className = "btn";
      logoutButton.type = "button";
      logoutButton.textContent = "Logout";

      logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;

        try {
          await fetch(`${API_URL}/api/auth/logout`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            }
          });
        } catch (error) {
          console.error("Logout request failed:", error);
        }

        sessionStorage.removeItem(SESSION_KEY);
        window.location.reload();
      });

      nav.appendChild(logoutButton);

    } catch (error) {
      console.error("Session validation failed:", error);

      sessionStorage.removeItem(SESSION_KEY);
      signupButton.hidden = false;
    }
  }

  document.addEventListener("DOMContentLoaded", updateNavigation);
})();
