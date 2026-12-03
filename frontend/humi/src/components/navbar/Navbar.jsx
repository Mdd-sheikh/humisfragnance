import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import {
    FiMenu,
    FiX,
    FiShoppingBag,
    FiHeart,
    FiSearch,
    FiUser,
    FiLogOut,
    FiLogIn,
    FiPackage,
    FiChevronDown,
    FiChevronRight,
    FiSettings,
    FiHome,
    FiGift,
    FiInfo,
    FiBookOpen,
    FiHelpCircle,
    FiMessageCircle,
} from "react-icons/fi";

import "./Navbar.css";
import "./MobileDrawer.css";
import { Assets } from "../../assets/Assests";
import { Context } from "../../context/Context";

const MAIN_LINKS = [
    { to: "/", label: "Home", icon: FiHome, end: true },
    { to: "/shop", label: "Shop", icon: FiShoppingBag },
    { to: "/gift", label: "Gift sets", icon: FiGift },
    { to: "/blog", label: "Journal", icon: FiBookOpen },
    { to: "/about", label: "About", icon: FiInfo },
    { to: "/contact", label: "Support", icon: FiHelpCircle },
];

const WHATSAPP = "https://wa.me/917439553142?text=" + encodeURIComponent("Hi Humi's, I need some help.");

// The login token is a JWT; its payload carries the email, which is enough to greet the shopper
// in the drawer without an extra API call.
const emailFromToken = (token) => {
    try {
        return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email || "";
    } catch {
        return "";
    }
};

