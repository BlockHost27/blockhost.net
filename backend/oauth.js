"use strict";

// Social login and account linking: Google, Microsoft, GitHub, Discord
const express = require("express");
const crypto = require("crypto");
const { createClient } = require("@libsql/client");
const { authenticate, createSession, ensureDatabase } = require("./auth");

const router = express.Router();
const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
const API = process.env.PUBLIC_API_URL || "https://blockhost-api.onrender.com";
const SITE = process.env.FRONTEND_URL; // full URL of login.html

const PROVIDERS = {
    google: {
        authorize: "https://accounts.google.com/o/oauth2/v2/auth",
        token: "https://oauth2.googleapis.com/token",
        user: "https://openidconnect.googleapis.com/v1/userinfo",
        scope: "openid email profile",
        profile: u => ({ id: u.sub, name: u.name, email: u.email_verified ? u.email : null })
    },
    microsoft: {
        authorize: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
        token: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        user: "https://graph.microsoft.com/oidc/userinfo",
        scope: "openid email profile",
        profile: u => ({ id: u.sub, name: u.name, email: null })
    },
    github: {
        authorize: "https://github.com/login/oauth/authorize",
        token: "https://github.com/login/oauth/access_token",
        user: "https://api.github.com/user",
        scope: "read:user",
        profile: u => ({ id: u.id, name: u.login, email: null })
    },
    discord: {
        authorize: "https://discord.com/oauth2/authorize",
        token: "https://discord.com/api/oauth2/token",
        user: "https://discord.com/api/users/@me",
        scope: "identify email",
        profile: u => ({ id: u.id, name: u.username, email: u.verified ? u.email : null })
    }
};

// Short-lived, single-use values (10 minutes)
const states = new Map(), codes = new Map();
function put(map, value) {
    for (const [key, item] of map) if (item.expires < Date.now()) map.delete(key);
    const key = crypto.randomBytes(24).toString("hex");
    map.set(key, { ...value, expires: Date.now() + 600000 });
    return key;
}
function take(map, key) {
    const item = map.get(key);
    map.delete(key);
    return item && item.expires > Date.now() ? item : null;
}

let ready;
function tables() {
    return ready ||= (async () => {
        await ensureDatabase();
        await db.execute(`CREATE TABLE IF NOT EXISTS identities (
            provider TEXT NOT NULL, provider_id TEXT NOT NULL, user_id INTEGER NOT NULL,
            PRIMARY KEY (provider, provider_id), UNIQUE (provider, user_id))`);
        await db.execute("CREATE TABLE IF NOT EXISTS social_only (user_id INTEGER PRIMARY KEY)");
    })().catch(error => { ready = null; throw error; });
}
const run = async (sql, args = []) => { await tables(); return db.execute({ sql, args }); };
const userId = req => req.user.id;
const configured = name => Object.hasOwn(PROVIDERS, name) && SITE && process.env[`${name.toUpperCase()}_CLIENT_ID`];
const validNonce = nonce => typeof nonce === "string" && /^[a-f0-9-]{32,64}$/i.test(nonce);

function authorizeURL(name, nonce, linkUser = null) {
    const p = PROVIDERS[name];
    return `${p.authorize}?${new URLSearchParams({
        client_id: process.env[`${name.toUpperCase()}_CLIENT_ID`],
        redirect_uri: `${API}/api/auth/${name}/callback`,
        response_type: "code",
        scope: p.scope,
        state: put(states, { name, nonce, linkUser })
    })}`;
}

router.get("/identities", authenticate, async (req, res, next) => {
    try {
        const result = await run("SELECT provider FROM identities WHERE user_id = ?", [userId(req)]);
        res.json({ providers: result.rows.map(row => row.provider) });
    } catch (error) { next(error); }
});

router.delete("/identities/:provider", authenticate, async (req, res, next) => {
    try {
        const social = await run("SELECT 1 FROM social_only WHERE user_id = ?", [userId(req)]);
        const linked = await run("SELECT provider FROM identities WHERE user_id = ?", [userId(req)]);
        if (social.rows.length && linked.rows.length < 2) {
            return res.status(400).json({ error: "This is your only way to log in." });
        }
        await run("DELETE FROM identities WHERE user_id = ? AND provider = ?", [userId(req), req.params.provider]);
        res.json({ success: true });
    } catch (error) { next(error); }
});

router.post("/:provider/link", authenticate, (req, res) => {
    const { nonce } = req.body;
    if (!configured(req.params.provider) || !validNonce(nonce)) {
        return res.status(400).json({ error: "This provider is not available." });
    }
    res.json({ url: authorizeURL(req.params.provider, nonce, userId(req)) });
});

