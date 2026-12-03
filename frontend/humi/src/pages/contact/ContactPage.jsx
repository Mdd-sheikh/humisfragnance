import { useContext, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Context } from "../../context/Context";
import Seo from "../../components/seo/Seo";
import "./ContactPage.css";

// Update these in one place if the contact details change.
const CONTACT = {
  email: "humisiparfums@gmail.com",
  whatsappNumber: "917439553142", // digits only, with country code (used for the wa.me link)
  whatsappLabel: "+91 74395 53142",
  replyTime: "We usually reply within a day",
};

const TOPICS = [
  { id: "orders", title: "Orders & tracking", text: "Where is my order?", icon: "box" },
  { id: "shipping", title: "Shipping", text: "Delivery fees & timing", icon: "truck" },
  { id: "payments", title: "Payments & offers", text: "UPI, cards, COD, coupons", icon: "card" },
  { id: "returns", title: "Returns & refunds", text: "Something not right?", icon: "return" },
];

const FAQS = [
  {
    topic: "orders",
    q: "How do I track my order?",
    a: "Open My Orders from your account menu and tap any order. Once it ships you'll see the courier, AWB number and the latest scan updates, plus a progress timeline from Placed to Delivered.",
    link: { to: "/orders", label: "Go to My Orders" },
  },
  {
    topic: "orders",
    q: "Can I change my address or items after placing an order?",
    a: "Orders move to the courier quickly. Message us on WhatsApp as soon as you notice the mistake and we'll do our best to update it before the parcel is picked up.",
  },
  {
    topic: "orders",
    q: "Can I order the same fragrances again?",
    a: "Yes. Open a past order in My Orders and tap “Buy these again” to put the same items back in your bag.",
  },
  {
    topic: "shipping",
    q: "How much does shipping cost?",
    a: "Shipping is free on orders of ₹999 and above. Below that, a flat ₹60 fee applies. Your bag shows exactly how much more you need for free shipping.",
  },
  {
    topic: "shipping",
    q: "How long will delivery take?",
    a: "Delivery time depends on your location and the courier. As soon as your parcel is shipped you can follow it live from My Orders, and the estimated delivery date shows there when the courier provides one.",
  },
  {
    topic: "shipping",
    q: "Do you deliver outside India?",
    a: "Our checkout currently focuses on delivery within India. If you're ordering from abroad, message us on WhatsApp and we'll tell you what's possible.",
  },
  {
    topic: "payments",
    q: "Which payment methods can I use?",
    a: "Pay online with UPI, credit or debit cards, netbanking and wallets through Razorpay, or choose Cash on Delivery and pay the courier when your order arrives.",
  },
  {
    topic: "payments",
    q: "Is it safe to pay online?",
    a: "Yes. Payments are handled by Razorpay on their secure window and we never see or store your card details. Your order is only confirmed after the payment is verified.",
  },
  {
    topic: "payments",
    q: "How do I use a coupon code?",
    a: "Add items to your bag, then enter the code under “Have a promo code?”. Live offers appear right there too: just tap one to apply it. The discount is checked again when you pay.",
    link: { to: "/cart", label: "Open my bag" },
  },
  {
    topic: "payments",
    q: "My money was deducted but I got no confirmation.",
    a: "Don't worry. Send us the payment reference or a screenshot using the form below with the subject “Complaint” (or on WhatsApp) and we'll sort it out quickly.",
  },
  {
    topic: "returns",
    q: "What if my order arrives damaged or wrong?",
    a: "We're sorry! Please share your order number and a few photos using the form below (choose “Complaint”) or on WhatsApp, and we'll review it and make it right.",
  },
  {
    topic: "returns",
    q: "How do I request a refund?",
    a: "Use the form below, choose “Refund” as the subject and include your order number and the reason. We'll review the request and get back to you with the next steps.",
  },
  {
    topic: "returns",
    q: "An item shows as sold out. When will it be back?",
    a: "Popular fragrances restock regularly. Message us and we'll let you know when your favourite is available again.",
  },
];

const Icon = ({ name }) => {
  const paths = {
    box: <><path d="M3 8l9-5 9 5v8l-9 5-9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,
    truck: <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17" r="1.8" /><circle cx="17" cy="17" r="1.8" /></>,
    card: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>,
    return: <><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
    chat: <><path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.6-5.4A8.5 8.5 0 1 1 21 12z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
  };
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
};

