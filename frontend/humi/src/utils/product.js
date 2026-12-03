// Shared product helpers for the storefront.

// Available units: products with variants are sold from variant stock (the number the admin
// panel shows and edits); products without variants use the product-level stock field.
export const getStock = (p) =>
  p?.variants?.length
    ? p.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
    : Number(p?.stock) || 0;

export const LOW_STOCK_AT = 5;

// products added in the last 30 days are "new"
export const NEW_FOR_DAYS = 30;
export const isNewProduct = (createdAt) =>
  !!createdAt && Date.now() - new Date(createdAt).getTime() < NEW_FOR_DAYS * 86400000;

export const formatINR = (n) =>
  `₹${(Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

// There is no gender field on products yet, so infer it from the name and description.
export const inferGender = (p) => {
  const text = `${p.name || ""} ${p.description || ""}`.toLowerCase();
  const her = /\b(her|woman|women|women's|ladies|girl)\b/.test(text);
  const him = /\b(him|man|men|men's|gentleman|boys?)\b/.test(text);
  if (her && !him) return "her";
  if (him && !her) return "him";
  return "unisex";
};

// Maps a backend product document to the shape the shop / cart use.
export const mapProduct = (p) => {
  const stock = getStock(p);
  const price = p.discountPrice || p.price;
  return {
    id: p._id,
    name: p.name,
    image: p.images?.[0]?.url || "",
    images: (p.images || []).map((i) => i.url),
    alt: p.name,
    price,
    compareAt: p.discountPrice && p.price > p.discountPrice ? p.price : null,
    discountPct:
      p.discountPrice && p.price > p.discountPrice
        ? Math.round(((p.price - p.discountPrice) / p.price) * 100)
        : 0,
    description: p.shortDescription || p.description || "",
    category: p.category,
    gender: inferGender(p),
    size: p.variants?.[0]?.size || "",
    tags: p.tags || [],
    isBestSeller: !!p.tags?.some((t) => /best/i.test(t)),
    isFeatured: !!p.isFeatured,
    createdAt: p.createdAt,
    seasonTags: p.seasonTags || [],
    isNew: isNewProduct(p.createdAt),
    rating: p.ratings?.average || 0,
    reviews: p.ratings?.count || 0,
    stock,
    variants: p.variants,
  };
};
