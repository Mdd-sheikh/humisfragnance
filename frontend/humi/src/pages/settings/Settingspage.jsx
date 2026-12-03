import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import {
    FiUser,
    FiMapPin,
    FiHeart,
    FiLock,
    FiBell,
    FiHelpCircle,
    FiCamera,
    FiTrash2,
    FiEdit2,
    FiPlus,
    FiEye,
    FiEyeOff,
    FiCheck,
    FiPackage,
    FiShoppingBag,
    FiMessageCircle,
    FiLogOut,
    FiAlertTriangle,
    FiLoader,
} from "react-icons/fi";
import "./Settingspage.css";
import { Context } from "../../context/Context";
import { formatINR } from "../../utils/product";
import { EMPTY_ADDRESS, cleanPhone, passwordStrength, validateAddress } from "../../utils/address";

const TABS = [
    { id: "profile", label: "Profile", icon: FiUser },
    { id: "addresses", label: "Addresses", icon: FiMapPin },
    { id: "wishlist", label: "Wishlist", icon: FiHeart },
    { id: "security", label: "Security", icon: FiLock },
    { id: "preferences", label: "Notifications", icon: FiBell },
    { id: "help", label: "Help", icon: FiHelpCircle },
];

const initialsOf = (name = "", email = "") =>
    (name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join("") || email[0] || "H").toUpperCase();

export default function Settingspage() {
    const { API_URL, token } = useContext(Context);
    const [params, setParams] = useSearchParams();
    const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "profile";

    const [me, setMe] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const auth = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

    const loadMe = useCallback(async () => {
        setError("");
        try {
            const res = await axios.get(`${API_URL}/account/me`, auth);
            setMe(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "We couldn't load your account. Please try again.");
        } finally {
            setLoading(false);
        }
    }, [API_URL, auth]);

    useEffect(() => {
        document.title = "Account settings | Humi's Fragrance";
        loadMe();
    }, [loadMe]);

    // These are handed to child sections that use them as effect dependencies, so they must keep
    // the same identity between renders (a new function each render would re-trigger their fetches forever).
    const patchMe = useCallback((partial) => setMe((prev) => ({ ...prev, ...partial })), []);
    const setStat = useCallback((key, value) => setMe((prev) => ({ ...prev, stats: { ...prev.stats, [key]: value } })), []);
    const setAddressCount = useCallback((n) => setStat("addresses", n), [setStat]);
    const setWishlistCount = useCallback((n) => setStat("wishlist", n), [setStat]);
    const go = (id) => setParams({ tab: id }, { replace: true });

    if (loading) {
        return (
            <div className="st">
                <div className="st-skel" aria-busy="true"><div className="st-skel__hero" /><div className="st-skel__body" /></div>
            </div>
        );
    }

    if (error || !me) {
        return (
            <div className="st">
                <div className="st-card st-error">
                    <FiAlertTriangle size={28} />
                    <p>{error || "Something went wrong."}</p>
                    <button className="st-btn st-btn--primary" onClick={() => { setLoading(true); loadMe(); }}>Try again</button>
                </div>
            </div>
        );
    }

    const fullName = [me.profile.firstName, me.profile.lastName].filter(Boolean).join(" ");
    const memberSince = new Date(me.user.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

    return (
        <div className="st">
            {/* ---------------- header ---------------- */}
            <header className="st-hero">
                <span className="st-avatar st-avatar--lg">
                    {me.profile.avatarUrl ? <img src={me.profile.avatarUrl} alt="" /> : initialsOf(fullName, me.user.email)}
                </span>
                <div className="st-hero__text">
                    <h1>{fullName || "Your account"}</h1>
                    <p>{me.user.email}</p>
                    <small>Member since {memberSince}</small>
                </div>
                <ul className="st-stats">
                    <li><Link to="/orders"><b>{me.stats.orders}</b><span>Orders</span></Link></li>
                    <li><button type="button" onClick={() => go("addresses")}><b>{me.stats.addresses}</b><span>Addresses</span></button></li>
                    <li><button type="button" onClick={() => go("wishlist")}><b>{me.stats.wishlist}</b><span>Wishlist</span></button></li>
                </ul>
            </header>

            <div className="st-layout">
                {/* ---------------- tabs: sidebar on desktop, scrollable pills on phones ---------------- */}
                <nav className="st-nav" aria-label="Account sections">
                    <div className="st-nav__scroll" role="tablist">
                        {TABS.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                role="tab"
                                aria-selected={tab === id}
                                className={`st-tab${tab === id ? " is-active" : ""}`}
                                onClick={() => go(id)}
                                ref={(el) => tab === id && el?.scrollIntoView?.({ inline: "center", block: "nearest" })}
                            >
                                <Icon /> <span>{label}</span>
                                {id === "wishlist" && me.stats.wishlist > 0 && <em>{me.stats.wishlist}</em>}
                            </button>
                        ))}
                    </div>
                </nav>

                <main className="st-panel" role="tabpanel">
                    {tab === "profile" && <ProfileSection me={me} auth={auth} api={API_URL} patchMe={patchMe} />}
                    {tab === "addresses" && <AddressSection auth={auth} api={API_URL} setCount={setAddressCount} />}
                    {tab === "wishlist" && <WishlistSection auth={auth} api={API_URL} setCount={setWishlistCount} />}
                    {tab === "security" && <SecuritySection auth={auth} api={API_URL} />}
                    {tab === "preferences" && <PreferencesSection me={me} auth={auth} api={API_URL} patchMe={patchMe} />}
                    {tab === "help" && <HelpSection />}
                </main>
            </div>
        </div>
    );
}

