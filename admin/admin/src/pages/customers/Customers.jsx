import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { Search, Mail, RefreshCw, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { Context } from "../../context/Context";
import "./Customers.css";

const PAGE_SIZE = 12;

const SORTS = [
    { key: "recent", label: "Newest" },
    { key: "spent", label: "Top spenders" },
    { key: "orders", label: "Most orders" },
];

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const day = (v) =>
    v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
const initials = (name = "") =>
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";

const Customers = () => {
    const { API_URL } = useContext(Context);
    const [customers, setCustomers] = useState([]);
    const [summary, setSummary] = useState({ total: 0, newThisMonth: 0, withOrders: 0 });
    const [search, setSearch] = useState("");
    const [debounced, setDebounced] = useState("");
    const [sort, setSort] = useState("recent");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const id = setTimeout(() => {
            setDebounced(search);
            setPage(1);
        }, 300);
        return () => clearTimeout(id);
    }, [search]);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`${API_URL}/api/dashboard/customers`, {
                params: { search: debounced || undefined, sort, page, limit: PAGE_SIZE },
            });
            setCustomers(res.data.customers ?? []);
            setSummary(res.data.summary ?? { total: 0, newThisMonth: 0, withOrders: 0 });
            setTotalPages(res.data.pagination?.totalPages || 1);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load customers");
        } finally {
            setLoading(false);
        }
    }, [API_URL, debounced, sort, page]);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <div className="page">
            <div className="page-head">
                <div>
                    <h1 className="page-head__title">Customers</h1>
                    <p className="page-head__sub">Everyone who has created an account, with their order history.</p>
                </div>
                <button className="btn" onClick={load} disabled={loading}>
                    <RefreshCw size={15} className={loading ? "spin" : ""} /> Refresh
                </button>
            </div>

            <div className="kpi-row">
                <div className="card kpi">
                    <span className="kpi__label">Total customers</span>
                    <span className="kpi__value">{summary.total}</span>
                </div>
                <div className="card kpi">
                    <span className="kpi__label">Joined last 30 days</span>
                    <span className="kpi__value kpi__value--gold">{summary.newThisMonth}</span>
                </div>
                <div className="card kpi">
                    <span className="kpi__label">Have ordered</span>
                    <span className="kpi__value">{summary.withOrders}</span>
                </div>
            </div>

            <div className="toolbar">
                <label className="sbox">
                    <Search size={16} />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name or email"
                        aria-label="Search customers"
                    />
                </label>
                <div className="segmented" role="tablist" aria-label="Sort customers">
                    {SORTS.map((s) => (
                        <button
                            key={s.key}
                            role="tab"
                            aria-selected={sort === s.key}
                            className={`segmented__btn ${sort === s.key ? "is-active" : ""}`}
                            onClick={() => {
                                setSort(s.key);
                                setPage(1);
                            }}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>

            {error && <div className="card empty-state" style={{ color: "var(--error)" }}>{error}</div>}

            {!error && (
                <div className="card customers">
                    <div className="customers__row customers__row--head">
                        <span>Customer</span>
                        <span>Orders</span>
                        <span>Total spent</span>
                        <span>Last order</span>
                        <span>Joined</span>
                    </div>

                    {loading && customers.length === 0 && <div className="empty-state">Loading customers…</div>}
                    {!loading && customers.length === 0 && (
                        <div className="empty-state">
                            <Users size={28} />
                            <p>No customers found.</p>
                        </div>
                    )}

                    {customers.map((c) => (
                        <div className="customers__row" key={c._id}>
                            <div className="customers__who">
                                <span className="customers__avatar">{initials(c.username)}</span>
                                <div>
                                    <p className="customers__name">{c.username}</p>
                                    <a className="customers__email" href={`mailto:${c.email}`}>
                                        <Mail size={12} /> {c.email}
                                    </a>
                                </div>
                            </div>
                            <span data-label="Orders">{c.orders}</span>
                            <span data-label="Spent" className="customers__spent">{money(c.totalSpent)}</span>
                            <span data-label="Last order">{day(c.lastOrderAt)}</span>
                            <span data-label="Joined">{day(c.joinedAt)}</span>
                        </div>
                    ))}
                </div>
            )}

            {totalPages > 1 && (
                <div className="pager">
                    <button className="btn btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                        <ChevronLeft size={14} /> Prev
                    </button>
                    <span>Page {page} of {totalPages}</span>
                    <button className="btn btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                        Next <ChevronRight size={14} />
                    </button>
                </div>
            )}
        </div>
    );
};

export default Customers;
