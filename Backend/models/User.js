import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        minlength: 3,
    },
    email: {
        type: String,
        unique: true,
        required: true,
    },
    password: {
        type: String,
        required: true,
    },
    cartdata: {
        type: Object,
        default: {},
    },

    // Saved-for-later products (shown in Settings → Wishlist, hearts in the shop)
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Attar" }],

    // Notification choices from Settings → Preferences
    preferences: {
        orderEmails: { type: Boolean, default: true },  // order confirmations & shipping updates
        offers: { type: Boolean, default: true },       // coupons, launches, journal posts
        sms: { type: Boolean, default: false },         // text message updates
    },
}, { timestamps: true });

const Users = mongoose.model("User", userSchema);
export default Users;
