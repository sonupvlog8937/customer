import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Rating from "@mui/material/Rating";
import CircularProgress from "@mui/material/CircularProgress";
import { Link, useLocation } from "react-router-dom";
import { useAppContext } from "../../hooks/useAppContext";
import { fetchDataFromApi, postData } from "../../utils/api";
import {
  FiSearch,
  FiX,
  FiThumbsUp,
  FiMessageSquare,
  FiSend,
  FiCheckCircle,
  FiLogIn,
} from "react-icons/fi";
import { FaStar } from "react-icons/fa";

const LIMIT = 6;
const HELPFUL_KEY = "zd_helpful_prod_reviews_v1";

const QUICK_TAGS = [
  "Great Quality",
  "Value for Money",
  "Fast Delivery",
  "Looks Premium",
  "Recommended",
];

const MOOD_META = {
  5: { label: "Loved it!", color: "#10b981", bg: "#ecfdf5", border: "#a7f3d0" },
  4: { label: "Really good", color: "#0ea5e9", bg: "#f0f9ff", border: "#bae6fd" },
  3: { label: "Decent", color: "#f59e0b", bg: "#fffbeb", border: "#fde68a" },
  2: { label: "Below average", color: "#f97316", bg: "#fff7ed", border: "#fed7aa" },
  1: { label: "Disappointed", color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
};

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #4f46e5, #7c3aed)",
  "linear-gradient(135deg, #ec4899, #f43f5e)",
  "linear-gradient(135deg, #0ea5e9, #2563eb)",
  "linear-gradient(135deg, #10b981, #059669)",
  "linear-gradient(135deg, #f59e0b, #ea580c)",
  "linear-gradient(135deg, #8b5cf6, #ec4899)",
];

const getAvatarGradient = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
};

const getInitials = (name = "U") => {
  const parts = String(name || "U").trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
};

const getSentiment = (avg, total) => {
  if (!total) return { label: "No ratings yet", color: "#94a3b8" };
  if (avg >= 4.5) return { label: "Outstanding", color: "#34d399" };
  if (avg >= 4.0) return { label: "Great", color: "#38bdf8" };
  if (avg >= 3.2) return { label: "Good", color: "#fbbf24" };
  if (avg >= 2.2) return { label: "Mixed", color: "#fb923c" };
  return { label: "Needs Work", color: "#f87171" };
};

const formatRelativeDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).split("T")[0];
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const readHelpfulMap = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(HELPFUL_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const CSS = `
  .pdr-root { font-family: 'DM Sans', 'Outfit', system-ui, sans-serif; color: #0f172a; }
  .pdr-root * { box-sizing: border-box; }

  @keyframes pdr-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  @keyframes pdr-fade {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* ── Hero Rating Summary Card ── */
  .pdr-hero {
    border-radius: 6px;
    background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 58%, #312e81 100%);
    color: #ffffff;
    padding: 20px;
    display: grid;
    grid-template-columns: minmax(0, 220px) minmax(0, 1fr);
    gap: 22px;
    align-items: center;
    margin-bottom: 16px;
    position: relative;
    overflow: hidden;
  }
  .pdr-hero::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981, #0ea5e9);
  }
  @media (max-width: 720px) {
    .pdr-hero { grid-template-columns: 1fr; gap: 16px; padding: 16px; }
  }
  .pdr-score-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding-right: 18px;
    border-right: 1px solid rgba(255, 255, 255, 0.14);
  }
  @media (max-width: 720px) {
    .pdr-score-col {
      padding-right: 0;
      padding-bottom: 14px;
      border-right: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.14);
    }
  }
  .pdr-big-score {
    font-size: 42px;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.03em;
    background: linear-gradient(135deg, #ffffff 0%, #fde68a 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .pdr-sentiment {
    margin-top: 6px;
    font-size: 12.5px;
    font-weight: 800;
    letter-spacing: 0.02em;
  }
  .pdr-score-sub {
    margin-top: 3px;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.72);
  }
  .pdr-pos-pill {
    margin-top: 9px;
    padding: 3px 10px;
    border-radius: 4px;
    background: rgba(16, 185, 129, 0.2);
    border: 1px solid rgba(52, 211, 153, 0.4);
    color: #a7f3d0;
    font-size: 11px;
    font-weight: 700;
  }

  /* ── Breakdown Bars ── */
  .pdr-bars { display: flex; flex-direction: column; gap: 7px; }
  .pdr-bar-row {
    display: grid;
    grid-template-columns: 36px 1fr 44px;
    align-items: center;
    gap: 10px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 4px;
    padding: 3px 6px;
    cursor: pointer;
    color: #f8fafc;
    transition: background 0.15s ease, border-color 0.15s ease;
    width: 100%;
    text-align: left;
  }
  .pdr-bar-row:hover { background: rgba(255, 255, 255, 0.08); }
  .pdr-bar-row.active {
    background: rgba(99, 102, 241, 0.25);
    border-color: rgba(165, 180, 252, 0.55);
  }
  .pdr-bar-lbl {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 12px;
    font-weight: 700;
  }
  .pdr-bar-track {
    height: 8px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.14);
    overflow: hidden;
  }
  .pdr-bar-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pdr-bar-cnt {
    font-size: 11.5px;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.8);
    text-align: right;
  }

  /* ── Toolbar ── */
  .pdr-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }
  .pdr-search-wrap {
    position: relative;
    flex: 1 1 220px;
    min-width: 180px;
  }
  .pdr-search-input {
    width: 100%;
    height: 38px;
    padding: 0 34px;
    border-radius: 5px;
    border: 1.5px solid #e2e8f0;
    background: #f8fafc;
    font-size: 13px;
    color: #0f172a;
    outline: none;
    transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
  }
  .pdr-search-input:focus {
    background: #ffffff;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
  }
  .pdr-search-icon {
    position: absolute;
    left: 11px;
    top: 50%;
    transform: translateY(-50%);
    color: #64748b;
    pointer-events: none;
  }
  .pdr-search-clear {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    width: 22px;
    height: 22px;
    border-radius: 4px;
    border: none;
    background: #e2e8f0;
    color: #475569;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  .pdr-sort {
    height: 38px;
    padding: 0 12px;
    border-radius: 5px;
    border: 1.5px solid #e2e8f0;
    background: #ffffff;
    color: #0f172a;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    outline: none;
  }
  .pdr-sort:focus { border-color: #6366f1; }

  .pdr-pills {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 4px;
    margin-bottom: 14px;
    scrollbar-width: none;
  }
  .pdr-pills::-webkit-scrollbar { display: none; }
  .pdr-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 30px;
    padding: 0 11px;
    border-radius: 5px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #475569;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    transition: all 0.14s ease;
  }
  .pdr-pill:hover { border-color: #6366f1; color: #3730a3; }
  .pdr-pill.active {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    border-color: transparent;
    color: #ffffff;
  }

  /* ── Review Cards ── */
  .pdr-list { display: flex; flex-direction: column; gap: 11px; }
  .pdr-card {
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 15px;
    background: #ffffff;
    animation: pdr-fade 0.25s ease both;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
  }
  .pdr-card:hover {
    border-color: #cbd5e1;
    box-shadow: 0 8px 20px -14px rgba(15, 23, 42, 0.2);
  }
  .pdr-card-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 9px;
  }
  .pdr-user { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .pdr-avatar {
    width: 40px;
    height: 40px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    font-weight: 800;
    font-size: 14px;
    flex-shrink: 0;
    overflow: hidden;
  }
  .pdr-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pdr-name-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .pdr-name { font-size: 13.5px; font-weight: 800; color: #0f172a; }
  .pdr-verified {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 1.5px 6px;
    border-radius: 3px;
    background: #ecfdf5;
    border: 1px solid #a7f3d0;
    color: #047857;
    font-size: 10px;
    font-weight: 700;
  }
  .pdr-date { font-size: 11.5px; color: #64748b; margin-top: 2px; }
  .pdr-star-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 800;
    color: #ffffff;
    flex-shrink: 0;
  }
  .pdr-text {
    font-size: 13.5px;
    line-height: 1.62;
    color: #334155;
    white-space: pre-line;
    margin: 0;
  }
  .pdr-more-link {
    background: none;
    border: none;
    color: #4f46e5;
    font-size: 12px;
    font-weight: 700;
    padding: 0;
    margin-top: 4px;
    cursor: pointer;
  }
  .pdr-card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 10px;
    padding-top: 9px;
    border-top: 1px dashed #e2e8f0;
  }
  .pdr-helpful {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 28px;
    padding: 0 10px;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #475569;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .pdr-helpful:hover { border-color: #6366f1; color: #4f46e5; }
  .pdr-helpful.on {
    background: #eef2ff;
    border-color: #a5b4fc;
    color: #4338ca;
  }

  /* ── Shimmer Skeleton ── */
  .pdr-skel {
    height: 92px;
    border-radius: 6px;
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%;
    animation: pdr-shimmer 1.2s infinite linear;
  }

  /* ── Empty ── */
  .pdr-empty {
    border: 1.5px dashed #cbd5e1;
    border-radius: 6px;
    padding: 28px 18px;
    text-align: center;
    background: #f8fafc;
    color: #64748b;
  }

  .pdr-load-btn {
    margin-top: 14px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 38px;
    padding: 0 20px;
    border-radius: 5px;
    border: 1.5px solid #4f46e5;
    background: #eef2ff;
    color: #3730a3;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .pdr-load-btn:hover:not(:disabled) {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    border-color: transparent;
    color: #ffffff;
  }
  .pdr-load-btn:disabled { opacity: 0.65; cursor: not-allowed; }

  /* ── Write a Review Composer ── */
  .pdr-composer {
    margin-top: 22px;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  }
  .pdr-composer-bar {
    height: 3px;
    background: linear-gradient(90deg, #4f46e5, #ec4899, #f59e0b, #10b981);
  }
  .pdr-composer-body { padding: 18px; }
  .pdr-composer-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 12px;
  }
  .pdr-mood-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 12px;
  }
  .pdr-mood-pill {
    padding: 3px 10px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 800;
    border: 1px solid transparent;
  }
  .pdr-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 12px;
  }
  .pdr-tag {
    padding: 4px 10px;
    border-radius: 4px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #334155;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .pdr-tag:hover {
    border-color: #ec4899;
    color: #be185d;
    background: #fdf2f8;
  }
  .pdr-textarea {
    width: 100%;
    min-height: 108px;
    padding: 12px 14px;
    border-radius: 5px;
    border: 1.5px solid #cbd5e1;
    background: #ffffff;
    color: #0f172a;
    font-size: 13.5px;
    line-height: 1.55;
    resize: vertical;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
    font-family: inherit;
  }
  .pdr-textarea:focus {
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
  }
  .pdr-composer-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 10px;
  }
  .pdr-char { font-size: 11.5px; color: #64748b; font-weight: 600; }
  .pdr-submit-btn {
    height: 40px;
    padding: 0 20px;
    border-radius: 5px;
    border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #ffffff;
    font-size: 13px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
    box-shadow: 0 8px 18px -8px rgba(79, 70, 229, 0.65);
    transition: transform 0.15s ease, opacity 0.15s ease;
  }
  .pdr-submit-btn:hover:not(:disabled) { transform: translateY(-1px); }
  .pdr-submit-btn:disabled { opacity: 0.65; cursor: not-allowed; }

  .pdr-login-cta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    padding: 14px 16px;
    border-radius: 6px;
    background: #eef2ff;
    border: 1px solid #c7d2fe;
    color: #312e81;
    font-size: 13px;
    font-weight: 600;
  }
  .pdr-login-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 5px;
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 800;
    text-decoration: none;
  }
`;

const BAR_COLORS = {
  5: "linear-gradient(90deg, #10b981, #34d399)",
  4: "linear-gradient(90deg, #0ea5e9, #38bdf8)",
  3: "linear-gradient(90deg, #f59e0b, #fbbf24)",
  2: "linear-gradient(90deg, #f97316, #fb923c)",
  1: "linear-gradient(90deg, #ef4444, #f87171)",
};

const starBadgeBg = (r) => {
  if (r >= 4) return "linear-gradient(135deg, #10b981, #059669)";
  if (r >= 3) return "linear-gradient(135deg, #f59e0b, #d97706)";
  return "linear-gradient(135deg, #ef4444, #dc2626)";
};

const ReviewCard = ({ review, helpful, onToggleHelpful }) => {
  const [expanded, setExpanded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const text = String(review?.review || "");
  const isLong = text.length > 220;
  const displayText = isLong && !expanded ? `${text.slice(0, 220)}…` : text;
  const ratingVal = Math.max(0, Math.min(5, Number(review?.rating || 0)));
  const name = review?.userName || "Customer";
  const hasImg = Boolean(review?.image && String(review.image).trim() && !imgFailed);

  return (
    <article className="pdr-card">
      <div className="pdr-card-top">
        <div className="pdr-user">
          <div
            className="pdr-avatar"
            style={{ background: hasImg ? "#e2e8f0" : getAvatarGradient(name) }}
          >
            {hasImg ? (
              <img
                src={review.image}
                alt={name}
                loading="lazy"
                onError={() => setImgFailed(true)}
              />
            ) : (
              getInitials(name)
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="pdr-name-row">
              <span className="pdr-name">{name}</span>
              <span className="pdr-verified">
                <FiCheckCircle size={10} /> Verified
              </span>
            </div>
            <div
              className="pdr-date"
              title={review?.createdAt ? new Date(review.createdAt).toLocaleString("en-IN") : ""}
            >
              {formatRelativeDate(review?.createdAt)}
            </div>
          </div>
        </div>

        <span className="pdr-star-badge" style={{ background: starBadgeBg(ratingVal) }}>
          <FaStar size={11} /> {ratingVal.toFixed(1)}
        </span>
      </div>

      <p className="pdr-text">{displayText}</p>
      {isLong && (
        <button
          type="button"
          className="pdr-more-link"
          onClick={() => setExpanded((p) => !p)}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}

      <div className="pdr-card-foot">
        <button
          type="button"
          className={`pdr-helpful${helpful ? " on" : ""}`}
          onClick={onToggleHelpful}
        >
          <FiThumbsUp size={12} />
          Helpful {helpful ? "(1)" : ""}
        </button>
      </div>
    </article>
  );
};

export const Reviews = (props) => {
  const { productId, setReviewsCount, onRatingStatsChange } = props;
  const context = useAppContext();
  const location = useLocation();

  const [reviewsData, setReviewsData] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [breakdown, setBreakdown] = useState({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [sort, setSort] = useState("NEWEST");
  const [ratingFilter, setRatingFilter] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [draftReview, setDraftReview] = useState("");
  const [draftRating, setDraftRating] = useState(5);
  const [helpfulMap, setHelpfulMap] = useState(() => readHelpfulMap());

  const reqIdRef = useRef(0);

  // Debounce search query
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchReviews = useCallback(
    async (pageNum = 1, reset = false) => {
      if (!productId) return;
      const myReqId = ++reqIdRef.current;

      if (reset) setLoading(true);
      else setLoadingMore(true);

      try {
        const params = new URLSearchParams({
          page: String(pageNum),
          limit: String(LIMIT),
          sort,
        });
        if (ratingFilter >= 1 && ratingFilter <= 5) params.set("rating", String(ratingFilter));
        if (debouncedSearch) params.set("search", debouncedSearch);

        const res = await fetchDataFromApi(`/api/product/reviews/${productId}?${params.toString()}`);
        if (myReqId !== reqIdRef.current) return;

        if (res?.error === false) {
          const list = Array.isArray(res.reviews) ? res.reviews : [];
          setReviewsData((prev) => {
            if (reset) return list;
            const seen = new Set(prev.map((r) => String(r?._id || "")));
            return [...prev, ...list.filter((r) => !seen.has(String(r?._id || "")))];
          });

          const total = Number(res.total || 0);
          const avg = Number(res.avgRating || 0);
          const fTotal = Number(res.filteredTotal ?? total);

          setTotalReviews(total);
          setFilteredTotal(fTotal);
          setAvgRating(avg);
          setHasMore(Boolean(res.hasMore));
          setBreakdown({
            1: Number(res?.breakdown?.["1"] || 0),
            2: Number(res?.breakdown?.["2"] || 0),
            3: Number(res?.breakdown?.["3"] || 0),
            4: Number(res?.breakdown?.["4"] || 0),
            5: Number(res?.breakdown?.["5"] || 0),
          });

          setReviewsCount?.(total);
          onRatingStatsChange?.(avg, total);
        }
      } finally {
        if (myReqId === reqIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [productId, sort, ratingFilter, debouncedSearch, setReviewsCount, onRatingStatsChange]
  );

  // Reset filters when switching to another product
  useEffect(() => {
    setSort("NEWEST");
    setRatingFilter(0);
    setSearchInput("");
    setDebouncedSearch("");
    setDraftReview("");
    setDraftRating(5);
  }, [productId]);

  useEffect(() => {
    setPage(1);
    fetchReviews(1, true);
  }, [fetchReviews]);

  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchReviews(next, false);
  };

  const toggleHelpful = (reviewId) => {
    if (!reviewId) return;
    setHelpfulMap((prev) => {
      const next = { ...prev };
      if (next[reviewId]) delete next[reviewId];
      else next[reviewId] = true;
      try {
        localStorage.setItem(HELPFUL_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const appendTag = (tag) => {
    setDraftReview((prev) => {
      const trimmed = prev.trim();
      if (trimmed.toLowerCase().includes(tag.toLowerCase())) return prev;
      const next = trimmed ? `${trimmed}. ${tag}` : tag;
      return next.slice(0, 500);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const userId = context?.userData?._id;
    if (!userId) {
      context?.alertBox?.("error", "Please login to submit a review");
      return;
    }
    const cleanReview = draftReview.trim();
    if (!cleanReview) {
      context?.alertBox?.("error", "Please write your review first");
      return;
    }

    setSubmitting(true);
    try {
      const res = await postData("/api/user/addReview", {
        image: context?.userData?.avatar || "",
        userName: context?.userData?.name || "Customer",
        userId,
        productId,
        review: cleanReview,
        rating: draftRating || 5,
      });
      if (res?.error === false) {
        context?.alertBox?.("success", res?.message || "Review submitted!");
        setDraftReview("");
        setDraftRating(5);
        setPage(1);
        setRatingFilter(0);
        setSearchInput("");
        setDebouncedSearch("");
        await fetchReviews(1, true);
      } else {
        context?.alertBox?.("error", res?.message || "Could not submit review");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const sentiment = useMemo(() => getSentiment(avgRating, totalReviews), [avgRating, totalReviews]);
  const positivePct = useMemo(() => {
    if (!totalReviews) return 0;
    return Math.round(((breakdown[4] + breakdown[5]) / totalReviews) * 100);
  }, [breakdown, totalReviews]);
  const mood = MOOD_META[draftRating] || MOOD_META[5];
  const hasFilters = ratingFilter > 0 || Boolean(debouncedSearch);

  return (
    <div className="pdr-root">
      <style>{CSS}</style>

      {/* ── Hero Summary Card ── */}
      <div className="pdr-hero">
        <div className="pdr-score-col">
          <div className="pdr-big-score">{totalReviews > 0 ? avgRating.toFixed(1) : "—"}</div>
          <div style={{ marginTop: 6 }}>
            <Rating
              value={totalReviews > 0 ? avgRating : 0}
              precision={0.1}
              size="small"
              readOnly
              sx={{ "& .MuiRating-iconEmpty": { color: "rgba(255,255,255,0.28)" } }}
            />
          </div>
          <div className="pdr-sentiment" style={{ color: sentiment.color }}>
            {sentiment.label}
          </div>
          <div className="pdr-score-sub">
            {totalReviews.toLocaleString("en-IN")} verified review{totalReviews === 1 ? "" : "s"}
          </div>
          {totalReviews > 0 && (
            <div className="pdr-pos-pill">{positivePct}% positive (4★–5★)</div>
          )}
        </div>

        <div className="pdr-bars">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = breakdown[star] || 0;
            const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
            const active = ratingFilter === star;
            return (
              <button
                key={star}
                type="button"
                className={`pdr-bar-row${active ? " active" : ""}`}
                onClick={() => setRatingFilter((prev) => (prev === star ? 0 : star))}
                aria-pressed={active}
                title={`Filter ${star} star reviews`}
              >
                <span className="pdr-bar-lbl">
                  {star} <FaStar size={10} color="#fbbf24" />
                </span>
                <span className="pdr-bar-track">
                  <span
                    className="pdr-bar-fill"
                    style={{
                      width: `${pct}%`,
                      display: "block",
                      background: BAR_COLORS[star],
                    }}
                  />
                </span>
                <span className="pdr-bar-cnt">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Filter & Search Bar ── */}
      {(totalReviews > 0 || hasFilters) && (
        <>
          <div className="pdr-toolbar">
            <div className="pdr-search-wrap">
              <FiSearch className="pdr-search-icon" size={14} />
              <input
                type="text"
                className="pdr-search-input"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reviews by keyword or name…"
                aria-label="Search reviews"
              />
              {searchInput && (
                <button
                  type="button"
                  className="pdr-search-clear"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                >
                  <FiX size={12} />
                </button>
              )}
            </div>

            <select
              className="pdr-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort reviews"
            >
              <option value="NEWEST">Newest First</option>
              <option value="HIGHEST">Highest Rated</option>
              <option value="LOWEST">Lowest Rated</option>
              <option value="OLDEST">Oldest First</option>
            </select>
          </div>

          <div className="pdr-pills">
            <button
              type="button"
              className={`pdr-pill${ratingFilter === 0 ? " active" : ""}`}
              onClick={() => setRatingFilter(0)}
            >
              All ({totalReviews})
            </button>
            {[5, 4, 3, 2, 1].map((s) => (
              <button
                key={s}
                type="button"
                className={`pdr-pill${ratingFilter === s ? " active" : ""}`}
                onClick={() => setRatingFilter((prev) => (prev === s ? 0 : s))}
              >
                {s} <FaStar size={10} color={ratingFilter === s ? "#fde68a" : "#f59e0b"} /> (
                {breakdown[s] || 0})
              </button>
            ))}
          </div>
        </>
      )}

      {/* ── Reviews List ── */}
      {loading ? (
        <div className="pdr-list">
          {[0, 1, 2].map((i) => (
            <div key={i} className="pdr-skel" />
          ))}
        </div>
      ) : reviewsData.length > 0 ? (
        <>
          <div className="pdr-list">
            {reviewsData.map((rev, idx) => {
              const rId = String(rev?._id || `${rev?.userId}-${idx}`);
              return (
                <ReviewCard
                  key={rId}
                  review={rev}
                  helpful={Boolean(helpfulMap[rId])}
                  onToggleHelpful={() => toggleHelpful(rId)}
                />
              );
            })}
          </div>
          {hasMore && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button
                type="button"
                className="pdr-load-btn"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <>
                    <CircularProgress size={15} color="inherit" /> Loading…
                  </>
                ) : (
                  `Load More Reviews (${Math.max(0, filteredTotal - reviewsData.length)} remaining)`
                )}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="pdr-empty">
          <FiMessageSquare size={28} style={{ margin: "0 auto 8px", color: "#94a3b8" }} />
          <div style={{ fontSize: 14.5, fontWeight: 800, color: "#0f172a" }}>
            {hasFilters ? "No reviews match your filter" : "No customer reviews yet"}
          </div>
          <p style={{ fontSize: 12.5, margin: "4px 0 0" }}>
            {hasFilters
              ? "Try clearing the star filter or search keyword."
              : "Be the first to share your experience with this product!"}
          </p>
          {hasFilters && (
            <button
              type="button"
              className="pdr-load-btn"
              style={{ marginTop: 12 }}
              onClick={() => {
                setRatingFilter(0);
                setSearchInput("");
                setDebouncedSearch("");
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      )}

      {/* ── Write a Review Composer ── */}
      <div className="pdr-composer">
        <div className="pdr-composer-bar" />
        <div className="pdr-composer-body">
          <div className="pdr-composer-title">
            <FaStar color="#f59e0b" size={16} /> Write a Review
          </div>

          {!context?.userData?._id ? (
            <div className="pdr-login-cta">
              <span>Login to share your rating and review for this product.</span>
              <Link
                to="/login"
                state={{ from: location.pathname + location.search }}
                className="pdr-login-btn"
              >
                <FiLogIn size={13} /> Login to Review
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="pdr-mood-row">
                <Rating
                  name="pd-write-rating"
                  value={draftRating}
                  onChange={(_, val) => setDraftRating(val || 1)}
                  size="large"
                />
                <span
                  className="pdr-mood-pill"
                  style={{ color: mood.color, background: mood.bg, borderColor: mood.border }}
                >
                  {draftRating}★ · {mood.label}
                </span>
              </div>

              <div className="pdr-tags">
                {QUICK_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="pdr-tag"
                    onClick={() => appendTag(tag)}
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              <textarea
                className="pdr-textarea"
                maxLength={500}
                value={draftReview}
                onChange={(e) => setDraftReview(e.target.value)}
                placeholder="Share quality, fit, delivery speed or anything helpful for other shoppers…"
              />

              <div className="pdr-composer-foot">
                <span className="pdr-char">{draftReview.length} / 500 characters</span>
                <button type="submit" className="pdr-submit-btn" disabled={submitting}>
                  {submitting ? (
                    <>
                      <CircularProgress size={14} color="inherit" /> Submitting…
                    </>
                  ) : (
                    <>
                      <FiSend size={13} /> Submit Review
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
