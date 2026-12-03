/**
 * Generates the crawler files from live data, so they never go stale:
 *   public/sitemap.xml  every page, product and journal post
 *   public/llms.txt     a plain-text guide to the site for AI assistants (llmstxt.org format)
 *   public/ads.txt      only when VITE_ADSENSE_CLIENT is set (ca-pub-XXXXXXXXXXXXXXXX)
 *
 * Runs automatically before `npm run build` (see "prebuild" in package.json), or on demand with `npm run seo`.
 * If the API can't be reached it keeps the files already in public/ instead of overwriting them with a partial list.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const env = { ...loadEnv("production", root, ""), ...process.env };

const SITE_URL = (env.VITE_SITE_URL || "https://www.humisfragrance.com").replace(/\/$/, "");
const API_URL = (env.VITE_API_URL || "https://humisfragnance-6.onrender.com/api").replace(/\/$/, "");
const NAME = "Humi's Fragrance";

const STATIC_PAGES = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/shop", priority: "0.9", changefreq: "daily" },
  { path: "/gift", priority: "0.7", changefreq: "weekly" },
  { path: "/blog", priority: "0.7", changefreq: "weekly" },
  { path: "/about", priority: "0.5", changefreq: "monthly" },
  { path: "/contact", priority: "0.5", changefreq: "monthly" },
  { path: "/shipping-returns", priority: "0.3", changefreq: "yearly" },
  { path: "/privacy", priority: "0.2", changefreq: "yearly" },
  { path: "/terms", priority: "0.2", changefreq: "yearly" },
];

// the API is on a free-tier host that can take a while to wake up, so allow time and retry once
async function getJson(url) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (res.ok) return await res.json();
    } catch {
      /* try again */
    }
  }
  return null;
}

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const day = (v) => (v ? new Date(v).toISOString().slice(0, 10) : undefined);
const clip = (t = "", n = 140) => {
  const x = String(t).replace(/\s+/g, " ").trim();
  return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x;
};

const [productsRes, postsRes] = await Promise.all([
  getJson(`${API_URL}/product/get?limit=200`),
  getJson(`${API_URL}/blog/getallposts?published=true&limit=100`),
]);

if (!productsRes?.products || !postsRes?.data) {
  console.warn(`[seo] Could not reach ${API_URL}; keeping existing sitemap.xml and llms.txt.`);
} else {
  const products = productsRes.products.filter((p) => p.isActive !== false && p.showOnShop !== false);
  const posts = postsRes.data;

  // ---------------- sitemap.xml ----------------
  const today = day(new Date());
  const urls = [
    ...STATIC_PAGES.map((p) => ({ loc: `${SITE_URL}${p.path === "/" ? "/" : p.path}`, lastmod: today, ...p })),
    ...products.map((p) => ({
      loc: `${SITE_URL}/product/${p.slug || p._id}`,
      lastmod: day(p.updatedAt || p.createdAt),
      changefreq: "weekly",
      priority: "0.8",
    })),
    ...posts.map((p) => ({
      loc: `${SITE_URL}/blog/${p.slug}`,
      lastmod: day(p.updatedDate || p.updatedAt || p.date),
      changefreq: "monthly",
      priority: "0.6",
    })),
  ];
  const sitemap =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url>\n    <loc>${esc(u.loc)}</loc>\n${u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ""}    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join("\n") +
    `\n</urlset>\n`;
  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemap);

  // ---------------- llms.txt ----------------
  const money = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
  const productLines = products.map((p) => {
    const price = p.discountPrice || p.price;
    const size = p.variants?.[0]?.size;
    return `- [${p.name}${size ? ` (${size})` : ""}](${SITE_URL}/product/${p.slug || p._id}): ${clip(p.shortDescription || p.description)} Price ${money(price)}${p.category ? `; ${p.category} fragrance` : ""}.`;
  });
  const postLines = posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${clip(p.excerpt)}`);

  const llms = `# ${NAME}

> ${NAME} (also written Humis Fragrance) is an online store for premium attars and perfumes based in Kolkata, India. It sells oud, woody, floral and citrus fragrances and gift sets, with delivery across India, secure online payment (UPI, cards, netbanking, wallets) and cash on delivery.

Prices are in Indian rupees (INR). Shipping is free on orders of ₹999 and above, otherwise a flat ₹60. Orders can be tracked from the customer's account. The store's address is Patwar Bagan Lane, Kolkata, West Bengal 700005, India. Contact: humisiparfums@gmail.com or WhatsApp +91 74395 53142.

## Key pages
- [Home](${SITE_URL}/): Featured fragrances and the current seasonal edit
- [Shop all fragrances](${SITE_URL}/shop): The full catalogue with search, filters by fragrance family, price and availability
- [Gift sets](${SITE_URL}/gift): Combo and gift boxes
- [Journal](${SITE_URL}/blog): Guides and stories about wearing and choosing fragrances
- [About us](${SITE_URL}/about): Who we are and how ordering works
- [Support and FAQs](${SITE_URL}/contact): Answers about orders, shipping, payments, coupons and returns

## Products
${productLines.join("\n") || "- See the shop page for the current catalogue."}

## Journal
${postLines.join("\n") || "- See the journal page for the latest posts."}

## Policies
- [Shipping and returns](${SITE_URL}/shipping-returns)
- [Privacy policy](${SITE_URL}/privacy)
- [Terms of service](${SITE_URL}/terms)

## Optional
- [Sitemap](${SITE_URL}/sitemap.xml)
`;
  fs.writeFileSync(path.join(publicDir, "llms.txt"), llms);

  console.log(`[seo] sitemap.xml: ${urls.length} URLs (${products.length} products, ${posts.length} posts); llms.txt written.`);
}

// ---------------- ads.txt (authorises Google to sell ads on this site) ----------------
const client = (env.VITE_ADSENSE_CLIENT || "").trim();
if (/^ca-pub-\d{10,}$/.test(client)) {
  const pub = client.replace(/^ca-/, "");
  fs.writeFileSync(path.join(publicDir, "ads.txt"), `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`);
  console.log(`[seo] ads.txt written for ${pub}.`);
} else if (client) {
  console.warn(`[seo] VITE_ADSENSE_CLIENT "${client}" doesn't look like ca-pub-0000000000000000; ads.txt skipped.`);
}
