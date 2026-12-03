import mongoose from "mongoose";

// Tiny key/value store for store-wide switches the owner controls from the admin panel
// (currently: the seasonal edit mode).
const siteSettingSchema = new mongoose.Schema(
    {
        key: { type: String, required: true, unique: true, trim: true },
        value: { type: mongoose.Schema.Types.Mixed },
    },
    { timestamps: true }
);

const SiteSetting = mongoose.model("SiteSetting", siteSettingSchema);
export default SiteSetting;
