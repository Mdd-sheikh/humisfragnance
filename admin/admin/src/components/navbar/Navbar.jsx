import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Menu,
    X,
    Search,
    Bell,
    UserCircle2,
    ClipboardList,
    MessageSquare,
    AlertTriangle,
    LayoutDashboard,
    PackagePlus,
    Boxes,
    Users,
    BookOpen,
    CornerDownLeft,
    ExternalLink,
    LogOut,
    TicketPercent,
} from "lucide-react";
import { Context } from "../../context/Context";
import "./Navbar.css";

// Quick-jump targets for the search palette (Ctrl/Cmd + K)
const PAGES = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, keywords: "home overview stats" },
    { to: "/add-product", label: "Add Product", icon: PackagePlus, keywords: "new create attar perfume" },
    { to: "/productlist", label: "Product Stock", icon: Boxes, keywords: "inventory edit products list" },
    { to: "/orders", label: "Orders", icon: ClipboardList, keywords: "shipping tracking delivery" },
    { to: "/customers", label: "Customers", icon: Users, keywords: "users buyers accounts" },
    { to: "/blog", label: "Journal / Blog", icon: BookOpen, keywords: "posts articles manage" },
    { to: "/blog/new", label: "Write new blog post", icon: BookOpen, keywords: "publish create article" },
    { to: "/coupons", label: "Coupons", icon: TicketPercent, keywords: "discount offers promo codes" },
    { to: "/queries", label: "Customer Queries", icon: MessageSquare, keywords: "messages contact support" },
];

