import { useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Eye,
    EyeOff,
    Star,
    ExternalLink,
    Clock,
    BookOpen,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { Context } from "../../context/Context";
import { authHeaders, describeError } from "../../utils/auth";
import "./BlogList.css";

const PAGE_SIZE = 9;
const CATEGORIES = ["News", "Guides", "Behind the Scenes", "Product Launch", "Lifestyle"];
const STATUS_TABS = [
    { key: "", label: "All" },
    { key: "published", label: "Published" },
    { key: "draft", label: "Drafts" },
];
const STORE_URL = "https://humisfragrance.com";

const day = (v) =>
    new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const BlogList = () => {
    const { API_URL } = useContext(Context);

    const [posts, setPosts] = useState([]);
    const [stats, setStats] = useState({ total: 0, published: 0, drafts: 0, featured: 0, views: 0 });
    const [status, setStatus] = useState("");
    const [category, setCategory] = useState("");
    const [search, setSearch] = useState("");
    const [debounced, setDebounced] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [busySlug, setBusySlug] = useState(null);
    const [confirmSlug, setConfirmSlug] = useState(null);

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
            const res = await axios.get(`${API_URL}/api/blog/admin/all`, {
                params: {
                    status: status || undefined,
                    category: category || undefined,
                    search: debounced || undefined,
                    page,
                    limit: PAGE_SIZE,
                },
            });
            setPosts(res.data.data ?? []);
            setStats(res.data.stats ?? { total: 0, published: 0, drafts: 0, featured: 0, views: 0 });
            setTotalPages(res.data.pagination?.totalPages || 1);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load posts");
        } finally {
            setLoading(false);
        }
    }, [API_URL, status, category, debounced, page]);

    useEffect(() => {
        load();
    }, [load]);

    // flip a single boolean field on a post (published / featured)
    const toggleField = async (post, field) => {
        setBusySlug(post.slug);
        try {
            const body = new FormData();
            body.append(field, String(!post[field]));
            await axios.put(`${API_URL}/api/blog/update/${encodeURIComponent(post.slug)}`, body, {
                headers: { ...authHeaders() },
            });
            toast.success(
                field === "published"
                    ? post.published ? "Moved to drafts" : "Post published"
                    : post.featured ? "Removed from featured" : "Marked as featured"
            );
            await load();
        } catch (err) {
            toast.error(describeError(err));
        } finally {
            setBusySlug(null);
        }
    };

    const remove = async (post) => {
        setBusySlug(post.slug);
        try {
            await axios.delete(`${API_URL}/api/blog/delete/${encodeURIComponent(post.slug)}`, {
                headers: { ...authHeaders() },
            });
            toast.success("Post deleted");
            setConfirmSlug(null);
            // step back a page if we just removed the last card on it
            if (posts.length === 1 && page > 1) setPage((p) => p - 1);
            else await load();
        } catch (err) {
            toast.error(describeError(err));
        } finally {
            setBusySlug(null);
        }
    };

    const filtersActive = status || category || debounced;

    return (
        <div className="page">
            <div className="page-head">
                <div>
                    <h1 className="page-head__title">Journal</h1>
                    <p className="page-head__sub">Write, edit and publish the posts shown on the storefront blog.</p>
                </div>
                <div className="page-head__actions">
                    <button className="btn" onClick={load} disabled={loading}>
                        <RefreshCw size={15} className={loading ? "spin" : ""} /> Refresh
                    </button>
                    <Link to="/blog/new" className="btn btn--primary">
                        <Plus size={16} /> New post
                    </Link>
                </div>
            </div>

            <div className="kpi-row">
                <div className="card kpi"><span className="kpi__label">Total posts</span><span className="kpi__value">{stats.total}</span></div>
                <div className="card kpi"><span className="kpi__label">Published</span><span className="kpi__value kpi__value--gold">{stats.published}</span></div>
                <div className="card kpi"><span className="kpi__label">Drafts</span><span className="kpi__value">{stats.drafts}</span></div>
                <div className="card kpi"><span className="kpi__label">Featured</span><span className="kpi__value">{stats.featured}</span></div>
                <div className="card kpi"><span className="kpi__label">Total views</span><span className="kpi__value">{stats.views.toLocaleString("en-IN")}</span></div>
            </div>

            <div className="toolbar">
                <label className="sbox">
                    <Search size={16} />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search title, slug or excerpt"
                        aria-label="Search posts"
                    />
                </label>

                <div className="toolbar__group">
                    <select
                        className="select"
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by category"
                    >
                        <option value="">All categories</option>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>

                    <div className="segmented" role="tablist" aria-label="Filter by status">
                        {STATUS_TABS.map((t) => (
                            <button
                                key={t.key}
                                role="tab"
                                aria-selected={status === t.key}
                                className={`segmented__btn ${status === t.key ? "is-active" : ""}`}
                                onClick={() => {
                                    setStatus(t.key);
                                    setPage(1);
                                }}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {error && <div className="card empty-state" style={{ color: "var(--error)" }}>{error}</div>}

            {!error && loading && posts.length === 0 && <div className="card empty-state">Loading posts…</div>}

            {!error && !loading && posts.length === 0 && (
                <div className="card empty-state">
                    <BookOpen size={30} />
                    <p>{filtersActive ? "No posts match your filters." : "No posts yet. Write your first journal entry."}</p>
                    {!filtersActive && <Link to="/blog/new" className="btn btn--primary"><Plus size={16} /> New post</Link>}
                </div>
            )}

            <div className="post-grid">
                {posts.map((post) => {
                    const cover = post.images?.[0];
                    const busy = busySlug === post.slug;
                    return (
                        <article className={`card post-card${busy ? " is-busy" : ""}`} key={post._id}>
                            <div className="post-card__media">
                                {cover ? <img src={cover.imageUrl} alt={cover.alt} loading="lazy" /> : <div className="post-card__noimg" />}
                                <div className="post-card__badges">
                                    <span className={`pill ${post.published ? "pill--live" : "pill--draft"}`}>
                                        {post.published ? "Published" : "Draft"}
                                    </span>
                                    {post.featured && <span className="pill pill--gold"><Star size={11} /> Featured</span>}
                                    {post.topStory && <span className="pill pill--gold">Top story</span>}
                                </div>
                            </div>

                            <div className="post-card__body">
                                <p className="post-card__cat">{post.category}</p>
                                <h2 className="post-card__title">{post.title}</h2>
                                <p className="post-card__excerpt">{post.excerpt}</p>
                                <p className="post-card__meta">
                                    <span>{day(post.date)}</span>
                                    <span><Clock size={12} /> {post.readingTime ?? 1} min</span>
                                    <span><Eye size={12} /> {post.views ?? 0}</span>
                                </p>
                            </div>

                            {confirmSlug === post.slug ? (
                                <div className="post-card__confirm">
                                    <span>Delete this post permanently?</span>
                                    <button className="btn btn--sm btn--danger" disabled={busy} onClick={() => remove(post)}>
                                        {busy ? "Deleting…" : "Delete"}
                                    </button>
                                    <button className="btn btn--sm" onClick={() => setConfirmSlug(null)}>Cancel</button>
                                </div>
                            ) : (
                                <div className="post-card__actions">
                                    <Link className="btn btn--sm" to={`/blog/edit/${post.slug}`}>
                                        <Pencil size={13} /> Edit
                                    </Link>
                                    <button
                                        className="icon-action"
                                        disabled={busy}
                                        onClick={() => toggleField(post, "published")}
                                        title={post.published ? "Unpublish (move to drafts)" : "Publish"}
                                        aria-label={post.published ? "Unpublish post" : "Publish post"}
                                    >
                                        {post.published ? <EyeOff size={15} /> : <Eye size={15} />}
                                    </button>
                                    <button
                                        className={`icon-action${post.featured ? " is-on" : ""}`}
                                        disabled={busy}
                                        onClick={() => toggleField(post, "featured")}
                                        title={post.featured ? "Remove from featured" : "Mark as featured"}
                                        aria-label="Toggle featured"
                                    >
                                        <Star size={15} />
                                    </button>
                                    {post.published && (
                                        <a
                                            className="icon-action"
                                            href={`${STORE_URL}/blog/${post.slug}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            title="View on storefront"
                                            aria-label="View on storefront"
                                        >
                                            <ExternalLink size={15} />
                                        </a>
                                    )}
                                    <button
                                        className="icon-action icon-action--danger"
                                        onClick={() => setConfirmSlug(post.slug)}
                                        title="Delete"
                                        aria-label="Delete post"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            )}
                        </article>
                    );
                })}
            </div>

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

export default BlogList;
