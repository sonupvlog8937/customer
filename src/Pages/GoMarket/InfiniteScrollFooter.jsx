import React from "react";

/**
 * Premium infinite scroll footer for Go Market feeds.
 * Always renders the IntersectionObserver sentinel and switches cleanly between:
 * - shimmer skeleton cards + animated progress pill while loadingMore
 * - error retry card on transient failure
 * - sleek progress bar + fallback Load More button while hasMore
 * - crisp end-of-feed banner + optional Back to Top button when complete
 */
export default function InfiniteScrollFooter({
  sentinelRef,
  loadingMore = false,
  hasMore = false,
  loadedCount = 0,
  totalCount = 0,
  itemLabel = "items",
  viewMode = "grid",
  variant = "indigo",
  error = false,
  onRetry,
  onLoadMore,
  onScrollTop,
  skeletonCount = 4,
  smoothCompact = false,
}) {
  const safeTotal = Math.max(Number(totalCount || 0), Number(loadedCount || 0));
  const pct = safeTotal > 0 ? Math.min(100, Math.round((loadedCount / safeTotal) * 100)) : 0;
  const accentCls = variant === "orange" ? " is-orange" : " is-indigo";

  return (
    <div className={`gmi-wrap${accentCls}${smoothCompact ? " is-smooth" : ""}`}>
      {sentinelRef && <div ref={sentinelRef} className="gmi-sentinel" aria-hidden="true" />}

      {loadingMore && (
        <div className="gmi-loading-zone" role="status" aria-live="polite">
          {!smoothCompact && (
            <div className={viewMode === "list" ? "gmi-skel-list" : "gmi-skel-grid"}>
              {Array.from({ length: viewMode === "list" ? 2 : skeletonCount }).map((_, idx) => (
                <div
                  key={idx}
                  className={`gmi-skel-card${viewMode === "list" ? " is-list" : ""}`}
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <div className="gmi-skel-media" />
                  <div className="gmi-skel-body">
                    <div className="gmi-skel-line" style={{ width: "68%" }} />
                    <div className="gmi-skel-line" style={{ width: "44%", height: 10 }} />
                    <div className="gmi-skel-row">
                      <div className="gmi-skel-chip" />
                      <div className="gmi-skel-chip" style={{ width: 58 }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {smoothCompact && safeTotal > 0 && (
            <div className="gmi-progress-track">
              <div className="gmi-progress-fill" style={{ width: `${pct}%` }} />
            </div>
          )}

          <div className="gmi-status-pill">
            <span className="gmi-spinner" aria-hidden="true" />
            <span>
              Loading more {itemLabel}…
              {safeTotal > 0 ? ` · ${loadedCount} of ${safeTotal}` : ""}
            </span>
          </div>
        </div>
      )}

      {error && !loadingMore && (
        <div className="gmi-retry-card" role="alert">
          <span className="gmi-retry-text">
            ⚠️ Couldn&apos;t load more {itemLabel}. Please check your connection.
          </span>
          {onRetry && (
            <button type="button" className="gmi-retry-btn" onClick={onRetry}>
              ↻ Try Again
            </button>
          )}
        </div>
      )}

      {!loadingMore && !error && hasMore && loadedCount > 0 && (
        <div className="gmi-more-card">
          <div className="gmi-progress-meta">
            <span>
              Showing <b>{loadedCount}</b>
              {safeTotal > 0 ? (
                <>
                  {" "}of <b>{safeTotal}</b>
                </>
              ) : null}{" "}
              {itemLabel}
            </span>
            {safeTotal > 0 && <span className="gmi-pct">{pct}%</span>}
          </div>
          {safeTotal > 0 && (
            <div className="gmi-progress-track">
              <div className="gmi-progress-fill" style={{ width: `${pct}%` }} />
            </div>
          )}
          {onLoadMore && (
            <button type="button" className="gmi-load-btn" onClick={onLoadMore}>
              Load More {itemLabel} ↓
            </button>
          )}
        </div>
      )}

      {!loadingMore && !error && !hasMore && loadedCount > 0 && (
        <div className="gmi-end-card">
          <div className="gmi-end-copy">
            <span className="gmi-end-badge">✨ All caught up</span>
            <span className="gmi-end-sub">
              Showing all <b>{loadedCount}</b> {itemLabel}
            </span>
          </div>
          {onScrollTop && (
            <button type="button" className="gmi-top-btn" onClick={onScrollTop}>
              ↑ Back to Top
            </button>
          )}
        </div>
      )}
    </div>
  );
}
