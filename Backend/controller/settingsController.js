import SiteSetting from "../models/SiteSetting.js";
import Product from "../models/attarModel.js";
import { SEASONS, SEASON_MODES, autoSeason, resolveSeason, seasonFilter } from "../services/seasonService.js";

const KEY = "seasonMode";
const EFFECT_KEY = "effects"; // { mode, intensity }

export const EFFECT_MODES = ["auto", "snow", "summer", "off"];
export const EFFECT_INTENSITIES = ["light", "normal", "heavy"];

const readMode = async () => {
    const row = await SiteSetting.findOne({ key: KEY }).lean();
    return SEASON_MODES.includes(row?.value) ? row.value : "auto";
};

const describe = async (mode) => {
    const season = resolveSeason(mode);
    const def = season ? SEASONS[season] : null;
    const productCount = season
        ? await Product.countDocuments({ isActive: true, showOnShop: { $ne: false }, ...seasonFilter(season) })
        : 0;

    return {
        mode, // what the admin chose: auto | winter | summer | off
        autoSeason: autoSeason(), // what "auto" resolves to today
        season, // the season the storefront is showing now (null = none)
        label: def?.label ?? null,
        headline: def?.headline ?? null,
        text: def?.text ?? null,
        productCount, // active products that belong to this season
    };
};

/** GET /api/settings/season — public; the storefront asks which season to feature */
export const getSeason = async (req, res) => {
    try {
        res.status(200).json({ success: true, ...(await describe(await readMode())) });
    } catch (error) {
        console.error("getSeason error:", error);
        res.status(500).json({ success: false, message: "Failed to load season settings" });
    }
};

/** PUT /api/settings/season   body: { mode } — admin only */
export const setSeason = async (req, res) => {
    try {
        const { mode } = req.body ?? {};
        if (!SEASON_MODES.includes(mode)) {
            return res.status(400).json({ success: false, message: `Mode must be one of: ${SEASON_MODES.join(", ")}` });
        }
        await SiteSetting.findOneAndUpdate({ key: KEY }, { value: mode }, { upsert: true, new: true });
        res.status(200).json({ success: true, ...(await describe(mode)) });
    } catch (error) {
        console.error("setSeason error:", error);
        res.status(500).json({ success: false, message: "Failed to save season settings" });
    }
};


/* ------------------------------ falling effect (snow / summer sparkle) ------------------------------ */

const readEffects = async () => {
    const row = await SiteSetting.findOne({ key: EFFECT_KEY }).lean();
    return {
        mode: EFFECT_MODES.includes(row?.value?.mode) ? row.value.mode : "auto",
        intensity: EFFECT_INTENSITIES.includes(row?.value?.intensity) ? row.value.intensity : "normal",
    };
};

// "auto" follows the seasonal edit: winter -> snow, summer -> summer sparkle, off -> nothing
const describeEffects = async ({ mode, intensity }) => {
    const season = resolveSeason(await readMode());
    const effect = mode === "snow" || mode === "summer" ? mode : mode === "off" ? null : season === "winter" ? "snow" : season === "summer" ? "summer" : null;
    return { mode, intensity, effect, season };
};

/** GET /api/settings/effects — public; the storefront asks which falling effect to draw */
export const getEffects = async (req, res) => {
    try {
        res.status(200).json({ success: true, ...(await describeEffects(await readEffects())) });
    } catch (error) {
        console.error("getEffects error:", error);
        res.status(500).json({ success: false, message: "Failed to load effect settings" });
    }
};

/** PUT /api/settings/effects   body: { mode?, intensity? } — admin only */
export const setEffects = async (req, res) => {
    try {
        const { mode, intensity } = req.body ?? {};
        if (mode !== undefined && !EFFECT_MODES.includes(mode)) {
            return res.status(400).json({ success: false, message: `Mode must be one of: ${EFFECT_MODES.join(", ")}` });
        }
        if (intensity !== undefined && !EFFECT_INTENSITIES.includes(intensity)) {
            return res.status(400).json({ success: false, message: `Intensity must be one of: ${EFFECT_INTENSITIES.join(", ")}` });
        }

        const next = { ...(await readEffects()), ...(mode !== undefined && { mode }), ...(intensity !== undefined && { intensity }) };
        await SiteSetting.findOneAndUpdate({ key: EFFECT_KEY }, { value: next }, { upsert: true, new: true });
        res.status(200).json({ success: true, ...(await describeEffects(next)) });
    } catch (error) {
        console.error("setEffects error:", error);
        res.status(500).json({ success: false, message: "Failed to save effect settings" });
    }
};