router.get("/:provider", (req, res, next) => {
    const name = req.params.provider;
    if (!Object.hasOwn(PROVIDERS, name)) return next();
    if (!configured(name) || !validNonce(req.query.nonce)) {
        return res.status(400).json({ error: "This provider is not available." });
    }
    res.redirect(authorizeURL(name, req.query.nonce));
});

router.get("/:provider/callback", async (req, res) => {
    const name = req.params.provider;
    const pending = take(states, String(req.query.state));
    const back = hash => SITE ? res.redirect(`${SITE}#${new URLSearchParams(hash)}`) : res.status(503).end();
    if (!pending || pending.name !== name || !req.query.code) return back({ error: "Login was cancelled or expired." });
    try {
        const p = PROVIDERS[name];
        const tokenResponse = await fetch(p.token, {
            method: "POST",
            headers: { Accept: "application/json" },
            body: new URLSearchParams({
                client_id: process.env[`${name.toUpperCase()}_CLIENT_ID`],
                client_secret: process.env[`${name.toUpperCase()}_CLIENT_SECRET`],
                code: String(req.query.code),
                grant_type: "authorization_code",
                redirect_uri: `${API}/api/auth/${name}/callback`
            }),
            signal: AbortSignal.timeout(10000)
        });
        const { access_token } = await tokenResponse.json();
        if (!access_token) throw new Error("No access token");
        const userResponse = await fetch(p.user, {
            headers: { Authorization: `Bearer ${access_token}`, "User-Agent": "BlockHost" },
            signal: AbortSignal.timeout(10000)
        });
        const profile = p.profile(await userResponse.json());
        if (!userResponse.ok || !profile.id) throw new Error("No profile");
        back({ code: put(codes, { name, profile, nonce: pending.nonce, linkUser: pending.linkUser }) });
    } catch (error) {
        console.error("OAuth callback error:", error.message);
        back({ error: "Could not log in with that account." });
    }
});

async function finish({ name, profile }, linkUser, res) {
    const providerId = String(profile.id);
    const found = await run("SELECT user_id FROM identities WHERE provider = ? AND provider_id = ?", [name, providerId]);
    let id = found.rows[0]?.user_id;

    if (linkUser) {
        if (id && String(id) !== String(linkUser)) return res.status(409).json({ error: "That account is linked to another user." });
        if (!id) await run("INSERT INTO identities (provider, provider_id, user_id) VALUES (?, ?, ?)", [name, providerId, linkUser]);
        return res.json({ linked: name });
    }

    if (!id) {
        const email = profile.email?.toLowerCase() || null;
        if (email && (await run("SELECT id FROM users WHERE email = ?", [email])).rows.length) {
            return res.status(409).json({ error: "You already have an account. Log in with your password, then link this provider." });
        }
        const base = String(profile.name || name).replace(/[^a-zA-Z0-9_]/g, "").slice(0, 13) || name;
        const username = `${base}_${crypto.randomBytes(3).toString("hex")}`;
        // Random values: this account has no usable password
        const created = await run(
            "INSERT INTO users (username, email, password_hash, password_salt) VALUES (?, ?, ?, ?) RETURNING id",
            [username, email, crypto.randomBytes(64).toString("hex"), crypto.randomBytes(16).toString("hex")]);
        id = created.rows[0].id;
        await run("INSERT INTO identities (provider, provider_id, user_id) VALUES (?, ?, ?)", [name, providerId, id]);
        await run("INSERT INTO social_only (user_id) VALUES (?)", [id]);
    }

    const user = (await run("SELECT username FROM users WHERE id = ?", [id])).rows[0];
    res.json({ token: await createSession(id), user: { id: Number(id), username: user.username } });
}

router.post("/oauth/exchange", (req, res) => {
    const pending = take(codes, String(req.body.code));
    if (!pending || pending.nonce !== req.body.nonce) return res.status(400).json({ error: "Login expired. Please try again." });
    const complete = linkUser => finish(pending, linkUser, res).catch(error => {
        console.error("OAuth exchange error:", error);
        res.status(500).json({ error: "Could not complete login." });
    });
    if (!pending.linkUser) return complete(null);
    // Linking needs the same user to still be logged in
    authenticate(req, res, () => String(userId(req)) === String(pending.linkUser)
        ? complete(pending.linkUser)
        : res.status(403).json({ error: "Log in to the same account to link it." }));
});

module.exports = { router };
