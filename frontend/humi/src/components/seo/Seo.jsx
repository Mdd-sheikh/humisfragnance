import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { SITE, absoluteUrl } from "../../utils/site";

/**
 * Per-page SEO for a single-page app.
 *
 * The HTML shell is shared by every URL, so the title, description, canonical link, social-preview tags,
 * robots directive and structured data (JSON-LD) are set here for the page being shown, and put back to the
 * site defaults when the page unmounts.
 *
 *   <Seo title="…" description="…" />                         // canonical = current path
 *   <Seo title="…" noindex />                                  // keep private pages out of search results
 *   <Seo title="…" type="article" image={url} jsonLd={{…}} />  // rich results
 */

const upsert = (selector, create) => {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
};
const meta = (attr, name) => upsert(`meta[${attr}="${name}"]`, () => {
  const m = document.createElement("meta");
  m.setAttribute(attr, name);
  return m;
});
const link = (rel) => upsert(`link[rel="${rel}"]`, () => {
  const l = document.createElement("link");
  l.setAttribute("rel", rel);
  return l;
});

const clip = (text = "", max = 160) => {
  const t = String(text).replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

// what index.html shipped with, so unmounting restores it
let defaults = null;
const readDefaults = () => {
  if (defaults) return defaults;
  defaults = {
    title: document.title,
    description: meta("name", "description").getAttribute("content") || "",
    canonical: link("canonical").getAttribute("href") || absoluteUrl("/"),
    robots: meta("name", "robots").getAttribute("content") || "index, follow",
  };
  return defaults;
};

export default function Seo({ title, description, path, image, type = "website", noindex = false, jsonLd }) {
  const { pathname } = useLocation();
  const canonicalPath = path ?? pathname;
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const base = readDefaults();
    const fullTitle = title || base.title;
    const desc = clip(description || base.description);
    const url = absoluteUrl(canonicalPath === "/" ? "/" : canonicalPath.replace(/\/+$/, ""));
    const img = absoluteUrl(image || SITE.image);

    document.title = fullTitle;
    meta("name", "description").setAttribute("content", desc);
    link("canonical").setAttribute("href", url);
    meta("name", "robots").setAttribute("content", noindex ? "noindex, nofollow" : "index, follow");

    meta("property", "og:type").setAttribute("content", type);
    meta("property", "og:url").setAttribute("content", url);
    meta("property", "og:title").setAttribute("content", fullTitle);
    meta("property", "og:description").setAttribute("content", desc);
    meta("property", "og:image").setAttribute("content", img);
    meta("name", "twitter:title").setAttribute("content", fullTitle);
    meta("name", "twitter:description").setAttribute("content", desc);
    meta("name", "twitter:image").setAttribute("content", img);

    let script;
    if (ld) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-seo", "page");
      script.textContent = ld;
      document.head.appendChild(script);
    }

    return () => {
      script?.remove();
      document.title = base.title;
      meta("name", "description").setAttribute("content", base.description);
      link("canonical").setAttribute("href", base.canonical);
      meta("name", "robots").setAttribute("content", base.robots);
    };
  }, [title, description, canonicalPath, image, type, noindex, ld]);

  return null;
}
