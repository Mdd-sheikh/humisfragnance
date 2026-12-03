import { useContext } from "react";
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    PackagePlus,
    ClipboardList,
    Boxes,
    Users,
    BookOpen,
    TicketPercent,
    MessageSquare,
    ChevronsLeft,
    ChevronsRight,
    ExternalLink,
} from "lucide-react";
import { Context } from "../../context/Context";
import "./Sidebar.css";

// badge: key of the live alert counter shown next to the item
const sections = [
    {
        title: "Overview",
        items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard, end: true }],
    },
    {
        title: "Catalog",
        items: [
            { to: "/add-product", label: "Add Product", icon: PackagePlus },
            { to: "/productlist", label: "Product Stock", icon: Boxes, badge: "lowStock", badgeTone: "danger" },
        ],
    },
    {
        title: "Sales",
        items: [
            { to: "/orders", label: "Orders", icon: ClipboardList, badge: "pendingOrders" },
            { to: "/customers", label: "Customers", icon: Users },
            { to: "/coupons", label: "Coupons", icon: TicketPercent },
        ],
    },
    {
        title: "Content & Support",
        items: [
            { to: "/blog", label: "Journal / Blog", icon: BookOpen },
            { to: "/queries", label: "Customer Queries", icon: MessageSquare, badge: "newQueries" },
        ],
    },
];

const STORE_URL = "https://humisfragrance.com";

const Sidebar = () => {
    const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen, alerts } = useContext(Context);

    return (
        <>
            {mobileOpen && (
                <div className="sidebar__backdrop" onClick={() => setMobileOpen(false)} aria-hidden="true" />
            )}

            <aside
                className={`sidebar${collapsed ? " sidebar--collapsed" : ""}${mobileOpen ? " sidebar--open" : ""}`}
                aria-label="Main navigation"
            >
                <nav className="sidebar__nav">
                    {sections.map((section) => (
                        <div className="sidebar__section" key={section.title}>
                            <p className="sidebar__heading">{section.title}</p>
                            {section.items.map(({ to, label, icon: Icon, end, badge, badgeTone }) => {
                                const count = badge ? alerts[badge] ?? 0 : 0;
                                return (
                                    <NavLink
                                        key={to}
                                        to={to}
                                        end={end}
                                        title={collapsed ? label : undefined}
                                        className={({ isActive }) =>
                                            `sidebar__link${isActive ? " sidebar__link--active" : ""}`
                                        }
                                    >
                                        <Icon size={19} strokeWidth={2} className="sidebar__icon" />
                                        <span className="sidebar__label">{label}</span>
                                        {count > 0 && (
                                            <span
                                                className={`sidebar__badge${badgeTone === "danger" ? " sidebar__badge--danger" : ""}`}
                                                aria-label={`${count} need attention`}
                                            >
                                                {count > 99 ? "99+" : count}
                                            </span>
                                        )}
                                    </NavLink>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className="sidebar__footer">
                    <a
                        className="sidebar__link"
                        href={STORE_URL}
                        target="_blank"
                        rel="noreferrer"
                        title={collapsed ? "View store" : undefined}
                    >
                        <ExternalLink size={19} strokeWidth={2} className="sidebar__icon" />
                        <span className="sidebar__label">View store</span>
                    </a>
                    <button
                        type="button"
                        className="sidebar__link sidebar__collapse"
                        onClick={toggleCollapsed}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        title={collapsed ? "Expand sidebar" : undefined}
                    >
                        {collapsed ? (
                            <ChevronsRight size={19} className="sidebar__icon" />
                        ) : (
                            <ChevronsLeft size={19} className="sidebar__icon" />
                        )}
                        <span className="sidebar__label">Collapse</span>
                    </button>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
