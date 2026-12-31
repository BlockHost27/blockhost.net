"use strict";

// Social login and account linking on the login page
(async () => {
    const buttons = [...document.querySelectorAll(".social-button")];
    const say = text => { document.getElementById("message").textContent = text; };
    const newNonce = () => {
        const nonce = crypto.randomUUID();
        sessionStorage.setItem("bh_oauth_nonce", nonce);
        return nonce;
    };
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.size) history.replaceState(null, "", location.pathname);
    if (hash.get("error")) say(hash.get("error"));

    if (hash.get("code")) {
        say("Finishing login...");
        try {
            const result = await BlockHostAPI.oauthFinish(hash.get("code"), sessionStorage.getItem("bh_oauth_nonce"));
            if (result.token) return location.replace("./index.html");
            say("Account linked.");
        } catch (error) { say(error.message); }
    }

    const user = await BlockHostAPI.restoreSession();
    let linked = [];
    if (user) {
        document.querySelector(".divider").textContent = "LINKED ACCOUNTS";
        try { linked = (await BlockHostAPI.oauthCall("/api/auth/identities")).providers; }
        catch (error) { say(error.message); }
    }

    buttons.forEach(button => {
        const provider = button.href.split("/").pop();
        const isLinked = linked.includes(provider);
        if (user) button.append(isLinked ? " (unlink)" : " (link)");
        button.addEventListener("click", async event => {
            event.preventDefault();
            try {
                if (!user) {
                    location.href = `${button.href}?nonce=${newNonce()}`;
                } else if (isLinked) {
                    await BlockHostAPI.oauthCall(`/api/auth/identities/${provider}`, { method: "DELETE" });
                    location.reload();
                } else {
                    const result = await BlockHostAPI.oauthCall(`/api/auth/${provider}/link`, { method: "POST", body: JSON.stringify({ nonce: newNonce() }) });
                    location.href = result.url;
                }
            } catch (error) { say(error.message); }
        });
    });
})();
