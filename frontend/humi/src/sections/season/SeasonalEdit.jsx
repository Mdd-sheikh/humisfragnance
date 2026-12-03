import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Context } from "../../context/Context";
import { Assets } from "../../assets/Assests";
import { formatINR, mapProduct } from "../../utils/product";
import "./SeasonalEdit.css";

// Home-page section for the current season (winter / summer). Renders nothing when the
// seasonal edit is switched off in the admin or when no product belongs to the season.
export default function SeasonalEdit() {
    const { API_URL, season } = useContext(Context);
    const [items, setItems] = useState([]);
    const key = season?.season;

    useEffect(() => {
        if (!key) {
            setItems([]);
            return undefined;
        }
        let cancelled = false;
        axios
            .get(`${API_URL}/product/get`, { params: { season: key, limit: 4 } })
            .then((res) => !cancelled && setItems((res.data.products || []).map(mapProduct)))
            .catch(() => !cancelled && setItems([]));
        return () => {
            cancelled = true;
        };
    }, [API_URL, key]);

    if (!key || items.length === 0) return null;

    const image = key === "winter" ? Assets.winter_wear : Assets.summer_wear;

    return (
        <section className={`se se--${key}`} aria-labelledby="se-title">
            <div className="se__banner">
                <img src={image} alt="" className="se__img" />
                <div className="se__overlay" />
                <div className="se__copy">
                    <span className="se__eyebrow">{key === "winter" ? "❄ Season's pick" : "☀ Season's pick"}</span>
                    <h2 id="se-title">{season.headline}</h2>
                    <p>{season.text}</p>
                    <Link to={`/shop?season=${key}`} className="se__cta">
                        Shop the {season.label.toLowerCase()} edit
                    </Link>
                </div>
            </div>

            <ul className="se__grid">
                {items.map((p) => (
                    <li key={p.id}>
                        <Link to={`/product/${p.id}`} className="se__card">
                            <span className="se__media">
                                <img src={p.image} alt={p.name} loading="lazy" />
                                {p.stock <= 0 && <em className="se__sold">Sold out</em>}
                            </span>
                            <span className="se__name">{p.name}</span>
                            <span className="se__price">
                                <b>{formatINR(p.price)}</b>
                                {p.compareAt && <s>{formatINR(p.compareAt)}</s>}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
