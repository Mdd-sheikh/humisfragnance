import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";

const pick = (body) => {
    const out = {};
    if (body.code !== undefined) out.code = body.code;
    if (body.description !== undefined) out.description = body.description;
    if (body.type !== undefined) out.type = body.type;
    if (body.value !== undefined) out.value = Number(body.value);
    if (body.maxDiscount !== undefined) out.maxDiscount = Number(body.maxDiscount) || 0;
    if (body.minOrder !== undefined) out.minOrder = Number(body.minOrder) || 0;
    if (body.usageLimit !== undefined) out.usageLimit = Number(body.usageLimit) || 0;
    if (body.expiresAt !== undefined) out.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    if (body.isActive !== undefined) out.isActive = body.isActive === true || body.isActive === "true";
    return out;
};

const handleError = (res, error, fallback) => {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "A coupon with this code already exists" });
    if (error.name === "ValidationError") {
        return res.status(400).json({ success: false, message: Object.values(error.errors)[0]?.message || "Invalid coupon" });
    }
    console.error(fallback, error);
    res.status(500).json({ success: false, message: fallback });
};

/** GET /api/coupon/public — offers the storefront may advertise on the cart page */
export const getPublicCoupons = async (req, res) => {
    try {
        const now = new Date();
        const coupons = await Coupon.find({
            isActive: true,
            $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        })
            .sort({ createdAt: -1 })
            .limit(6)
            .select("code description type value minOrder maxDiscount usageLimit usedCount")
            .lean();

        res.status(200).json({
            success: true,
            coupons: coupons.filter((c) => !(c.usageLimit > 0 && c.usedCount >= c.usageLimit)),
        });
    } catch (error) {
        handleError(res, error, "Failed to load offers");
    }
};

/** GET /api/coupon — admin list */
export const listCoupons = async (req, res) => {
    try {
        const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, coupons });
    } catch (error) {
        handleError(res, error, "Failed to load coupons");
    }
};

/** POST /api/coupon — admin create */
export const createCoupon = async (req, res) => {
    try {
        const coupon = await Coupon.create(pick(req.body));
        res.status(201).json({ success: true, coupon });
    } catch (error) {
        handleError(res, error, "Failed to create coupon");
    }
};

/** PUT /api/coupon/:id — admin update */
export const updateCoupon = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid coupon id" });
        }
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) return res.status(404).json({ success: false, message: "Coupon not found" });

        coupon.set(pick(req.body));
        await coupon.save();
        res.status(200).json({ success: true, coupon });
    } catch (error) {
        handleError(res, error, "Failed to update coupon");
    }
};

/** DELETE /api/coupon/:id — admin delete */
export const deleteCoupon = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid coupon id" });
        }
        const coupon = await Coupon.findByIdAndDelete(req.params.id);
        if (!coupon) return res.status(404).json({ success: false, message: "Coupon not found" });
        res.status(200).json({ success: true, message: "Coupon deleted" });
    } catch (error) {
        handleError(res, error, "Failed to delete coupon");
    }
};
