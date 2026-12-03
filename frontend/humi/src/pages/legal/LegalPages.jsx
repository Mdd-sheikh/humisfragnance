import { Link } from "react-router-dom";
import Seo from "../../components/seo/Seo";
import { SITE } from "../../utils/site";
import "./Legal.css";

const UPDATED = "3 December 2026";

function LegalLayout({ title, intro, path, description, sections }) {
  return (
    <div className="lg">
      <Seo title={`${title} | ${SITE.name}`} description={description} path={path} />
      <article className="lg__wrap">
        <header className="lg__head">
          <p className="lg__eyebrow">{SITE.name}</p>
          <h1>{title}</h1>
          <p className="lg__updated">Last updated: {UPDATED}</p>
          {intro && <p className="lg__intro">{intro}</p>}
        </header>

        <nav className="lg__toc" aria-label="On this page">
          <ol>
            {sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#s${i + 1}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        {sections.map((s, i) => (
          <section key={s.title} id={`s${i + 1}`} className="lg__section">
            <h2>
              <span>{i + 1}.</span> {s.title}
            </h2>
            {s.body}
          </section>
        ))}

        <footer className="lg__foot">
          <p>
            Questions about this page? <Link to="/contact">Contact us</Link> or email{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          </p>
          <nav aria-label="Other policies">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/shipping-returns">Shipping &amp; Returns</Link>
          </nav>
        </footer>
      </article>
    </div>
  );
}

const address = `${SITE.address.street}, ${SITE.address.city}, ${SITE.address.region} ${SITE.address.postalCode}, India`;

/* ============================================================
   Privacy Policy
   ============================================================ */
