import { useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Snowfall } from "falling-snow/react";
import { Context } from "../../context/Context";
import "./SeasonEffect.css";

/**
 * Site-wide falling effect: snow in winter, drifting flowers and sparkles in summer.
 * The owner picks the effect and how heavy it is in the admin panel ("Auto" follows the season).
 * Visitors can pause it with the small button in the corner; the choice is remembered.
 */

// how many flakes for each admin "intensity" setting
const COUNTS = {
    snow: { light: 70, normal: 150, heavy: 300 },
    summer: { light: 16, normal: 32, heavy: 64 },
};

const STORAGE_KEY = "humis.effects.paused";
const readPaused = () => {
    try {
        return localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
        return false;
    }
};

export default function SeasonEffect() {
    const { effects } = useContext(Context);
    const { pathname } = useLocation();
    const [paused, setPaused] = useState(readPaused);
    const [small, setSmall] = useState(() => window.matchMedia("(max-width: 640px)").matches);

    useEffect(() => {
        const mq = window.matchMedia("(max-width: 640px)");
        const on = (e) => setSmall(e.matches);
        mq.addEventListener("change", on);
        return () => mq.removeEventListener("change", on);
    }, []);

    const effect = effects?.effect; // "snow" | "summer" | null
    const intensity = effects?.intensity || "normal";

    // phones get fewer flakes (battery and readability)
    const count = useMemo(() => {
        if (!effect) return 0;
        const base = COUNTS[effect][intensity] ?? COUNTS[effect].normal;
        return small ? Math.round(base * 0.55) : base;
    }, [effect, intensity, small]);

    // nothing falling across the cart / checkout / payment pages: keep forms and totals easy to read
    const onCheckout = pathname.startsWith("/cart");

    if (!effect) return null;

    const toggle = () => {
        const next = !paused;
        setPaused(next);
        try {
            localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
        } catch {
            /* ignore */
        }
    };

    return (
        <>
            {!paused && !onCheckout && (
                <>
                    {effect === "snow" ? (
                        <Snowfall
                            key="snow"
                            fullScreen
                            count={count}
                            wind={0.3}
                            // slightly icy tints so flakes stay visible on the site's light backgrounds
                            colors={["#ffffff", "#d3e6fa", "#b4d2f0"]}
                            opacity={[0.5, 1]}
                            zIndex={900}
                        />
                    ) : (
                        <Snowfall
                            key="summer"
                            fullScreen
                            images={["🌼", "🌸", "✨", "🍃", "☀️"]}
                            count={count}
                            size={[14, 30]}
                            speed={0.55}
                            wind={0.5}
                            sway={1.6}
                            spin={0.5}
                            depth={0.6}
                            opacity={[0.55, 0.95]}
                            zIndex={900}
                        />
                    )}
                </>
            )}

            {!onCheckout && (
                <button
                    type="button"
                    className={`fx-toggle${paused ? " is-paused" : ""}`}
                    onClick={toggle}
                    aria-pressed={!paused}
                    aria-label={paused ? `Turn the ${effect === "snow" ? "snowfall" : "summer sparkle"} effect on` : `Turn the ${effect === "snow" ? "snowfall" : "summer sparkle"} effect off`}
                    title={paused ? "Turn effect on" : "Turn effect off"}
                >
                    <span aria-hidden="true">{effect === "snow" ? "❄" : "✿"}</span>
                </button>
            )}
        </>
    );
}
