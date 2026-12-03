import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";

export const Context = createContext(null);

const readStored = (key, fallback) => {
    try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v;
    } catch {
        return fallback;
    }
};

const TOKEN_KEY = "adminToken";
const readToken = () => {
    try { return localStorage.getItem(TOKEN_KEY) || null; } catch { return null; }
};

// Set VITE_API_URL (e.g. http://localhost:5000) in admin/admin/.env.local to point the panel at a local backend
const API_URL = import.meta.env.VITE_API_URL || "https://humisfragnance-6.onrender.com";

// Registered once at module level (not in an effect) so it is already active when child pages
// fire their first requests: attach the admin token to every call to our API, and signal a
// sign-out if the server says the token is no longer valid.
axios.interceptors.request.use((config) => {
    const token = readToken();
    if (token && config.url?.startsWith(API_URL)) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
axios.interceptors.response.use(
    (r) => r,
    (err) => {
        const url = err.config?.url || "";
        if (err.response?.status === 401 && url.startsWith(API_URL) && !url.endsWith("/api/admin/login")) {
            window.dispatchEvent(new Event("admin:unauthorized"));
        }
        return Promise.reject(err);
    }
);

const Contextprovider = ({ children }) => {
    // ---- admin session ----
    const [adminToken, setAdminToken] = useState(readToken);
    const [authChecked, setAuthChecked] = useState(!readToken()); // true once a stored token was verified

    const logout = useCallback(() => {
        try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
        setAdminToken(null);
    }, []);

    const login = useCallback(async (email, password) => {
        const res = await axios.post(`${API_URL}/api/admin/login`, { email, password });
        try { localStorage.setItem(TOKEN_KEY, res.data.token); } catch { /* ignore */ }
        setAdminToken(res.data.token);
        setAuthChecked(true);
    }, [API_URL]);

    // the module-level interceptor below fires this when the server rejects our token
    useEffect(() => {
        window.addEventListener("admin:unauthorized", logout);
        return () => window.removeEventListener("admin:unauthorized", logout);
    }, [logout]);

    // verify a stored token once on load
    useEffect(() => {
        if (!adminToken || authChecked) return;
        axios.get(`${API_URL}/api/admin/me`).catch(() => {}).finally(() => setAuthChecked(true));
    }, [adminToken, authChecked, API_URL]);

    // ---- layout state (sidebar) ----
    const [collapsed, setCollapsed] = useState(() => readStored("admin.sidebar.collapsed", "0") === "1");
    const [mobileOpen, setMobileOpen] = useState(false);

    const toggleCollapsed = useCallback(() => {
        setCollapsed((prev) => {
            const next = !prev;
            try { localStorage.setItem("admin.sidebar.collapsed", next ? "1" : "0"); } catch { /* ignore */ }
            return next;
        });
    }, []);

    // ---- alerts shown as badges in the sidebar / bell in the navbar ----
    const [alerts, setAlerts] = useState({ newQueries: 0, pendingOrders: 0, lowStock: 0 });

    const refreshAlerts = useCallback(async () => {
        if (!readToken()) return;
        try {
            const res = await axios.get(`${API_URL}/api/dashboard/alerts`);
            if (res.data?.alerts) setAlerts(res.data.alerts);
        } catch {
            /* badges are best-effort */
        }
    }, [API_URL]);

    useEffect(() => {
        if (!adminToken) return undefined;
        refreshAlerts();
        const id = setInterval(refreshAlerts, 60000);
        return () => clearInterval(id);
    }, [refreshAlerts, adminToken]);

    const value = useMemo(
        () => ({
            API_URL, adminToken, authChecked, login, logout,
            collapsed, toggleCollapsed, mobileOpen, setMobileOpen, alerts, refreshAlerts,
        }),
        [adminToken, authChecked, login, logout, collapsed, toggleCollapsed, mobileOpen, alerts, refreshAlerts]
    );

    return <Context.Provider value={value}>{children}</Context.Provider>;
};

export default Contextprovider;
