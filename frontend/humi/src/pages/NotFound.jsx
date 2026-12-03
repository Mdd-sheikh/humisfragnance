import { Link } from "react-router-dom";
import Seo from "../components/seo/Seo";
import "./NotFound.css";

// Shown for any address that doesn't exist. noindex keeps it out of search results.
export default function NotFound() {
  return (
    <div className="nf">
      <Seo title="Page not found | Humi's Fragrance" noindex />
      <p className="nf__code">404</p>
      <h1>We couldn't find that page</h1>
      <p>The link may be old or mistyped. Here are some good places to go next.</p>
      <div className="nf__links">
        <Link to="/shop" className="nf__btn nf__btn--primary">Shop fragrances</Link>
        <Link to="/" className="nf__btn">Go home</Link>
        <Link to="/contact" className="nf__btn">Contact support</Link>
      </div>
    </div>
  );
}
