// Shared helpers & SWR cache for Go Market Outlet & Product Reviews

const REVIEW_CACHE_TTL_MS = 25_000;
const reviewCache = new Map();

export function getReviewCache(key) {
  const entry = reviewCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > REVIEW_CACHE_TTL_MS) {
    reviewCache.delete(key);
    return null;
  }
  return entry.data;
}

export function setReviewCache(key, data) {
  if (reviewCache.size > 120) {
    const oldestKey = reviewCache.keys().next().value;
    if (oldestKey) reviewCache.delete(oldestKey);
  }
  reviewCache.set(key, { ts: Date.now(), data });
}

export function invalidateReviewCache(prefix) {
  if (!prefix) {
    reviewCache.clear();
    return;
  }
  for (const key of reviewCache.keys()) {
    if (key.startsWith(prefix)) reviewCache.delete(key);
  }
}

let goMarketReviewsVersion = 0;

export function getGoMarketReviewsVersion() {
  return goMarketReviewsVersion;
}

export function notifyGoMarketReviewsUpdated() {
  goMarketReviewsVersion += 1;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("zd:gomarket-review-updated", {
      detail: { version: goMarketReviewsVersion },
    }));
  }
}

const outletCombinedStatsMap = new Map();

export function setOutletCombinedStatsOverride(outletId, stats = {}) {
  const key = String(outletId || "");
  if (!key) return;
  outletCombinedStatsMap.set(key, {
    rating: Number(stats.rating ?? 0),
    reviewCount: Number(stats.reviewCount ?? 0),
    outletAverageRating: Number(stats.outletAverageRating ?? 0),
    outletReviewCount: Number(stats.outletReviewCount ?? 0),
    productAverageRating: Number(stats.productAverageRating ?? 0),
    productReviewCount: Number(stats.productReviewCount ?? 0),
    updatedAt: Date.now(),
  });
}

export function getOutletCombinedStatsOverride(outletId) {
  const key = String(outletId || "");
  if (!key) return null;
  return outletCombinedStatsMap.get(key) || null;
}

export const STAR_MOODS = {
  1: { label: "Poor", emoji: "😞", color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
  2: { label: "Fair", emoji: "😕", color: "#f97316", bg: "#fff7ed", border: "#fed7aa" },
  3: { label: "Good", emoji: "😊", color: "#eab308", bg: "#fefce8", border: "#fef08a" },
  4: { label: "Very Good", emoji: "😄", color: "#10b981", bg: "#ecfdf5", border: "#a7f3d0" },
  5: { label: "Amazing", emoji: "🤩", color: "#7c3aed", bg: "#f5f3ff", border: "#ddd6fe" },
};

export const QUICK_TAGS_BY_TYPE = {
  restaurant: [
    "Fresh & Hot",
    "Great Taste",
    "Fast Delivery",
    "Generous Portion",
    "Hygienic Packing",
    "Value for Money",
    "Spicy & Yummy",
    "Friendly Staff",
  ],
  grocery: [
    "Fresh Quality",
    "Best Prices",
    "Fast Delivery",
    "Well Packed",
    "Wide Variety",
    "Polite Service",
    "Genuine Items",
    "On Time",
  ],
  product: [
    "Great Quality",
    "Value for Money",
    "As Described",
    "Fresh Stock",
    "Well Packaged",
    "Fast Delivery",
    "Loved It",
    "Will Buy Again",
  ],
};

export const SORT_OPTIONS = [
  { value: "NEWEST", label: "Newest First" },
  { value: "HIGHEST", label: "Highest Rated" },
  { value: "LOWEST", label: "Lowest Rated" },
  { value: "OLDEST", label: "Oldest First" },
];

export const BAR_COLORS = {
  5: "linear-gradient(90deg, #10b981, #059669)",
  4: "linear-gradient(90deg, #14b8a6, #0d9488)",
  3: "linear-gradient(90deg, #f59e0b, #d97706)",
  2: "linear-gradient(90deg, #f97316, #ea580c)",
  1: "linear-gradient(90deg, #ef4444, #dc2626)",
};

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #2563eb, #7c3aed)",
  "linear-gradient(135deg, #ec4899, #f43f5e)",
  "linear-gradient(135deg, #0ea5e9, #10b981)",
  "linear-gradient(135deg, #f59e0b, #ef4444)",
  "linear-gradient(135deg, #8b5cf6, #ec4899)",
  "linear-gradient(135deg, #14b8a6, #2563eb)",
  "linear-gradient(135deg, #f97316, #db2777)",
  "linear-gradient(135deg, #6366f1, #06b6d4)",
];