export function PrivacyPolicy() {
  return (
    <LegalLayout
      title="Privacy Policy"
      path="/privacy"
      description="How Humi's Fragrance collects, uses and protects your personal information, including cookies and Google advertising."
      intro={`This policy explains what personal information ${SITE.name} ("we", "us") collects when you use ${SITE.url.replace("https://", "")}, why we collect it and the choices you have.`}
      sections={[
        {
          title: "Who we are",
          body: (
            <p>
              {SITE.name} is an online fragrance store based at {address}. You can reach us at{" "}
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or on WhatsApp at {SITE.phoneDisplay}.
            </p>
          ),
        },
        {
          title: "Information we collect",
          body: (
            <ul>
              <li><b>Account details:</b> username, email address and a password (stored in hashed form, never in plain text).</li>
              <li><b>Profile details you choose to add:</b> name, phone number, date of birth, gender and a profile photo.</li>
              <li><b>Delivery addresses:</b> recipient name, phone number and address.</li>
              <li><b>Orders:</b> items bought, amounts, coupon used, payment status and shipping status. We do not receive or store your card or UPI details.</li>
              <li><b>Bag and wishlist:</b> the items you add so they are there next time you sign in.</li>
              <li><b>Messages:</b> anything you send us through the contact form or WhatsApp.</li>
              <li><b>Technical data:</b> browser type, device, IP address and pages visited, collected by our hosting providers and analytics or advertising services.</li>
            </ul>
          ),
        },
        {
          title: "How we use your information",
          body: (
            <ul>
              <li>To create your account, process and deliver your orders and send order updates.</li>
              <li>To answer your questions and resolve problems with an order.</li>
              <li>To keep the store secure and prevent fraud or misuse.</li>
              <li>To understand how the site is used and improve it.</li>
              <li>To send offers and news only if you have turned on "Offers &amp; new launches" in Settings, where you can turn it off at any time.</li>
            </ul>
          ),
        },
        {
          title: "Payments",
          body: (
            <p>
              Online payments (UPI, cards, netbanking and wallets) are processed by Razorpay on its own secure
              payment window. We only receive confirmation of whether a payment succeeded. Cash on delivery
              orders are paid to the courier when your parcel arrives.
            </p>
          ),
        },
        {
          title: "Who we share information with",
          body: (
            <>
              <p>We do not sell your personal information. We share only what is needed with:</p>
              <ul>
                <li><b>Courier and logistics partners</b>, who receive your name, phone number and delivery address to deliver your parcel.</li>
                <li><b>Razorpay</b>, to process online payments.</li>
                <li><b>Cloudinary</b>, which hosts images such as product photos and profile pictures.</li>
                <li><b>Hosting and database providers</b>, which store the data described above on our behalf.</li>
                <li><b>Google</b>, for search visibility and advertising (see the next section).</li>
                <li><b>Authorities</b>, where the law requires it.</li>
              </ul>
            </>
          ),
        },
        {
          title: "Cookies, local storage and Google advertising",
          body: (
            <>
              <p>
                We store a small amount of data in your browser (local storage) to keep you signed in, remember
                your bag and wishlist and remember choices such as pausing the seasonal snow or sparkle effect.
              </p>
              <p>
                We may show advertisements provided by Google AdSense. Third-party vendors, including Google, use
                cookies to serve ads based on a user's previous visits to this and other websites. Google's use of
                advertising cookies enables it and its partners to serve ads to you based on your visit to this
                site and/or other sites on the internet.
              </p>
              <p>
                You can opt out of personalised advertising by visiting{" "}
                <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.
                You can also opt out of some third-party vendors' use of cookies for personalised advertising at{" "}
                <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer">aboutads.info</a>. To learn
                how Google uses information from sites that use its services, see{" "}
                <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
                  policies.google.com/technologies/partner-sites
                </a>.
              </p>
              <p>You can also control cookies through your browser settings. Blocking some cookies may affect how the site works.</p>
            </>
          ),
        },
        {
          title: "Your choices and rights",
          body: (
            <ul>
              <li>View and update your profile, addresses and notification choices in <Link to="/settings">Settings</Link>.</li>
              <li>Delete your account in Settings, under Security. This removes your profile, saved addresses and wishlist. Past orders are kept because we need them for accounting, tax and shipping records.</li>
              <li>Ask us what information we hold about you, or ask us to correct it, by contacting us.</li>
            </ul>
          ),
        },
        {
          title: "How long we keep information",
          body: (
            <p>
              We keep account information while your account is active. Order records are kept for as long as
              needed for accounting, tax and legal purposes. Messages are kept for as long as needed to help you
              and to keep a record of the conversation.
            </p>
          ),
        },
        {
          title: "Security",
          body: (
            <p>
              We use encryption in transit (HTTPS), store passwords in hashed form and limit access to customer
              data. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.
            </p>
          ),
        },
        {
          title: "Children",
          body: <p>Our store is not directed at children under 13 and we do not knowingly collect their personal information.</p>,
        },
        {
          title: "Changes to this policy",
          body: <p>We may update this policy from time to time. The date at the top shows when it last changed.</p>,
        },
      ]}
    />
  );
}

/* ============================================================
   Terms of Service
   ============================================================ */
export function TermsOfService() {
  return (
    <LegalLayout
      title="Terms of Service"
      path="/terms"
      description="The terms that apply when you browse and buy from Humi's Fragrance: orders, pricing, payment, coupons and more."
      intro={`By using this website or placing an order with ${SITE.name}, you agree to these terms. Please read them together with our Privacy Policy and Shipping & Returns policy.`}
      sections={[
        {
          title: "Using our website",
          body: <p>You must be able to form a legally binding contract under Indian law to place an order. You agree to use the site lawfully and not to misuse it, interfere with it or attempt to access other people's accounts.</p>,
        },
        {
          title: "Your account",
          body: <p>You are responsible for keeping your login details safe and for activity under your account. Please give us accurate information, and tell us if you suspect unauthorised use.</p>,
        },
        {
          title: "Products and prices",
          body: (
            <>
              <p>Prices are shown in Indian rupees (₹). The total you see at checkout, including any discount and shipping, is the total you pay.</p>
              <p>We take care to describe and photograph our fragrances accurately. Colours on screen can differ slightly from the product, and how a fragrance smells and how long it lasts varies from person to person and with skin type and weather.</p>
            </>
          ),
        },
        {
          title: "Orders",
          body: (
            <p>
              Placing an order is an offer to buy. An order is confirmed when it is placed (cash on delivery) or when your
              payment is verified (online payment). We may cancel an order, with a full refund of anything you paid, if an
              item is out of stock or a price or product detail was shown incorrectly.
            </p>
          ),
        },
        {
          title: "Payment",
          body: <p>You can pay online (UPI, cards, netbanking and wallets through Razorpay) or choose cash on delivery where offered. For cash on delivery, please keep the exact amount ready for the courier.</p>,
        },
        {
          title: "Coupons and offers",
          body: <p>Coupon codes are checked when you pay. Each code has its own conditions such as a minimum order value, expiry date or usage limit, shown with the offer. We may change or withdraw offers at any time, and codes cannot be exchanged for cash.</p>,
        },
        {
          title: "Shipping and returns",
          body: <p>Delivery and returns are covered by our <Link to="/shipping-returns">Shipping &amp; Returns</Link> policy, which forms part of these terms.</p>,
        },
        {
          title: "Content and intellectual property",
          body: <p>The text, images, logos and designs on this site belong to {SITE.name} or its licensors. You may not copy or reuse them for commercial purposes without our written permission.</p>,
        },
        {
          title: "Limitation of liability",
          body: <p>To the extent the law allows, we are not liable for indirect or consequential losses. Nothing in these terms limits any rights you have under Indian consumer law.</p>,
        },
        {
          title: "Governing law",
          body: <p>These terms are governed by the laws of India. Disputes are subject to the courts at Kolkata, West Bengal.</p>,
        },
        {
          title: "Changes",
          body: <p>We may update these terms from time to time. Continued use of the site after a change means you accept the updated terms.</p>,
        },
      ]}
    />
  );
}

