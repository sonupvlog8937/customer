import React, { useCallback, useEffect, useRef, useState } from "react";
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

const buildQuery = (pageNum, sortBy, starFilter, searchText) => {
  const params = new URLSearchParams({
    page: String(pageNum),
    limit: String(LIMIT),
    sort: sortBy,
  });
  if (starFilter >= 1 && starFilter <= 5) params.set("rating", String(starFilter));
  if (searchText.trim()) params.set("search", searchText.trim());
  return params.toString();
};

export default function ProductReviewsSection({
  productId,
  productTitle = "Product",
  isLogin,
  userName = "",
  initialAverage = 0,
  initialTotal = 0,
  onStatsChange,
}) {
  const navigate = useNavigate();
  const sentinelRef = useRef(null);
  const seqRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(false);

  const [reviews, setReviews] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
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

  const cachePrefix = `product:${productId}:`;

  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInput.trim()), 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setAvgRating(Number(initialAverage || 0));
    setTotalReviews(Number(initialTotal || 0));
  }, [productId]);

  const applyStats = useCallback(
    (payload) => {
      const avg = payload?.avgRating ?? payload?.averageRating;
      const total = payload?.total ?? payload?.totalReviews;
      const nextFiltered = payload?.filteredTotal ?? total;
      if (avg != null) setAvgRating(Number(avg));
      if (total != null) {
        setTotalReviews(Number(total));
        onStatsChange?.({
          averageRating: Number(avg ?? avgRating),
          totalReviews: Number(total),
        });
      }
      if (nextFiltered != null) setFilteredTotal(Number(nextFiltered));
      if (payload?.breakdown) setBreakdown(normalizeBreakdown(payload.breakdown));
    },
    [avgRating, onStatsChange],
  );

  const loadPage = useCallback(
    async (pageNum, append = false, { skipCache = false } = {}) => {
      if (!productId) return;
      const query = buildQuery(pageNum, sortBy, starFilter, searchQuery);
      const cacheKey = `${cachePrefix}${query}`;

      if (append) {
        if (loadingMoreRef.current || !hasMoreRef.current) return;
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        const cached = !skipCache ? getReviewCache(cacheKey) : null;
        if (cached) {
          setReviews(cached.reviews || []);
          hasMoreRef.current = Boolean(cached.hasMore);
          setHasMore(Boolean(cached.hasMore));
          setPage(pageNum);
          applyStats(cached);
          setLoading(false);
        } else {
          setLoading(true);
        }
      }

      const seq = ++seqRef.current;
      try {
        const res = await fetchDataFromApi(`/api/product/reviews/${productId}?${query}`);
        if (seq !== seqRef.current) return;

        const list = Array.isArray(res?.reviews) ? res.reviews : [];
        const more = Boolean(res?.hasMore);
        setReviews((prev) => (append ? dedupeReviewsById([...prev, ...list]) : dedupeReviewsById(list)));
        hasMoreRef.current = more;
        setHasMore(more);
        setPage(pageNum);
        applyStats(res);

        if (!append) setReviewCache(cacheKey, res);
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
    [productId, sortBy, starFilter, searchQuery, cachePrefix, applyStats],
  );

  useEffect(() => {
    setPage(1);
    hasMoreRef.current = false;
    loadPage(1, false);
  }, [productId, sortBy, starFilter, searchQuery]);

  useEffect(() => {
    if (!sentinelRef.current || !hasMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMoreRef.current && !loading && !loadingMoreRef.current) {
          loadPage(page + 1, true);
        }
      },
      { threshold: 0.1, rootMargin: "140px" },
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, page, loadPage]);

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
      const res = await postData("/api/product/reviews/add", {
        productId,
        rating: draftRating,
        review: draftText.trim(),
        userName: userName || "Customer",
      });
      if (res?.error) throw new Error(res.message || "Failed");
      toast.success("Review submitted!");
      setDraftText("");
      setDraftRating(5);
      setSelectedTags([]);
      invalidateReviewCache(cachePrefix);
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

  const activeMood = STAR_MOODS[hoverRating || draftRating] || STAR_MOODS[5];
  const sentiment = getSentimentLabel(avgRating, totalReviews);
  const positivePct = getPositivePercent(breakdown, totalReviews);
  const hasActiveFilters = starFilter > 0 || Boolean(searchQuery) || sortBy !== "NEWEST";

  return (
    <section className="gmr-card" aria-labelledby="gmr-pr-title">
      <div className="gmr-rainbow" />
      <div className="gmr-head">
        <div>
          <h2 id="gmr-pr-title" className="gmr-title">
            <span>⭐</span> Ratings &amp; Reviews
          </h2>
          <p className="gmr-subtitle">{productTitle}</p>
        </div>
        <span
          className="gmr-sentiment-badge"
          style={{ color: sentiment.color, background: sentiment.bg, borderColor: sentiment.border }}
        >
          <span>{sentiment.emoji}</span> {sentiment.text}
        </span>
      </div>

      {/* Summary + Clickable Star Bars */}
      <div className="gmr-summary-grid">
        <div className="gmr-score-box">
          <div className="gmr-score-num">{Number(avgRating || 0).toFixed(1)}</div>
          <div>
            <div style={{ marginTop: 4 }}>
              <StarRating value={avgRating} size={17} />
            </div>
            <div className="gmr-score-count">
              {totalReviews} review{totalReviews === 1 ? "" : "s"}
            </div>
            {totalReviews > 0 && (
              <span className="gmr-positive-pill">✨ {positivePct}% Positive</span>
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
                title={`Filter ${star} star reviews`}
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

      {/* Write Review Composer */}
      <form className="gmr-composer" onSubmit={handleSubmit}>
        <div className="gmr-composer-head">
          <p className="gmr-composer-title">Write a review</p>
          <span
            className="gmr-mood-pill"
            style={{ color: activeMood.color, background: activeMood.bg, borderColor: activeMood.border }}
          >
            <span>{activeMood.emoji}</span> {activeMood.label} ({hoverRating || draftRating}/5)
          </span>
        </div>

        <div
          className="gmr-star-picker"
          role="group"
          aria-label="Your rating"
          onMouseLeave={() => setHoverRating(0)}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`gmr-star-btn${(hoverRating || draftRating) >= n ? " is-on" : ""}`}
              onMouseEnter={() => setHoverRating(n)}
              onClick={() => setDraftRating(n)}
              aria-label={`${n} stars`}
            >
              ★
            </button>
          ))}
        </div>

        <div className="gmr-tags">
          {QUICK_TAGS_BY_TYPE.product.map((tag) => {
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
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          placeholder="Share your honest experience with this product…"
          maxLength={2000}
        />

        <div className="gmr-composer-foot">
          <span className={`gmr-char-count${draftText.length > 1800 ? " is-near" : ""}`}>
            {draftText.length} / 2000 characters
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

      {/* Search / Sort / Filter Controls */}
      <div className="gmr-controls">
        <div className="gmr-controls-row">
          <div className="gmr-search-wrap">
            <span className="gmr-search-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              className="gmr-search-input"
              placeholder="Search reviews by keyword or buyer…"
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
            All ({totalReviews})
          </button>
          {[5, 4, 3, 2, 1].map((star) => (
            <button
              key={star}
              type="button"
              className={`gmr-pill${starFilter === star ? " is-active" : ""}`}
              onClick={() => setStarFilter((prev) => (prev === star ? 0 : star))}
            >
              {star}★ ({breakdown[star] || 0})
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
              ✕ Clear filters
            </button>
          )}
        </div>

        {(starFilter > 0 || searchQuery) && (
          <div className="gmr-filter-meta">
            <span>
              Showing {filteredTotal} matching review{filteredTotal === 1 ? "" : "s"}
              {starFilter > 0 ? ` · ${starFilter}★ only` : ""}
              {searchQuery ? ` · "${searchQuery}"` : ""}
            </span>
            {loading && <span className="gmr-spin is-dark" aria-hidden="true" />}
          </div>
        )}
      </div>

      {/* Reviews Feed */}
      <div className="gmr-list">
        {loading && reviews.length === 0 ? (
          [0, 1, 2].map((i) => (
            <div className="gmr-skel-card" key={i}>
              <div className="gmr-skel" style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0 }} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="gmr-skel" style={{ width: "36%", height: 14 }} />
                <div className="gmr-skel" style={{ width: "90%", height: 12 }} />
                <div className="gmr-skel" style={{ width: "62%", height: 12 }} />
              </div>
            </div>
          ))
        ) : reviews.length === 0 ? (
          <div className="gmr-empty">
            <div className="gmr-empty-emoji">{starFilter > 0 || searchQuery ? "🔎" : "⭐"}</div>
            <strong style={{ color: "#0f172a", fontSize: 14 }}>
              {starFilter > 0 || searchQuery ? "No matching reviews found" : "No reviews yet"}
            </strong>
            <p style={{ margin: "4px 0 0", fontSize: 13 }}>
              {starFilter > 0 || searchQuery
                ? "Try clearing your filters or searching another keyword."
                : "Be the first to review this product!"}
            </p>
          </div>
        ) : (
          reviews.map((r) => {
            const id = String(r._id || "");
            const text = String(r.review || "");
            const isLong = text.length > 220;
            const isExpanded = expandedIds.has(id);
            const isHelpful = helpfulIds.has(id);
            const tone = getRatingBadgeTone(r.rating);

            return (
              <article className="gmr-item" key={id || r.createdAt}>
                <div className="gmr-avatar" style={{ background: getAvatarGradient(r.userName) }}>
                  {getInitials(r.userName)}
                </div>
                <div className="gmr-item-body">
                  <div className="gmr-item-top">
                    <div className="gmr-item-user">
                      <span className="gmr-user-name">{r.userName || "Customer"}</span>
                      <span className="gmr-verified-chip">✓ Verified</span>
                      <span
                        className="gmr-rating-chip"
                        style={{ background: tone.bg, color: tone.color, borderColor: tone.border }}
                      >
                        {Number(r.rating || 0).toFixed(1)} ★
                      </span>
                    </div>
                    <span className="gmr-item-date">{formatRelativeDate(r.createdAt)}</span>
                  </div>

                  <p className="gmr-item-text">
                    {isLong && !isExpanded ? `${text.slice(0, 220)}…` : text}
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
          Loading more reviews…
        </div>
      )}

      {!loadingMore && hasMore && reviews.length > 0 && (
        <button
          type="button"
          className="gmr-pill"
          style={{ width: "100%", justifyContent: "center", marginTop: 12, padding: 10 }}
          onClick={() => loadPage(page + 1, true)}
        >
          Load more reviews
        </button>
      )}

      {!hasMore && reviews.length > 0 && !loading && (
        <p className="gmr-end-note">All {reviews.length} review{reviews.length === 1 ? "" : "s"} loaded</p>
      )}

      <div ref={sentinelRef} style={{ height: 1 }} aria-hidden="true" />
    </section>
  );
}
