import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./ShopPage.css";
import { Context } from "../../context/Context";
import Seo from "../../components/seo/Seo";
import { LOW_STOCK_AT, formatINR, mapProduct } from "../../utils/product";

const SORT_OPTIONS = [
    { value: "newest", label: "Newest first" },
    { value: "featured", label: "Featured" },
    { value: "price-asc", label: "Price: Low to High" },
    { value: "price-desc", label: "Price: High to Low" },
    { value: "discount", label: "Biggest discount" },
    { value: "name-asc", label: "Name: A to Z" },
];

const GENDER_OPTIONS = [
    { value: "her", label: "For Her" },
    { value: "him", label: "For Him" },
    { value: "unisex", label: "Unisex" },
];

const PAGE_SIZE = 12;
const cap = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);

export default function Shoppage() {
    const { API_URL, season } = useContext(Context);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [params] = useSearchParams();
    const urlSearch = params.get("search") || "";
    const [query, setQuery] = useState(urlSearch);
    // ?season=winter|summer (from the home banner) pre-selects the seasonal edit
    const urlSeason = params.get("season");
    const [seasonOnly, setSeasonOnly] = useState(urlSeason || "");
    useEffect(() => setSeasonOnly(urlSeason || ""), [urlSeason]);
    // the navbar search box navigates to /shop?search=…, so follow the URL when it changes
    useEffect(() => setQuery(urlSearch), [urlSearch]);
    const [category, setCategory] = useState("all");
    const [genders, setGenders] = useState([]);
    const [inStockOnly, setInStockOnly] = useState(false);
    const [maxPrice, setMaxPrice] = useState(null); // null = no cap
    const [sortBy, setSortBy] = useState("newest");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [visible, setVisible] = useState(PAGE_SIZE);
    const [quickView, setQuickView] = useState(null);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            setError("");
            try {
                // only products marked "Show on Shop page" in the admin; limit raised so the whole catalogue loads
                const res = await axios.get(`${API_URL}/product/get`, { params: { placement: "shop", limit: 200 } });
                if (!cancelled) setProducts((res.data.products || []).map(mapProduct));
            } catch (err) {
                const msg = err.response?.data?.message || "We couldn't load the shop right now.";
                if (!cancelled) setError(msg);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [API_URL]);

    // price slider range comes from the real catalogue, not a hard-coded cap
    const priceBounds = useMemo(() => {
        if (products.length === 0) return { min: 0, max: 1000 };
        const prices = products.map((p) => p.price);
        return {
            min: Math.floor(Math.min(...prices) / 50) * 50,
            max: Math.ceil(Math.max(...prices) / 50) * 50,
        };
    }, [products]);
    const priceCap = maxPrice ?? priceBounds.max;

    const categories = useMemo(() => {
        const counts = {};
        products.forEach((p) => {
            if (p.category) counts[p.category] = (counts[p.category] || 0) + 1;
        });
        return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    }, [products]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        let list = products.filter((p) => {
            if (q && !`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(q)) return false;
            if (category !== "all" && p.category !== category) return false;
            if (seasonOnly && !p.seasonTags.includes(seasonOnly)) return false;
            if (genders.length && !genders.includes(p.gender)) return false;
            if (inStockOnly && p.stock <= 0) return false;
            if (p.price > priceCap) return false;
            return true;
        });

        const by = {
            newest: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
            "price-asc": (a, b) => a.price - b.price,
            "price-desc": (a, b) => b.price - a.price,
            discount: (a, b) => b.discountPct - a.discountPct,
            "name-asc": (a, b) => a.name.localeCompare(b.name),
        }[sortBy];
        if (by) list = [...list].sort(by);
        else list = [...list].sort((a, b) => Number(b.isFeatured || b.isBestSeller) - Number(a.isFeatured || a.isBestSeller));

        // sold-out items sink to the bottom whatever the sort
        return [...list].sort((a, b) => Number(a.stock <= 0) - Number(b.stock <= 0));
    }, [products, query, category, seasonOnly, genders, inStockOnly, priceCap, sortBy]);

    useEffect(() => setVisible(PAGE_SIZE), [query, category, seasonOnly, genders, inStockOnly, priceCap, sortBy]);

    const activeCount =
        (genders.length ? 1 : 0) + (inStockOnly ? 1 : 0) + (maxPrice !== null && maxPrice < priceBounds.max ? 1 : 0);

    const clearAll = () => {
        setQuery("");
        setCategory("all");
        setSeasonOnly("");
        setGenders([]);
        setInStockOnly(false);
        setMaxPrice(null);
    };
    const hasFilters = query || category !== "all" || seasonOnly || activeCount > 0;

    const toggleGender = (g) => setGenders((cur) => (cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]));

    return (
        <div className="shp">
            <Seo
                title="Shop Attars & Perfumes Online | Humi's Fragrance"
                description="Shop premium attars and perfumes online: oud, woody, floral and citrus fragrances, plus gift sets. Secure payment, cash on delivery and delivery across India."
                path="/shop"
            />
            <header className="shp-hero">
                <span className="shp-eyebrow">The Collection</span>
                <h1 className="shp-title">All Fragrances</h1>
                <p className="shp-sub">
                    Artisanal scents, crafted for every mood and moment.
                    {!loading && !error && <> <strong>{products.length}</strong> fragrances to explore.</>}
                </p>

                <label className="shp-search">
                    <SearchIcon />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search by name or note, e.g. “citrus”"
                        aria-label="Search fragrances"
                    />
                    {query && (
                        <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                            ✕
                        </button>
                    )}
                </label>
            </header>

            <div className="shp-bar">
                <div className="shp-chips" role="tablist" aria-label="Fragrance family">
                    {season?.season && (
                        <button
                            role="tab"
                            aria-selected={seasonOnly === season.season}
                            className={`shp-chip shp-chip--season${seasonOnly === season.season ? " is-active" : ""}`}
                            onClick={() => setSeasonOnly(seasonOnly === season.season ? "" : season.season)}
                        >
                            {season.season === "winter" ? "❄" : "☀"} {season.label} edit
                            <span>{products.filter((p) => p.seasonTags.includes(season.season)).length}</span>
                        </button>
                    )}
                    <button
                        role="tab"
                        aria-selected={category === "all" && !seasonOnly}
                        className={`shp-chip${category === "all" && !seasonOnly ? " is-active" : ""}`}
                        onClick={() => {
                            setCategory("all");
                            setSeasonOnly("");
                        }}
                    >
                        All <span>{products.length}</span>
                    </button>
                    {categories.map(([c, n]) => (
                        <button
                            key={c}
                            role="tab"
                            aria-selected={category === c}
                            className={`shp-chip${category === c ? " is-active" : ""}`}
                            onClick={() => setCategory(c)}
                        >
                            {cap(c)} <span>{n}</span>
                        </button>
                    ))}
                </div>

                <div className="shp-tools">
                    <button
                        type="button"
                        className={`shp-btn${activeCount ? " has-count" : ""}`}
                        onClick={() => setFiltersOpen(true)}
                        aria-haspopup="dialog"
                    >
                        <SlidersIcon /> Filters{activeCount > 0 && <b>{activeCount}</b>}
                    </button>
                    <label className="shp-sort">
                        <span className="sr-only">Sort by</span>
                        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                            {SORT_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                    </label>
                </div>
            </div>

            {hasFilters && (
                <div className="shp-active">
                    <span className="shp-count">{filtered.length} result{filtered.length === 1 ? "" : "s"}</span>
                    {query && <Tag onClick={() => setQuery("")}>“{query}”</Tag>}
                    {category !== "all" && <Tag onClick={() => setCategory("all")}>{cap(category)}</Tag>}
                    {seasonOnly && <Tag onClick={() => setSeasonOnly("")}>{cap(seasonOnly)} edit</Tag>}
                    {genders.map((g) => (
                        <Tag key={g} onClick={() => toggleGender(g)}>{GENDER_OPTIONS.find((o) => o.value === g)?.label}</Tag>
                    ))}
                    {inStockOnly && <Tag onClick={() => setInStockOnly(false)}>In stock</Tag>}
                    {maxPrice !== null && maxPrice < priceBounds.max && (
                        <Tag onClick={() => setMaxPrice(null)}>Under {formatINR(maxPrice)}</Tag>
                    )}
                    <button type="button" className="shp-clear" onClick={clearAll}>Clear all</button>
                </div>
            )}

            {loading ? (
                <div className="shp-grid" aria-busy="true">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <div className="shp-card shp-card--skeleton" key={i}>
                            <div className="shp-card__media" />
                            <div className="shp-line" />
                            <div className="shp-line shp-line--short" />
                        </div>
                    ))}
                </div>
            ) : error ? (
                <div className="shp-empty">
                    <p>{error}</p>
                    <button className="shp-btn shp-btn--solid" onClick={() => window.location.reload()}>Try again</button>
                </div>
            ) : filtered.length === 0 ? (
                <div className="shp-empty">
                    <p>No fragrances match your search.</p>
                    <button className="shp-btn shp-btn--solid" onClick={clearAll}>Clear filters</button>
                </div>
            ) : (
                <>
                    <div className="shp-grid">
                        {filtered.slice(0, visible).map((p) => (
                            <ProductCard key={p.id} product={p} onQuickView={setQuickView} />
                        ))}
                    </div>
                    {visible < filtered.length && (
                        <div className="shp-more">
                            <button className="shp-btn" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                                Show more ({filtered.length - visible} left)
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* ---------------- filter drawer / sheet ---------------- */}
            {filtersOpen && (
                <>
                    <div className="shp-overlay" onClick={() => setFiltersOpen(false)} aria-hidden="true" />
                    <aside className="shp-drawer" role="dialog" aria-modal="true" aria-label="Filters">
                        <div className="shp-drawer__head">
                            <h2>Filters</h2>
                            <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters">✕</button>
                        </div>

                        <div className="shp-drawer__body">
                            <section>
                                <h3>Availability</h3>
                                <label className="shp-switch">
                                    <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
                                    <span className="shp-switch__track"><i /></span>
                                    <span>Show in-stock only</span>
                                </label>
                            </section>

                            <section>
                                <h3>For</h3>
                                <div className="shp-pills">
                                    {GENDER_OPTIONS.map((o) => (
                                        <button
                                            key={o.value}
                                            type="button"
                                            className={`shp-pill${genders.includes(o.value) ? " is-on" : ""}`}
                                            aria-pressed={genders.includes(o.value)}
                                            onClick={() => toggleGender(o.value)}
                                        >
                                            {o.label}
                                        </button>
                                    ))}
                                </div>
                            </section>

                            <section>
                                <h3>Max price <span className="shp-price-now">{formatINR(priceCap)}</span></h3>
                                <input
                                    className="shp-range"
                                    type="range"
                                    min={priceBounds.min}
                                    max={priceBounds.max}
                                    step={50}
                                    value={priceCap}
                                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                                    style={{ "--p": `${((priceCap - priceBounds.min) / Math.max(1, priceBounds.max - priceBounds.min)) * 100}%` }}
                                    aria-label="Maximum price"
                                />
                                <div className="shp-range__labels"><span>{formatINR(priceBounds.min)}</span><span>{formatINR(priceBounds.max)}</span></div>
                            </section>
                        </div>

                        <div className="shp-drawer__foot">
                            <button type="button" className="shp-btn" onClick={clearAll}>Reset</button>
                            <button type="button" className="shp-btn shp-btn--solid" onClick={() => setFiltersOpen(false)}>
                                Show {filtered.length} result{filtered.length === 1 ? "" : "s"}
                            </button>
                        </div>
                    </aside>
                </>
            )}

            {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
        </div>
    );
}

/* ------------------------------------------------------------------ */

function useAddToBag(product) {
    const { addToCart, cart } = useContext(Context);
    const [added, setAdded] = useState(false);
    const timer = useRef();
    useEffect(() => () => clearTimeout(timer.current), []);

    const inBag = cart?.[product.id]?.qty || 0;
    const left = Math.max(0, product.stock - inBag);

    const add = (qty = 1) => {
        if (product.stock <= 0) return;
        if (qty > left) {
            toast.info(
                left === 0
                    ? `You already have all ${product.stock} available in your bag.`
                    : `Only ${left} more available.`
            );
            return;
        }
        addToCart(product, qty);
        setAdded(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setAdded(false), 1400);
    };
    return { add, added, left, inBag };
}

function StockNote({ stock }) {
    if (stock <= 0) return <span className="shp-stock shp-stock--out">Sold out</span>;
    if (stock <= LOW_STOCK_AT) return <span className="shp-stock shp-stock--low">Only {stock} left</span>;
    return null;
}

function HeartButton({ productId, className = "" }) {
    const { wishlistIds, toggleWishlist } = useContext(Context);
    const on = wishlistIds?.includes(productId);
    return (
        <button
            type="button"
            className={`shp-heart${on ? " is-on" : ""} ${className}`}
            onClick={() => toggleWishlist(productId)}
            aria-pressed={!!on}
            aria-label={on ? "Remove from wishlist" : "Save to wishlist"}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.7 3.6 4.5 6.9 4.5c1.9 0 3.5 1 5.1 3 1.6-2 3.2-3 5.1-3 3.3 0 5.3 3.2 4.1 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />
            </svg>
        </button>
    );
}

function ProductCard({ product, onQuickView }) {
    const { add, added, left } = useAddToBag(product);
    const soldOut = product.stock <= 0;

    return (
        <article className={`shp-card${soldOut ? " is-soldout" : ""}`}>
            <div className="shp-card__media">
                <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
                    <img src={product.image} alt={product.alt} loading="lazy" />
                </Link>

                <div className="shp-badges">
                    {product.isNew && <span className="shp-badge shp-badge--new">New</span>}
                    {product.discountPct > 0 && <span className="shp-badge shp-badge--sale">{product.discountPct}% off</span>}
                    {product.isBestSeller && <span className="shp-badge">Best seller</span>}
                </div>

                <HeartButton productId={product.id} />

                {soldOut && <span className="shp-soldout-ribbon">Sold out</span>}

                <button type="button" className="shp-quick" onClick={() => onQuickView(product)}>
                    Quick view
                </button>
            </div>

            <div className="shp-card__body">
                <p className="shp-card__meta">
                    {cap(product.category)}{product.size && <> · {product.size}</>}
                </p>
                <h3 className="shp-card__name">
                    <Link to={`/product/${product.id}`}>{product.name}</Link>
                </h3>
                <p className="shp-card__desc">{product.description}</p>

                <div className="shp-card__foot">
                    <div className="shp-price">
                        <strong>{formatINR(product.price)}</strong>
                        {product.compareAt && <s>{formatINR(product.compareAt)}</s>}
                    </div>
                    <StockNote stock={product.stock} />
                </div>

                <button
                    type="button"
                    className={`shp-add${added ? " is-added" : ""}`}
                    onClick={() => add(1)}
                    disabled={soldOut || (left === 0 && !added)}
                >
                    {soldOut ? "Sold out" : added ? "Added ✓" : left === 0 ? "All in your bag" : "Add to bag"}
                </button>
            </div>
        </article>
    );
}

function QuickView({ product, onClose }) {
    const { add, added, left } = useAddToBag(product);
    const [qty, setQty] = useState(1);
    const soldOut = product.stock <= 0;

    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [onClose]);

    return (
        <div className="shp-modal" role="dialog" aria-modal="true" aria-label={product.name} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="shp-modal__card">
                <button className="shp-modal__close" onClick={onClose} aria-label="Close">✕</button>
                <div className="shp-modal__media">
                    <img src={product.image} alt={product.alt} />
                    <HeartButton productId={product.id} />
                </div>
                <div className="shp-modal__info">
                    <p className="shp-card__meta">{cap(product.category)}{product.size && <> · {product.size}</>}</p>
                    <h2>{product.name}</h2>
                    <div className="shp-price shp-price--lg">
                        <strong>{formatINR(product.price)}</strong>
                        {product.compareAt && <s>{formatINR(product.compareAt)}</s>}
                        {product.discountPct > 0 && <em>{product.discountPct}% off</em>}
                    </div>
                    <StockNote stock={product.stock} />
                    <p className="shp-modal__desc">{product.description}</p>

                    {!soldOut && (
                        <div className="shp-modal__buy">
                            <div className="shp-qty">
                                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
                                <span>{qty}</span>
                                <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, left), q + 1))} aria-label="Increase quantity">+</button>
                            </div>
                            <button type="button" className={`shp-add${added ? " is-added" : ""}`} onClick={() => add(qty)} disabled={left === 0}>
                                {added ? "Added ✓" : "Add to bag"}
                            </button>
                        </div>
                    )}
                    {soldOut && <button className="shp-add" disabled>Sold out</button>}

                    <Link to={`/product/${product.id}`} className="shp-modal__link" onClick={onClose}>View full details →</Link>
                </div>
            </div>
        </div>
    );
}

function Tag({ children, onClick }) {
    return (
        <button type="button" className="shp-tag" onClick={onClick}>
            {children} <span aria-hidden="true">✕</span>
        </button>
    );
}

function SearchIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7" />
            <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
    );
}

function SlidersIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M2 4h7M12 4h2M2 12h2M7 12h7M2 8h4M9 8h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="10.5" cy="4" r="1.6" fill="currentColor" />
            <circle cx="5.5" cy="12" r="1.6" fill="currentColor" />
            <circle cx="7.5" cy="8" r="1.6" fill="currentColor" />
        </svg>
    );
}
