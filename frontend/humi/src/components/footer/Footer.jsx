import "./Footer.css";
import {
    FaInstagram,
    FaFacebookF,
    FaWhatsapp,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import { Assets } from "../../assets/Assests";
import { SITE } from "../../utils/site";

function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer className="footer">
            <div className="footer__container">

                <div className="footer__brand">
                    <img src={Assets.logo} alt="Humi's Logo" />

                    <p className="footer__tagline">Crafted to capture the essence of pure elegance, Humi's fragrance delivers a captivating, long-lasting scent designed to leave a memorable impression.</p>
                    <span className="footer__subtext">Since 2025</span>

                   
                </div>


                <div className="footer__links">

                    <div className="footer__column">
                        <h4>Shop</h4>

                        <Link to="/shop">All Fragrances</Link>
                        <Link to="/gift">Gift Sets</Link>
                        <Link to="/blog">Journal</Link>
                    </div>

                    <div className="footer__column">
                        <h4>Help &amp; Info</h4>

                        <Link to="/about">About Us</Link>
                        <Link to="/contact">Support &amp; FAQs</Link>
                        <Link to="/shipping-returns">Shipping &amp; Returns</Link>
                        <a href="/sitemap.xml">Sitemap</a>
                    </div>

                    <div className="footer__column footer__connect">
                        <h4>Connect</h4>

                        <div className="footer__socials">
                            {SITE.social.instagram && (
                                <a href={SITE.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                                    <FaInstagram />
                                </a>
                            )}

                            {SITE.social.facebook && (
                                <a href={SITE.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                                    <FaFacebookF />
                                </a>
                            )}

                            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                                <FaWhatsapp />
                            </a>
                        </div>
                    </div>

                </div>

            </div>

            <div className="footer__bottom">
                <p>© {year} {SITE.name.toUpperCase()}. ALL RIGHTS RESERVED.</p>

                <div className="footer__legal">
                    <Link to="/privacy">Privacy</Link>
                    <Link to="/terms">Terms</Link>
                    <Link to="/shipping-returns">Shipping &amp; Returns</Link>
                </div>
            </div>
        </footer>
    );
}

export default Footer;