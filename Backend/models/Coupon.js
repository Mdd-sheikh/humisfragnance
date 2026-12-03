import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true,
            match: [/^[A-Z0-9_-]{3,20}$/, "Code must be 3-20 letters, numbers, - or _"],
        },
        description: { type: String, trim: true, maxlength: 120, default: "" },
        type: { type: String, enum: ["percent", "flat"], required: true },
        value: { type: Number, required: true, min: 1 }, // % off, or flat ₹ off
        maxDiscount: { type: Number, min: 0, default: 0 }, // cap for percent coupons (0 = no cap)
        minOrder: { type: Number, min: 0, default: 0 }, // minimum cart subtotal
        expiresAt: { type: Date, default: null },
        usageLimit: { type: Number, min: 0, default: 0 }, // total redemptions (0 = unlimited)
        usedCount: { type: Number, default: 0, min: 0 },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

couponSchema.pre("validate", function () {
    if (this.type === "percent" && this.value > 90) this.invalidate("value", "Percent discount can't exceed 90%");
});

const Coupon = mongoose.model("Coupon", couponSchema);
export default Coupon;
