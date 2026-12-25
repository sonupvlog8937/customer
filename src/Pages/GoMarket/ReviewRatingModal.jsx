import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { fetchDataFromApi, postData } from "../../utils/api";
import { StarRating } from "./shared";
import {
  BAR_COLORS,
  QUICK_TAGS_BY_TYPE,
  SORT_OPTIONS,
  STAR_MOODS,
  dedupeReviewsById,
  formatRelativeDate,
  getAvatarGradient,
  getInitials,
  getPositivePercent,
  getRatingBadgeTone,
  getReviewCache,
  getSentimentLabel,
  invalidateReviewCache,
  normalizeBreakdown,
  notifyGoMarketReviewsUpdated,
  readHelpfulSet,
  setReviewCache,
  toggleHelpfulId,
} from "./reviewHelpers";
import "./reviews-enhanced.css";

const LIMIT = 8;

const buildFetchUrl = (mode, { outletId, outletType, productId }, page, sortBy, starFilter, searchText) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(LIMIT),
    sort: sortBy,
  });
  if (starFilter >= 1 && starFilter <= 5) params.set("rating", String(starFilter));
  if (searchText.trim()) params.set("search", searchText.trim());

  if (mode === "product") {
    return `/api/product/reviews/${productId}?${params.toString()}`;
  }
  const base =
    outletType === "restaurant"
      ? `/api/go-market/restaurants/${outletId}/reviews`
      : `/api/go-market/grocery-shops/${outletId}/reviews`;
  return `${base}?${params.toString()}`;
};