const useClickOutside = (ref, onOutside, active) => {
    useEffect(() => {
        if (!active) return undefined;
        const handler = (e) => {
            if (ref.current && !ref.current.contains(e.target)) onOutside();
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [ref, onOutside, active]);
};

const Navbar = () => {
    const { mobileOpen, setMobileOpen, alerts, refreshAlerts, logout } = useContext(Context);
    const navigate = useNavigate();

    const [menu, setMenu] = useState(null); // "bell" | "profile" | null
    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [cursor, setCursor] = useState(0);
    const searchRef = useRef(null);
    const inputRef = useRef(null);
    const bellRef = useRef(null);
    const profileRef = useRef(null);

    const totalAlerts = alerts.newQueries + alerts.pendingOrders + alerts.lowStock;

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return PAGES;
        return PAGES.filter((p) => `${p.label} ${p.keywords}`.toLowerCase().includes(q));
    }, [query]);

    const closeSearch = () => {
        setSearchOpen(false);
        setQuery("");
        setCursor(0);
    };

    useClickOutside(searchRef, closeSearch, searchOpen);
    useClickOutside(bellRef, () => setMenu((m) => (m === "bell" ? null : m)), menu === "bell");
    useClickOutside(profileRef, () => setMenu((m) => (m === "profile" ? null : m)), menu === "profile");

    // global shortcuts: Ctrl/Cmd+K opens search, Esc closes everything
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setSearchOpen(true);
                setMenu(null);
                setTimeout(() => inputRef.current?.focus(), 0);
            } else if (e.key === "Escape") {
                closeSearch();
                setMenu(null);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const go = (to) => {
        closeSearch();
        setMenu(null);
        navigate(to);
    };

    const onSearchKey = (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setCursor((c) => Math.min(c + 1, results.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setCursor((c) => Math.max(c - 1, 0));
        } else if (e.key === "Enter" && results[cursor]) {
            go(results[cursor].to);
        }
    };

    const alertItems = [
        { to: "/orders", icon: ClipboardList, text: "orders waiting to be shipped", count: alerts.pendingOrders },
        { to: "/queries", icon: MessageSquare, text: "unread customer messages", count: alerts.newQueries },
        { to: "/productlist", icon: AlertTriangle, text: "products low on stock", count: alerts.lowStock },
    ].filter((a) => a.count > 0);

    return (
        <header className="header">
            <div className="header__left">
                <button
                    className="header__icon-btn header__menu-btn"
                    aria-label={mobileOpen ? "Close menu" : "Open menu"}
                    aria-expanded={mobileOpen}
                    onClick={() => setMobileOpen((prev) => !prev)}
                >
                    {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                </button>

                <Link to="/" className="header__brand">
                    <span className="header__logo">
                        Humis<span className="header__logo-accent">.</span>
                    </span>
                    <span className="header__tag">Admin</span>
                </Link>
            </div>

            <div className="header__search" ref={searchRef}>
                <button
                    className="header__search-trigger"
                    onClick={() => {
                        setSearchOpen(true);
                        setTimeout(() => inputRef.current?.focus(), 0);
                    }}
                    aria-label="Search pages"
                    style={{ display: searchOpen ? "none" : undefined }}
                >
                    <Search size={16} />
                    <span>Jump to…</span>
                    <kbd>Ctrl K</kbd>
                </button>

                {searchOpen && (
                    <div className="palette" role="dialog" aria-label="Search pages">
                        <div className="palette__input">
                            <Search size={16} />
                            <input
                                ref={inputRef}
                                value={query}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setCursor(0);
                                }}
                                onKeyDown={onSearchKey}
                                placeholder="Search pages and actions…"
                                autoFocus
                            />
                        </div>
                        <ul className="palette__list">
                            {results.length === 0 && <li className="palette__empty">No matches</li>}
                            {results.map((p, i) => (
                                <li key={p.to}>
                                    <button
                                        className={`palette__item${i === cursor ? " is-active" : ""}`}
                                        onMouseEnter={() => setCursor(i)}
                                        onClick={() => go(p.to)}
                                    >
                                        <p.icon size={16} />
                                        <span>{p.label}</span>
                                        {i === cursor && <CornerDownLeft size={14} className="palette__enter" />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            <div className="header__right">
                <div className="header__menu-wrap" ref={bellRef}>
                    <button
                        className="header__icon-btn"
                        aria-label={`Notifications${totalAlerts ? `, ${totalAlerts} items` : ""}`}
                        aria-expanded={menu === "bell"}
                        onClick={() => {
                            setMenu((m) => (m === "bell" ? null : "bell"));
                            refreshAlerts();
                        }}
                    >
                        <Bell size={19} />
                        {totalAlerts > 0 && <span className="header__dot" />}
                    </button>

                    {menu === "bell" && (
                        <div className="dropdown dropdown--wide">
                            <p className="dropdown__title">Needs your attention</p>
                            {alertItems.length === 0 ? (
                                <p className="dropdown__empty">You're all caught up 🎉</p>
                            ) : (
                                alertItems.map(({ to, icon: Icon, text, count }) => (
                                    <button key={to} className="dropdown__item" onClick={() => go(to)}>
                                        <span className="dropdown__icon"><Icon size={16} /></span>
                                        <span>
                                            <strong>{count}</strong> {text}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>

                <div className="header__menu-wrap" ref={profileRef}>
                    <button
                        className="header__icon-btn header__profile"
                        aria-label="Account menu"
                        aria-expanded={menu === "profile"}
                        onClick={() => setMenu((m) => (m === "profile" ? null : "profile"))}
                    >
                        <UserCircle2 size={26} strokeWidth={1.7} />
                    </button>

                    {menu === "profile" && (
                        <div className="dropdown">
                            <div className="dropdown__head">
                                <strong>Humi's Admin</strong>
                                <span>Signed in</span>
                            </div>
                            <a
                                className="dropdown__item"
                                href="https://humisfragrance.com"
                                target="_blank"
                                rel="noreferrer"
                            >
                                <span className="dropdown__icon"><ExternalLink size={16} /></span>
                                View storefront
                            </a>
                            <button className="dropdown__item" onClick={logout}>
                                <span className="dropdown__icon"><LogOut size={16} /></span>
                                Sign out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Navbar;
