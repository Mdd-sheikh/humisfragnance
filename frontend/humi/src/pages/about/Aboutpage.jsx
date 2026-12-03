import { Link } from "react-router-dom";
import Seo from "../../components/seo/Seo";
import { SITE, absoluteUrl } from "../../utils/site";
import "./Aboutpage.css";

// Only facts about the business that are true today. Edit freely as the story grows.
const FAMILIES = [
  { name: "Oud", text: "Deep, resinous and long-lasting. A natural fit for cooler evenings." },
  { name: "Woody", text: "Warm, grounded and confident, for work, dinners and evenings out." },
  { name: "Floral", text: "Soft, bright and graceful, easy to wear every day." },
  { name: "Citrus", text: "Crisp, fresh and energising, ideal for warm days." },
];

export default function Aboutpage() {
  const addr = SITE.address;
  return (
    <div className="ab">
      <Seo
        title={`About Us | ${SITE.name}`}
        description={`${SITE.name} is a Kolkata-based online store for premium attars and perfumes, with delivery across India. Learn who we are, what we sell and how to reach us.`}
        path="/about"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: `About ${SITE.name}`,
          url: absoluteUrl("/about"),
          mainEntity: { "@type": "Organization", name: SITE.name, alternateName: SITE.alternateName, url: SITE.url },
        }}
      />

      <header className="ab__hero">
        <p className="ab__eyebrow">About us</p>
        <h1>About {SITE.name}</h1>
        <p className="ab__lead">
          {SITE.name} is a Kolkata-based online store for premium attars and perfumes. We started in {SITE.since} with a simple
          idea: make well-made fragrances easy to discover, fairly priced and simple to order from anywhere in India.
        </p>
      </header>

      <section className="ab__section">
        <h2>What we sell</h2>
        <p>
          Our collection covers four fragrance families, in travel-friendly 20ml bottles, 50ml bottles and gift sets that bring
          several scents together in one box. Every product page shows the size, price and current availability, and you can save
          favourites to a wishlist.
        </p>
        <ul className="ab__grid">
          {FAMILIES.map((f) => (
            <li key={f.name}>
              <h3>{f.name}</h3>
              <p>{f.text}</p>
            </li>
          ))}
        </ul>
        <p className="ab__links">
          <Link to="/shop">Browse all fragrances →</Link>
          <Link to="/gift">See gift sets →</Link>
        </p>
      </section>

      <section className="ab__section">
        <h2>Choosing and wearing a fragrance</h2>
        <p>
          Picking a scent online should not be guesswork. In our <Link to="/blog">Journal</Link> we share practical guides, such as
          how to apply fragrance so it lasts and how to match a scent to the season or the occasion, written for people who are new
          to attars as well as long-time fans.
        </p>
      </section>

      <section className="ab__section">
        <h2>Ordering and delivery</h2>
        <ul className="ab__list">
          <li>Pay online with UPI, cards, netbanking or wallets, or choose cash on delivery.</li>
          <li>Shipping is free on orders of ₹{SITE.freeShippingOver} and above, and ₹{SITE.shippingFee} below that.</li>
          <li>Track every order from start to delivery in <Link to="/orders">My Orders</Link>.</li>
          <li>Read our <Link to="/shipping-returns">Shipping &amp; Returns</Link>, <Link to="/privacy">Privacy</Link> and <Link to="/terms">Terms</Link> pages for the details.</li>
        </ul>
      </section>

      <section className="ab__section ab__contact">
        <h2>Find and contact us</h2>
        <address>
          <b>{SITE.name}</b>
          <br />
          {addr.street}, {addr.city}, {addr.region} {addr.postalCode}, India
          <br />
          Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <br />
          WhatsApp:{" "}
          <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">
            {SITE.phoneDisplay}
          </a>
        </address>
        <Link to="/contact" className="ab__cta">Visit our Support page</Link>
      </section>
    </div>
  );
}
