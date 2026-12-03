// Single source of truth for facts about the business, used by SEO tags, policy pages and the footer.
// Update here and every page follows.
export const SITE = {
  url: "https://www.humisfragrance.com",
  name: "Humi's Fragrance",
  alternateName: "Humis Fragrance",
  tagline: "Premium attars and perfumes from Kolkata, delivered across India",
  description:
    "Humi's Fragrance sells premium attars and perfumes (oud, musk, woody, floral and citrus) from Kolkata, with delivery across India, secure online payment and cash on delivery.",
  logo: "/favicon.svg",
  image: "/og-image.jpg",
  locale: "en_IN",
  email: "humisiparfums@gmail.com",
  phoneDisplay: "+91 74395 53142",
  phoneE164: "+917439553142",
  whatsapp: "https://wa.me/917439553142",
  address: {
    street: "Patwar Bagan Lane",
    city: "Kolkata",
    region: "West Bengal",
    postalCode: "700005",
    country: "IN",
  },
  // Add your real profile URLs to show the icons in the footer, e.g. "https://www.instagram.com/yourhandle"
  social: { instagram: "", facebook: "" },
  freeShippingOver: 999,
  shippingFee: 60,
  since: 2025,
};

export const absoluteUrl = (path = "/") =>
  /^https?:\/\//.test(path) ? path : `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
