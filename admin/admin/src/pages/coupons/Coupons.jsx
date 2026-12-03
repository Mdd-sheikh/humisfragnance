import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Plus, Pencil, Trash2, X, TicketPercent, Copy, RefreshCw } from "lucide-react";
import { Context } from "../../context/Context";
import "./Coupons.css";

const EMPTY = {
    code: "",
    description: "",
    type: "percent",
    value: "",
    maxDiscount: "",
    minOrder: "",
    usageLimit: "",
    expiresAt: "",
    isActive: true,
};

const toDateInput = (v) => (v ? new Date(v).toISOString().slice(0, 10) : "");
const money = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const statusOf = (c) => {
    if (!c.isActive) return { label: "Paused", tone: "off" };
    if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { label: "Expired", tone: "off" };
    if (c.usageLimit > 0 && c.usedCount >= c.usageLimit) return { label: "Used up", tone: "off" };
    return { label: "Live", tone: "live" };
};

const Coupons = () => {
    const { API_URL } = useContext(Context);
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null); // null | "new" | coupon
    const [form, setForm] = useState(EMPTY);
    const [saving, setSaving] = useState(false);
    const [confirmId, setConfirmId] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`${API_URL}/api/coupon`);
            setCoupons(res.data.coupons ?? []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load coupons");
        } finally {
            setLoading(false);
        }
    }, [API_URL]);

    useEffect(() => {
        load();
    }, [load]);

    const openNew = () => {
        setForm(EMPTY);
        setEditing("new");
    };
    const openEdit = (c) => {
        setForm({
            code: c.code,
            description: c.description ?? "",
            type: c.type,
            value: c.value,
            maxDiscount: c.maxDiscount || "",
            minOrder: c.minOrder || "",
            usageLimit: c.usageLimit || "",
            expiresAt: toDateInput(c.expiresAt),
            isActive: c.isActive,
        });
        setEditing(c);
    };

    const set = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
    };

    const save = async (e) => {
        e.preventDefault();
        if (!form.code.trim() || !form.value) {
            toast.error("Code and discount value are required.");
            return;
        }
        setSaving(true);
        try {
            const body = { ...form, code: form.code.trim().toUpperCase() };
            if (editing === "new") await axios.post(`${API_URL}/api/coupon`, body);
            else await axios.put(`${API_URL}/api/coupon/${editing._id}`, body);
            toast.success(editing === "new" ? "Coupon created" : "Coupon updated");
            setEditing(null);
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not save coupon");
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (c) => {
        try {
            await axios.put(`${API_URL}/api/coupon/${c._id}`, { isActive: !c.isActive });
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not update coupon");
        }
    };

    const remove = async (c) => {
        try {
            await axios.delete(`${API_URL}/api/coupon/${c._id}`);
            toast.success("Coupon deleted");
            setConfirmId(null);
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not delete coupon");
        }
    };

    const live = coupons.filter((c) => statusOf(c).tone === "live").length;
    const redemptions = coupons.reduce((n, c) => n + (c.usedCount || 0), 0);

    return (
        <div className="page">
            <div className="page-head">
                <div>
                    <h1 className="page-head__title">Coupons</h1>
                    <p className="page-head__sub">Discount codes customers can apply in their cart. Live codes are advertised on the cart page.</p>
                </div>
                <div className="page-head__actions">
                    <button className="btn" onClick={load} disabled={loading}>
                        <RefreshCw size={15} className={loading ? "spin" : ""} /> Refresh
                    </button>
                    <button className="btn btn--primary" onClick={openNew}>
                        <Plus size={16} /> New coupon
                    </button>
                </div>
            </div>

            <div className="kpi-row">
                <div className="card kpi"><span className="kpi__label">Total coupons</span><span className="kpi__value">{coupons.length}</span></div>
                <div className="card kpi"><span className="kpi__label">Live now</span><span className="kpi__value kpi__value--gold">{live}</span></div>
                <div className="card kpi"><span className="kpi__label">Redemptions</span><span className="kpi__value">{redemptions}</span></div>
            </div>

            {error && <div className="card empty-state" style={{ color: "var(--error)" }}>{error}</div>}
            {!error && loading && coupons.length === 0 && <div className="card empty-state">Loading coupons…</div>}
            {!error && !loading && coupons.length === 0 && (
                <div className="card empty-state">
                    <TicketPercent size={30} />
                    <p>No coupons yet. Create your first offer, e.g. WELCOME10 for 10% off.</p>
                    <button className="btn btn--primary" onClick={openNew}><Plus size={16} /> New coupon</button>
                </div>
            )}

            <div className="coupon-grid">
                {coupons.map((c) => {
                    const st = statusOf(c);
                    return (
                        <article className="card coupon" key={c._id}>
                            <div className="coupon__top">
                                <button
                                    className="coupon__code"
                                    title="Copy code"
                                    onClick={() => {
                                        navigator.clipboard?.writeText(c.code);
                                        toast.info(`Copied ${c.code}`);
                                    }}
                                >
                                    {c.code} <Copy size={12} />
                                </button>
                                <span className={`pill pill--${st.tone === "live" ? "live" : "draft"}`}>{st.label}</span>
                            </div>
                            <p className="coupon__value">
                                {c.type === "percent" ? `${c.value}% off` : `${money(c.value)} off`}
                                {c.type === "percent" && c.maxDiscount > 0 && <small> up to {money(c.maxDiscount)}</small>}
                            </p>
                            {c.description && <p className="coupon__desc">{c.description}</p>}
                            <ul className="coupon__meta">
                                <li>Min order: {c.minOrder > 0 ? money(c.minOrder) : "none"}</li>
                                <li>Used: {c.usedCount}{c.usageLimit > 0 ? ` / ${c.usageLimit}` : ""}</li>
                                <li>Expires: {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-IN") : "never"}</li>
                            </ul>

                            {confirmId === c._id ? (
                                <div className="post-card__confirm">
                                    <span>Delete this coupon?</span>
                                    <button className="btn btn--sm btn--danger" onClick={() => remove(c)}>Delete</button>
                                    <button className="btn btn--sm" onClick={() => setConfirmId(null)}>Cancel</button>
                                </div>
                            ) : (
                                <div className="coupon__actions">
                                    <button className="btn btn--sm" onClick={() => openEdit(c)}><Pencil size={13} /> Edit</button>
                                    <button className="btn btn--sm" onClick={() => toggle(c)}>{c.isActive ? "Pause" : "Activate"}</button>
                                    <button className="icon-action icon-action--danger" onClick={() => setConfirmId(c._id)} aria-label="Delete coupon">
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            )}
                        </article>
                    );
                })}
            </div>

            {editing && (
                <div className="modal" role="dialog" aria-modal="true" aria-label="Coupon form" onMouseDown={(e) => e.target === e.currentTarget && setEditing(null)}>
                    <form className="modal__card" onSubmit={save}>
                        <div className="modal__head">
                            <h2>{editing === "new" ? "New coupon" : `Edit ${editing.code}`}</h2>
                            <button type="button" className="icon-action" onClick={() => setEditing(null)} aria-label="Close"><X size={16} /></button>
                        </div>

                        <div className="modal__grid">
                            <label className="cfield cfield--full">
                                <span>Code</span>
                                <input name="code" value={form.code} onChange={set} placeholder="WELCOME10" maxLength={20} style={{ textTransform: "uppercase" }} />
                            </label>
                            <label className="cfield cfield--full">
                                <span>Description (shown to customers)</span>
                                <input name="description" value={form.description} onChange={set} placeholder="10% off your first order" maxLength={120} />
                            </label>
                            <label className="cfield">
                                <span>Type</span>
                                <select name="type" value={form.type} onChange={set}>
                                    <option value="percent">Percent (%)</option>
                                    <option value="flat">Flat amount (₹)</option>
                                </select>
                            </label>
                            <label className="cfield">
                                <span>{form.type === "percent" ? "Percent off" : "Amount off (₹)"}</span>
                                <input name="value" type="number" min="1" max={form.type === "percent" ? 90 : undefined} value={form.value} onChange={set} />
                            </label>
                            {form.type === "percent" && (
                                <label className="cfield">
                                    <span>Max discount (₹, optional)</span>
                                    <input name="maxDiscount" type="number" min="0" value={form.maxDiscount} onChange={set} />
                                </label>
                            )}
                            <label className="cfield">
                                <span>Minimum order (₹)</span>
                                <input name="minOrder" type="number" min="0" value={form.minOrder} onChange={set} />
                            </label>
                            <label className="cfield">
                                <span>Usage limit (blank = unlimited)</span>
                                <input name="usageLimit" type="number" min="0" value={form.usageLimit} onChange={set} />
                            </label>
                            <label className="cfield">
                                <span>Expires on (optional)</span>
                                <input name="expiresAt" type="date" value={form.expiresAt} onChange={set} />
                            </label>
                            <label className="cfield cfield--check cfield--full">
                                <input name="isActive" type="checkbox" checked={form.isActive} onChange={set} />
                                <span>Active (customers can use it)</span>
                            </label>
                        </div>

                        <div className="modal__actions">
                            <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
                            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? "Saving…" : "Save coupon"}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

export default Coupons;
