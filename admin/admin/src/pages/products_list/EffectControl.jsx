import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Snowflake, Flower2, Wand2, EyeOff } from "lucide-react";
import { Context } from "../../context/Context";
import "./SeasonControl.css";

const MODES = [
    { key: "auto", label: "Auto", icon: Wand2, hint: "Snow in winter, flowers in summer" },
    { key: "snow", label: "Snowfall", icon: Snowflake, hint: "Always show snow" },
    { key: "summer", label: "Summer", icon: Flower2, hint: "Always show drifting flowers and sparkles" },
    { key: "off", label: "Off", icon: EyeOff, hint: "No falling effect" },
];
const INTENSITIES = [
    { key: "light", label: "Light" },
    { key: "normal", label: "Normal" },
    { key: "heavy", label: "Heavy" },
];

// Switch for the falling effect drawn over the whole storefront (snow or summer sparkle).
export default function EffectControl() {
    const { API_URL } = useContext(Context);
    const [info, setInfo] = useState(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await axios.get(`${API_URL}/api/settings/effects`);
            setInfo(res.data);
        } catch {
            setInfo(null);
        }
    }, [API_URL]);

    useEffect(() => {
        load();
    }, [load]);

    const save = async (patch, message) => {
        if (saving) return;
        setSaving(true);
        try {
            const res = await axios.put(`${API_URL}/api/settings/effects`, patch);
            setInfo(res.data);
            toast.success(message(res.data));
        } catch (err) {
            toast.error(err.response?.data?.message || "Couldn't change the effect");
        } finally {
            setSaving(false);
        }
    };

    if (!info) return null;

    const label = info.effect === "snow" ? "Snowfall" : info.effect === "summer" ? "Summer sparkle" : null;

    return (
        <section className="season-card" aria-label="Falling effect">
            <div className="season-card__status">
                <span className={`season-card__icon${info.effect ? " is-on" : ""}`}>
                    {info.effect === "snow" ? <Snowflake size={20} /> : info.effect === "summer" ? <Flower2 size={20} /> : <EyeOff size={20} />}
                </span>
                <div>
                    <h2>Falling effect</h2>
                    <p>
                        {label ? (
                            <>
                                <b>{label} is live</b> across the whole storefront
                                {info.mode === "auto" ? " (chosen automatically by the season)" : ""}.
                            </>
                        ) : (
                            "Turned off. Nothing falls on the storefront."
                        )}
                    </p>
                </div>
            </div>

            <div className="season-card__modes" role="radiogroup" aria-label="Effect">
                {MODES.map(({ key, label: text, icon: ModeIcon, hint }) => (
                    <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={info.mode === key}
                        title={hint}
                        className={`season-mode${info.mode === key ? " is-active" : ""}`}
                        onClick={() => info.mode !== key && save({ mode: key }, (d) => (d.effect ? `${d.effect === "snow" ? "Snowfall" : "Summer sparkle"} is live` : "Falling effect turned off"))}
                        disabled={saving}
                    >
                        <ModeIcon size={15} /> {text}
                    </button>
                ))}
            </div>

            <div className="effect-row">
                <span>How much?</span>
                <div className="season-card__modes" role="radiogroup" aria-label="Intensity">
                    {INTENSITIES.map(({ key, label: text }) => (
                        <button
                            key={key}
                            type="button"
                            role="radio"
                            aria-checked={info.intensity === key}
                            className={`season-mode${info.intensity === key ? " is-active" : ""}`}
                            onClick={() => info.intensity !== key && save({ intensity: key }, () => `Intensity set to ${key}`)}
                            disabled={saving}
                        >
                            {text}
                        </button>
                    ))}
                </div>
                <small>Visitors can pause the effect with the small button in the corner. It's hidden on cart and checkout pages.</small>
            </div>
        </section>
    );
}
