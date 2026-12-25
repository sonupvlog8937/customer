import { useCallback, useEffect, useRef } from "react";

/**
 * Smooth, jitter-free infinite scroll hook with:
 * - pre-fetching rootMargin ("520px 0px" default)
 * - stable callback ref (avoids observer churn)
 * - cooldown guard against rapid duplicate page triggers
 * - post-load viewport check (handles tall monitors / small batches seamlessly)
 */
export const useInfiniteScroll = ({
  enabled = true,
  hasMore = false,
  loading = false,
  onLoadMore,
  rootMargin = "520px 0px",
  root = null,
  cooldownMs = 180,
}) => {
  const sentinelRef = useRef(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const lastTriggerRef = useRef(0);
  const prevLoadingRef = useRef(loading);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  const tryTrigger = useCallback(() => {
    if (!enabled || !hasMore || loading) return;
    const now = Date.now();
    if (now - lastTriggerRef.current < cooldownMs) return;
    lastTriggerRef.current = now;
    onLoadMoreRef.current?.();
  }, [enabled, hasMore, loading, cooldownMs]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !enabled || !hasMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) tryTrigger();
      },
      { root: root || null, rootMargin, threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled, hasMore, root, rootMargin, tryTrigger]);

  // If a batch finished loading and the sentinel is still inside the prefetch zone, load next smoothly
  useEffect(() => {
    const wasLoading = prevLoadingRef.current;
    prevLoadingRef.current = loading;
    if (!wasLoading || loading || !enabled || !hasMore) return undefined;

    const raf = requestAnimationFrame(() => {
      const el = sentinelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const bottomEdge = root ? root.getBoundingClientRect().bottom : window.innerHeight;
      if (rect.top <= bottomEdge + 480) {
        tryTrigger();
      }
    });

    return () => cancelAnimationFrame(raf);
  }, [loading, enabled, hasMore, root, tryTrigger]);

  return sentinelRef;
};
