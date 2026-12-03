import crypto from "crypto";
import jwt from "jsonwebtoken";
import { ADMIN_SECRET } from "../middleware/adminAuth.js";

const TOKEN_TTL = "12h";

// Constant-time string comparison (hashes first so lengths always match)
const safeEqual = (a = "", b = "") => {
    const ha = crypto.createHash("sha256").update(String(a)).digest();
    const hb = crypto.createHash("sha256").update(String(b)).digest();
    return crypto.timingSafeEqual(ha, hb);
};

// Tiny in-memory brute-force guard: 8 failed attempts per IP per 15 minutes
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 8;
const fails = new Map(); // ip -> [timestamps]
const recentFails = (ip) => {
    const now = Date.now();
    const list = (fails.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
    fails.set(ip, list);
    return list;
};

/**
 * POST /api/admin/login   body: { email, password }
 * Credentials come from the server environment: ADMIN_EMAIL and ADMIN_PASSWORD.
 */
export const adminLogin = (req, res) => {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        return res.status(503).json({
            success: false,
            message: "Admin login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD on the server.",
        });
    }

    const ip = req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.ip;
    if (recentFails(ip).length >= MAX_FAILS) {
        return res.status(429).json({ success: false, message: "Too many attempts. Try again in a few minutes." });
    }

    const { email, password } = req.body ?? {};
    const emailOk = safeEqual(String(email ?? "").trim().toLowerCase(), ADMIN_EMAIL.trim().toLowerCase());
    const passOk = safeEqual(password ?? "", ADMIN_PASSWORD);

    if (!emailOk || !passOk) {
        recentFails(ip).push(Date.now());
        return res.status(401).json({ success: false, message: "Incorrect email or password" });
    }

    fails.delete(ip);
    const token = jwt.sign({ role: "admin", email: ADMIN_EMAIL }, ADMIN_SECRET(), { expiresIn: TOKEN_TTL });
    res.status(200).json({ success: true, token, admin: { email: ADMIN_EMAIL }, expiresIn: TOKEN_TTL });
};

/** GET /api/admin/me  — lets the panel check a stored token is still valid */
export const adminMe = (req, res) => {
    res.status(200).json({ success: true, admin: { email: req.admin.email } });
};