export function ReviewRatingModal({
  open,
  onClose,
  mode = "outlet",
  outletId,
  outletType = "grocery",
  productId,
  title = "Reviews",
  isLogin,
  userName = "",
  initialAverage = 0,
  initialTotal = 0,
  onStatsChange,
}) {
  const navigate = useNavigate();
  const bodyRef = useRef(null);
  const sentinelRef = useRef(null);
  const seqRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(false);
  const pageRef = useRef(1);

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [avgRating, setAvgRating] = useState(Number(initialAverage || 0));
  const [totalReviews, setTotalReviews] = useState(Number(initialTotal || 0));
  const [filteredTotal, setFilteredTotal] = useState(Number(initialTotal || 0));
  const [breakdown, setBreakdown] = useState({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });

  const [sortBy, setSortBy] = useState("NEWEST");
  const [starFilter, setStarFilter] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [draftRating, setDraftRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [draftText, setDraftText] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [helpfulIds, setHelpfulIds] = useState(() => readHelpfulSet());

  const entityKey = mode === "product" ? `product:${productId}:` : `outlet:${outletType}:${outletId}:`;
  const quickTags = useMemo(() => {
    if (mode === "product") return QUICK_TAGS_BY_TYPE.product;
    return QUICK_TAGS_BY_TYPE[outletType === "restaurant" ? "restaurant" : "grocery"];
  }, [mode, outletType]);

  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInput.trim()), 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const applyStats = useCallback(
    (payload) => {
      const avg = payload?.averageRating ?? payload?.avgRating;
      const total = payload?.totalReviews ?? payload?.total;
      const nextFiltered = payload?.filteredTotal ?? total;
      if (avg != null) setAvgRating(Number(avg));
      if (total != null) {
        setTotalReviews(Number(total));
        onStatsChange?.({
          averageRating: Number(avg ?? avgRating),
          totalReviews: Number(total),
          breakdown: payload?.breakdown ? normalizeBreakdown(payload.breakdown) : undefined,
        });
      }
      if (nextFiltered != null) setFilteredTotal(Number(nextFiltered));
      if (payload?.breakdown) setBreakdown(normalizeBreakdown(payload.breakdown));
    },
    [avgRating, onStatsChange],
  );

  const loadPage = useCallback(
    async (pageNum, append = false, { skipCache = false } = {}) => {
      if (!open) return;
      const id = mode === "product" ? productId : outletId;
      if (!id) return;

      const url = buildFetchUrl(mode, { outletId, outletType, productId }, pageNum, sortBy, starFilter, searchQuery);
      const cacheKey = `${entityKey}${url.split("?")[1] || ""}`;

      if (append) {
        if (loadingMoreRef.current || !hasMoreRef.current) return;
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        const cached = !skipCache ? getReviewCache(cacheKey) : null;
        if (cached) {
          const list = Array.isArray(cached.reviews) ? cached.reviews : [];
          setReviews(dedupeReviewsById(list));
          const more = Boolean(cached.hasMore);
          hasMoreRef.current = more;
          setHasMore(more);
          pageRef.current = pageNum;
          applyStats(cached);
          setLoading(false);
        } else {
          setLoading(true);
        }
      }

      const seq = ++seqRef.current;
      try {
        const res = await fetchDataFromApi(url);
        if (seq !== seqRef.current) return;

        const payload = res?.data || res || {};
        const list = Array.isArray(payload.reviews) ? payload.reviews : [];
        const more = Boolean(payload.hasMore);
        setReviews((prev) => (append ? dedupeReviewsById([...prev, ...list]) : dedupeReviewsById(list)));
        hasMoreRef.current = more;
        setHasMore(more);
        pageRef.current = pageNum;
        applyStats(payload);

        if (!append) setReviewCache(cacheKey, payload);
      } catch {
        if (seq !== seqRef.current) return;
        if (!append) setReviews([]);
        hasMoreRef.current = false;
        setHasMore(false);
      } finally {
        if (seq === seqRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
        loadingMoreRef.current = false;
      }
    },
    [open, mode, outletId, outletType, productId, sortBy, starFilter, searchQuery, entityKey, applyStats],
  );

  // Reset modal state on open/entity switch
  useEffect(() => {
    if (!open) return;
    setDraftText("");
    setDraftRating(5);
    setSelectedTags([]);
    setSortBy("NEWEST");
    setStarFilter(0);
    setSearchInput("");
    setSearchQuery("");
    setAvgRating(Number(initialAverage || 0));
    setTotalReviews(Number(initialTotal || 0));
    setFilteredTotal(Number(initialTotal || 0));
    setHelpfulIds(readHelpfulSet());
    pageRef.current = 1;
    hasMoreRef.current = false;
  }, [open, entityKey]);

  // Fetch when open or filter/sort/search changes
  useEffect(() => {
    if (!open) return;
    pageRef.current = 1;
    hasMoreRef.current = false;
    loadPage(1, false);
  }, [open, entityKey, sortBy, starFilter, searchQuery]);

  // Infinite scroll inside modal body
  useEffect(() => {
    if (!open) return undefined;
    const el = sentinelRef.current;
    const rootEl = bodyRef.current;
    if (!el || !rootEl) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMoreRef.current && !loadingMoreRef.current && !loading) {
          loadPage(pageRef.current + 1, true);
        }
      },
      { root: rootEl, rootMargin: "100px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, loading, loadingMore, loadPage, reviews.length]);

  // Body scroll lock & Escape close
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const handleToggleTag = (tag) => {
    setSelectedTags((prev) => {
      const exists = prev.includes(tag);
      const next = exists ? prev.filter((t) => t !== tag) : [...prev, tag];
      setDraftText((current) => {
        const cleaned = current.trim();
        if (!exists && !cleaned.toLowerCase().includes(tag.toLowerCase())) {
          return cleaned ? `${cleaned}. ${tag}` : tag;
        }
        if (exists) {
          return cleaned
            .replace(new RegExp(`(^|\\.\\s*)${tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\.|$)`, "ig"), "")
            .replace(/\s*\.\s*\./g, ".")
            .replace(/^\s*\.\s*|\s*\.\s*$/g, "")
            .trim();
        }
        return current;
      });
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLogin) {
      toast.error("Login to leave a review");
      navigate("/login");
      return;
    }
    if (!draftText.trim()) {
      toast.error("Please write your review");
      return;
    }
    setSubmitting(true);
    try {
      let res;
      if (mode === "product") {
        res = await postData("/api/product/reviews/add", {
          productId,
          rating: draftRating,
          review: draftText.trim(),
          userName: userName || "Customer",
        });
      } else {
        const url =
          outletType === "restaurant"
            ? `/api/go-market/restaurants/${outletId}/reviews`
            : `/api/go-market/grocery-shops/${outletId}/reviews`;
        res = await postData(url, { rating: draftRating, review: draftText.trim() });
      }
      if (res?.error) throw new Error(res.message || "Failed");
      toast.success("Review submitted!");
      setDraftText("");
      setDraftRating(5);
      setSelectedTags([]);
      invalidateReviewCache(entityKey);
      notifyGoMarketReviewsUpdated();
      setStarFilter(0);
      setSearchInput("");
      setSearchQuery("");
      await loadPage(1, false, { skipCache: true });
    } catch (err) {
      toast.error(err?.message || "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleHelpful = (id) => {
    setHelpfulIds(toggleHelpfulId(id));
  };

  if (!open) return null;

  const activeMood = STAR_MOODS[hoverRating || draftRating] || STAR_MOODS[5];
  const sentiment = getSentimentLabel(avgRating, totalReviews);
  const positivePct = getPositivePercent(breakdown, totalReviews);
  const hasActiveFilters = starFilter > 0 || Boolean(searchQuery) || sortBy !== "NEWEST";

  const content = (
    <div className="gmr-modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="gmr-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="gmr-rainbow" />
        <div className="gmr-modal-header">
          <div style={{ minWidth: 0 }}>
            <h2 className="gmr-title" style={{ fontSize: 17 }}>
              <span>💬</span> Reviews &amp; Ratings
            </h2>
            <p className="gmr-subtitle" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {title}
            </p>
          </div>
          <button type="button" className="gmr-modal-close" onClick={onClose} aria-label="Close reviews modal">
            ✕
          </button>
        </div>

        <div className="gmr-modal-body" ref={bodyRef}>
          {/* Compact Summary */}
          <div className="gmr-summary-grid is-compact">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span className="gmr-score-num" style={{ fontSize: 36 }}>
                  {Number(avgRating || 0).toFixed(1)}
                </span>
                <div>
                  <StarRating value={avgRating} size={16} />
                  <div className="gmr-score-count">
                    {totalReviews} review{totalReviews === 1 ? "" : "s"}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                <span
                  className="gmr-sentiment-badge"
                  style={{ color: sentiment.color, background: sentiment.bg, borderColor: sentiment.border }}
                >
                  <span>{sentiment.emoji}</span> {sentiment.text}
                </span>
                {totalReviews > 0 && (
                  <span className="gmr-positive-pill" style={{ marginTop: 0 }}>✨ {positivePct}% Positive</span>
                )}
              </div>
            </div>

            <div className="gmr-bars">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = breakdown[star] || 0;
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                const active = starFilter === star;
                return (
                  <button
                    type="button"
                    key={star}
                    className={`gmr-bar-row${active ? " is-active" : ""}`}
                    onClick={() => setStarFilter((prev) => (prev === star ? 0 : star))}
                  >
                    <span className="gmr-bar-star">{star}★</span>
                    <span className="gmr-bar-track">
                      <span
                        className="gmr-bar-fill"
                        style={{ width: `${pct}%`, background: BAR_COLORS[star], display: "block" }}
                      />
                    </span>
                    <span className="gmr-bar-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Composer */}
          <form className="gmr-composer" onSubmit={handleSubmit}>
            <div className="gmr-composer-head">
              <p className="gmr-composer-title">Your rating</p>
              <span
                className="gmr-mood-pill"
                style={{ color: activeMood.color, background: activeMood.bg, borderColor: activeMood.border }}
              >
                <span>{activeMood.emoji}</span> {activeMood.label} ({hoverRating || draftRating}/5)
              </span>
            </div>

            <div className="gmr-star-picker" onMouseLeave={() => setHoverRating(0)}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`gmr-star-btn${(hoverRating || draftRating) >= s ? " is-on" : ""}`}
                  onMouseEnter={() => setHoverRating(s)}
                  onClick={() => setDraftRating(s)}
                  aria-label={`${s} stars`}
                >
                  ★
                </button>
              ))}
            </div>

            <div className="gmr-tags">
              {quickTags.map((tag) => {
                const selected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`gmr-tag-btn${selected ? " is-selected" : ""}`}
                    onClick={() => handleToggleTag(tag)}
                  >
                    {selected ? "✓ " : "+ "}{tag}
                  </button>
                );
              })}
            </div>

            <textarea
              className="gmr-textarea"
              style={{ minHeight: 76 }}
              placeholder="Share your experience…"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              maxLength={2000}
            />

            <div className="gmr-composer-foot">
              <span className={`gmr-char-count${draftText.length > 1800 ? " is-near" : ""}`}>
                {draftText.length} / 2000
              </span>
              <button type="submit" className="gmr-submit-btn" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="gmr-spin" aria-hidden="true" />
                    Submitting…
                  </>
                ) : (
                  <>✨ Submit Review</>
                )}
              </button>
            </div>
          </form>

          {/* Controls */}
          <div className="gmr-controls">
            <div className="gmr-controls-row">
              <div className="gmr-search-wrap">
                <span className="gmr-search-icon" aria-hidden="true">🔍</span>
                <input
                  type="text"
                  className="gmr-search-input"
                  placeholder="Search reviews…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                {searchInput && (
                  <button
                    type="button"
                    className="gmr-search-clear"
                    onClick={() => setSearchInput("")}
                    aria-label="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
              <select
                className="gmr-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort reviews"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="gmr-star-pills">
              <button
                type="button"
                className={`gmr-pill${starFilter === 0 ? " is-active" : ""}`}
                onClick={() => setStarFilter(0)}
              >
                All
              </button>
              {[5, 4, 3, 2, 1].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`gmr-pill${starFilter === star ? " is-active" : ""}`}
                  onClick={() => setStarFilter((prev) => (prev === star ? 0 : star))}
                >
                  {star}★
                </button>
              ))}
              {hasActiveFilters && (
                <button
                  type="button"
                  className="gmr-clear-filters"
                  onClick={() => {
                    setStarFilter(0);
                    setSearchInput("");
                    setSearchQuery("");
                    setSortBy("NEWEST");
                  }}
                >
                  ✕ Reset
                </button>
              )}
            </div>

            {(starFilter > 0 || searchQuery) && (
              <div className="gmr-filter-meta">
                <span>
                  {filteredTotal} matching review{filteredTotal === 1 ? "" : "s"}
                </span>
                {loading && <span className="gmr-spin is-dark" aria-hidden="true" />}
              </div>
            )}
          </div>

          {/* Review List */}
          <div className="gmr-list">
            {loading && reviews.length === 0 ? (
              [0, 1, 2].map((i) => (
                <div className="gmr-skel-card" key={i}>
                  <div className="gmr-skel" style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0 }} />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
                    <div className="gmr-skel" style={{ width: "42%", height: 13 }} />
                    <div className="gmr-skel" style={{ width: "90%", height: 11 }} />
                    <div className="gmr-skel" style={{ width: "65%", height: 11 }} />
                  </div>
                </div>
              ))
            ) : reviews.length === 0 ? (
              <div className="gmr-empty">
                <div className="gmr-empty-emoji">{starFilter > 0 || searchQuery ? "🔎" : "💬"}</div>
                <strong style={{ color: "#0f172a", fontSize: 13.5 }}>
                  {starFilter > 0 || searchQuery ? "No matching reviews" : "No reviews yet"}
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12.5 }}>
                  {starFilter > 0 || searchQuery ? "Try adjusting your filters." : "Be the first to leave a review!"}
                </p>
              </div>
            ) : (
              reviews.map((r) => {
                const id = String(r._id || "");
                const text = String(r.review || "");
                const isLong = text.length > 180;
                const isExpanded = expandedIds.has(id);
                const isHelpful = helpfulIds.has(id);
                const tone = getRatingBadgeTone(r.rating);

                return (
                  <article className="gmr-item" key={id || r.createdAt} style={{ padding: 12 }}>
                    <div className="gmr-avatar" style={{ background: getAvatarGradient(r.userName), width: 36, height: 36 }}>
                      {getInitials(r.userName)}
                    </div>
                    <div className="gmr-item-body">
                      <div className="gmr-item-top">
                        <div className="gmr-item-user">
                          <span className="gmr-user-name" style={{ fontSize: 13 }}>{r.userName || "Customer"}</span>
                          <span
                            className="gmr-rating-chip"
                            style={{ background: tone.bg, color: tone.color, borderColor: tone.border }}
                          >
                            {Number(r.rating || 0).toFixed(1)} ★
                          </span>
                        </div>
                        <span className="gmr-item-date">{formatRelativeDate(r.createdAt)}</span>
                      </div>
                      <p className="gmr-item-text" style={{ fontSize: 13 }}>
                        {isLong && !isExpanded ? `${text.slice(0, 180)}…` : text}
                      </p>
                      {isLong && (
                        <button type="button" className="gmr-readmore" onClick={() => toggleExpand(id)}>
                          {isExpanded ? "Show less" : "Read more"}
                        </button>
                      )}
                      <div className="gmr-item-foot">
                        <button
                          type="button"
                          className={`gmr-helpful-btn${isHelpful ? " is-active" : ""}`}
                          onClick={() => handleHelpful(id)}
                        >
                          <span>👍</span> {isHelpful ? "Helpful (1)" : "Helpful"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {loadingMore && (
            <div className="gmr-infinite-loader">
              <span className="gmr-spin is-dark" aria-hidden="true" />
              Loading more…
            </div>
          )}
          {!hasMore && reviews.length > 0 && !loading && (
            <p className="gmr-end-note">All {reviews.length} reviews loaded</p>
          )}
          <div ref={sentinelRef} style={{ height: 1 }} aria-hidden="true" />
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

export function ReviewsRatingButton({ averageRating = 0, totalReviews = 0, onClick, className = "" }) {
  return (
    <button
      type="button"
      className={`gmr-trigger-btn ${className}`.trim()}
      onClick={onClick}
    >
      <span className="gmr-trigger-star">
        {Number(averageRating || 0).toFixed(1)} ★
      </span>
      <span>
        Reviews ({totalReviews || 0})
      </span>
    </button>
  );
}
