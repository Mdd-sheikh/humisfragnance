import Coupon from "../models/Coupon.js";

export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 60;

export const shippingFor = (itemsTotal) => (itemsTotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);

/**
 * Validates a coupon code against a cart subtotal.
 * Returns { coupon, discount } or throws an Error with a customer-friendly message
 * (err.status = 400).
 */
export const applyCoupon = async (rawCode, itemsTotal) => {
    const code = String(rawCode ?? "").trim().toUpperCase();
    if (!code) return { coupon: null, discount: 0 };

    const fail = (message) => Object.assign(new Error(message), { status: 400 });

    const coupon = await Coupon.findOne({ code });
    if (!coupon || !coupon.isActive) throw fail("That code isn't valid.");
    if (coupon.expiresAt && coupon.expiresAt < new Date()) throw fail("This code has expired.");
    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) throw fail("This code has been fully redeemed.");
    if (itemsTotal < coupon.minOrder) {
        throw fail(`Add ₹${Math.ceil(coupon.minOrder - itemsTotal)} more to use ${coupon.code} (minimum ₹${coupon.minOrder}).`);
    }

    let discount = coupon.type === "percent" ? (itemsTotal * coupon.value) / 100 : coupon.value;
    if (coupon.type === "percent" && coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount);
    discount = Math.min(Math.round(discount), itemsTotal); // never more than the cart

    return { coupon, discount };
};

/** Counts a redemption (called once an order is confirmed). */
export const redeemCoupon = async (code) => {
    if (!code) return;
    await Coupon.updateOne({ code }, { $inc: { usedCount: 1 } });
};