/* ============================================================
   Shipping & Returns
   ============================================================ */
export function ShippingReturns() {
  return (
    <LegalLayout
      title="Shipping & Returns"
      path="/shipping-returns"
      description="Delivery across India, shipping fees, order tracking, cancellations, returns and refunds at Humi's Fragrance."
      intro="How we deliver your order, what it costs, and what to do if something isn't right."
      sections={[
        {
          title: "Where we deliver",
          body: <p>We deliver across India through our courier partners. Our checkout is currently set up for Indian addresses.</p>,
        },
        {
          title: "Shipping charges",
          body: (
            <p>
              Shipping is <b>free on orders of ₹{SITE.freeShippingOver}</b> and above (before discounts). Below that, a flat
              fee of <b>₹{SITE.shippingFee}</b> applies. Your bag always shows the exact shipping amount before you pay.
            </p>
          ),
        },
        {
          title: "Processing and delivery time",
          body: (
            <p>
              Orders are prepared and handed to the courier after they are confirmed. Delivery time depends on your location
              and the courier. Once your parcel ships, the courier name, AWB number, estimated delivery date and tracking updates
              appear on your order page in <Link to="/orders">My Orders</Link>.
            </p>
          ),
        },
        {
          title: "Cash on delivery",
          body: <p>For cash on delivery orders, please keep the exact amount ready. If a parcel cannot be delivered or is refused, it is returned to us and the order is closed.</p>,
        },
        {
          title: "Cancelling an order",
          body: <p>To cancel, contact us as soon as possible, before the order is handed to the courier, via our <Link to="/contact">Support page</Link> or WhatsApp. Once a parcel has shipped it can no longer be cancelled.</p>,
        },
        {
          title: "Damaged, defective or wrong items",
          body: (
            <p>
              If your order arrives damaged, defective or different from what you ordered, contact us as soon as you can after
              delivery with your order number and clear photos of the product and its packaging. We will review each case and,
              where the problem is confirmed, offer a replacement or a refund.
            </p>
          ),
        },
        {
          title: "Opened or used products",
          body: <p>For hygiene reasons, fragrances that have been opened or used cannot be returned unless they are faulty.</p>,
        },
        {
          title: "Refunds",
          body: (
            <p>
              Approved refunds for online payments go back to the original payment method. For cash on delivery orders we will
              ask for your bank or UPI details. After a refund is approved we will tell you what to expect, and banks can take
              additional time to credit it.
            </p>
          ),
        },
        {
          title: "How to contact us",
          body: (
            <p>
              Use the form on our <Link to="/contact">Support page</Link> (choose "Refund" or "Complaint"), email{" "}
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or message us on{" "}
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a> at {SITE.phoneDisplay}.
            </p>
          ),
        },
      ]}
    />
  );
}
