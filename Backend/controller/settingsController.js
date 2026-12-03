import SiteSetting from "../models/SiteSetting.js";
import Product from "../models/attarModel.js";
import { SEASONS, SEASON_MODES, autoSeason, resolveSeason, seasonFilter } from "../services/seasonService.js";

const KEY = "seasonMode";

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
