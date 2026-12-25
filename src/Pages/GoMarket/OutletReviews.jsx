import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

const reviewApiBase = (outletType, outletId) =>
  outletType === "restaurant"
    ? `/api/go-market/restaurants/${outletId}/reviews`
    : `/api/go-market/grocery-shops/${outletId}/reviews`;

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

export const OutletReviewsSection = ({
  outletId,
  outletType = "grocery",
  outletName = "Shop",
  isLogin,
  initialAverage = 0,
  initialTotal = 0,
  initialBreakdown = null,
  onStatsChange,
}) => {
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
  const [breakdown, setBreakdown] = useState(() => normalizeBreakdown(initialBreakdown));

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

  const cachePrefix = `outlet:${outletType}:${outletId}:`;
  const quickTags = useMemo(
    () => QUICK_TAGS_BY_TYPE[outletType === "restaurant" ? "restaurant" : "grocery"],
    [outletType],
  );

  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInput.trim()), 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setAvgRating(Number(initialAverage || 0));
    setTotalReviews(Number(initialTotal || 0));
    if (initialBreakdown) setBreakdown(normalizeBreakdown(initialBreakdown));
  }, [outletId, outletType]);

  const applyPayloadStats = useCallback(
    (payload) => {
      const nextAvg = payload?.averageRating ?? payload?.avgRating;
      const nextTotal = payload?.totalReviews ?? payload?.total;
      const nextFiltered = payload?.filteredTotal ?? nextTotal;
      if (nextAvg != null) setAvgRating(Number(nextAvg));
      if (nextTotal != null) {
        setTotalReviews(Number(nextTotal));
        onStatsChange?.({
          averageRating: Number(nextAvg ?? avgRating),
          totalReviews: Number(nextTotal),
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
      if (!outletId) return;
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
          applyPayloadStats(cached);
          setLoading(false);
        } else {
          setLoading(true);
        }
      }

      const seq = ++seqRef.current;
      try {
        const res = await fetchDataFromApi(`${reviewApiBase(outletType, outletId)}?${query}`);
        if (seq !== seqRef.current) return;

        const payload = res?.data || res || {};
        const list = Array.isArray(payload.reviews) ? payload.reviews : [];
        const more = Boolean(payload.hasMore);

        setReviews((prev) => (append ? dedupeReviewsById([...prev, ...list]) : dedupeReviewsById(list)));
        hasMoreRef.current = more;
        setHasMore(more);
        setPage(pageNum);
        applyPayloadStats(payload);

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
    [outletId, outletType, sortBy, starFilter, searchQuery, cachePrefix, applyPayloadStats],
  );

  useEffect(() => {
    setPage(1);
    hasMoreRef.current = false;
    loadPage(1, false);
  }, [outletId, outletType, sortBy, starFilter, searchQuery]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMoreRef.current && !loading && !loadingMoreRef.current) {
          loadPage(page + 1, true);
        }
      },
      { rootMargin: "140px", threshold: 0 },
    );
    observer.observe(el);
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
      const res = await postData(reviewApiBase(outletType, outletId), {
        rating: draftRating,
        review: draftText.trim(),
      });
      if (res?.error) throw new Error(res.message || "Failed");
      toast.success("Thank you! Your review is live.");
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
    const next = toggleHelpfulId(id);
    setHelpfulIds(next);
  };

  const activeMood = STAR_MOODS[hoverRating || draftRating] || STAR_MOODS[5];
  const sentiment = getSentimentLabel(avgRating, totalReviews);
  const positivePct = getPositivePercent(breakdown, totalReviews);
  const hasActiveFilters = starFilter > 0 || Boolean(searchQuery) || sortBy !== "NEWEST";

  return (
    <section className="gmr-card" aria-label={`Reviews for ${outletName}`}>
      <div className="gmr-rainbow" />
      <div className="gmr-head">
        <div>
          <h2 className="gmr-title">
            <span>💬</span> Customer Reviews &amp; Ratings
          </h2>
          <p className="gmr-subtitle">Real feedback from shoppers at {outletName}</p>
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

      {/* Review Composer */}
      <form className="gmr-composer" onSubmit={handleSubmit}>
        <div className="gmr-composer-head">
          <p className="gmr-composer-title">
            {outletType === "restaurant" ? "Rate your dining & delivery experience" : "Rate this store"}
          </p>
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
          aria-label="Select rating"
          onMouseLeave={() => setHoverRating(0)}
        >
          {[1, 2, 3, 4, 5].map((s) => {
            const isOn = (hoverRating || draftRating) >= s;
            return (
              <button
                key={s}
                type="button"
                className={`gmr-star-btn${isOn ? " is-on" : ""}`}
                onMouseEnter={() => setHoverRating(s)}
                onClick={() => setDraftRating(s)}
                aria-label={`${s} stars`}
              >
                ★
              </button>
            );
          })}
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
          placeholder={`Share what you loved or what could be better at ${outletName}…`}
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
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

      {/* Search / Sort / Star Filters */}
      <div className="gmr-controls">
        <div className="gmr-controls-row">
          <div className="gmr-search-wrap">
            <span className="gmr-search-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              className="gmr-search-input"
              placeholder="Search reviews by keyword or customer…"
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

      {/* Review List */}
      <div className="gmr-list">
        {loading && reviews.length === 0 ? (
          [0, 1, 2].map((i) => (
            <div className="gmr-skel-card" key={i}>
              <div className="gmr-skel" style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0 }} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="gmr-skel" style={{ width: "38%", height: 14 }} />
                <div className="gmr-skel" style={{ width: "92%", height: 12 }} />
                <div className="gmr-skel" style={{ width: "68%", height: 12 }} />
              </div>
            </div>
          ))
        ) : reviews.length === 0 ? (
          <div className="gmr-empty">
            <div className="gmr-empty-emoji">{starFilter > 0 || searchQuery ? "🔎" : "💬"}</div>
            <strong style={{ color: "#0f172a", fontSize: 14 }}>
              {starFilter > 0 || searchQuery ? "No matching reviews found" : "No reviews yet"}
            </strong>
            <p style={{ margin: "4px 0 0", fontSize: 13 }}>
              {starFilter > 0 || searchQuery
                ? "Try clearing your filters or searching another keyword."
                : `Be the first to share your experience at ${outletName}!`}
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
        <p className="gmr-end-note">You&apos;ve seen all {reviews.length} review{reviews.length === 1 ? "" : "s"}</p>
      )}

      <div ref={sentinelRef} style={{ height: 1 }} aria-hidden="true" />
    </section>
  );
};

export default OutletReviewsSection;
