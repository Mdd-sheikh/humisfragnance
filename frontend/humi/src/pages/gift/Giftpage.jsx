import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import Seo from "../../components/seo/Seo";
import { Context } from "../../context/Context";
import { SITE } from "../../utils/site";
import { formatINR, mapProduct } from "../../utils/product";
import "./Giftpage.css";

// Gift sets are real products from the store: anything named like a gift set, combo or collection set.
const isGiftProduct = (p) => /gift|combo|collection set/i.test(p.name);

const TIPS = [
  { title: "Think about who they are", text: "Fresh citrus and florals suit people who like clean, light scents. Oud and woody notes suit those who prefer something deeper and warmer." },
  { title: "Let a set do the choosing", text: "A set with several 20ml bottles gives them options for different moods and days, and is a low-risk way to introduce someone to a new brand." },
  { title: "Check stock early", text: "Popular sets can sell out, especially around festivals and birthdays, so it helps to order a few days ahead." },
];

export default function Giftpage() {
  const { API_URL, addToCart, cart } = useContext(Context);
  const [items, setItems] = useState(null); // null = loading

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API_URL}/product/get`, { params: { limit: 200 } })
      .then((res) => !cancelled && setItems((res.data.products || []).map(mapProduct).filter(isGiftProduct)))
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [API_URL]);

  const add = (p) => {
    const inBag = cart?.[p.id]?.qty || 0;
    if (p.stock - inBag <= 0) return toast.info(p.stock <= 0 ? `${p.name} is sold out.` : "You already have all available units in your bag.");
    addToCart(p, 1);
    toast.success(`${p.name} added to your bag`);
  };

  return (
    <div className="gf">
      <Seo
        title={`Perfume Gift Sets for Him & Her | ${SITE.name}`}
        description="Shop perfume gift sets and combo boxes from Humi's Fragrance: several scents in one box, for birthdays, festivals and thank-yous. Delivery across India."
        path="/gift"
      />

      <header className="gf__hero">
        <p className="gf__eyebrow">Gifting</p>
        <h1>Gift sets</h1>
        <p>Can't pick just one scent? Our gift sets and combo boxes bring several fragrances together, ready to give.</p>
      </header>

      <section aria-label="Gift sets" className="gf__section">
        {items === null ? (
          <div className="gf__grid" aria-busy="true">
            {[0, 1, 2].map((i) => <div className="gf__card gf__card--skeleton" key={i} />)}
          </div>
        ) : items.length === 0 ? (
          <div className="gf__empty">
            <p>Our gift sets are being restocked. Browse all fragrances meanwhile.</p>
            <Link to="/shop" className="gf__btn">Shop all fragrances</Link>
          </div>
        ) : (
          <ul className="gf__grid">
            {items.map((p) => (
              <li key={p.id} className={`gf__card${p.stock <= 0 ? " is-soldout" : ""}`}>
                <Link to={`/product/${p.id}`} className="gf__media">
                  <img src={p.image} alt={p.name} loading="lazy" />
                  {p.discountPct > 0 && <span className="gf__badge">{p.discountPct}% off</span>}
                  {p.stock <= 0 && <span className="gf__sold">Sold out</span>}
                </Link>
                <div className="gf__body">
                  {p.size && <p className="gf__size">{p.size}</p>}
                  <h2><Link to={`/product/${p.id}`}>{p.name}</Link></h2>
                  <p className="gf__desc">{p.description}</p>
                  <p className="gf__price">
                    <b>{formatINR(p.price)}</b>
                    {p.compareAt && <s>{formatINR(p.compareAt)}</s>}
                  </p>
                  <button type="button" className="gf__btn" onClick={() => add(p)} disabled={p.stock <= 0}>
                    {p.stock <= 0 ? "Sold out" : "Add to bag"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="gf__tips" aria-labelledby="gf-tips">
        <h2 id="gf-tips">How to choose a fragrance gift</h2>
        <ul>
          {TIPS.map((t) => (
            <li key={t.title}>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="gf__bulk">
        <h2>Gifting for a group or an event?</h2>
        <p>Message us on WhatsApp with what you have in mind and we'll help you put it together.</p>
        <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="gf__btn gf__btn--ghost">
          Chat on WhatsApp
        </a>
      </section>
    </div>
  );
}