export default function ContactPage() {
  const { API_URL } = useContext(Context);
  const formRef = useRef(null);

  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("all");
  const [openIdx, setOpenIdx] = useState(0);

  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "General Inquiry", orderNo: "", message: "" });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(false);

  const faqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FAQS.filter((f) => (topic === "all" || f.topic === topic) && (!q || `${f.q} ${f.a}`.toLowerCase().includes(q)));
  }, [search, topic]);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }));
  };

  const askAboutSearch = () => {
    setForm((p) => ({ ...p, message: p.message || search }));
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Please enter a valid email.";
    if (form.phone.trim() && !/^[0-9+\-\s]{7,15}$/.test(form.phone.trim())) next.phone = "That phone number doesn't look right.";
    if (form.message.trim().length < 10) next.message = "Please tell us a little more (at least 10 characters).";
    return next;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const next = validate();
    setErrors(next);
    setSendError("");
    if (Object.keys(next).length) {
      setTimeout(() => formRef.current?.querySelector(".is-invalid input, .is-invalid textarea")?.focus(), 0);
      return;
    }

    setSending(true);
    try {
      const orderLine = form.orderNo.trim() ? `Order number: ${form.orderNo.trim()}\n\n` : "";
      await axios.post(`${API_URL}/query/create`, {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject,
        message: `${orderLine}${form.message.trim()}`.slice(0, 2000),
      });
      setSent(true);
      setForm({ name: "", email: "", phone: "", subject: "General Inquiry", orderNo: "", message: "" });
    } catch (err) {
      setSendError(err.response?.data?.message || "We couldn't send your message. Please try again, or reach us on WhatsApp.");
    } finally {
      setSending(false);
    }
  };

  const waLink = `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent("Hi Humi's, I need help with my order.")}`;

  return (
    <div className="sp">
      <Seo
        title="Support & FAQs | Humi's Fragrance"
        description="Help with orders, shipping, payments, coupons and returns at Humi's Fragrance. Search our FAQs or message us on WhatsApp or email."
        path="/contact"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      {/* ---------------- hero + search ---------------- */}
      <header className="sp-hero">
        <span className="sp-eyebrow">Support</span>
        <h1>How can we help?</h1>
        <p>Find quick answers below, or message us. A real person reads every note.</p>
        <label className="sp-search">
          <Icon name="search" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOpenIdx(0);
            }}
            placeholder="Search help, e.g. “refund”, “COD”, “tracking”"
            aria-label="Search help articles"
          />
        </label>
      </header>

      {/* ---------------- topic cards ---------------- */}
      <section className="sp-topics" aria-label="Help topics">
        {TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`sp-topic${topic === t.id ? " is-active" : ""}`}
            onClick={() => {
              setTopic(topic === t.id ? "all" : t.id);
              setOpenIdx(0);
            }}
            aria-pressed={topic === t.id}
          >
            <span className="sp-topic__icon"><Icon name={t.icon} /></span>
            <span className="sp-topic__title">{t.title}</span>
            <span className="sp-topic__text">{t.text}</span>
          </button>
        ))}
      </section>

      <div className="sp-grid">
        {/* ---------------- FAQ ---------------- */}
        <section className="sp-card sp-faq" aria-label="Frequently asked questions">
          <div className="sp-card__head">
            <h2>Frequently asked questions</h2>
            {(topic !== "all" || search) && (
              <button type="button" className="sp-link" onClick={() => { setTopic("all"); setSearch(""); }}>
                Show all
              </button>
            )}
          </div>

          {faqs.length === 0 ? (
            <div className="sp-nofaq">
              <p>We couldn't find an answer for “{search}”.</p>
              <button type="button" className="sp-btn sp-btn--primary" onClick={askAboutSearch}>Ask us directly</button>
            </div>
          ) : (
            <ul className="sp-acc">
              {faqs.map((f, i) => {
                const open = openIdx === i;
                return (
                  <li key={f.q} className={open ? "is-open" : ""}>
                    <h3>
                      <button type="button" onClick={() => setOpenIdx(open ? -1 : i)} aria-expanded={open} aria-controls={`faq-${i}`}>
                        <span>{f.q}</span>
                        <Icon name="plus" />
                      </button>
                    </h3>
                    <div className="sp-acc__panel" id={`faq-${i}`} role="region" hidden={!open}>
                      <p>{f.a}</p>
                      {f.link && <Link to={f.link.to} className="sp-link">{f.link.label} →</Link>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ---------------- contact options ---------------- */}
        <aside className="sp-side">
          <div className="sp-card sp-reach">
            <h2>Talk to a human</h2>
            <p className="sp-muted">{CONTACT.replyTime}. WhatsApp is the fastest way to reach us.</p>

            <a className="sp-reach__row" href={waLink} target="_blank" rel="noopener noreferrer">
              <span className="sp-reach__icon"><Icon name="chat" /></span>
              <span><b>WhatsApp</b><small>{CONTACT.whatsappLabel}</small></span>
              <i aria-hidden="true">→</i>
            </a>
            <a className="sp-reach__row" href={`mailto:${CONTACT.email}`}>
              <span className="sp-reach__icon"><Icon name="mail" /></span>
              <span><b>Email</b><small>{CONTACT.email}</small></span>
              <i aria-hidden="true">→</i>
            </a>
          </div>

          <div className="sp-card sp-promise">
            <h2>Our promise</h2>
            <ul>
              <li>Every message gets a personal reply</li>
              <li>Payment problems are looked at first</li>
              <li>No bots, no ticket numbers to chase</li>
            </ul>
          </div>
        </aside>
      </div>

      {/* ---------------- contact form ---------------- */}
      <section className="sp-card sp-form-card" ref={formRef} aria-label="Send us a message">
        <div className="sp-card__head">
          <h2>Still need help? Send us a message</h2>
        </div>

        {sent ? (
          <div className="sp-sent" role="status">
            <span>✓</span>
            <h3>Message sent</h3>
            <p>Thanks! We'll reply to your email {CONTACT.replyTime.toLowerCase().replace("we usually ", "")}.</p>
            <button type="button" className="sp-btn" onClick={() => setSent(false)}>Send another message</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="sp-form">
            <div className="sp-form__grid">
              <Field label="Your name" error={errors.name}>
                <input name="name" value={form.name} onChange={change} autoComplete="name" aria-invalid={!!errors.name} />
              </Field>
              <Field label="Email" error={errors.email}>
                <input name="email" type="email" value={form.email} onChange={change} autoComplete="email" aria-invalid={!!errors.email} />
              </Field>
              <Field label="Phone (optional)" error={errors.phone}>
                <input name="phone" type="tel" inputMode="tel" value={form.phone} onChange={change} autoComplete="tel" placeholder="98765 43210" aria-invalid={!!errors.phone} />
              </Field>
              <Field label="Order number (optional)">
                <input name="orderNo" value={form.orderNo} onChange={change} placeholder="e.g. 5F3A91BC" autoComplete="off" />
              </Field>
              <Field label="What is this about?" full>
                <div className="sp-subjects" role="radiogroup" aria-label="Subject">
                  {["General Inquiry", "Refund", "Complaint", "Others"].map((s) => (
                    <label key={s} className={form.subject === s ? "is-on" : ""}>
                      <input type="radio" name="subject" value={s} checked={form.subject === s} onChange={change} />
                      {s}
                    </label>
                  ))}
                </div>
              </Field>
              <Field label="Message" error={errors.message} full>
                <textarea name="message" value={form.message} onChange={change} rows={5} maxLength={1900} placeholder="Tell us what's going on…" aria-invalid={!!errors.message} />
                <small className="sp-count">{form.message.length}/1900</small>
              </Field>
            </div>

            {sendError && <p className="sp-alert" role="alert">{sendError}</p>}

            <button type="submit" className="sp-btn sp-btn--primary sp-btn--lg" disabled={sending}>
              {sending ? "Sending…" : "Send message"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

function Field({ label, error, full, children }) {
  return (
    <label className={`sp-field${full ? " sp-field--full" : ""}${error ? " is-invalid" : ""}`}>
      <span>{label}</span>
      {children}
      {error && <em role="alert">{error}</em>}
    </label>
  );
}
