import mongoose from "mongoose";
import { SEASONS } from "../services/seasonService.js";

// Each size/volume option can have its own price and stock
const variantSchema = new mongoose.Schema({
    size: { type: String, required: true },       // e.g. "10ml", "25ml", "50ml"
    price: { type: Number, required: true },
    discountPrice: { type: Number },               // optional sale price
    stock: { type: Number, default: 0, min: 0 },
    sku: { type: String, unique: true, sparse: true }, // unique code per variant, optional
}, { _id: true });

const imageSchema = new mongoose.Schema({
    url: { type: String, required: true },
    public_id: { type: String, required: true },
}, { _id: false });

const attarSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        index: true, // for fast lookup by URL slug, e.g. /product/rose-attar
    },
    description: {
        type: String,
        required: true,
    },
    shortDescription: {
        type: String, // for product cards/listings, keep it brief
        maxlength: 160,
    },

    // Base price for display/sorting when no variant is selected yet
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    discountPrice: {
        type: Number,
        min: 0,
    },

    variants: [variantSchema], // different sizes, each with own price/stock

    images: {
        type: [imageSchema],
        validate: [(arr) => arr.length > 0, "At least one image is required"],
    },

    category: {
        type: String,
        required: true,
        enum: ["floral", "woody", "musk", "oud", "citrus", "spicy"], // adjust to your actual categories
        index: true,
    },

    tags: [{ type: String }], // e.g. ["bestseller", "new", "unisex"], useful for filters

    brand: {
        type: String,
        default: "Humi's",
    },

    ratings: {
        average: { type: Number, default: 0, min: 0, max: 5 },
        count: { type: Number, default: 0 },
    },

    stock: {
        type: Number,
        default: 0,
        min: 0,
    }, // total stock if you don't use variants for a given product

    isActive: {
        type: Boolean,
        default: true, // soft-delete: hide instead of removing permanently
    },
    isFeatured: {
        type: Boolean,
        default: false, // pinned to the top of the home page and shown with a badge
    },

    // Where the admin wants this product to appear. Products created before these fields existed
    // have neither set, and the storefront queries treat "missing" as "show" (see attarController).
    // Seasons the admin tagged this product for. Empty = decided by the fragrance family (seasonService).
    seasons: [{ type: String, enum: ["winter", "summer"] }],

    showOnHome: { type: Boolean, default: true },
    showOnShop: { type: Boolean, default: true },

    seo: {
        metaTitle: { type: String },
        metaDescription: { type: String },
    },
    display: {
        type: String,
    }

}, { timestamps: true });

// Text index for search functionality (name + description)
attarSchema.index({ name: "text", description: "text", tags: "text" });

// Single source of truth for availability, used by the shop, the cart and checkout:
// products with variants are sold from variant stock (what the admin panel edits and shows),
// products without variants use the product-level stock field.
export const availableStock = (product) =>
    product.variants?.length
        ? product.variants.reduce((sum, v) => sum + (v.stock ?? 0), 0)
        : product.stock ?? 0;

attarSchema.virtual("totalStock").get(function () {
    return availableStock(this);
});
// Effective seasons: the admin's tags, or the families that suit each season when untagged.
attarSchema.virtual("seasonTags").get(function () {
    if (this.seasons?.length) return this.seasons;
    return Object.keys(SEASONS).filter((s) => SEASONS[s].categories.includes(this.category));
});
attarSchema.virtual("inStock").get(function () {
    return availableStock(this) > 0;
});
attarSchema.set("toJSON", { virtuals: true });
attarSchema.set("toObject", { virtuals: true });

const Product = mongoose.model("Attar", attarSchema);
export default Product;
