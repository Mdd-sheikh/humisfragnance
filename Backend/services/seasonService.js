// Seasonal "edit" for the storefront (winter / summer).
//
// A product belongs to a season when the admin tagged it (product.seasons), or, if it has no tags,
// when its fragrance family suits the season (warm / deep scents for winter, fresh / light for summer).

export const SEASONS = {
    winter: {
        label: "Winter",
        categories: ["woody", "oud", "spicy", "musk"],
        headline: "The Winter Edit",
        text: "Warm, deep and lingering. Woods, oud and spice made for cold evenings.",
    },
    summer: {
        label: "Summer",
        categories: ["citrus", "floral"],
        headline: "The Summer Edit",
        text: "Light, bright and refreshing. Citrus and florals for long warm days.",
    },
};

export const SEASON_MODES = ["auto", "winter", "summer", "off"];

// India: winter runs November to February. Everything else counts as summer / warm season.
const WINTER_MONTHS = [10, 11, 0, 1]; // Nov, Dec, Jan, Feb (0-based)
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export const autoSeason = (now = new Date()) => {
    const month = new Date(now.getTime() + IST_OFFSET_MS).getUTCMonth();
    return WINTER_MONTHS.includes(month) ? "winter" : "summer";
};

/** Resolves the admin's mode ("auto" | "winter" | "summer" | "off") to a season key, or null when off. */
export const resolveSeason = (mode = "auto", now = new Date()) => {
    if (mode === "off") return null;
    if (mode === "winter" || mode === "summer") return mode;
    return autoSeason(now);
};

/** MongoDB filter: products that belong to the given season. */
export const seasonFilter = (season) => {
    const def = SEASONS[season];
    if (!def) return {};
    return {
        $or: [
            { seasons: season },
            {
                $and: [
                    { $or: [{ seasons: { $exists: false } }, { seasons: { $size: 0 } }] },
                    { category: { $in: def.categories } },
                ],
            },
        ],
    };
};
