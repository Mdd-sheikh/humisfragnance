import bcrypt from "bcrypt";
import mongoose from "mongoose";
import Users from "../models/User.js";
import Profile from "../models/profileModel.js";
import Address from "../models/addressModel.js";
import Order from "../models/placeorder.js";
import Product from "../models/attarModel.js";
import cloudinary from "../config/cloudinary.js";
import { uploadToCloudinary } from "./profileController.js";

const GENDERS = ["female", "male", "other", ""];
const PHONE_RE = /^[0-9+\-\s]{7,15}$/;

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const serverError = (res, label, error) => {
    console.error(`${label}:`, error);
    return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
};

const prefsOf = (user) => ({
    orderEmails: user.preferences?.orderEmails ?? true,
    offers: user.preferences?.offers ?? true,
    sms: user.preferences?.sms ?? false,
});

/**
 * GET /api/account/me
 * Everything the Settings page needs in one request.
 */
export const getMe = async (req, res) => {
    try {
        const user = await Users.findById(req.user.id).select("-password -cartdata");
        if (!user) return fail(res, 404, "Account not found");

        const [profile, orders, addresses] = await Promise.all([
            Profile.findOne({ user: user._id }).lean(),
            Order.countDocuments({ user: user._id }),
            Address.countDocuments({ user: user._id }),
        ]);

        res.status(200).json({
            success: true,
            user: { id: user._id, username: user.username, email: user.email, createdAt: user.createdAt },
            profile: {
                firstName: profile?.firstName ?? "",
                lastName: profile?.lastName ?? "",
                phone: profile?.phone ?? "",
                dob: profile?.dob ? new Date(profile.dob).toISOString().slice(0, 10) : "",
                gender: profile?.gender ?? "",
                avatarUrl: profile?.avatarUrl ?? "",
            },
            preferences: prefsOf(user),
            stats: { orders, addresses, wishlist: user.wishlist?.length ?? 0 },
        });
    } catch (error) {
        serverError(res, "getMe", error);
    }
};

/**
 * PUT /api/account/profile   (multipart: optional "avatar" file, or removeAvatar=true)
 */
export const updateProfile = async (req, res) => {
    try {
        const { firstName = "", lastName = "", phone = "", dob = "", gender = "", removeAvatar } = req.body;

        if (!firstName.trim()) return fail(res, 400, "Please enter your first name.");
        if (firstName.length > 60 || lastName.length > 60) return fail(res, 400, "Names can be at most 60 characters.");
        if (phone.trim() && !PHONE_RE.test(phone.trim())) return fail(res, 400, "That phone number doesn't look right.");
        if (!GENDERS.includes(gender)) return fail(res, 400, "Invalid gender option.");
        if (dob) {
            const d = new Date(dob);
            if (Number.isNaN(d.getTime()) || d > new Date()) return fail(res, 400, "Please enter a valid date of birth.");
        }
        if (req.file && !/^image\/(jpeg|png|webp)$/.test(req.file.mimetype)) {
            return fail(res, 400, "Profile photo must be a JPG, PNG or WebP image.");
        }
        if (req.file && req.file.size > 4 * 1024 * 1024) return fail(res, 400, "Profile photo must be under 4 MB.");

        const user = await Users.findById(req.user.id).select("email");
        if (!user) return fail(res, 404, "Account not found");

        const profile = (await Profile.findOne({ user: user._id })) || new Profile({ user: user._id });

        profile.firstName = firstName.trim();
        profile.lastName = lastName.trim();
        profile.phone = phone.trim();
        profile.dob = dob || undefined;
        profile.gender = gender;

        if (req.file) {
            const result = await uploadToCloudinary(req.file.buffer);
            if (profile.avatarPublicId) cloudinary.uploader.destroy(profile.avatarPublicId).catch(() => {});
            profile.avatarUrl = result.secure_url;
            profile.avatarPublicId = result.public_id;
        } else if (removeAvatar === "true" || removeAvatar === true) {
            if (profile.avatarPublicId) cloudinary.uploader.destroy(profile.avatarPublicId).catch(() => {});
            profile.avatarUrl = undefined;
            profile.avatarPublicId = undefined;
        }

        try {
            await profile.save();
        } catch (saveError) {
            // Self-heal: an old unique index on profiles.email (see services/migrations.js) can still be
            // present if the migration hasn't run yet. Drop it and retry once instead of failing the user.
            if (saveError.code === 11000 && /email/.test(saveError.message)) {
                await Profile.collection.dropIndex("email_1").catch(() => {});
                await profile.save();
            } else {
                throw saveError;
            }
        }
        res.status(200).json({
            success: true,
            message: "Profile updated",
            profile: {
                firstName: profile.firstName,
                lastName: profile.lastName,
                phone: profile.phone ?? "",
                dob: profile.dob ? new Date(profile.dob).toISOString().slice(0, 10) : "",
                gender: profile.gender ?? "",
                avatarUrl: profile.avatarUrl ?? "",
            },
        });
    } catch (error) {
        serverError(res, "updateProfile", error);
    }
};