/* ============================================================
   Shared bits
   ============================================================ */

function SectionHead({ title, text, action }) {
    return (
        <div className="st-head">
            <div>
                <h2>{title}</h2>
                {text && <p>{text}</p>}
            </div>
            {action}
        </div>
    );
}

function Field({ label, error, hint, full, children }) {
    return (
        <label className={`st-field${full ? " st-field--full" : ""}${error ? " has-error" : ""}`}>
            <span>{label}</span>
            {children}
            {hint && !error && <small>{hint}</small>}
            {error && <em role="alert">{error}</em>}
        </label>
    );
}

const errMsg = (err, fallback) => err.response?.data?.message || fallback;

/* ============================================================
   Profile
   ============================================================ */

function ProfileSection({ me, auth, api, patchMe }) {
    const base = me.profile;
    const [form, setForm] = useState({
        firstName: base.firstName,
        lastName: base.lastName,
        phone: base.phone,
        dob: base.dob,
        gender: base.gender,
    });
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState("");
    const [removeAvatar, setRemoveAvatar] = useState(false);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const fileRef = useRef(null);

    useEffect(() => () => avatarPreview && URL.revokeObjectURL(avatarPreview), [avatarPreview]);

    const dirty =
        Object.keys(form).some((k) => form[k] !== base[k]) || !!avatarFile || removeAvatar;

    const shownAvatar = removeAvatar ? "" : avatarPreview || base.avatarUrl;
    const name = [form.firstName, form.lastName].filter(Boolean).join(" ");

    const set = (e) => {
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
        setErrors((er) => ({ ...er, [e.target.name]: undefined }));
    };

    const pickFile = (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast.error("Choose a JPG, PNG or WebP image.");
        if (file.size > 4 * 1024 * 1024) return toast.error("Photo must be under 4 MB.");
        setAvatarFile(file);
        setRemoveAvatar(false);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const validate = () => {
        const next = {};
        if (!form.firstName.trim()) next.firstName = "Please enter your first name.";
        if (form.phone.trim() && !/^[0-9+\-\s]{7,15}$/.test(form.phone.trim())) next.phone = "That phone number doesn't look right.";
        if (form.dob && new Date(form.dob) > new Date()) next.dob = "Date of birth can't be in the future.";
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const save = async (e) => {
        e.preventDefault();
        if (!validate()) return;
        setSaving(true);
        try {
            const body = new FormData();
            Object.entries(form).forEach(([k, v]) => body.append(k, v ?? ""));
            if (avatarFile) body.append("avatar", avatarFile);
            if (removeAvatar) body.append("removeAvatar", "true");

            const res = await axios.put(`${api}/account/profile`, body, auth);
            patchMe({ profile: res.data.profile });
            setAvatarFile(null);
            setAvatarPreview("");
            setRemoveAvatar(false);
            toast.success("Profile updated");
        } catch (err) {
            toast.error(errMsg(err, "Couldn't save your profile"));
        } finally {
            setSaving(false);
        }
    };

    const reset = () => {
        setForm({ firstName: base.firstName, lastName: base.lastName, phone: base.phone, dob: base.dob, gender: base.gender });
        setAvatarFile(null);
        setAvatarPreview("");
        setRemoveAvatar(false);
        setErrors({});
    };

    return (
        <form className="st-card" onSubmit={save} noValidate>
            <SectionHead title="Personal details" text="This information is used for your orders and delivery updates." />

            <div className="st-photo">
                <span className="st-avatar st-avatar--xl">
                    {shownAvatar ? <img src={shownAvatar} alt="Your profile photo" /> : initialsOf(name, me.user.email)}
                </span>
                <div className="st-photo__actions">
                    <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} hidden />
                    <button type="button" className="st-btn" onClick={() => fileRef.current?.click()}>
                        <FiCamera /> {shownAvatar ? "Change photo" : "Upload photo"}
                    </button>
                    {shownAvatar && (
                        <button type="button" className="st-btn st-btn--ghost" onClick={() => { setRemoveAvatar(true); setAvatarFile(null); setAvatarPreview(""); }}>
                            Remove
                        </button>
                    )}
                    <small>JPG, PNG or WebP · up to 4 MB</small>
                </div>
            </div>

            <div className="st-grid">
                <Field label="First name" error={errors.firstName}>
                    <input name="firstName" value={form.firstName} onChange={set} autoComplete="given-name" maxLength={60} />
                </Field>
                <Field label="Last name">
                    <input name="lastName" value={form.lastName} onChange={set} autoComplete="family-name" maxLength={60} />
                </Field>
                <Field label="Email" hint="Your login email can't be changed here." full>
                    <input value={me.user.email} readOnly disabled />
                </Field>
                <Field label="Mobile number" error={errors.phone}>
                    <input name="phone" type="tel" inputMode="tel" value={form.phone} onChange={set} autoComplete="tel" placeholder="98765 43210" />
                </Field>
                <Field label="Date of birth" error={errors.dob}>
                    <input name="dob" type="date" value={form.dob} onChange={set} max={new Date().toISOString().slice(0, 10)} autoComplete="bday" />
                </Field>
                <div className="st-field st-field--full">
                    <span>Gender</span>
                    <div className="st-seg" role="radiogroup" aria-label="Gender">
                        {[["female", "Female"], ["male", "Male"], ["other", "Other"], ["", "Prefer not to say"]].map(([v, l]) => (
                            <label key={l} className={form.gender === v ? "is-on" : ""}>
                                <input type="radio" name="gender" value={v} checked={form.gender === v} onChange={set} />
                                {l}
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            <div className="st-actions">
                {dirty && <button type="button" className="st-btn st-btn--ghost" onClick={reset} disabled={saving}>Discard</button>}
                <button type="submit" className="st-btn st-btn--primary" disabled={!dirty || saving}>
                    {saving ? <><FiLoader className="st-spin" /> Saving…</> : "Save changes"}
                </button>
            </div>
        </form>
    );
}

/* ============================================================
   Addresses
   ============================================================ */

function AddressSection({ auth, api, setCount }) {
    const [list, setList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(null); // null | "new" | address
    const [form, setForm] = useState(EMPTY_ADDRESS);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [confirmId, setConfirmId] = useState(null);
    const [busyId, setBusyId] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await axios.get(`${api}/personal/address/getaddress`, auth);
            const items = (res.data.data || []).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
            setList(items);
            setCount(items.length);
        } catch (err) {
            toast.error(errMsg(err, "Couldn't load your addresses"));
        } finally {
            setLoading(false);
        }
    }, [api, auth, setCount]);

    useEffect(() => {
        load();
    }, [load]);

    const openNew = () => {
        setForm({ ...EMPTY_ADDRESS, isDefault: list.length === 0 });
        setErrors({});
        setEditing("new");
    };
    const openEdit = (a) => {
        setForm({
            label: a.label || "Home", fullName: a.fullName, phone: a.phone, addressLine1: a.addressLine1,
            city: a.city, state: a.state, postalCode: a.postalCode, country: a.country || "India", isDefault: a.isDefault,
        });
        setErrors({});
        setEditing(a);
    };
    const set = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
        setErrors((er) => ({ ...er, [name]: undefined }));
    };

    const save = async (e) => {
        e.preventDefault();
        const problems = validateAddress(form);
        setErrors(problems);
        if (Object.keys(problems).length) return;
        setSaving(true);
        try {
            const body = { ...form, phone: cleanPhone(form.phone) };
            if (editing === "new") {
                await axios.post(`${api}/personal/address/addtoaddress`, body, auth);
                toast.success("Address added");
            } else {
                await axios.put(`${api}/personal/address/updateaddress/${editing._id}`, body, auth);
                if (form.isDefault && !editing.isDefault) await axios.put(`${api}/personal/address/setdefault/${editing._id}`, {}, auth);
                toast.success("Address updated");
            }
            setEditing(null);
            await load();
        } catch (err) {
            toast.error(errMsg(err, "Couldn't save the address"));
        } finally {
            setSaving(false);
        }
    };

    const makeDefault = async (a) => {
        setBusyId(a._id);
        try {
            await axios.put(`${api}/personal/address/setdefault/${a._id}`, {}, auth);
            toast.success("Default address updated");
            await load();
        } catch (err) {
            toast.error(errMsg(err, "Couldn't update the default address"));
        } finally {
            setBusyId(null);
        }
    };

    const remove = async (a) => {
        setBusyId(a._id);
        try {
            await axios.delete(`${api}/personal/address/deleteaddress/${a._id}`, auth);
            toast.success("Address deleted");
            setConfirmId(null);
            await load();
        } catch (err) {
            toast.error(errMsg(err, "Couldn't delete the address"));
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="st-card">
            <SectionHead
                title="Saved addresses"
                text="Choose one at checkout, or set a default to speed things up."
                action={!editing && <button className="st-btn st-btn--primary" onClick={openNew}><FiPlus /> Add address</button>}
            />

            {loading ? (
                <div className="st-list-skel"><div /><div /></div>
            ) : (
                <>
                    {list.length === 0 && !editing && (
                        <div className="st-empty">
                            <FiMapPin size={30} />
                            <p>You haven't saved an address yet.</p>
                            <button className="st-btn st-btn--primary" onClick={openNew}><FiPlus /> Add your first address</button>
                        </div>
                    )}

                    <ul className="st-addresses">
                        {list.map((a) => (
                            <li key={a._id} className={`st-address${a.isDefault ? " is-default" : ""}`}>
                                <div className="st-address__top">
                                    <b>{a.label || "Address"}</b>
                                    {a.isDefault && <span className="st-pill">Default</span>}
                                </div>
                                <p><strong>{a.fullName}</strong></p>
                                <p>{a.addressLine1}</p>
                                <p>{a.city}, {a.state} {a.postalCode}</p>
                                <p className="st-muted">{a.country} · {a.phone}</p>

                                {confirmId === a._id ? (
                                    <div className="st-confirm">
                                        <span>Delete this address?</span>
                                        <button className="st-btn st-btn--danger st-btn--sm" onClick={() => remove(a)} disabled={busyId === a._id}>Delete</button>
                                        <button className="st-btn st-btn--sm" onClick={() => setConfirmId(null)}>Cancel</button>
                                    </div>
                                ) : (
                                    <div className="st-address__actions">
                                        <button className="st-btn st-btn--sm" onClick={() => openEdit(a)}><FiEdit2 /> Edit</button>
                                        {!a.isDefault && (
                                            <button className="st-btn st-btn--sm" onClick={() => makeDefault(a)} disabled={busyId === a._id}>Set as default</button>
                                        )}
                                        <button className="st-icon-btn" onClick={() => setConfirmId(a._id)} aria-label={`Delete ${a.label || "address"}`}><FiTrash2 /></button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>

                    {editing && (
                        <form className="st-subform" onSubmit={save} noValidate>
                            <h3>{editing === "new" ? "New address" : "Edit address"}</h3>
                            <div className="st-seg st-seg--labels" role="radiogroup" aria-label="Address label">
                                {["Home", "Office", "Other"].map((l) => (
                                    <label key={l} className={form.label === l ? "is-on" : ""}>
                                        <input type="radio" name="label" value={l} checked={form.label === l} onChange={set} />
                                        {l}
                                    </label>
                                ))}
                            </div>
                            <div className="st-grid">
                                <Field label="Full name" error={errors.fullName}><input name="fullName" value={form.fullName} onChange={set} autoComplete="name" /></Field>
                                <Field label="Mobile number" error={errors.phone}><input name="phone" type="tel" inputMode="tel" value={form.phone} onChange={set} autoComplete="tel" /></Field>
                                <Field label="Address (house, street, area)" error={errors.addressLine1} full><input name="addressLine1" value={form.addressLine1} onChange={set} autoComplete="address-line1" /></Field>
                                <Field label="City" error={errors.city}><input name="city" value={form.city} onChange={set} autoComplete="address-level2" /></Field>
                                <Field label="State" error={errors.state}><input name="state" value={form.state} onChange={set} autoComplete="address-level1" /></Field>
                                <Field label="PIN / postal code" error={errors.postalCode}><input name="postalCode" inputMode="numeric" value={form.postalCode} onChange={set} autoComplete="postal-code" maxLength={form.country === "India" ? 6 : 10} /></Field>
                                <Field label="Country">
                                    <select name="country" value={form.country} onChange={set}>
                                        {["India", "United States", "Canada", "United Kingdom", "Australia"].map((c) => <option key={c}>{c}</option>)}
                                    </select>
                                </Field>
                            </div>
                            <label className="st-check">
                                <input type="checkbox" name="isDefault" checked={form.isDefault} onChange={set} disabled={editing !== "new" && editing.isDefault} />
                                <span>Use as my default address</span>
                            </label>
                            <div className="st-actions">
                                <button type="button" className="st-btn st-btn--ghost" onClick={() => setEditing(null)}>Cancel</button>
                                <button type="submit" className="st-btn st-btn--primary" disabled={saving}>{saving ? "Saving…" : "Save address"}</button>
                            </div>
                        </form>
                    )}
                </>
            )}
        </section>
    );
}

/* ============================================================
   Wishlist
   ============================================================ */

function WishlistSection({ auth, api, setCount }) {
    const { addToCart, cart, setWishlistIds } = useContext(Context);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await axios.get(`${api}/account/wishlist`, auth);
            setItems(res.data.items || []);
            setWishlistIds(res.data.ids || []);
            setCount((res.data.items || []).length);
        } catch (err) {
            toast.error(errMsg(err, "Couldn't load your wishlist"));
        } finally {
            setLoading(false);
        }
    }, [api, auth, setCount, setWishlistIds]);

    useEffect(() => {
        load();
    }, [load]);

    const remove = async (item) => {
        setBusy(item.id);
        try {
            await axios.delete(`${api}/account/wishlist/${item.id}`, auth);
            const next = items.filter((i) => i.id !== item.id);
            setItems(next);
            setCount(next.length);
            setWishlistIds(next.map((i) => i.id));
        } catch (err) {
            toast.error(errMsg(err, "Couldn't remove that item"));
        } finally {
            setBusy(null);
        }
    };

    const add = (item) => {
        const inBag = cart?.[item.id]?.qty || 0;
        if (item.stock - inBag <= 0) return toast.info("You already have all available units in your bag.");
        addToCart({ id: item.id, name: item.name, image: item.image, price: item.price, stock: item.stock, size: item.size }, 1);
        toast.success(`${item.name} added to your bag`);
    };

    return (
        <section className="st-card">
            <SectionHead title="Your wishlist" text="Fragrances you've saved for later." />

            {loading ? (
                <div className="st-list-skel"><div /><div /></div>
            ) : items.length === 0 ? (
                <div className="st-empty">
                    <FiHeart size={30} />
                    <p>Nothing saved yet. Tap the heart on any fragrance to keep it here.</p>
                    <Link to="/shop" className="st-btn st-btn--primary">Browse fragrances</Link>
                </div>
            ) : (
                <ul className="st-wish">
                    {items.map((it) => (
                        <li key={it.id} className="st-wish__item">
                            <Link to={`/product/${it.id}`} className="st-wish__img"><img src={it.image} alt={it.name} loading="lazy" /></Link>
                            <div className="st-wish__body">
                                <p className="st-wish__cat">{it.category}{it.size && ` · ${it.size}`}</p>
                                <h3><Link to={`/product/${it.id}`}>{it.name}</Link></h3>
                                <p className="st-wish__price">
                                    <b>{formatINR(it.price)}</b>
                                    {it.compareAt && <s>{formatINR(it.compareAt)}</s>}
                                </p>
                                <p className={`st-wish__stock${it.stock <= 0 ? " is-out" : it.stock <= 5 ? " is-low" : ""}`}>
                                    {it.stock <= 0 ? "Sold out" : it.stock <= 5 ? `Only ${it.stock} left` : "In stock"}
                                </p>
                                <div className="st-wish__actions">
                                    <button className="st-btn st-btn--primary st-btn--sm" onClick={() => add(it)} disabled={it.stock <= 0}>
                                        <FiShoppingBag /> {it.stock <= 0 ? "Sold out" : "Add to bag"}
                                    </button>
                                    <button className="st-icon-btn" onClick={() => remove(it)} disabled={busy === it.id} aria-label={`Remove ${it.name} from wishlist`}>
                                        <FiTrash2 />
                                    </button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/* ============================================================
   Security
   ============================================================ */

function PasswordInput({ value, onChange, show, onToggle, autoComplete, id }) {
    return (
        <div className="st-pw">
            <input id={id} type={show ? "text" : "password"} value={value} onChange={onChange} autoComplete={autoComplete} />
            <button type="button" onClick={onToggle} aria-label={show ? "Hide password" : "Show password"}>
                {show ? <FiEyeOff /> : <FiEye />}
            </button>
        </div>
    );
}

function SecuritySection({ auth, api }) {
    const { handleLogout } = useContext(Context);
    const navigate = useNavigate();
    const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
    const [show, setShow] = useState({ current: false, next: false, confirm: false });
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const [deleting, setDeleting] = useState(false);
    const [delPw, setDelPw] = useState("");
    const [delBusy, setDelBusy] = useState(false);

    const score = passwordStrength(pw.next);
    const labels = ["Too short", "Weak", "Okay", "Good", "Strong"];
    const rules = [
        ["At least 8 characters", pw.next.length >= 8],
        ["Upper and lower case letters", /[a-z]/.test(pw.next) && /[A-Z]/.test(pw.next)],
        ["A number", /\d/.test(pw.next)],
        ["A symbol or 14+ characters", /[^A-Za-z0-9]/.test(pw.next) || pw.next.length >= 14],
    ];

    const submit = async (e) => {
        e.preventDefault();
        const next = {};
        if (!pw.current) next.current = "Enter your current password.";
        if (pw.next.length < 8) next.next = "New password must be at least 8 characters.";
        else if (pw.next === pw.current) next.next = "Choose a password different from your current one.";
        if (pw.confirm !== pw.next) next.confirm = "Passwords don't match.";
        setErrors(next);
        if (Object.keys(next).length) return;

        setSaving(true);
        try {
            await axios.put(`${api}/account/password`, { currentPassword: pw.current, newPassword: pw.next }, auth);
            toast.success("Password updated");
            setPw({ current: "", next: "", confirm: "" });
        } catch (err) {
            const msg = errMsg(err, "Couldn't update your password");
            if (/current password/i.test(msg)) setErrors({ current: msg });
            else toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const deleteAccount = async (e) => {
        e.preventDefault();
        if (!delPw) return toast.error("Enter your password to confirm.");
        setDelBusy(true);
        try {
            await axios.delete(`${api}/account`, { ...auth, data: { password: delPw } });
            toast.success("Your account has been deleted");
            handleLogout();
            navigate("/");
        } catch (err) {
            toast.error(errMsg(err, "Couldn't delete your account"));
            setDelBusy(false);
        }
    };

    return (
        <>
            <form className="st-card" onSubmit={submit} noValidate>
                <SectionHead title="Change password" text="Use a strong password you don't use anywhere else." />
                <div className="st-grid st-grid--single">
                    <Field label="Current password" error={errors.current}>
                        <PasswordInput value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} show={show.current} onToggle={() => setShow({ ...show, current: !show.current })} autoComplete="current-password" />
                    </Field>
                    <Field label="New password" error={errors.next}>
                        <PasswordInput value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} show={show.next} onToggle={() => setShow({ ...show, next: !show.next })} autoComplete="new-password" />
                    </Field>

                    {pw.next && (
                        <div className="st-meter" aria-live="polite">
                            <div className={`st-meter__bar s${score}`}><i /><i /><i /><i /></div>
                            <span>{labels[score]}</span>
                            <ul>
                                {rules.map(([t, ok]) => <li key={t} className={ok ? "ok" : ""}>{ok ? <FiCheck /> : "·"} {t}</li>)}
                            </ul>
                        </div>
                    )}

                    <Field label="Confirm new password" error={errors.confirm}>
                        <PasswordInput value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} show={show.confirm} onToggle={() => setShow({ ...show, confirm: !show.confirm })} autoComplete="new-password" />
                    </Field>
                </div>
                <div className="st-actions">
                    <button type="submit" className="st-btn st-btn--primary" disabled={saving}>{saving ? "Updating…" : "Update password"}</button>
                </div>
            </form>

            <section className="st-card st-danger">
                <SectionHead title="Delete account" text="This permanently removes your profile, saved addresses and wishlist. Past orders are kept for shipping and accounting records." />
                {!deleting ? (
                    <button className="st-btn st-btn--danger" onClick={() => setDeleting(true)}><FiTrash2 /> Delete my account</button>
                ) : (
                    <form onSubmit={deleteAccount} className="st-danger__form">
                        <p><FiAlertTriangle /> This can't be undone. Enter your password to confirm.</p>
                        <input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" placeholder="Your password" aria-label="Password to confirm deletion" />
                        <div className="st-actions">
                            <button type="button" className="st-btn st-btn--ghost" onClick={() => { setDeleting(false); setDelPw(""); }}>Keep my account</button>
                            <button type="submit" className="st-btn st-btn--danger" disabled={delBusy}>{delBusy ? "Deleting…" : "Permanently delete"}</button>
                        </div>
                    </form>
                )}
            </section>
        </>
    );
}

/* ============================================================
   Notifications
   ============================================================ */

const PREFS = [
    { key: "orderEmails", title: "Order updates", text: "Confirmations, shipping and delivery emails. Recommended." },
    { key: "offers", title: "Offers & new launches", text: "Coupons, new fragrances and journal posts. No spam." },
    { key: "sms", title: "SMS updates", text: "Text messages about your deliveries." },
];

function PreferencesSection({ me, auth, api, patchMe }) {
    const [busy, setBusy] = useState(null);

    const toggle = async (key) => {
        const prev = me.preferences;
        const next = { ...prev, [key]: !prev[key] };
        patchMe({ preferences: next }); // optimistic
        setBusy(key);
        try {
            const res = await axios.put(`${api}/account/preferences`, { [key]: next[key] }, auth);
            patchMe({ preferences: res.data.preferences });
        } catch (err) {
            patchMe({ preferences: prev });
            toast.error(errMsg(err, "Couldn't save that preference"));
        } finally {
            setBusy(null);
        }
    };

    return (
        <section className="st-card">
            <SectionHead title="Notifications" text="Choose what we send you. Changes save automatically." />
            <ul className="st-prefs">
                {PREFS.map((p) => (
                    <li key={p.key}>
                        <div>
                            <b>{p.title}</b>
                            <small>{p.text}</small>
                        </div>
                        <label className="st-switch">
                            <input type="checkbox" checked={!!me.preferences[p.key]} onChange={() => toggle(p.key)} disabled={busy === p.key} aria-label={p.title} />
                            <span className="st-switch__track"><i /></span>
                        </label>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/* ============================================================
   Help
   ============================================================ */

function HelpSection() {
    const { handleLogout } = useContext(Context);
    const navigate = useNavigate();
    const wa = "https://wa.me/917439553142?text=" + encodeURIComponent("Hi Humi's, I need some help.");

    return (
        <section className="st-card">
            <SectionHead title="Help & more" text="Quick links for when you need a hand." />
            <ul className="st-links">
                <li><Link to="/orders"><FiPackage /><span><b>Track an order</b><small>See live courier updates</small></span></Link></li>
                <li><Link to="/contact"><FiHelpCircle /><span><b>Support & FAQs</b><small>Shipping, payments, refunds</small></span></Link></li>
                <li><a href={wa} target="_blank" rel="noopener noreferrer"><FiMessageCircle /><span><b>Chat on WhatsApp</b><small>Fastest way to reach us</small></span></a></li>
            </ul>
            <div className="st-actions st-actions--start">
                <button className="st-btn" onClick={() => { handleLogout(); navigate("/"); }}><FiLogOut /> Log out</button>
            </div>
        </section>
    );
}
