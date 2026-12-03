import React, { useContext, useEffect, useRef, useState } from "react";
import "./Cartpage.css";
import { Context } from "../../context/Context";
import { toast } from "react-toastify";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import useQuote from "./useQuote";
import { formatINR } from "../../utils/product";

const STEPS = ["Bag", "Address", "Payment"];

/**
 * Checkout: Bag -> Address -> Payment.
 * Every total (discount, shipping, grand total) comes from the server's /order/quote — the same
 * function that prices the real order — so the shopper never sees a number they won't be charged.
 */
export default function CartPage() {
  const [step, setStep] = useState("cart");
  const [checkoutData, setCheckoutData] = useState(null);
  const [promoCode, setPromoCode] = useState(""); // survives all three steps; the server re-validates it

  const stepIndex = step === "cart" ? 0 : step === "address" ? 1 : 2;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  return (
    <div className="ck">
      <ol className="ck-steps" aria-label="Checkout progress">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`ck-steps__item${i === stepIndex ? " is-current" : ""}${i < stepIndex ? " is-done" : ""}`}
            aria-current={i === stepIndex ? "step" : undefined}
          >
            <span className="ck-steps__dot">{i < stepIndex ? "✓" : i + 1}</span>
            <span className="ck-steps__label">{label}</span>
          </li>
        ))}
      </ol>

      {step === "cart" && (
        <ShoppingBag onCheckout={() => setStep("address")} promoCode={promoCode} setPromoCode={setPromoCode} />
      )}
      {step === "address" && (
        <AddressStep
          onBack={() => setStep("cart")}
          promoCode={promoCode}
          onContinue={(data) => {
            setCheckoutData({ ...data, promoCode });
            setStep("payment");
          }}
        />
      )}
      {step === "payment" && <PaymentPage checkoutData={checkoutData} onBack={() => setStep("address")} />}
    </div>
  );
}

/* ============================================================
   Shared: order summary card, price rows, free-shipping bar
   ============================================================ */