/**
 * PUT /api/account/password   body: { currentPassword, newPassword }
 */
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) return fail(res, 400, "Enter your current and new password.");
        if (newPassword.length < 8) return fail(res, 400, "New password must be at least 8 characters.");
        if (newPassword === currentPassword) return fail(res, 400, "Choose a password different from your current one.");

        const user = await Users.findById(req.user.id);
        if (!user) return fail(res, 404, "Account not found");

        if (!(await bcrypt.compare(currentPassword, user.password))) {
            return fail(res, 400, "Your current password is incorrect.");
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.status(200).json({ success: true, message: "Password updated" });
    } catch (error) {
        serverError(res, "changePassword", error);
    }
};

/**
 * PUT /api/account/preferences   body: { orderEmails?, offers?, sms? }
 */
export const updatePreferences = async (req, res) => {
    try {
        const user = await Users.findById(req.user.id);
        if (!user) return fail(res, 404, "Account not found");

        const current = prefsOf(user);
        for (const key of ["orderEmails", "offers", "sms"]) {
            if (typeof req.body[key] === "boolean") current[key] = req.body[key];
        }
        user.preferences = current;
        await user.save();
        res.status(200).json({ success: true, preferences: current });
    } catch (error) {
        serverError(res, "updatePreferences", error);
    }
};

/**
 * DELETE /api/account   body: { password }
 * Removes the account, profile, saved addresses and wishlist. Past orders are kept
 * (they are needed for accounting and shipping records).
 */
export const deleteAccount = async (req, res) => {
    try {
        const { password } = req.body ?? {};
        if (!password) return fail(res, 400, "Enter your password to confirm.");

        const user = await Users.findById(req.user.id);
        if (!user) return fail(res, 404, "Account not found");
        if (!(await bcrypt.compare(password, user.password))) return fail(res, 400, "Incorrect password.");

        const profile = await Profile.findOneAndDelete({ user: user._id });
        if (profile?.avatarPublicId) cloudinary.uploader.destroy(profile.avatarPublicId).catch(() => {});
        await Promise.all([Address.deleteMany({ user: user._id }), Users.deleteOne({ _id: user._id })]);

        res.status(200).json({ success: true, message: "Your account has been deleted" });
    } catch (error) {
        serverError(res, "deleteAccount", error);
    }
};

/* ------------------------------ wishlist ------------------------------ */

const toSummary = (p) => ({
    id: p._id,
    name: p.name,
    image: p.images?.[0]?.url || "",
    price: p.discountPrice || p.price,
    compareAt: p.discountPrice && p.price > p.discountPrice ? p.price : null,
    category: p.category,
    size: p.variants?.[0]?.size || "",
    stock: p.totalStock,
    isActive: p.isActive,
});

/** GET /api/account/wishlist */
export const getWishlist = async (req, res) => {
    try {
        const user = await Users.findById(req.user.id).select("wishlist");
        if (!user) return fail(res, 404, "Account not found");

        const products = await Product.find({ _id: { $in: user.wishlist } });
        // keep the order the user saved them in (newest first), drop products that no longer exist
        const byId = new Map(products.map((p) => [String(p._id), p]));
        const items = [...user.wishlist].reverse().map((id) => byId.get(String(id))).filter(Boolean);

        res.status(200).json({ success: true, items: items.map(toSummary), ids: items.map((p) => String(p._id)) });
    } catch (error) {
        serverError(res, "getWishlist", error);
    }
};

/** POST /api/account/wishlist/:productId   (adds; idempotent) */
export const addToWishlist = async (req, res) => {
    try {
        const { productId } = req.params;
        if (!mongoose.isValidObjectId(productId)) return fail(res, 400, "Invalid product");
        if (!(await Product.exists({ _id: productId }))) return fail(res, 404, "Product not found");

        await Users.updateOne({ _id: req.user.id }, { $addToSet: { wishlist: productId } });
        res.status(200).json({ success: true, message: "Saved to your wishlist" });
    } catch (error) {
        serverError(res, "addToWishlist", error);
    }
};

/** DELETE /api/account/wishlist/:productId */
export const removeFromWishlist = async (req, res) => {
    try {
        const { productId } = req.params;
        if (!mongoose.isValidObjectId(productId)) return fail(res, 400, "Invalid product");
        await Users.updateOne({ _id: req.user.id }, { $pull: { wishlist: productId } });
        res.status(200).json({ success: true, message: "Removed from your wishlist" });
    } catch (error) {
        serverError(res, "removeFromWishlist", error);
    }
};
