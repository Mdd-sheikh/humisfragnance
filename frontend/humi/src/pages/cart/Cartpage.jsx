import React, { useState, useEffect } from "react";
import "./Cartpage.css";
import { useContext } from "react";
import { Context } from "../../context/Context";
import { toast } from "react-toastify";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import useQuote from "./useQuote";

function formatINR(amount) {
  const n = Number(amount) || 0;
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

const STEPS = ["Bag", "Address", "Payment"];

/**
 * Full checkout flow: Shopping Bag -> Shipping Address -> Payment.
 * Totals (discount, shipping, grand total) come from the server's /order/quote, the same
 * function that prices the real order, so the shopper never sees a number they won't be charged.
 */
export default function CartPage() {
  const [step, setStep] = useState("cart");
  const [checkoutData, setCheckoutData] = useState(null);

  // the applied coupon code survives cart -> address -> payment (the server re-validates it)
  const [promoCode, setPromoCode] = useState("");

  const stepIndex = step === "cart" ? 0 : step === "address" ? 1 : 2;

  // always start each step at the top (matters on phones)
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  return (
    <div className="cart-page">
      <ol className="checkout-steps" aria-label="Checkout progress">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`checkout-steps__item${i === stepIndex ? " is-current" : ""}${i < stepIndex ? " is-done" : ""}`}
            aria-current={i === stepIndex ? "step" : undefined}
          >
            <span className="checkout-steps__dot">{i < stepIndex ? "✓" : i + 1}</span>
            <span className="checkout-steps__label">{label}</span>
          </li>
        ))}
      </ol>

      {step === "cart" && (
        <ShoppingBag
          onCheckout={() => setStep("address")}
          promoCode={promoCode}
          setPromoCode={setPromoCode}
        />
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
      {step === "payment" && (
        <PaymentPage
          checkoutData={checkoutData}
          onBack={() => setStep("address")}
        />
      )}
    </div>
  );
}

/* ============================================================
   Shared: price breakdown + free-shipping progress
   ============================================================ */