function PriceRows({ quote, loading, fallbackSubtotal }) {
  const subtotal = quote?.itemsTotal ?? fallbackSubtotal;
  return (
    <div className={`ck-rows${loading ? " is-loading" : ""}`}>
      <div className="ck-row">
        <span>Subtotal</span>
        <span>{formatINR(subtotal)}</span>
      </div>
      {quote?.discount > 0 && (
        <div className="ck-row ck-row--discount">
          <span>Discount{quote.coupon ? ` (${quote.coupon.code})` : ""}</span>
          <span>−{formatINR(quote.discount)}</span>
        </div>
      )}
      <div className="ck-row">
        <span>Shipping</span>
        {quote ? (
          <span className={quote.shippingFee === 0 ? "ck-free" : undefined}>
            {quote.shippingFee === 0 ? "Free" : formatINR(quote.shippingFee)}
          </span>
        ) : (
          <span className="ck-muted">Calculating…</span>
        )}
      </div>
      <div className="ck-row ck-row--total">
        <span>Total</span>
        <span>{quote ? formatINR(quote.totalAmount) : "—"}</span>
      </div>
      {quote?.discount > 0 && <p className="ck-saved">You're saving {formatINR(quote.discount)} on this order 🎉</p>}
    </div>
  );
}

function FreeShippingBar({ quote }) {
  if (!quote) return null;
  const { freeShippingThreshold: goal, freeShippingRemaining: left, itemsTotal } = quote;
  const pct = Math.min(100, Math.round((itemsTotal / goal) * 100));
  return (
    <div className="ck-ship">
      <p>
        {left > 0 ? (
          <>Add <strong>{formatINR(left)}</strong> more for <strong>free shipping</strong></>
        ) : (
          <>🎉 You've unlocked <strong>free shipping</strong></>
        )}
      </p>
      <div className="ck-ship__track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="ck-ship__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// Right-hand card on desktop; collapsible panel at the top on phones (steps 2 and 3).
function SummaryCard({ quote, loading, error, fallbackSubtotal, items, children, collapsible, desktopOnly }) {
  const [open, setOpen] = useState(!collapsible);
  return (
    <aside className={`ck-summary${collapsible ? " is-collapsible" : ""}${desktopOnly ? " is-desktop-only" : ""}${open ? " is-open" : ""}`}>
      <button
        type="button"
        className="ck-summary__head"
        onClick={() => collapsible && setOpen((o) => !o)}
        aria-expanded={open}
        disabled={!collapsible}
      >
        <h2>Order summary</h2>
        <span className="ck-summary__peek">
          {quote ? formatINR(quote.totalAmount) : ""}
          {collapsible && <i aria-hidden="true">{open ? "▴" : "▾"}</i>}
        </span>
      </button>

      <div className="ck-summary__body">
        {items?.length > 0 && (
          <ul className="ck-mini">
            {items.map((it) => (
              <li key={it.id}>
                <span className="ck-mini__img">
                  <img src={it.image} alt="" />
                  <b>{it.qty}</b>
                </span>
                <span className="ck-mini__name">{it.name}</span>
                <span className="ck-mini__price">{formatINR(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
        )}
        <PriceRows quote={quote} loading={loading} fallbackSubtotal={fallbackSubtotal} />
        {error && <p className="ck-error">{error}</p>}
        {children}
        <ul className="ck-trust">
          <li><LockIcon /> Secure, encrypted checkout</li>
          <li><TruckIcon /> Free shipping over ₹999</li>
          <li><ReturnIcon /> Help is one message away</li>
        </ul>
      </div>
    </aside>
  );
}

/* ============================================================
   Step 1 — Bag
   ============================================================ */

function ShoppingBag({ onCheckout, promoCode, setPromoCode }) {
  const { cartItems, cartCount, cartTotal, updateQty, removeFromCart, API_URL } = useContext(Context);
  const { quote, loading: quoting, error: quoteError } = useQuote(API_URL, cartItems, promoCode);

  const [promoInput, setPromoInput] = useState(promoCode || "");
  const [offers, setOffers] = useState([]);

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API_URL}/coupon/public`)
      .then((res) => !cancelled && setOffers(res.data?.coupons ?? []))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [API_URL]);

  // the server rejected the applied code (expired, minimum no longer met…): drop it and say why
  useEffect(() => {
    if (promoCode && quote?.couponError) {
      toast.error(quote.couponError);
      setPromoCode("");
    }
  }, [quote, promoCode, setPromoCode]);

  const applyCode = (raw) => {
    const code = String(raw || "").trim().toUpperCase();
    if (!code) return;
    setPromoCode(code);
    setPromoInput(code);
  };
  const removeCode = () => {
    setPromoCode("");
    setPromoInput("");
  };

  const applied = promoCode && quote?.coupon?.code === promoCode;
  const canCheckout = cartItems.length > 0 && !quoteError && !quoting && !!quote;

  if (cartItems.length === 0) {
    return (
      <div className="ck-empty">
        <BagIcon />
        <h1>Your bag is empty</h1>
        <p>Looks like you haven't added a fragrance yet. Find your signature scent in our collection.</p>
        <Link to="/shop" className="ck-btn ck-btn--primary">Browse fragrances</Link>
      </div>
    );
  }

  return (
    <div className="ck-layout">
      <div className="ck-main">
        <header className="ck-head">
          <h1>Shopping bag</h1>
          <p>{cartCount} {cartCount === 1 ? "item" : "items"}</p>
        </header>

        <FreeShippingBar quote={quote} />

        <ul className="ck-items">
          {cartItems.map((item) => {
            const max = item.stock > 0 ? item.stock : 99;
            return (
              <li key={item.id} className="ck-item">
                <Link to={`/product/${item.id}`} className="ck-item__img">
                  <img src={item.image} alt={item.name} />
                </Link>

                <div className="ck-item__info">
                  <div className="ck-item__top">
                    <div>
                      <h3><Link to={`/product/${item.id}`}>{item.name}</Link></h3>
                      <p className="ck-item__meta">
                        {item.size ? `${item.size} · ` : ""}{formatINR(item.price)} each
                      </p>
                    </div>
                    <strong className="ck-item__total">{formatINR(item.price * item.qty)}</strong>
                  </div>

                  <div className="ck-item__bottom">
                    <div className="ck-qty">
                      <button type="button" onClick={() => updateQty(item.id, item.qty - 1)} disabled={item.qty <= 1} aria-label={`Decrease quantity of ${item.name}`}>−</button>
                      <span aria-live="polite">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.qty >= max) {
                            toast.info(`Only ${max} available.`);
                            return;
                          }
                          updateQty(item.id, item.qty + 1);
                        }}
                        disabled={item.qty >= max}
                        aria-label={`Increase quantity of ${item.name}`}
                      >+</button>
                    </div>
                    {item.stock > 0 && item.stock <= 5 && <span className="ck-lowstock">Only {item.stock} left</span>}
                    <button type="button" className="ck-link ck-link--danger" onClick={() => removeFromCart(item.id)}>
                      <TrashIcon /> Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <section className="ck-card ck-promo" aria-label="Promotional code">
          <h2>Have a promo code?</h2>
          {applied ? (
            <div className="ck-promo__applied">
              <span><strong>{promoCode}</strong> applied · you save {formatINR(quote.discount)}</span>
              <button type="button" onClick={removeCode}>Remove</button>
            </div>
          ) : (
            <form
              className="ck-promo__form"
              onSubmit={(e) => {
                e.preventDefault();
                applyCode(promoInput);
              }}
            >
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="Enter code"
                aria-label="Promo code"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={20}
              />
              <button type="submit" disabled={!promoInput.trim()}>Apply</button>
            </form>
          )}

          {!applied && offers.length > 0 && (
            <ul className="ck-offers" aria-label="Available offers">
              {offers.map((o) => (
                <li key={o.code}>
                  <button type="button" onClick={() => applyCode(o.code)}>
                    <span className="ck-offers__code">{o.code}</span>
                    <span className="ck-offers__text">
                      {o.description || (o.type === "percent" ? `${o.value}% off` : `${formatINR(o.value)} off`)}
                      {o.minOrder > 0 && ` · min ${formatINR(o.minOrder)}`}
                    </span>
                    <span className="ck-offers__apply">Apply</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Link to="/shop" className="ck-link ck-continue">← Continue shopping</Link>
      </div>

      <SummaryCard quote={quote} loading={quoting} error={quoteError} fallbackSubtotal={cartTotal}>
        <button type="button" className="ck-btn ck-btn--primary ck-btn--block ck-desktop-only" onClick={onCheckout} disabled={!canCheckout}>
          Proceed to checkout
        </button>
      </SummaryCard>

      <StickyBar label="Total" value={quote ? formatINR(quote.totalAmount) : "—"} cta="Checkout" onClick={onCheckout} disabled={!canCheckout} />
    </div>
  );
}

// phones: keeps the total and the main action always within thumb reach
function StickyBar({ label, value, cta, onClick, disabled }) {
  return (
    <div className="ck-sticky">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <button type="button" onClick={onClick} disabled={disabled}>{cta}</button>
    </div>
  );
}

/* ============================================================
   Step 2 — Address
   ============================================================ */

const EMPTY_ADDRESS = {
  fullName: "",
  phone: "",
  addressLine1: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
};

function AddressStep({ onBack, onContinue, promoCode }) {
  const { cartItems, cartTotal, API_URL } = useContext(Context);
  const { quote, loading: quoting, error: quoteError } = useQuote(API_URL, cartItems, promoCode);

  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  const authHeaders = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });

  const getAddresses = async () => {
    try {
      const res = await axios.get(`${API_URL}/personal/address/getaddress`, authHeaders());
      return res.data.success ? res.data.data || [] : [];
    } catch (err) {
      console.error("Error fetching addresses:", err.response?.data || err.message);
      return [];
    }
  };

  useEffect(() => {
    (async () => {
      const data = await getAddresses();
      setAddresses(data);
      const def = data.find((a) => a.isDefault) || data[0];
      if (def) setSelectedId(def._id);
      if (data.length === 0) setShowForm(true); // nothing saved yet: go straight to the form
      setLoadingAddresses(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    const phone = form.phone.replace(/[\s-]/g, "").replace(/^\+?91/, "");
    if (!form.fullName.trim()) next.fullName = "Enter the recipient's full name.";
    if (form.country === "India" ? !/^[6-9]\d{9}$/.test(phone) : phone.length < 7) {
      next.phone = form.country === "India" ? "Enter a valid 10-digit mobile number." : "Enter a valid phone number.";
    }
    if (!form.addressLine1.trim()) next.addressLine1 = "Enter the house / street address.";
    if (!form.city.trim()) next.city = "Enter the city.";
    if (!form.state.trim()) next.state = "Enter the state.";
    if (form.country === "India" ? !/^\d{6}$/.test(form.postalCode.trim()) : !form.postalCode.trim()) {
      next.postalCode = form.country === "India" ? "Enter a 6-digit PIN code." : "Enter the postal code.";
    }
    setErrors(next);
    return next;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const problems = validate();
    if (Object.keys(problems).length) {
      setTimeout(() => formRef.current?.querySelector("[aria-invalid='true']")?.focus(), 0);
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post(
        `${API_URL}/personal/address/addtoaddress`,
        { ...form, phone: form.phone.replace(/[\s-]/g, "") },
        authHeaders()
      );
      if (res.data.success) {
        toast.success("Address saved");
        setForm(EMPTY_ADDRESS);
        setShowForm(false);
        const refreshed = await getAddresses();
        setAddresses(refreshed);
        const newest = refreshed[refreshed.length - 1];
        if (newest) setSelectedId(newest._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't save the address");
    } finally {
      setSaving(false);
    }
  };

  const handleContinue = () => {
    if (!selectedId) {
      toast.error("Choose a delivery address first");
      return;
    }
    onContinue({
      addressId: selectedId,
      address: addresses.find((a) => a._id === selectedId),
      productIds: cartItems.map((i) => i.id),
    });
  };

  const canContinue = !!selectedId && !showForm && !quoteError;

  return (
    <div className="ck-layout">
      <div className="ck-main">
        <button type="button" className="ck-back" onClick={onBack}><BackIcon /> Back to bag</button>

        <header className="ck-head">
          <h1>Delivery address</h1>
          <p>Where should we send your order?</p>
        </header>

        <SummaryCard collapsible quote={quote} loading={quoting} error={quoteError} fallbackSubtotal={cartTotal} items={cartItems} />

        {loadingAddresses ? (
          <div className="ck-skel" aria-busy="true"><div /><div /></div>
        ) : (
          <>
            {addresses.length > 0 && (
              <ul className="ck-addresses" role="radiogroup" aria-label="Saved addresses">
                {addresses.map((a) => {
                  const on = selectedId === a._id;
                  return (
                    <li key={a._id}>
                      <label className={`ck-address${on ? " is-selected" : ""}`}>
                        <input type="radio" name="address" checked={on} onChange={() => { setSelectedId(a._id); setShowForm(false); }} />
                        <span className="ck-address__radio" aria-hidden="true" />
                        <span className="ck-address__body">
                          <strong>
                            {a.fullName}
                            {a.isDefault && <em>Default</em>}
                          </strong>
                          <span>{a.addressLine1}</span>
                          <span>{a.city}, {a.state} {a.postalCode}</span>
                          <span className="ck-muted">{a.country} · {a.phone}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            {!showForm && (
              <button type="button" className="ck-add" onClick={() => setShowForm(true)}>
                <span aria-hidden="true">＋</span> Add a new address
              </button>
            )}

            {showForm && (
              <form className="ck-card ck-form" onSubmit={handleAdd} noValidate ref={formRef}>
                <h2>{addresses.length ? "New address" : "Add your delivery address"}</h2>
                <div className="ck-form__grid">
                  <Field label="Full name" value={form.fullName} onChange={update("fullName")} error={errors.fullName} autoComplete="name" />
                  <Field label="Mobile number" type="tel" inputMode="tel" value={form.phone} onChange={update("phone")} error={errors.phone} autoComplete="tel" placeholder="98765 43210" />
                  <Field label="Address (house, street, area)" value={form.addressLine1} onChange={update("addressLine1")} error={errors.addressLine1} full autoComplete="address-line1" />
                  <Field label="City" value={form.city} onChange={update("city")} error={errors.city} autoComplete="address-level2" />
                  <Field label="State" value={form.state} onChange={update("state")} error={errors.state} autoComplete="address-level1" />
                  <Field label="PIN / postal code" inputMode="numeric" value={form.postalCode} onChange={update("postalCode")} error={errors.postalCode} autoComplete="postal-code" maxLength={form.country === "India" ? 6 : 10} />
                  <label className="ck-field">
                    <span>Country</span>
                    <select value={form.country} onChange={update("country")} autoComplete="country-name">
                      <option>India</option>
                      <option>United States</option>
                      <option>Canada</option>
                      <option>United Kingdom</option>
                      <option>Australia</option>
                    </select>
                  </label>
                </div>
                <div className="ck-form__actions">
                  {addresses.length > 0 && (
                    <button type="button" className="ck-btn" onClick={() => { setShowForm(false); setErrors({}); }}>Cancel</button>
                  )}
                  <button type="submit" className="ck-btn ck-btn--primary" disabled={saving}>{saving ? "Saving…" : "Save & use this address"}</button>
                </div>
              </form>
            )}
          </>
        )}

        <button type="button" className="ck-btn ck-btn--primary ck-btn--block ck-desktop-only ck-continue-btn" onClick={handleContinue} disabled={!canContinue}>
          Continue to payment
        </button>
      </div>

      <SummaryCard desktopOnly quote={quote} loading={quoting} error={quoteError} fallbackSubtotal={cartTotal} items={cartItems} />

      <StickyBar label="Total" value={quote ? formatINR(quote.totalAmount) : "—"} cta="Continue" onClick={handleContinue} disabled={!canContinue} />
    </div>
  );
}

function Field({ label, error, full, ...inputProps }) {
  return (
    <label className={`ck-field${full ? " ck-field--full" : ""}${error ? " has-error" : ""}`}>
      <span>{label}</span>
      <input {...inputProps} aria-invalid={error ? "true" : "false"} />
      {error && <em role="alert">{error}</em>}
    </label>
  );
}

/* ============================================================
   Step 3 — Payment
   ============================================================ */

function PaymentPage({ checkoutData, onBack }) {
  const { cartItems, cartTotal, API_URL, setCart } = useContext(Context);
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [method, setMethod] = useState("online"); // "online" (Razorpay: UPI, cards, netbanking, wallets) | "cod"

  const promoCode = checkoutData?.promoCode || undefined;
  const { quote, loading: quoting, error: quoteError } = useQuote(API_URL, cartItems, promoCode);
  const canPay = !!quote && !quoting && !quoteError && !placing;
  const address = checkoutData?.address;

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const buildItems = () =>
    cartItems.map((item) => ({
      productId: item.id,
      variantId: item.variantId || undefined,
      size: item.size || undefined,
      quantity: item.qty,
    }));

  const authHeader = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });

  const done = () => {
    setCart({});
    navigate("/order-confirmation/ordered");
  };

  const handleCod = async () => {
    setPlacing(true);
    try {
      const { data } = await axios.post(
        `${API_URL}/order/placeorder`,
        { items: buildItems(), addressId: checkoutData.addressId, paymentMode: "COD", promoCode },
        authHeader()
      );
      if (!data.success) {
        toast.error(data.message || "Could not place the order");
        return;
      }
      toast.success("Order placed. Pay when it arrives.");
      done();
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong placing your order");
    } finally {
      setPlacing(false);
    }
  };

  const handleOnline = async () => {
    setPlacing(true);
    try {
      if (!localStorage.getItem("token")) {
        toast.error("Please log in first");
        navigate("/login");
        return;
      }

      const { data } = await axios.post(
        `${API_URL}/order/placeorder`,
        { items: buildItems(), addressId: checkoutData.addressId, paymentMode: "Prepaid", promoCode },
        authHeader()
      );
      if (!data.success) {
        toast.error(data.message || "Could not start payment");
        return;
      }

      const { order, orderId, key } = data;
      if (!order?.id || !key) {
        toast.error("Payment isn't available right now. Please try again or choose Cash on Delivery.");
        return;
      }
      if (!window.Razorpay) {
        toast.error("The payment window didn't load. Check your connection and try again.");
        return;
      }

      const rzp = new window.Razorpay({
        key,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Humi's Fragrance",
        description: "Order payment",
        order_id: order.id,
        handler: async (response) => {
          try {
            const verify = await axios.post(
              `${API_URL}/order/verifypayment`,
              {
                orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              authHeader()
            );
            if (verify.data.success) {
              toast.success("Payment successful!");
              done();
            } else {
              toast.error(verify.data.message || "Payment verification failed");
            }
          } catch (err) {
            toast.error(err.response?.data?.message || "Payment verification failed. If money was deducted, contact support.");
          }
        },
        prefill: { name: address?.fullName || "", contact: address?.phone || "" },
        theme: { color: "#755b00" },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            toast.info("Payment cancelled");
          },
        },
      });
      rzp.on("payment.failed", (r) => toast.error(r.error?.description || "Payment failed. Please try again."));
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to start payment. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  const place = () => {
    if (!checkoutData?.addressId) {
      toast.error("Missing delivery address");
      onBack();
      return;
    }
    return method === "cod" ? handleCod() : handleOnline();
  };

  const total = quote ? formatINR(quote.totalAmount) : "";
  const cta = placing ? "Processing…" : method === "cod" ? `Place order · ${total}` : `Pay ${total} securely`;

  return (
    <div className="ck-layout">
      <div className="ck-main">
        <button type="button" className="ck-back" onClick={onBack}><BackIcon /> Back to address</button>

        <header className="ck-head">
          <h1>Payment</h1>
          <p>Choose how you'd like to pay</p>
        </header>

        <SummaryCard collapsible quote={quote} loading={quoting} error={quoteError} fallbackSubtotal={cartTotal} items={cartItems} />

        {address && (
          <section className="ck-card ck-ship-to">
            <div>
              <h2>Delivering to</h2>
              <p><strong>{address.fullName}</strong></p>
              <p>{address.addressLine1}, {address.city}, {address.state} {address.postalCode}</p>
              <p className="ck-muted">{address.phone}</p>
            </div>
            <button type="button" className="ck-link" onClick={onBack}>Change</button>
          </section>
        )}

        <section className="ck-card" aria-label="Payment method">
          <h2>Payment method</h2>
          <div className="ck-methods" role="radiogroup">
            <label className={`ck-method${method === "online" ? " is-selected" : ""}`}>
              <input type="radio" name="pm" checked={method === "online"} onChange={() => setMethod("online")} />
              <span className="ck-method__radio" aria-hidden="true" />
              <span className="ck-method__icon"><CardIcon /></span>
              <span className="ck-method__body">
                <strong>Pay online <em>Recommended</em></strong>
                <span>UPI, credit / debit cards, netbanking & wallets via Razorpay</span>
              </span>
            </label>

            <label className={`ck-method${method === "cod" ? " is-selected" : ""}`}>
              <input type="radio" name="pm" checked={method === "cod"} onChange={() => setMethod("cod")} />
              <span className="ck-method__radio" aria-hidden="true" />
              <span className="ck-method__icon"><CashIcon /></span>
              <span className="ck-method__body">
                <strong>Cash on delivery</strong>
                <span>Pay the courier when your order arrives. Keep exact change ready.</span>
              </span>
            </label>
          </div>
        </section>

        <button type="button" className="ck-btn ck-btn--primary ck-btn--block ck-btn--lg ck-desktop-only" onClick={place} disabled={!canPay}>
          {cta}
        </button>
        <p className="ck-fineprint">
          By placing your order you agree to our terms. Payments are processed securely by Razorpay; we never see your card details.
        </p>
      </div>

      <SummaryCard desktopOnly quote={quote} loading={quoting} error={quoteError} fallbackSubtotal={cartTotal} items={cartItems} />

      <StickyBar label="Total" value={total || "—"} cta={placing ? "Processing…" : method === "cod" ? "Place order" : "Pay now"} onClick={place} disabled={!canPay} />
    </div>
  );
}

/* ---------------------------- Icons ---------------------------- */

const svg = (children, size = 16) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const TrashIcon = () => svg(<><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></>, 14);
const LockIcon = () => svg(<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>, 14);
const TruckIcon = () => svg(<><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17" r="1.8" /><circle cx="17" cy="17" r="1.8" /></>, 14);
const ReturnIcon = () => svg(<><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></>, 14);
const BackIcon = () => svg(<path d="M15 5l-7 7 7 7" />, 14);
const CardIcon = () => svg(<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>, 22);
const CashIcon = () => svg(<><rect x="3" y="7" width="18" height="10" rx="2" /><circle cx="12" cy="12" r="2.3" /><path d="M7 12h.01M17 12h.01" /></>, 22);
const BagIcon = () => svg(<><path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2" /></>, 44);