function Navbar({ setIsAuthOpen }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const { cartCount, token, handleLogout, wishlistIds } = useContext(Context);
    const navigate = useNavigate();
    const location = useLocation();
    const drawerRef = useRef(null);
    const menuBtnRef = useRef(null);

    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const email = useMemo(() => (token ? emailFromToken(token) : ""), [token]);
    const displayName = email ? email.split("@")[0] : "";
    const wishlistCount = wishlistIds?.length || 0;

    const closeMenu = () => {
        setMenuOpen(false);
        setProfileOpen(false);
    };

    const handleLogoutClick = () => {
        handleLogout();
        closeMenu();
        navigate("/");
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const q = searchQuery.trim();
        if (!q) return;
        navigate(`/shop?search=${encodeURIComponent(q)}`);
        setSearchOpen(false);
        setSearchQuery("");
        closeMenu();
    };

    useEffect(() => {
        const onScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // close the drawer whenever the page changes
    useEffect(() => {
        setMenuOpen(false);
        setProfileOpen(false);
    }, [location.pathname, location.search]);

    // drawer: lock page scroll, Esc to close, move focus in and back out
    useEffect(() => {
        if (!menuOpen) return undefined;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
        document.addEventListener("keydown", onKey);
        drawerRef.current?.querySelector("a, button")?.focus();
        const btn = menuBtnRef.current;
        return () => {
            document.body.style.overflow = prevOverflow;
            document.removeEventListener("keydown", onKey);
            btn?.focus();
        };
    }, [menuOpen]);

    return (
        <>
            <header className={`navbar ${isScrolled ? "navbar-scrolled" : ""}`}>
                <div className="navbar-container">
                    {/* Mobile menu button */}
                    <button
                        ref={menuBtnRef}
                        className="menu-btn"
                        onClick={() => setMenuOpen(true)}
                        aria-label="Open menu"
                        aria-expanded={menuOpen}
                        aria-controls="mobile-drawer"
                    >
                        <FiMenu />
                    </button>

                    <Link to="/" className="logo">
                        <img src={Assets.logo} alt="Humi's Fragrance" />
                    </Link>

                    <nav className="desktop-nav" aria-label="Main">
                        <NavLink to="/">Home</NavLink>
                        <NavLink to="/shop">Shop</NavLink>
                        <NavLink to="/gift">Gift</NavLink>
                        <NavLink to="/about">About</NavLink>
                        <NavLink to="/contact">Support</NavLink>
                    </nav>

                    <div className="right-section">
                        <button className="icon-btn" onClick={() => setSearchOpen((v) => !v)} aria-label="Search">
                            <FiSearch />
                        </button>

                        <Link to="/settings?tab=wishlist" className="icon-btn nav-wish" aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ""}`}>
                            <FiHeart />
                            {wishlistCount > 0 && <span className="cart-count">{wishlistCount}</span>}
                        </Link>

                        <Link to="/cart" className="icon-btn cart-btn" aria-label={`Bag, ${cartCount} items`}>
                            <FiShoppingBag />
                            <span className="cart-count">{cartCount}</span>
                        </Link>

                        {!token ? (
                            <button className="login-btn" onClick={() => setIsAuthOpen(true)}>
                                Login
                            </button>
                        ) : (
                            <div className="profile">
                                <button className="profile-btn" onClick={() => setProfileOpen(!profileOpen)} aria-expanded={profileOpen} aria-label="Account menu">
                                    <FiUser />
                                    <FiChevronDown />
                                </button>

                                {profileOpen && (
                                    <div className="profile-dropdown">
                                        <Link to="/settings" onClick={() => setProfileOpen(false)}>
                                            <FiUser /> Account
                                        </Link>
                                        <Link to="/orders" onClick={() => setProfileOpen(false)}>
                                            <FiPackage /> Orders
                                        </Link>
                                        <Link to="/settings?tab=wishlist" onClick={() => setProfileOpen(false)}>
                                            <FiHeart /> Wishlist
                                        </Link>
                                        <Link to="/settings" onClick={() => setProfileOpen(false)}>
                                            <FiSettings /> Settings
                                        </Link>
                                        <button onClick={handleLogoutClick}>
                                            <FiLogOut /> Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Search bar */}
            {searchOpen && (
                <div className="search-bar-wrapper">
                    <form className="search-bar" onSubmit={handleSearchSubmit} role="search">
                        <FiSearch className="search-bar-icon" />
                        <input
                            type="search"
                            placeholder="Search fragrances, e.g. citrus, oud…"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoFocus
                            aria-label="Search fragrances"
                        />
                        <button
                            type="button"
                            className="search-close-btn"
                            onClick={() => {
                                setSearchOpen(false);
                                setSearchQuery("");
                            }}
                            aria-label="Close search"
                        >
                            <FiX />
                        </button>
                    </form>
                </div>
            )}

            {/* ---------------- Mobile drawer ---------------- */}
            <div className={`md-overlay${menuOpen ? " is-open" : ""}`} onClick={closeMenu} aria-hidden="true" />

            <aside
                id="mobile-drawer"
                ref={drawerRef}
                className={`md${menuOpen ? " is-open" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                aria-hidden={!menuOpen}
                inert={!menuOpen}
            >
                <div className="md-top">
                    <Link to="/" className="md-logo" onClick={closeMenu}>
                        <img src={Assets.logo} alt="Humi's Fragrance" />
                    </Link>
                    <button className="md-close" onClick={closeMenu} aria-label="Close menu">
                        <FiX />
                    </button>
                </div>

                {/* greeting / login card */}
                {token ? (
                    <Link to="/settings" className="md-user" onClick={closeMenu}>
                        <span className="md-avatar" aria-hidden="true">{(displayName[0] || "H").toUpperCase()}</span>
                        <span className="md-user__text">
                            <b>Welcome back{displayName ? `, ${displayName}` : ""}</b>
                            <small>{email || "Manage your account"}</small>
                        </span>
                        <FiChevronRight />
                    </Link>
                ) : (
                    <div className="md-guest">
                        <p>Sign in to track orders, save favourites and check out faster.</p>
                        <button
                            type="button"
                            onClick={() => {
                                closeMenu();
                                setIsAuthOpen(true);
                            }}
                        >
                            <FiLogIn /> Login / Sign up
                        </button>
                    </div>
                )}

                <div className="md-scroll">
                    <nav className="md-section" aria-label="Browse">
                        <p className="md-heading">Browse</p>
                        {MAIN_LINKS.map(({ to, label, icon: Icon, end }) => (
                            <NavLink key={to} to={to} end={end} onClick={closeMenu} className={({ isActive }) => `md-link${isActive ? " is-active" : ""}`}>
                                <Icon />
                                <span>{label}</span>
                                <FiChevronRight className="md-link__arrow" />
                            </NavLink>
                        ))}
                    </nav>

                    <nav className="md-section" aria-label="Your account">
                        <p className="md-heading">Your account</p>
                        <NavLink to="/cart" onClick={closeMenu} className={({ isActive }) => `md-link${isActive ? " is-active" : ""}`}>
                            <FiShoppingBag />
                            <span>My bag</span>
                            {cartCount > 0 && <em className="md-badge">{cartCount}</em>}
                        </NavLink>
                        <Link to="/settings?tab=wishlist" onClick={closeMenu} className="md-link">
                            <FiHeart />
                            <span>Wishlist</span>
                            {wishlistCount > 0 && <em className="md-badge">{wishlistCount}</em>}
                        </Link>
                        {token && (
                            <>
                                <NavLink to="/orders" onClick={closeMenu} className={({ isActive }) => `md-link${isActive ? " is-active" : ""}`}>
                                    <FiPackage />
                                    <span>My orders</span>
                                    <FiChevronRight className="md-link__arrow" />
                                </NavLink>
                                <NavLink to="/settings" end onClick={closeMenu} className={({ isActive }) => `md-link${isActive && !location.search ? " is-active" : ""}`}>
                                    <FiSettings />
                                    <span>Settings</span>
                                    <FiChevronRight className="md-link__arrow" />
                                </NavLink>
                            </>
                        )}
                    </nav>
                </div>

                <div className="md-foot">
                    <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="md-help">
                        <FiMessageCircle />
                        <span>
                            <b>Need help?</b>
                            <small>Chat with us on WhatsApp</small>
                        </span>
                    </a>
                    {token && (
                        <button type="button" className="md-logout" onClick={handleLogoutClick}>
                            <FiLogOut /> Log out
                        </button>
                    )}
                </div>
            </aside>
        </>
    );
}

export default Navbar;