function FreeShippingBar({ quote }) {
  if (!quote) return null;
  const { freeShippingThreshold: goal, freeShippingRemaining: left, itemsTotal } = quote;
  const pct = Math.min(100, Math.round((itemsTotal / goal) * 100));
  return (
    <div className="ship-bar">
      <p className="ship-bar__text">
        {left > 0 ? (
          <>Add <strong>{formatINR(left)}</strong> more for <strong>free shipping</strong></>
        ) : (
          <>🎉 You've unlocked <strong>free shipping</strong></>
        )}
      </p>
      <div className="ship-bar__track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="ship-bar__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function PriceRows({ quote, loading, fallbackSubtotal }) {
  const subtotal = quote?.itemsTotal ?? fallbackSubtotal;
  return (
    <div className={`price-rows${loading ? " is-loading" : ""}`}>
      <div className="order-summary__row">
        <span>Subtotal</span>
        <span>{formatINR(subtotal)}</span>
      </div>

      {quote?.discount > 0 && (
        <div className="order-summary__row order-summary__row--discount">
          <span>Discount{quote.coupon ? ` (${quote.coupon.code})` : ""}</span>
          <span>−{formatINR(quote.discount)}</span>
        </div>
      )}

      <div className="order-summary__row">
        <span>Shipping</span>
        {quote ? (
          <span className={quote.shippingFee === 0 ? "price-free" : undefined}>
            {quote.shippingFee === 0 ? "Free" : formatINR(quote.shippingFee)}
          </span>
        ) : (
          <span className="order-summary__note">Calculating…</span>
        )}
      </div>

      <div className="order-summary__total">
        <span>Total</span>
        <span>{quote ? formatINR(quote.totalAmount) : "—"}</span>
      </div>
    </div>
  );
}

/* ============================================================
   Step 1 — Shopping Bag
   ============================================================ */

function ShoppingBag({ onCheckout, promoCode, setPromoCode }) {
  const { cartItems, cartCount, cartTotal, updateQty, removeFromCart, API_URL } =
    useContext(Context);

  const { quote, loading: quoting, error: quoteError } = useQuote(API_URL, cartItems, promoCode);

  const [promoInput, setPromoInput] = useState(promoCode || "");
  const [offers, setOffers] = useState([]);

  // advertised offers (live coupons the owner has published)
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

  // if the server rejects the applied code (expired, min order no longer met), drop it and say why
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
  const invalid = promoCode && quote?.couponError;
  const canCheckout = cartItems.length > 0 && !quoteError && !quoting && !!quote;

  return (
    <div className="bag-layout">
      <div className="bag-main">
        <header className="bag-header">
          <h1 className="bag-header__title">Shopping Bag</h1>
          <p className="bag-header__subtitle">
            {cartCount} {cartCount === 1 ? "item" : "items"} in your selection
          </p>
        </header>

        {cartItems.length === 0 ? (
          <div className="bag-empty">
            <p className="bag-empty__text">Your bag is empty.</p>
            <p className="bag-empty__hint">
              Items you add to your bag will show up here.
            </p>
            <Link to="/shop" className="bag-empty__cta">Continue shopping</Link>
          </div>
        ) : (
          <>
            <FreeShippingBar quote={quote} />

            <ul className="bag-list">
              {cartItems.map((item) => (
                <li key={item.id} className="bag-item">
                  <div className="bag-item__media">
                    <img src={item.image} alt={item.name} />
                  </div>

                  <div className="bag-item__info">
                    <div className="bag-item__top">
                      <h3 className="bag-item__name">{item.name}</h3>
                      <span className="bag-item__price">
                        {formatINR(item.price * item.qty)}
                      </span>
                    </div>
                    <p className="bag-item__variant">
                      {item.variant || item.notes ? `${item.variant || item.notes} · ` : ""}
                      {formatINR(item.price)} each
                    </p>

                    <div className="bag-item__actions">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, item.qty - 1)}
                          disabled={item.qty <= 1}
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          −
                        </button>
                        <span>{String(item.qty).padStart(2, "0")}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, item.qty + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          +
                        </button>
                      </div>

                      <div className="bag-item__links">
                        <button
                          type="button"
                          className="bag-item__link"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <TrashIcon /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <section className="promo" aria-label="Promotional code">
              <label className="promo__label" htmlFor="promo-code">
                Promotional Code
              </label>

              {applied ? (
                <div className="promo__applied">
                  <span>
                    <strong>{promoCode}</strong> applied — you save {formatINR(quote.discount)}
                  </span>
                  <button type="button" onClick={removeCode}>Remove</button>
                </div>
              ) : (
                <form
                  className="promo__row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyCode(promoInput);
                  }}
                >
                  <input
                    id="promo-code"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    autoCapitalize="characters"
                    autoComplete="off"
                    maxLength={20}
                  />
                  <button type="submit" disabled={!promoInput.trim()}>Apply</button>
                </form>
              )}

              {invalid && <p className="promo__message promo__message--error">{quote.couponError}</p>}

              {!applied && offers.length > 0 && (
                <ul className="offers" aria-label="Available offers">
                  {offers.map((o) => (
                    <li key={o.code}>
                      <button type="button" className="offer" onClick={() => applyCode(o.code)}>
                        <span className="offer__code">{o.code}</span>
                        <span className="offer__text">
                          {o.description ||
                            (o.type === "percent" ? `${o.value}% off` : `${formatINR(o.value)} off`)}
                          {o.minOrder > 0 && ` · min ${formatINR(o.minOrder)}`}
                        </span>
                        <span className="offer__apply">Tap to apply</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>

      {cartItems.length > 0 && (
        <aside className="bag-sidebar">
          <div className="order-summary">
            <h2 className="order-summary__title">Order Summary</h2>

            <PriceRows quote={quote} loading={quoting} fallbackSubtotal={cartTotal} />

            {quoteError && <p className="promo__message promo__message--error">{quoteError}</p>}

            <button
              type="button"
              className="order-summary__checkout"
              onClick={onCheckout}
              disabled={!canCheckout}
            >
              Proceed to Checkout
            </button>

            <p className="order-summary__secure">
              <LockIcon /> Secure encrypted checkout
            </p>
          </div>
        </aside>
      )}

      {/* phones: a sticky bar keeps the total and checkout button always in reach */}
      {cartItems.length > 0 && (
        <div className="mobile-checkout">
          <div className="mobile-checkout__sum">
            <span>Total</span>
            <strong>{quote ? formatINR(quote.totalAmount) : "—"}</strong>
          </div>
          <button type="button" onClick={onCheckout} disabled={!canCheckout}>
            Checkout
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Step 2 — Shipping Address
   ============================================================ */

function AddressStep({ onBack, onContinue }) {
  const { cartCount, cartItems, API_URL } = useContext(Context);

  // ---- saved addresses (same fetch logic as Settingspage) ----
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const getAddress = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${API_URL}/personal/address/getaddress`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.data.success) {
        console.error(response.data.message);
        return [];
      }
      return response.data.data;
    } catch (error) {
      console.error("Error fetching addresses:", error.response?.data || error.message);
      return [];
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoadingAddresses(true);
      const data = await getAddress();
      setAddresses(data || []);
      // auto-select the default one, if any
      const def = (data || []).find((a) => a.isDefault);
      if (def) setSelectedAddressId(def._id);
      setLoadingAddresses(false);
    };
    load();
  }, []);

  // ---- "add new address" form (collapsed by default) ----
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  });
  const [errors, setErrors] = useState({});

  const update = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = "Full name is required.";
    if (!form.phone.trim()) next.phone = "Phone number is required.";
    if (!form.addressLine1.trim()) next.addressLine1 = "Address is required.";
    if (!form.city.trim()) next.city = "City is required.";
    if (!form.state.trim()) next.state = "State is required.";
    if (!form.postalCode.trim()) next.postalCode = "Postal code is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API_URL}/personal/address/addtoaddress`,
        form,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        toast.success("Address added");
        setForm({
          fullName: "",
          phone: "",
          addressLine1: "",
          city: "",
          state: "",
          postalCode: "",
          country: "India",
        });
        setShowForm(false);

        // refresh list and auto-select the newly created address
        const refreshed = await getAddress();
        setAddresses(refreshed || []);
        const newest = refreshed?.[refreshed.length - 1];
        if (newest) setSelectedAddressId(newest._id);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add address");
    }
  };

  // ---- continue to payment ----
  const handleContinue = () => {
    if (!selectedAddressId) {
      toast.error("Please select a shipping address");
      return;
    }

    const productIds = cartItems.map((item) => item.id);
    const selected = addresses.find((a) => a._id === selectedAddressId);

    onContinue({
      addressId: selectedAddressId,
      address: selected,
      productIds,
    });
  };

  return (
    <div className="bag-layout">
      <div className="bag-main">
        <button type="button" className="step-back" onClick={onBack}>
          <BackIcon /> Back to bag
        </button>

        <header className="bag-header">
          <h1 className="bag-header__title">Shipping Address</h1>
          <p className="bag-header__subtitle">
            Where should we send your {cartCount}{" "}
            {cartCount === 1 ? "item" : "items"}?
          </p>
        </header>

        {/* ---- saved address list ---- */}
        {loadingAddresses ? (
          <p>Loading addresses...</p>
        ) : addresses.length === 0 ? (
          <p className="bag-empty__hint">
            No saved addresses yet. Add one below.
          </p>
        ) : (
          <ul className="address-list">
            {addresses.map((a) => (
              <li
                key={a._id}
                className={`address-item selectable-address${selectedAddressId === a._id ? " selected" : ""
                  }`}
                onClick={() => setSelectedAddressId(a._id)}
                style={{ cursor: "pointer" }}
              >
                <div>
                  <input
                    type="radio"
                    name="selectedAddress"
                    checked={selectedAddressId === a._id}
                    onChange={() => setSelectedAddressId(a._id)}
                  />
                  <span className="address-label">
                    {a.label || a.fullName}
                    {a.isDefault && <span className="pill">Default</span>}
                  </span>
                  <span className="address-line">
                    {a.addressLine1}, {a.city}, {a.state} {a.postalCode}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "Cancel" : "+ Add new address"}
        </button>

        {/* ---- add-new-address form ---- */}
        {showForm && (
          <form className="address-form" onSubmit={handleAddAddress} noValidate>
            <div className="address-form__grid">
              <Field label="Full Name" value={form.fullName} onChange={update("fullName")} error={errors.fullName} autoComplete="name" />
              <Field label="Phone Number" type="tel" value={form.phone} onChange={update("phone")} error={errors.phone} autoComplete="tel" />
              <Field label="Address Line 1" value={form.addressLine1} onChange={update("addressLine1")} error={errors.addressLine1} full autoComplete="address-line1" />
              <Field label="City" value={form.city} onChange={update("city")} error={errors.city} autoComplete="address-level2" />
              <Field label="State" value={form.state} onChange={update("state")} error={errors.state} autoComplete="address-level1" />
              <Field label="Postal Code" value={form.postalCode} onChange={update("postalCode")} error={errors.postalCode} autoComplete="postal-code" />
              <label className="field">
                <span className="field__label">Country</span>
                <select value={form.country} onChange={update("country")}>
                  <option>India</option>
                  <option>United States</option>
                  <option>Canada</option>
                  <option>United Kingdom</option>
                  <option>Australia</option>
                </select>
              </label>
            </div>
            <button type="submit" className="address-form__submit">
              Save address
            </button>
          </form>
        )}

        <button
          type="button"
          className="address-form__submit"
          style={{ marginTop: "16px" }}
          onClick={handleContinue}
          disabled={!selectedAddressId}
        >
          Continue to Payment
        </button>
      </div>
    </div>
  );
}

function Field({ label, error, full, ...inputProps }) {
  return (
    <label className={`field ${full ? "field--full" : ""}`}>
      <span className="field__label">{label}</span>
      <input {...inputProps} />
      {error && <span className="field__error">{error}</span>}
    </label>
  );
}

/*==========================================payment page ===========================*/

/* ============================================================
   Step 3 — Payment
   ============================================================ */

function PaymentPage({ checkoutData, onBack }) {
  const { cartItems, cartTotal, API_URL, setCart } = useContext(Context);
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("upi"); // "cod" | "upi" | "card"

  // the coupon chosen in the bag; the server re-validates it when the order is created
  const promoCode = checkoutData?.promoCode || undefined;
  const { quote, loading: quoting, error: quoteError } = useQuote(API_URL, cartItems, promoCode);
  const canPay = !!quote && !quoting && !quoteError;

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, []);

  const buildItems = () =>
    cartItems.map((item) => ({
      productId: item.id,
      variantId: item.variantId || undefined,
      size: item.size || undefined,
      quantity: item.qty,
    }));

  // ---------------- Cash on Delivery ----------------
  const handleCodOrder = async () => {
    setPlacing(true);
    try {
      const token = localStorage.getItem("token");

      const { data } = await axios.post(
        `${API_URL}/order/placeorder`,
        {
          items: buildItems(),
          addressId: checkoutData.addressId,
          paymentMode: "COD", // fixed — was missing paymentMode, so backend always defaulted to Prepaid
          promoCode, // NEW — backend re-validates the code and recalculates the total itself
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!data.success) {
        toast.error(data.message || "Could not place order");
        navigate("/cart");
        return;
      }

      toast.success("Order placed! Pay on delivery.");
      setCart({});
      navigate(`/order-confirmation/ordered`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
      navigate("/cart");
    } finally {
      setPlacing(false);
    }
  };

  // ---------------- UPI / Card via Razorpay ----------------
  const handleOnlinePayment = async () => {
    setPlacing(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error("Please login first");
        navigate("/login");
        return;
      }

      if (!checkoutData?.addressId) {
        toast.error("Shipping address is missing");
        navigate("/cart");
        return;
      }

      // 1. Create order on backend
      const { data } = await axios.post(
        `${API_URL}/order/placeorder`,
        {
          items: buildItems(),
          addressId: checkoutData.addressId,
          paymentMode: "Prepaid",
          promoCode, // NEW — backend re-validates the code and computes order.amount from it
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // 2. Check backend response
      if (!data.success) {
        toast.error(data.message || "Could not start payment");
        return;
      }

      const { order, orderId, key } = data;

      // Safety checks
      if (!order?.id) {
        console.error("Razorpay order missing:", data);
        toast.error("Razorpay order was not created");
        return;
      }

      if (!key) {
        console.error("Razorpay key missing:", data);
        toast.error("Razorpay configuration error");
        return;
      }

      // 3. Check Razorpay SDK
      if (!window.Razorpay) {
        toast.error("Razorpay is not loaded. Please refresh and try again.");
        return;
      }

      console.log("Razorpay Order:", order);
      console.log("Backend Order ID:", orderId);
      console.log("Razorpay Key:", key);

      // 4. Razorpay Checkout options
      const options = {
        key: key,

        amount: order.amount,

        currency: order.currency || "INR",

        name: "Humi's Attars",

        description: "Order Payment",

        order_id: order.id,

        // IMPORTANT:
        // Do NOT restrict payment methods here.
        // Razorpay will handle UPI / QR / Card / other available methods.

        handler: async (response) => {
          console.log("Razorpay success response:", response);

          try {
            // 5. Verify payment on your backend
            const verifyRes = await axios.post(
              `${API_URL}/order/verifypayment`,
              {
                orderId: orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            console.log("Payment verification response:", verifyRes.data);

            if (verifyRes.data.success) {
              toast.success("Payment successful!");

              // Clear cart
              setCart({});

              // Go to order confirmation
              navigate(`/order-confirmation/ordered`);
            } else {
              toast.error(
                verifyRes.data.message || "Payment verification failed"
              );
            }
          } catch (err) {
            console.error(
              "PAYMENT VERIFICATION ERROR:",
              err.response?.data || err
            );

            toast.error(
              err.response?.data?.message ||
              "Payment verification failed"
            );
          }
        },

        prefill: {
          name: checkoutData?.address?.fullName || "",
          contact: checkoutData?.address?.phone || "",
        },

        theme: {
          color: "#c9a227",
        },

        modal: {
          ondismiss: () => {
            console.log("Razorpay checkout closed");

            setPlacing(false);

            toast.info("Payment cancelled");
          },
        },
      };

      // 6. Create Razorpay instance
      const rzp = new window.Razorpay(options);

      // 7. VERY IMPORTANT:
      // Show the real Razorpay error instead of generic "Payment failed"
      rzp.on("payment.failed", (response) => {
        console.error(
          "================ RAZORPAY PAYMENT FAILED ================"
        );

        console.error("Full error:", response.error);

        console.error("Code:", response.error?.code);

        console.error(
          "Description:",
          response.error?.description
        );

        console.error(
          "Source:",
          response.error?.source
        );

        console.error(
          "Step:",
          response.error?.step
        );

        console.error(
          "Reason:",
          response.error?.reason
        );

        console.error(
          "Metadata:",
          response.error?.metadata
        );

        console.error(
          "=========================================================="
        );

        toast.error(
          response.error?.description ||
          "Payment failed. Please try again."
        );
      });

      // 8. OPEN RAZORPAY
      rzp.open();

    } catch (err) {
      console.error(
        "CREATE RAZORPAY ORDER ERROR:",
        err.response?.data || err
      );

      toast.error(
        err.response?.data?.message ||
        "Unable to start payment. Please try again."
      );
    } finally {
      setPlacing(false);
    }
  };

  const handlePlaceOrder = () => {
    if (!checkoutData?.addressId) {
      toast.error("Missing shipping address");
      navigate("/cart");
      return;
    }

    if (paymentMethod === "cod") {
      handleCodOrder();
    } else {
      handleOnlinePayment();
    }
  };

  return (
    <div className="bag-layout">
      <div className="bag-main">
        <button type="button" className="step-back" onClick={onBack}>
          <BackIcon /> Back to address
        </button>

        <header className="bag-header">
          <h1 className="bag-header__title">Payment</h1>
          <p className="bag-header__subtitle">
            Review your order and complete payment
          </p>
        </header>

        {checkoutData?.address && (
          <div className="confirmation__address">
            <strong>{checkoutData.address.fullName}</strong>
            <span>{checkoutData.address.addressLine1}</span>
            <span>
              {checkoutData.address.city}, {checkoutData.address.state}{" "}
              {checkoutData.address.postalCode}
            </span>
            <span>{checkoutData.address.country}</span>
          </div>
        )}

        {/* ---------------- Payment method selector ---------------- */}
        <div className="pm-block">
          <span className="pd-label">Choose Payment Method</span>
          <div className="pm-options">
            <button
              type="button"
              className={`pm-option${paymentMethod === "upi" ? " active" : ""}`}
              onClick={() => setPaymentMethod("upi")}
            >
              <span className="pm-option__title">UPI</span>
              <span className="pm-option__sub">Pay via any UPI app</span>
            </button>

            <button
              type="button"
              className={`pm-option${paymentMethod === "card" ? " active" : ""}`}
              onClick={() => setPaymentMethod("card")}
            >
              <span className="pm-option__title">Card</span>
              <span className="pm-option__sub">Credit / Debit card</span>
            </button>

            <button
              type="button"
              className={`pm-option${paymentMethod === "cod" ? " active" : ""}`}
              onClick={() => setPaymentMethod("cod")}
            >
              <span className="pm-option__title">Cash on Delivery</span>
              <span className="pm-option__sub">Pay when it arrives</span>
            </button>
          </div>
        </div>

        {/* order breakdown: identical numbers to what the server will charge */}
        <div className="order-summary" style={{ marginTop: "16px" }}>
          <PriceRows quote={quote} loading={quoting} fallbackSubtotal={cartTotal} />
          {quoteError && <p className="promo__message promo__message--error">{quoteError}</p>}
        </div>

        <ul className="pay-assure">
          <li><LockIcon /> Payments secured by Razorpay</li>
          <li>↩ Easy support if anything goes wrong</li>
          {paymentMethod === "cod" && <li>💵 Keep exact change ready for the courier</li>}
        </ul>

        <button
          type="button"
          className="address-form__submit"
          onClick={handlePlaceOrder}
          disabled={placing || !canPay}
        >
          {placing
            ? "Processing..."
            : paymentMethod === "cod"
              ? `Place Order (COD) · ${quote ? formatINR(quote.totalAmount) : ""}`
              : `Pay ${quote ? formatINR(quote.totalAmount) : ""} securely`}
        </button>
      </div>
    </div>
  );
}
/* ---------------------------- Icons ---------------------------- */

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M2.5 3.5h9M5.5 3.5V2a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M5.8 6.3v4M8.2 6.3v4M3.3 3.5l.5 8a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9l.5-8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.5" y="6" width="9" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <path d="M4.5 6V4a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M8.5 2.5L3 7l5.5 4.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}