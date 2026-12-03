import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Snowflake, Sun, Wand2, EyeOff } from "lucide-react";
import { Context } from "../../context/Context";
import "./SeasonControl.css";

const MODES = [
    { key: "auto", label: "Auto", icon: Wand2, hint: "Follows the calendar (winter is Nov to Feb)" },
    { key: "winter", label: "Winter", icon: Snowflake, hint: "Start the winter edit now" },
    { key: "summer", label: "Summer", icon: Sun, hint: "Start the summer edit now" },
    { key: "off", label: "Off", icon: EyeOff, hint: "No seasonal banner or section" },
];

// Switch for the storefront's seasonal edit: a banner, a home-page section and a shop filter.
export default function SeasonControl() {
    const { API_URL } = useContext(Context);
    const [info, setInfo] = useState(null);
    const [saving, setSaving] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await axios.get(`${API_URL}/api/settings/season`);
            setInfo(res.data);
        } catch {
            setInfo(null);
        }
    }, [API_URL]);

    useEffect(() => {
        load();
    }, [load]);

    const choose = async (mode) => {
        if (mode === info?.mode || saving) return;
        setSaving(mode);
        try {
            const res = await axios.put(`${API_URL}/api/settings/season`, { mode });
            setInfo(res.data);
            toast.success(
                res.data.season ? `${res.data.label} edit is live on the storefront` : "Seasonal edit turned off"
            );
        } catch (err) {
            toast.error(err.response?.data?.message || "Couldn't change the season");
        } finally {
            setSaving(null);
        }
    };

    if (!info) return null;

    const Icon = info.season === "winter" ? Snowflake : Sun;

    return (
        <section className="season-card" aria-label="Seasonal edit">
            <div className="season-card__status">
                <span className={`season-card__icon${info.season ? " is-on" : ""}`}>
                    {info.season ? <Icon size={20} /> : <EyeOff size={20} />}
                </span>
                <div>
                    <h2>Seasonal edit</h2>
                    <p>
                        {info.season ? (
                            <>
                                <b>{info.label} edit is live</b> on the storefront with{" "}
                                <b>{info.productCount}</b> {info.productCount === 1 ? "product" : "products"}.
                            </>
                        ) : (
                            "Turned off. No seasonal banner or section is shown."
                        )}
                        {info.mode === "auto" && info.season && " (chosen automatically by the date)"}
                    </p>
                </div>
            </div>

            <div className="season-card__modes" role="radiogroup" aria-label="Season mode">
                {MODES.map(({ key, label, icon: ModeIcon, hint }) => (
                    <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={info.mode === key}
                        title={hint}
                        className={`season-mode${info.mode === key ? " is-active" : ""}`}
                        onClick={() => choose(key)}
                        disabled={!!saving}
                    >
                        <ModeIcon size={15} /> {label}
                    </button>
                ))}
            </div>
            <p className="season-card__hint">
                Tag products as Winter or Summer when you add or edit them. Untagged products are placed by fragrance
                family: woody, oud, spicy and musk for winter; citrus and floral for summer.
            </p>
        </section>
    );
}