export function getAvatarGradient(name = "") {
  const str = String(name || "Customer");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

export function getInitials(name = "U") {
  const parts = String(name || "U").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getSentimentLabel(avgRating, totalReviews) {
  const avg = Number(avgRating || 0);
  if (!totalReviews || avg <= 0) {
    return { text: "New & Unrated", emoji: "✨", color: "#4f46e5", bg: "#eef2ff", border: "#c7d2fe" };
  }
  if (avg >= 4.5) {
    return { text: "Customer Favorite", emoji: "🏆", color: "#047857", bg: "#ecfdf5", border: "#a7f3d0" };
  }
  if (avg >= 4.0) {
    return { text: "Highly Rated", emoji: "🌟", color: "#0f766e", bg: "#f0fdfa", border: "#99f6e4" };
  }
  if (avg >= 3.2) {
    return { text: "Mostly Positive", emoji: "👍", color: "#b45309", bg: "#fffbeb", border: "#fde68a" };
  }
  return { text: "Needs Improvement", emoji: "💬", color: "#be123c", bg: "#fff1f2", border: "#fecdd3" };
}

export function getPositivePercent(breakdown = {}, total = 0) {
  if (!total || total <= 0) return 0;
  const n4 = Number(breakdown[4] ?? breakdown["4"] ?? 0);
  const n5 = Number(breakdown[5] ?? breakdown["5"] ?? 0);
  return Math.round(((n4 + n5) / total) * 100);
}

export function normalizeBreakdown(raw) {
  return {
    1: Number(raw?.[1] ?? raw?.["1"] ?? 0),
    2: Number(raw?.[2] ?? raw?.["2"] ?? 0),
    3: Number(raw?.[3] ?? raw?.["3"] ?? 0),
    4: Number(raw?.[4] ?? raw?.["4"] ?? 0),
    5: Number(raw?.[5] ?? raw?.["5"] ?? 0),
  };
}

export function formatRelativeDate(dateInput) {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  if (diffDay < 30) return `${Math.floor(diffDay / 7)}w ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function getRatingBadgeTone(rating) {
  const r = Math.round(Number(rating || 0));
  if (r >= 5) return { bg: "#ecfdf5", color: "#047857", border: "#a7f3d0" };
  if (r === 4) return { bg: "#f0fdfa", color: "#0f766e", border: "#99f6e4" };
  if (r === 3) return { bg: "#fffbeb", color: "#b45309", border: "#fde68a" };
  if (r === 2) return { bg: "#fff7ed", color: "#c2410c", border: "#fed7aa" };
  return { bg: "#fef2f2", color: "#b91c1c", border: "#fecaca" };
}

export function dedupeReviewsById(list = []) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const id = String(item?._id || "");
    if (!id) {
      out.push(item);
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }
  return out;
}

const HELPFUL_STORAGE_KEY = "zd_gm_helpful_reviews_v1";

export function readHelpfulSet() {
  try {
    const raw = localStorage.getItem(HELPFUL_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

export function toggleHelpfulId(reviewId) {
  const id = String(reviewId || "");
  if (!id) return new Set();
  const set = readHelpfulSet();
  if (set.has(id)) set.delete(id);
  else set.add(id);
  try {
    localStorage.setItem(HELPFUL_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch { /* ignore quota errors */ }
  return set;
}
