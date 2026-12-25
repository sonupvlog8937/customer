import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { fetchDataFromApi } from "../../utils/api";
import {
  followGoMarketShop,
  followGoMarketRestaurant,
  unfollowGoMarketShop,
  unfollowGoMarketRestaurant,
  savePreferredMarket,
} from "../../store/goMarketSlice";
import toast from "react-hot-toast";
import { Breadcrumb, STYLES, img, useDebouncedValue } from "./shared";
import { useInfiniteScroll } from "./hooks/useInfiniteScroll";
import InfiniteScrollFooter from "./InfiniteScrollFooter";
import { getGoMarketReviewsVersion, getOutletCombinedStatsOverride } from "./reviewHelpers";
import { getOutletBaseMinutes, getOutletDistanceEta } from "../../utils/geoCoords";
import "./outlet-enhanced.css";

const GM_LOC_KEY = "gm_user_location";
const RECENT_SEARCH_KEY = "zd_gmm_recent_searches";
const CACHE_TTL_MS = 45 * 1000;

// In-memory SWR cache so tab switching is instant (0ms) with silent refresh
const marketCacheMap = new Map();

const clearMarketCache = (marketId) => {
  for (const key of marketCacheMap.keys()) {
    if (!marketId || key.startsWith(`${marketId}|`)) {
      marketCacheMap.delete(key);
    }
  }
};

const readSavedLocation = () => {
  try {
    const raw = sessionStorage.getItem(GM_LOC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Number.isFinite(parsed?.lat) && Number.isFinite(parsed?.lng)) {
      return { lat: parsed.lat, lng: parsed.lng };
    }
  } catch { /* ignore */ }
  return null;
};

const readRecentSearches = () => {
  try {
    const arr = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || "[]");
    return Array.isArray(arr) ? arr.filter((s) => typeof s === "string" && s.trim()).slice(0, 5) : [];
  } catch {
    return [];
  }
};

const pushRecentSearch = (q) => {
  const clean = String(q || "").trim();
  if (clean.length < 2) return readRecentSearches();
  try {
    const next = [
      clean,
      ...readRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 5);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    return next;
  } catch {
    return readRecentSearches();
  }
};

const clearRecentSearchesStorage = () => {
  try { localStorage.removeItem(RECENT_SEARCH_KEY); } catch { /* ignore */ }
};

const SHOP_TYPE_META = [
  { k: "all",              label: "All Shops",       icon: "🏪", color: "#6366f1" },
  { k: "restaurant",       label: "Restaurants",     icon: "🍽️", color: "#f97316" },
  { k: "grocery",          label: "Grocery",         icon: "🛒", color: "#10b981" },
  { k: "fashion",          label: "Fashion",         icon: "👕", color: "#ec4899" },
  { k: "electronics",      label: "Electronics",     icon: "📱", color: "#0ea5e9" },
  { k: "medical",          label: "Medical",         icon: "💊", color: "#ef4444" },
  { k: "beauty",           label: "Beauty",          icon: "💄", color: "#d946ef" },
  { k: "home_kitchen",     label: "Home & Kitchen",  icon: "🏠", color: "#14b8a6" },
  { k: "gifts_toys",       label: "Gifts & Toys",    icon: "🎁", color: "#f59e0b" },
  { k: "books_stationery", label: "Books",           icon: "📚", color: "#8b5cf6" },
  { k: "jewellery",        label: "Jewellery",       icon: "💎", color: "#eab308" },
  { k: "hardware",         label: "Hardware",        icon: "🔧", color: "#64748b" },
  { k: "automobile",       label: "Automobile",      icon: "🚗", color: "#3b82f6" },
];

const SHOP_TYPE_LABEL_MAP = Object.fromEntries(
  SHOP_TYPE_META.map((t) => [t.k, `${t.icon} ${t.label}`])
);

const GoMarketMarket = () => {
  const { marketId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const isLogin = useSelector((s) => s.app.isLogin);
  const authChecking = useSelector((s) => s.app.authChecking);
  const userData = useSelector((s) => s.app.userData);

  const initialParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      type: params.get("type") || "all",
      sort: params.get("sort") || "rating",
      openOnly: params.get("openOnly") === "true",
      followingOnly: params.get("followingOnly") === "true",
      minRating: Number(params.get("minRating") || 0),
      maxDistance: Number(params.get("maxDistance") || 0),
      search: params.get("search") || "",
      view: params.get("view") === "list" ? "list" : "grid",
    };
  }, []);

  const [market, setMarket] = useState(null);
  const [outlets, setOutlets] = useState([]);
  const [counts, setCounts] = useState({ grocery: 0, restaurant: 0, open: 0, openTotal: 0, total: 0 });
  const [typeCounts, setTypeCounts] = useState({});
  const [clientTotalAll, setClientTotalAll] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState(initialParams.search);
  const debouncedSearch = useDebouncedValue(search, 300);
  const [appliedSearch, setAppliedSearch] = useState(initialParams.search);
  const [sort, setSort] = useState(initialParams.sort);
  const [type, setType] = useState(initialParams.type);
  const [openOnly, setOpenOnly] = useState(initialParams.openOnly);
  const [followingOnly, setFollowingOnly] = useState(initialParams.followingOnly);
  const [minRating, setMinRating] = useState(initialParams.minRating);
  const [maxDistance, setMaxDistance] = useState(initialParams.maxDistance);
  const [viewMode, setViewMode] = useState(initialParams.view);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [followingMap, setFollowingMap] = useState({});

  // Invalidate cached market cards whenever a shop/product review is posted anywhere
  useEffect(() => {
    const onReviewUpdated = () => clearMarketCache(marketId);
    window.addEventListener("zd:gomarket-review-updated", onReviewUpdated);
    return () => window.removeEventListener("zd:gomarket-review-updated", onReviewUpdated);
  }, [marketId]);

  // Search suggestions + recent searches + keyboard nav
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const [recentSearches, setRecentSearches] = useState(() => readRecentSearches());

  // Category tabs scroll arrow state
  const tabsRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const searchWrapRef = useRef(null);
  const reqSeqRef = useRef(0);
  const lastFetchedAtRef = useRef(0);
  const hydratedCountsRef = useRef(false);
  const limit = 12;

  // User geolocation — cache/profile/address
  const [userLocation, setUserLocationState] = useState(readSavedLocation);
  const locationSourceRef = useRef(readSavedLocation() ? "cache" : null);

  const applyAddressFallback = useCallback(() => {
    if (locationSourceRef.current === "gps") return;
    const addresses = userData?.address_details || [];
    const selected = addresses.find((a) => a.selected) || addresses[0];
    if (selected?.latitude && selected?.longitude) {
      locationSourceRef.current = "address";
      const loc = { lat: Number(selected.latitude), lng: Number(selected.longitude) };
      setUserLocationState(loc);
      try {
        sessionStorage.setItem(GM_LOC_KEY, JSON.stringify(loc));
      } catch { /* ignore */ }
    }
  }, [userData]);

  const setUserLocation = useCallback((loc, source = "cache") => {
    if (!loc || !Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return;
    if (locationSourceRef.current === "gps" && source !== "gps") return;
    locationSourceRef.current = source;
    setUserLocationState(loc);
    try {
      sessionStorage.setItem(GM_LOC_KEY, JSON.stringify(loc));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!userData?.goMarketLocation?.coordinates?.length) return;
    const [lng, lat] = userData.goMarketLocation.coordinates;
    if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
      setUserLocation({ lat, lng }, "profile");
    }
  }, [userData?.goMarketLocation, setUserLocation]);

  useEffect(() => {
    if (locationSourceRef.current) return;
    applyAddressFallback();
  }, [userData, applyAddressFallback]);

  useEffect(() => {
    if (locationSourceRef.current !== "gps" || !userLocation || !isLogin || !marketId) return;
    dispatch(savePreferredMarket({
      marketId,
      location: userLocation,
      address: `${userLocation.lat.toFixed(6)}, ${userLocation.lng.toFixed(6)}`,
    })).catch(() => {});
  }, [userLocation, isLogin, marketId, dispatch]);

  // Auto-apply live debounced search
  useEffect(() => {
    setAppliedSearch(debouncedSearch.trim());
  }, [debouncedSearch]);

  // Scroll-to-top visibility
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Category tab bar scroll chevrons
  const updateTabScrollState = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateTabScrollState();
    window.addEventListener("resize", updateTabScrollState);
    return () => window.removeEventListener("resize", updateTabScrollState);
  }, [updateTabScrollState, typeCounts, clientTotalAll]);

  const scrollTabs = (dir) => {
    tabsRef.current?.scrollBy({ left: dir * 240, behavior: "smooth" });
  };

  // Sync URL query params cleanly
  useEffect(() => {
    const params = new URLSearchParams();
    if (type !== "all") params.set("type", type);
    if (sort !== "rating") params.set("sort", sort);
    if (openOnly) params.set("openOnly", "true");
    if (followingOnly) params.set("followingOnly", "true");
    if (minRating > 0) params.set("minRating", String(minRating));
    if (maxDistance > 0) params.set("maxDistance", String(maxDistance));
    if (appliedSearch) params.set("search", appliedSearch);
    if (viewMode === "list") params.set("view", "list");

    const newSearch = params.toString();
    const currentSearch = window.location.search.slice(1);
    if (newSearch !== currentSearch) {
      navigate(`/go-market/market/${marketId}${newSearch ? `?${newSearch}` : ""}`, { replace: true });
    }
  }, [type, sort, openOnly, followingOnly, minRating, maxDistance, appliedSearch, viewMode, marketId, navigate]);

  const activeFiltersCount = useMemo(() => {
    let c = 0;
    if (type !== "all") c++;
    if (openOnly) c++;
    if (followingOnly) c++;
    if (minRating > 0) c++;
    if (maxDistance > 0) c++;
    if (appliedSearch) c++;
    return c;
  }, [type, openOnly, followingOnly, minRating, maxDistance, appliedSearch]);

  const clearFilters = () => {
    setType("all");
    setOpenOnly(false);
    setFollowingOnly(false);
    setMinRating(0);
    setMaxDistance(0);
    setSearch("");
    setAppliedSearch("");
    setSort("rating");
  };

  // Reset only when switching to a different market
  useEffect(() => {
    setMarket(null);
    setOutlets([]);
    setCounts({ grocery: 0, restaurant: 0, open: 0, openTotal: 0, total: 0 });
    setTypeCounts({});
    setClientTotalAll(0);
    hydratedCountsRef.current = false;
    setPage(1);
    setPagination({ totalPages: 1, total: 0 });
    setSuggestions([]);
    setShowDropdown(false);
    setLoading(true);
  }, [marketId]);

  useEffect(() => {
    if (!authChecking && !isLogin) {
      navigate("/login", {
        replace: true,
        state: { from: `${location.pathname}${location.search}` },
      });
    }
  }, [authChecking, isLogin, navigate, location.pathname, location.search]);

  const sortOptions = useMemo(() => ([
    { value: "rating", label: "Following + Top Rated" },
    ...(userLocation ? [{ value: "distance", label: "Nearest First 📍" }] : []),
    { value: "followers", label: "Most Popular ❤️" },
    { value: "products", label: "Most Items 📦" },
    { value: "name", label: "Name A–Z" },
    { value: "newest", label: "Newest" },
  ]), [userLocation]);

  const userLocKey = userLocation
    ? `${userLocation.lat.toFixed(3)},${userLocation.lng.toFixed(3)}`
    : "none";

  const cacheKey = `${marketId}|${type}|${sort}|${appliedSearch}|${openOnly}|${followingOnly}|${minRating}|${maxDistance}|${userLocKey}`;

  // Background helper to hydrate exact tab counts when deep-linking to a filtered tab on older backends
  const hydrateAllCounts = useCallback(async () => {
    if (hydratedCountsRef.current || !marketId) return;
    hydratedCountsRef.current = true;
    try {
      const res = await fetchDataFromApi(`/api/go-market/markets/${marketId}/outlets?type=all&page=1&limit=48`);
      if (res?.success || res?.error === false) {
        if (res.typeCounts) {
          setTypeCounts(res.typeCounts);
          setClientTotalAll(Number(res.counts?.total || 0));
          setCounts((prev) => ({ ...prev, ...res.counts }));
        } else {
          const rows = res.data || [];
          const totalAll = Number(res.pagination?.total ?? rows.length ?? 0);
          setClientTotalAll(totalAll);
          const derived = {};
          for (const o of rows) {
            const k = o.outletType === "restaurant" ? "restaurant" : (o.shopType || o.outletType || "grocery");
            derived[k] = (derived[k] || 0) + 1;
          }
          setTypeCounts((prev) => ({ ...prev, ...derived }));
          setCounts((prev) => ({
            ...prev,
            openTotal: prev.openTotal || rows.filter((o) => o.isOpen).length,
          }));
        }
      }
    } catch { /* ignore */ }
  }, [marketId]);

  const load = useCallback(
    async (pageNum, append, { bypassCache = false, silent = false } = {}) => {
      const seq = ++reqSeqRef.current;

      // Instant SWR cache hit for page 1 (only if review version matches)
      const currentReviewsVersion = getGoMarketReviewsVersion();
      if (!append && pageNum === 1 && !bypassCache) {
        const hit = marketCacheMap.get(cacheKey);
        if (hit && hit.reviewsVersion === currentReviewsVersion && Date.now() - hit.at < CACHE_TTL_MS) {
          setMarket(hit.market);
          setOutlets(hit.outlets);
          setCounts(hit.counts);
          if (hit.typeCounts) setTypeCounts(hit.typeCounts);
          if (hit.clientTotalAll) setClientTotalAll(hit.clientTotalAll);
          setPagination(hit.pagination);
          setPage(1);
          setLoading(false);
          // Background silent refresh only if older than 12s
          if (Date.now() - hit.at < 12000) return;
          silent = true;
        }
      }

      setLoadMoreError(false);
      if (append) setLoadingMore(true);
      else if (silent) setRefreshing(true);
      else setLoading(true);

      const params = new URLSearchParams({
        type,
        sort,
        page: String(pageNum),
        limit: String(limit),
        search: appliedSearch,
        ...(openOnly ? { openOnly: "true" } : {}),
        ...(followingOnly ? { followingOnly: "true" } : {}),
        ...(minRating > 0 ? { minRating: String(minRating) } : {}),
        ...(maxDistance > 0 ? { maxDistance: String(maxDistance) } : {}),
        ...(userLocation ? { userLat: String(userLocation.lat), userLng: String(userLocation.lng) } : {}),
      });

      try {
        const res = await fetchDataFromApi(`/api/go-market/markets/${marketId}/outlets?${params}`);
        if (seq !== reqSeqRef.current) return; // Ignore stale out-of-order response

        if (res?.success || res?.error === false) {
          lastFetchedAtRef.current = Date.now();
          const rows = res.data || [];
          const nextCounts = res.counts || {};
          const nextPagination = res.pagination || { totalPages: 1, total: 0 };

          setMarket(res.market);
          setOutlets((prev) => {
            if (!append) return rows;
            const seen = new Set(prev.map((x) => `${x.outletType}:${x._id}`));
            const fresh = rows.filter((x) => !seen.has(`${x.outletType}:${x._id}`));
            return [...prev, ...fresh];
          });
          setCounts((prev) => ({
            ...nextCounts,
            openTotal: nextCounts.openTotal ?? prev.openTotal ?? nextCounts.open ?? 0,
          }));
          setPagination(nextPagination);
          setPage(pageNum);

          let nextTotalAll = clientTotalAll;
          let nextTypeCounts = typeCounts;

          if (res.typeCounts) {
            // Never allow "all" key inside typeCounts
            const cleaned = { ...res.typeCounts };
            delete cleaned.all;
            nextTypeCounts = cleaned;
            nextTotalAll = Number(res.counts?.total || 0);
            setTypeCounts(nextTypeCounts);
            setClientTotalAll(nextTotalAll);
            hydratedCountsRef.current = true;
          } else {
            const activeTotal = Number(nextPagination.total ?? rows.length ?? 0);
            if (type === "all" && !appliedSearch && !openOnly && !followingOnly && !minRating && !maxDistance) {
              nextTotalAll = activeTotal;
              setClientTotalAll(activeTotal);
              const derived = {};
              for (const o of rows) {
                const k = o.outletType === "restaurant" ? "restaurant" : (o.shopType || o.outletType || "grocery");
                derived[k] = (derived[k] || 0) + 1;
              }
              nextTypeCounts = derived;
              setTypeCounts(nextTypeCounts);
              hydratedCountsRef.current = true;
            } else {
              // Never store "all" inside typeCounts (prevents double counting!)
              if (type !== "all") {
                nextTypeCounts = { ...typeCounts, [type]: activeTotal };
                setTypeCounts(nextTypeCounts);
              }
              if (!hydratedCountsRef.current) {
                void hydrateAllCounts();
              }
            }
          }

          if (!append && pageNum === 1) {
            marketCacheMap.set(cacheKey, {
              at: Date.now(),
              reviewsVersion: currentReviewsVersion,
              market: res.market,
              outlets: rows,
              counts: nextCounts,
              typeCounts: res.typeCounts || nextTypeCounts,
              clientTotalAll: nextTotalAll,
              pagination: nextPagination,
            });
          }
        }
      } catch {
        if (append && seq === reqSeqRef.current) setLoadMoreError(true);
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [marketId, type, sort, appliedSearch, openOnly, followingOnly, minRating, maxDistance, userLocation, cacheKey, hydrateAllCounts],
  );

  useEffect(() => {
    load(1, false);
  }, [load]);

  const handleManualRefresh = () => {
    clearMarketCache(marketId);
    hydratedCountsRef.current = false;
    load(1, false, { bypassCache: true, silent: true });
    toast.success("Market refreshed", { id: "gmm-refresh", duration: 1500 });
  };

  // Debounced shop suggestions
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setFocusedIdx(-1);
      return;
    }

    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      try {
        const res = await fetchDataFromApi(
          `/api/go-market/markets/${marketId}/shop-suggestions?q=${encodeURIComponent(q)}`
        );
        if (res?.success) {
          setSuggestions(res.suggestions || []);
          setFocusedIdx(-1);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setSuggestionsLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [search, marketId]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasMore = page < (pagination.totalPages || 1);
  const marketSentinel = useInfiniteScroll({
    enabled: true,
    hasMore: hasMore && !loadMoreError,
    loading: loading || loadingMore,
    onLoadMore: () => load(page + 1, true),
    rootMargin: "540px 0px",
  });

  const onSearchSubmit = (e) => {
    e.preventDefault();
    const clean = search.trim();
    if (clean) setRecentSearches(pushRecentSearch(clean));
    setAppliedSearch(clean);
    setShowDropdown(false);
  };

  const handleSuggestionClick = (suggestion) => {
    setRecentSearches(pushRecentSearch(suggestion.label));
    setSearch(suggestion.label);
    setAppliedSearch(suggestion.label);
    setShowDropdown(false);
    const path = suggestion.type === "restaurant"
      ? `/go-market/restaurant/${suggestion._id}`
      : `/go-market/shop/${suggestion._id}`;
    navigate(path);
  };

  const handleSearchKeyDown = (e) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIdx((p) => (p < suggestions.length - 1 ? p + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIdx((p) => (p > 0 ? p - 1 : suggestions.length - 1));
    } else if (e.key === "Enter" && focusedIdx >= 0) {
      e.preventDefault();
      handleSuggestionClick(suggestions[focusedIdx]);
    } else if (e.key === "Escape") {
      setShowDropdown(false);
      setFocusedIdx(-1);
    }
  };

  const handleFollow = async (e, outlet) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isLogin) {
      toast.error("Please login to follow");
      navigate("/login");
      return;
    }

    const oid = String(outlet._id);
    if (followingMap[oid]) return;

    const isRestaurant = outlet.outletType === "restaurant";
    const wasFollowing = outlet.isFollowing;
    const action = wasFollowing
      ? (isRestaurant ? unfollowGoMarketRestaurant : unfollowGoMarketShop)
      : (isRestaurant ? followGoMarketRestaurant : followGoMarketShop);

    setFollowingMap((prev) => ({ ...prev, [oid]: true }));
    try {
      const res = await dispatch(action(outlet._id)).unwrap();
      const data = res?.data || res;
      setOutlets((prev) =>
        prev.map((o) =>
          o._id === outlet._id
            ? {
                ...o,
                isFollowing: data?.isFollowing ?? !wasFollowing,
                followerCount:
                  data?.followerCount ??
                  Math.max(0, (o.followerCount || 0) + (wasFollowing ? -1 : 1)),
              }
            : o
        )
      );
      clearMarketCache(marketId);
      toast.success(wasFollowing ? "Unfollowed" : `Following ${outlet.displayName}`);
    } catch {
      toast.error("Failed to update follow");
    } finally {
      setFollowingMap((prev) => {
        const next = { ...prev };
        delete next[oid];
        return next;
      });
    }
  };

  const handleShareOutlet = async (e, outlet, href) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}${href}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: outlet.displayName, text: `Check out ${outlet.displayName} on ZeeDaddy Go Market!`, url });
        return;
      }
    } catch { /* fallback to clipboard */ }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Shop link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  // Enrich & client-filter distance cleanly so it works even before backend restarts
  const enrichedOutlets = useMemo(() => {
    return outlets
      .map((o) => {
        const override = getOutletCombinedStatsOverride(o._id);
        const backendHasCombined = o.outletReviewCount !== undefined && o.productReviewCount !== undefined;
        const shouldUseOverride =
          override && (!backendHasCombined || override.updatedAt > lastFetchedAtRef.current);
        const mergedStats = shouldUseOverride
          ? {
              rating: override.rating,
              reviewCount: override.reviewCount,
              totalReviews: override.reviewCount,
              outletAverageRating: override.outletAverageRating,
              outletReviewCount: override.outletReviewCount,
              productAverageRating: override.productAverageRating,
              productReviewCount: override.productReviewCount,
            }
          : {};
        const geo = getOutletDistanceEta({
          userLat: userLocation?.lat,
          userLng: userLocation?.lng,
          shopLat: o.latitude,
          shopLng: o.longitude,
          marketLat: market?.latitude,
          marketLng: market?.longitude,
          baseMinutes: getOutletBaseMinutes(o.outletType),
        });
        const distNum =
          o.distance != null
            ? Number(o.distance)
            : geo.distanceKm != null
              ? Number(geo.distanceKm)
              : null;
        return { ...o, ...mergedStats, _distLabel: geo.distanceDisplay, _eta: geo.estimatedTime, _distNum: distNum };
      })
      .filter((o) => {
        if (maxDistance > 0 && o._distNum != null) {
          return o._distNum <= maxDistance;
        }
        return true;
      });
  }, [outlets, userLocation, market?.latitude, market?.longitude, maxDistance]);

  const followedVisibleCount = useMemo(
    () => outlets.filter((o) => o.isFollowing).length,
    [outlets]
  );

  // Horizontal category tabs below search dock — hide empty 0-count tabs dynamically
  const categoryTabs = useMemo(() => {
    const hasFilter = Boolean(appliedSearch || openOnly || followingOnly || minRating > 0 || maxDistance > 0);
    const canDeriveFromFiltered =
      hasFilter && type === "all" && page === 1 && (pagination?.totalPages || 1) <= 1;

    let displayCounts = {};
    let totalAll = 0;

    if (canDeriveFromFiltered) {
      for (const o of enrichedOutlets) {
        const k = o.outletType === "restaurant" ? "restaurant" : (o.shopType || o.outletType || "grocery");
        displayCounts[k] = (displayCounts[k] || 0) + 1;
      }
      totalAll = enrichedOutlets.length;
    } else {
      for (const [k, v] of Object.entries(typeCounts)) {
        if (k === "all") continue;
        const num = Number(v || 0);
        if (num > 0) displayCounts[k] = num;
      }
      const sumCounts = Object.values(displayCounts).reduce((s, n) => s + n, 0);
      totalAll = Number(clientTotalAll || 0) || sumCounts || Number(counts?.total || 0);
      if (type !== "all" && !hasFilter && pagination?.total > 0 && !displayCounts[type]) {
        displayCounts[type] = Number(pagination.total);
      }
    }

    return SHOP_TYPE_META.filter((t) => {
      if (t.k === "all") return true;
      return Number(displayCounts[t.k] || 0) > 0 || t.k === type;
    }).map((t) => ({
      ...t,
      count: t.k === "all" ? totalAll : Number(displayCounts[t.k] || 0),
    }));
  }, [typeCounts, clientTotalAll, counts?.total, pagination?.total, pagination?.totalPages, page, type, appliedSearch, openOnly, followingOnly, minRating, maxDistance, enrichedOutlets]);

  const savedAddressLabel = userData?.goMarketLocation?.address
    ? String(userData.goMarketLocation.address).split(",").slice(0, 2).join(",")
    : "";

  const openTotalBadge = Number(counts?.openTotal || counts?.open || 0);
  const totalShopsBadge = clientTotalAll || counts?.total || pagination.total || 0;

  return (
    <div className="gmp-root gmm-page">
      <style>{STYLES}</style>
      <style>{GMM_STYLES}</style>

      <div className="gmp-container">
        <Breadcrumb
          items={[
            { to: "/go-market", label: "Go Market" },
            { label: market?.name || "Market" },
          ]}
        />

        {/* ── Hero Market Banner ── */}
        {market && (
          <div
            className="gmp-market-banner gmm-banner"
            style={{ backgroundImage: `url(${img(market.banner)})` }}
          >
            <div className="gmm-banner-rainbow" />
            <div className="gmp-market-banner-overlay gmm-banner-overlay">
              <div className="gmm-banner-info">
                <div className="gmm-banner-pills">
                  <span className="gmm-pill gmm-pill--live">
                    <span className="gmm-dot" /> Quick Delivery
                  </span>
                  <span className="gmm-pill gmm-pill--indigo">🏪 {totalShopsBadge} Shops</span>
                  {openTotalBadge > 0 && (
                    <span className="gmm-pill gmm-pill--open">🟢 {openTotalBadge} Open Now</span>
                  )}
                  {followedVisibleCount > 0 && (
                    <span className="gmm-pill gmm-pill--pink">❤️ {followedVisibleCount} Following</span>
                  )}
                </div>
                <h2>{market.name}</h2>
                <p>
                  {market.city}, {market.state} · {market.pincode}
                  {savedAddressLabel ? ` · Delivering near ${savedAddressLabel}` : ""}
                </p>
              </div>

              <div className="gmm-banner-actions">
                <button
                  type="button"
                  className="gmm-refresh-btn"
                  onClick={handleManualRefresh}
                  disabled={refreshing || loading}
                  title="Refresh live shops"
                >
                  <span className={refreshing ? "gmm-spin-icon" : ""}>🔄</span>
                </button>
                <button
                  type="button"
                  className="gmm-loc-btn"
                  onClick={() => navigate("/go-market?edit=true&updateLocation=true")}
                >
                  <span>📍</span> Update Location
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Premium Command Search & Controls Dock ── */}
        <div className="gmm-dock">
          <form onSubmit={onSearchSubmit} className="gmm-search-form" ref={searchWrapRef}>
            <div className="gmm-search-box">
              <span className="gmm-search-icon">🔍</span>
              <input
                className="gmm-search-input"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search shops, restaurants, areas…"
                autoComplete="off"
              />
              {search && (
                <button
                  type="button"
                  className="gmm-search-clear"
                  onClick={() => {
                    setSearch("");
                    setAppliedSearch("");
                    setSuggestions([]);
                  }}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}

              {/* Dropdown: Suggestions OR Recent Searches */}
              {showDropdown && (
                (search.trim().length >= 2 && (suggestionsLoading || suggestions.length > 0)) ||
                (search.trim().length < 2 && recentSearches.length > 0)
              ) && (
                <div className="gmm-dropdown">
                  {search.trim().length < 2 ? (
                    <>
                      <div className="gmm-dropdown__head">
                        <span>Recent Searches</span>
                        <button
                          type="button"
                          onClick={() => {
                            clearRecentSearchesStorage();
                            setRecentSearches([]);
                          }}
                        >
                          Clear
                        </button>
                      </div>
                      {recentSearches.map((r) => (
                        <button
                          key={r}
                          type="button"
                          className="gmm-dropdown__item"
                          onClick={() => {
                            setSearch(r);
                            setAppliedSearch(r);
                            setShowDropdown(false);
                          }}
                        >
                          <span className="gmm-dropdown__ico">🕘</span>
                          <span className="gmm-dropdown__txt">
                            <b>{r}</b>
                          </span>
                        </button>
                      ))}
                    </>
                  ) : suggestionsLoading ? (
                    <div className="gmm-dropdown__empty">Searching shops…</div>
                  ) : (
                    suggestions.map((s, idx) => (
                      <button
                        key={s._id}
                        type="button"
                        className={`gmm-dropdown__item${focusedIdx === idx ? " is-focus" : ""}`}
                        onMouseEnter={() => setFocusedIdx(idx)}
                        onClick={() => handleSuggestionClick(s)}
                      >
                        <span className="gmm-dropdown__ico">{s.type === "restaurant" ? "🍽️" : "🛒"}</span>
                        <span className="gmm-dropdown__txt">
                          <b>{s.label}</b>
                          {s.address && <small>{s.address}</small>}
                        </span>
                        <span className="gmm-dropdown__go">→</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <button type="submit" className="gmm-search-btn">Search</button>
          </form>

          <div className="gmm-dock-controls">
            <select
              className="gmm-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort shops"
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            <select
              className="gmm-select"
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              aria-label="Filter by rating"
            >
              <option value={0}>Any rating</option>
              <option value={3}>3★ &amp; up</option>
              <option value={4}>4★ &amp; up</option>
              <option value={4.5}>4.5★ &amp; up</option>
            </select>

            {userLocation && (
              <select
                className="gmm-select"
                value={maxDistance}
                onChange={(e) => setMaxDistance(Number(e.target.value))}
                aria-label="Filter by distance"
              >
                <option value={0}>Any distance</option>
                <option value={2}>Within 2 km</option>
                <option value={5}>Within 5 km</option>
                <option value={10}>Within 10 km</option>
              </select>
            )}

            <div className="gmm-view-toggle" role="group" aria-label="Layout view">
              <button
                type="button"
                className={viewMode === "grid" ? "active" : ""}
                onClick={() => setViewMode("grid")}
                title="Grid view"
              >
                ▦
              </button>
              <button
                type="button"
                className={viewMode === "list" ? "active" : ""}
                onClick={() => setViewMode("list")}
                title="List view"
              >
                ☰
              </button>
            </div>
          </div>
        </div>

        {/* ── Sleek Horizontal Category Tabs (Below Search Dock, Hidden Scrollbar + Arrows) ── */}
        <div className="gmm-tabs-shell">
          {canScrollLeft && (
            <button
              type="button"
              className="gmm-tab-arrow left"
              onClick={() => scrollTabs(-1)}
              aria-label="Scroll categories left"
            >
              ‹
            </button>
          )}
          <div
            className="gmm-tabs-bar"
            ref={tabsRef}
            onScroll={updateTabScrollState}
            role="tablist"
            aria-label="Filter shops by category"
          >
            {categoryTabs.map((t) => {
              const active = type === t.k;
              return (
                <button
                  key={t.k}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`gmm-tab${active ? " active" : ""}`}
                  style={{ "--cc": t.color }}
                  onClick={() => setType(t.k)}
                >
                  <span className="gmm-tab__icon">{t.icon}</span>
                  <span>{t.label}</span>
                  {t.count !== null && t.count !== undefined && (
                    <span className="gmm-tab__count">{t.count}</span>
                  )}
                </button>
              );
            })}
          </div>
          {canScrollRight && (
            <button
              type="button"
              className="gmm-tab-arrow right"
              onClick={() => scrollTabs(1)}
              aria-label="Scroll categories right"
            >
              ›
            </button>
          )}
        </div>

        {/* ── Quick Filter Pills ── */}
        <div className="gmm-quick-filters">
          <button
            type="button"
            className={`gmm-qpill${openOnly ? " active green" : ""}`}
            onClick={() => setOpenOnly((p) => !p)}
          >
            🟢 Open Now
          </button>
          <button
            type="button"
            className={`gmm-qpill${followingOnly ? " active pink" : ""}`}
            onClick={() => setFollowingOnly((p) => !p)}
          >
            ❤️ Following
          </button>
          <button
            type="button"
            className={`gmm-qpill${minRating >= 4 ? " active amber" : ""}`}
            onClick={() => setMinRating((r) => (r >= 4 ? 0 : 4))}
          >
            ⭐ Top Rated (4★+)
          </button>
          {userLocation && (
            <button
              type="button"
              className={`gmm-qpill${maxDistance > 0 && maxDistance <= 3 ? " active indigo" : ""}`}
              onClick={() => setMaxDistance((d) => (d > 0 && d <= 3 ? 0 : 3))}
            >
              ⚡ Under 3 km
            </button>
          )}
          {activeFiltersCount > 0 && (
            <button type="button" className="gmm-qpill clear" onClick={clearFilters}>
              ✕ Clear {activeFiltersCount} filter{activeFiltersCount > 1 ? "s" : ""}
            </button>
          )}
        </div>

        {/* ── Result Count Bar ── */}
        <div className="gmm-result-bar">
          <span>
            {loading ? "Loading shops…" : (
              <>
                <b>{maxDistance > 0 ? enrichedOutlets.length : pagination.total}</b> shops &amp; restaurants
                {refreshing && <span className="gmm-sync-tag"> · Updating…</span>}
              </>
            )}
          </span>
          <span className="gmm-result-tag">⚡ 10–30 min delivery</span>
        </div>

        {/* ── Shops Grid / List ── */}
        {loading ? (
          <div className={viewMode === "list" ? "gmm-list" : "gmp-grid"}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={`gmm-skel-card${viewMode === "list" ? " is-list" : ""}`}
              />
            ))}
          </div>
        ) : enrichedOutlets.length === 0 ? (
          <div className="gmp-empty gmm-empty-box">
            <span className="gmp-empty-icon">🏪</span>
            <p className="gmm-empty-title">No shops match your current filters</p>
            <p className="gmm-empty-sub">
              {appliedSearch
                ? `No results found for "${appliedSearch}".`
                : "Try clearing a filter or switching category tabs."}
            </p>
            {activeFiltersCount > 0 && (
              <button type="button" className="gmm-reset-btn" onClick={clearFilters}>
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className={viewMode === "list" ? "gmm-list" : "gmp-grid"}>
            {enrichedOutlets.map((o, idx) => {
              const href =
                o.outletType === "restaurant"
                  ? `/go-market/restaurant/${o._id}`
                  : `/go-market/shop/${o._id}`;

              const typeText =
                SHOP_TYPE_LABEL_MAP[o.outletType] ||
                SHOP_TYPE_LABEL_MAP[o.shopType] ||
                "🛒 Grocery";

              const isPopular = Number(o.followerCount || 0) >= 15 || Number(o.rating || 0) >= 4.8;
              const isFast = o._eta != null && Number(o._eta) <= 20;

              return (
                <div
                  key={`${o.outletType}-${o._id}`}
                  className="gmp-card-wrapper gmm-card-anim"
                  style={{ "--i": idx }}
                >
                  <Link
                    to={href}
                    className={`gmp-card gmp-card-enhanced gmm-card${viewMode === "list" ? " is-list" : ""}${!o.isOpen ? " is-closed" : ""}`}
                  >
                    {/* Banner — STRICTLY NO top-left Restaurant/type badge! Sponsored strictly top-left! */}
                    <div className="gmp-card-banner-container gmm-card-media">
                      <img
                        className="gmp-card-banner gmm-card-img"
                        src={img(o.banner)}
                        alt={o.displayName}
                        loading="lazy"
                      />
                      {o.isSponsored && (
                        <div className="gmm-sponsored-badge">⭐ Sponsored</div>
                      )}
                      {o.isOpen ? (
                        <div className="gmm-open-badge">● Open Now</div>
                      ) : (
                        <div className="gmm-closed-badge">Closed</div>
                      )}
                    </div>

                    {/* Floating Logo */}
                    <div className="gmm-logo-wrap">
                      <img
                        src={img(o.logo)}
                        alt={o.displayName}
                        className="gmm-card-logo"
                        loading="lazy"
                      />
                    </div>

                    {/* Card Content */}
                    <div className="gmm-card-body">
                      <div className="gmm-card-head">
                        <div className="gmp-card-title gmm-card-title">{o.displayName}</div>
                        <div className="gmp-card-addr gmm-card-addr">{o.address}</div>
                        <div className="gmm-card-submeta">
                          <span>{typeText} · {o.meta}</span>
                          {isPopular && <span className="gmm-mini-tag hot">🔥 Popular</span>}
                          {isFast && <span className="gmm-mini-tag fast">⚡ Fast</span>}
                        </div>
                      </div>

                      {/* Colorful 4-Stat Pills */}
                      {(() => {
                        const outletCnt = Number(o.outletReviewCount || 0);
                        const prodCnt = Number(o.productReviewCount || 0);
                        const outletAvg = Number(o.outletAverageRating || 0).toFixed(1);
                        const prodAvg = Number(o.productAverageRating || 0).toFixed(1);
                        const combinedAvg = Number(o.rating || 0).toFixed(1);
                        const combinedCnt = Number(o.reviewCount || 0);
                        const combinedTip =
                          outletCnt > 0 || prodCnt > 0
                            ? `Combined ${combinedAvg}★ (${combinedCnt}) · Shop: ${outletAvg}★ (${outletCnt}) + Items: ${prodAvg}★ (${prodCnt})`
                            : "No reviews yet";
                        return (
                          <div className="gmm-stat-pills">
                            <span className="gmm-stat-pill gmm-stat-pill--star" title={combinedTip}>
                              ⭐ {combinedAvg}
                            </span>
                            <span className="gmm-stat-pill gmm-stat-pill--heart">
                              ❤️ {o.followerCount || 0}
                            </span>
                            <span className="gmm-stat-pill gmm-stat-pill--msg" title={combinedTip}>
                              💬 {combinedCnt}
                            </span>
                            <span className="gmm-stat-pill gmm-stat-pill--box">
                              📦 {o.totalProducts || 0}
                            </span>
                          </div>
                        );
                      })()}

                      {/* Distance & Delivery Time */}
                      {o._distLabel && (
                        <div className="gmm-eta-row">
                          <span className="gmm-eta-pill gmm-eta-pill--dist">📍 {o._distLabel}</span>
                          <span className="gmm-eta-pill gmm-eta-pill--time">🕐 {o._eta} min</span>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="gmm-card-actions">
                        <button
                          type="button"
                          className={`gmp-card-btn gmp-card-btn-follow${o.isFollowing ? " following" : ""}`}
                          disabled={Boolean(followingMap[String(o._id)])}
                          aria-busy={Boolean(followingMap[String(o._id)])}
                          onClick={(e) => handleFollow(e, o)}
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 34 }}
                        >
                          {followingMap[String(o._id)] ? (
                            <span className="gmo-spin--current" aria-hidden="true" />
                          ) : (
                            <>
                              <span>{o.isFollowing ? "✓" : "❤️"}</span>
                              {o.isFollowing ? "Following" : "Follow"}
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="gmm-share-btn"
                          onClick={(e) => handleShareOutlet(e, o, href)}
                          title="Share shop link"
                          aria-label={`Share ${o.displayName}`}
                        >
                          🔗
                        </button>
                        <div className="gmp-card-btn gmm-btn-view">
                          View Shop →
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        <InfiniteScrollFooter
          sentinelRef={marketSentinel}
          loadingMore={loadingMore}
          hasMore={hasMore}
          loadedCount={enrichedOutlets.length}
          totalCount={Number(pagination.total || totalShopsBadge || enrichedOutlets.length)}
          itemLabel="shops"
          viewMode={viewMode}
          variant="indigo"
          error={loadMoreError}
          onRetry={() => load(page + 1, true)}
          onLoadMore={() => load(page + 1, true)}
          onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        />
      </div>

      {showScrollTop && (
        <button
          type="button"
          className="gmm-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
        >
          ↑
        </button>
      )}
    </div>
  );
};

const GMM_STYLES = `
.gmm-page { background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%); }

/* ── Hero Banner ── */
.gmm-banner { height: auto; min-height: 210px; border-radius: 12px; box-shadow: 0 20px 44px -22px rgba(15,23,42,.58); position: relative; }
.gmm-banner-rainbow { position: absolute; top: 0; left: 0; right: 0; height: 4px; z-index: 3; background: linear-gradient(90deg, #6366f1, #ec4899, #f97316, #10b981, #0ea5e9); }
.gmm-banner-overlay { background: linear-gradient(115deg, rgba(15,23,42,.9) 0%, rgba(30,27,75,.68) 52%, rgba(15,23,42,.28) 100%); justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; padding: 24px; }
.gmm-banner-info { max-width: 650px; }
.gmm-banner-info h2 { font-size: clamp(23px, 3.2vw, 31px); font-weight: 800; margin: 10px 0 4px; letter-spacing: -.4px; }
.gmm-banner-info p { font-size: 13px; color: rgba(255,255,255,.9); margin: 0; }
.gmm-banner-pills { display: flex; gap: 8px; flex-wrap: wrap; }
.gmm-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4.5px 11px; border-radius: 999px; font-size: 11px; font-weight: 700; background: rgba(255,255,255,.16); border: 1px solid rgba(255,255,255,.28); backdrop-filter: blur(8px); color: #fff; }
.gmm-pill--live { background: rgba(99,102,241,.48); border-color: rgba(165,180,252,.6); }
.gmm-pill--indigo { background: rgba(79,70,229,.38); border-color: rgba(199,210,254,.5); }
.gmm-pill--open { background: rgba(16,185,129,.42); border-color: rgba(110,231,183,.58); }
.gmm-pill--pink { background: rgba(236,72,153,.42); border-color: rgba(251,207,232,.58); }
.gmm-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 8px #4ade80; }
.gmm-banner-actions { display: flex; align-items: center; gap: 9px; }
.gmm-refresh-btn { width: 40px; height: 40px; border-radius: 8px; border: 1px solid rgba(255,255,255,.4); background: rgba(255,255,255,.18); backdrop-filter: blur(8px); color: #fff; font-size: 15px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: transform .2s, background .2s; }
.gmm-refresh-btn:hover:not(:disabled) { background: rgba(255,255,255,.32); transform: translateY(-2px); }
.gmm-spin-icon { display: inline-block; animation: gmmSpin .7s linear infinite; }
@keyframes gmmSpin { to { transform: rotate(360deg); } }
.gmm-loc-btn { display: inline-flex; align-items: center; gap: 7px; height: 40px; padding: 0 18px; border-radius: 8px; border: 1px solid rgba(255,255,255,.48); background: linear-gradient(135deg, #10b981, #0d9488); color: #fff; font-weight: 800; font-size: 13px; cursor: pointer; box-shadow: 0 12px 24px -10px rgba(16,185,129,.9); transition: transform .2s, box-shadow .2s; }
.gmm-loc-btn:hover { transform: translateY(-2px); box-shadow: 0 16px 28px -10px rgba(16,185,129,.98); }

/* ── Command Search & Controls Dock ── */
.gmm-dock { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; margin: 16px 0 10px; box-shadow: 0 12px 28px -22px rgba(15,23,42,.35); }
.gmm-search-form { display: flex; flex: 1; min-width: 240px; gap: 8px; }
.gmm-search-box { position: relative; flex: 1; }
.gmm-search-icon { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); font-size: 14px; opacity: .6; pointer-events: none; }
.gmm-search-input { width: 100%; height: 42px; border-radius: 8px; border: 1.5px solid #e2e8f0; background: #f8fafc; padding: 0 36px 0 38px; font-size: 13.5px; color: #0f172a; outline: none; transition: all .2s; }
.gmm-search-input:focus { background: #fff; border-color: #6366f1; box-shadow: 0 0 0 3.5px rgba(99,102,241,.14); }
.gmm-search-clear { position: absolute; right: 9px; top: 50%; transform: translateY(-50%); width: 22px; height: 22px; border-radius: 50%; border: none; background: #e2e8f0; color: #475569; font-size: 11px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.gmm-search-clear:hover { background: #cbd5e1; color: #0f172a; }
.gmm-search-btn { height: 42px; padding: 0 20px; border-radius: 8px; border: none; background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; font-weight: 800; font-size: 13px; cursor: pointer; box-shadow: 0 8px 18px -10px rgba(79,70,229,.75); transition: transform .2s, filter .2s; }
.gmm-search-btn:hover { transform: translateY(-1px); filter: brightness(1.06); }

.gmm-dropdown { position: absolute; top: calc(100% + 6px); left: 0; right: 0; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 18px 38px -14px rgba(15,23,42,.35); z-index: 1200; max-height: 320px; overflow-y: auto; }
.gmm-dropdown__head { display: flex; align-items: center; justify-content: space-between; padding: 9px 14px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: #64748b; border-bottom: 1px solid #f1f5f9; }
.gmm-dropdown__head button { border: none; background: none; color: #ef4444; font-weight: 700; cursor: pointer; font-size: 11px; }
.gmm-dropdown__item { width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 14px; border: none; background: #fff; border-bottom: 1px solid #f8fafc; cursor: pointer; text-align: left; transition: background .15s; }
.gmm-dropdown__item:hover, .gmm-dropdown__item.is-focus { background: #eef2ff; }
.gmm-dropdown__ico { font-size: 15px; flex-shrink: 0; }
.gmm-dropdown__txt { flex: 1; min-width: 0; }
.gmm-dropdown__txt b { display: block; font-size: 13px; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gmm-dropdown__txt small { display: block; font-size: 11px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gmm-dropdown__go { color: #6366f1; font-weight: 800; font-size: 14px; }
.gmm-dropdown__empty { padding: 14px; text-align: center; color: #94a3b8; font-size: 13px; }

.gmm-dock-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.gmm-select { height: 42px; padding: 0 12px; border-radius: 8px; border: 1.5px solid #e2e8f0; background: #fff; color: #0f172a; font-size: 12.5px; font-weight: 700; cursor: pointer; outline: none; transition: border-color .2s; }
.gmm-select:focus { border-color: #6366f1; }
.gmm-view-toggle { display: inline-flex; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 8px; padding: 3px; height: 42px; align-items: center; }
.gmm-view-toggle button { width: 34px; height: 34px; border-radius: 6px; border: none; background: transparent; color: #64748b; font-size: 15px; font-weight: 700; cursor: pointer; transition: all .2s; }
.gmm-view-toggle button.active { background: #fff; color: #4f46e5; box-shadow: 0 3px 8px rgba(15,23,42,.12); }

/* ── Horizontal Category Tabs (Hidden Scrollbar + Floating Arrows) ── */
.gmm-tabs-shell { position: relative; display: flex; align-items: center; margin: 2px 0 8px; }
.gmm-tabs-bar { display: flex; align-items: center; gap: 8px; overflow-x: auto; overflow-y: hidden; flex-wrap: nowrap; padding: 4px 2px; width: 100%; scrollbar-width: none; -ms-overflow-style: none; -webkit-overflow-scrolling: touch; }
.gmm-tabs-bar::-webkit-scrollbar { display: none; }
.gmm-tab-arrow { position: absolute; top: 50%; transform: translateY(-50%); z-index: 5; width: 30px; height: 30px; border-radius: 50%; border: 1px solid #e2e8f0; background: rgba(255,255,255,.96); color: #334155; font-size: 19px; font-weight: 700; line-height: 1; cursor: pointer; box-shadow: 0 6px 14px rgba(15,23,42,.16); display: flex; align-items: center; justify-content: center; transition: all .2s; }
.gmm-tab-arrow:hover { background: #4f46e5; color: #fff; border-color: #4f46e5; }
.gmm-tab-arrow.left { left: -6px; }
.gmm-tab-arrow.right { right: -6px; }
.gmm-tab { --cc: #6366f1; display: inline-flex; align-items: center; gap: 7px; padding: 8px 15px; border-radius: 8px; border: 1.5px solid color-mix(in srgb, var(--cc) 20%, #e2e8f0); background: #fff; color: #334155; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: all .2s; box-shadow: 0 2px 6px -4px rgba(15,23,42,.15); }
.gmm-tab:hover { border-color: var(--cc); transform: translateY(-1px); color: #0f172a; }
.gmm-tab.active { background: linear-gradient(135deg, var(--cc), color-mix(in srgb, var(--cc) 75%, #0f172a)); color: #fff; border-color: transparent; box-shadow: 0 10px 20px -10px var(--cc); }
.gmm-tab__icon { font-size: 15px; line-height: 1; }
.gmm-tab__count { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: rgba(15,23,42,.08); font-weight: 800; }
.gmm-tab.active .gmm-tab__count { background: rgba(255,255,255,.26); color: #fff; }

/* ── Quick Filters & Result Bar ── */
.gmm-quick-filters { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.gmm-qpill { padding: 6px 13px; border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; font-size: 12px; font-weight: 700; color: #475569; cursor: pointer; transition: all .2s; }
.gmm-qpill:hover { border-color: #94a3b8; transform: translateY(-1px); }
.gmm-qpill.active.green { background: #ecfdf5; color: #047857; border-color: #6ee7b7; }
.gmm-qpill.active.pink { background: #fdf2f8; color: #be185d; border-color: #f9a8d4; }
.gmm-qpill.active.amber { background: #fffbeb; color: #b45309; border-color: #fcd34d; }
.gmm-qpill.active.indigo { background: #eef2ff; color: #4338ca; border-color: #a5b4fc; }
.gmm-qpill.clear { background: #fef2f2; color: #dc2626; border-color: #fecaca; }

.gmm-result-bar { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; color: #475569; font-weight: 600; margin: 6px 0 4px; flex-wrap: wrap; gap: 8px; }
.gmm-result-bar b { color: #0f172a; font-weight: 800; }
.gmm-sync-tag { color: #6366f1; font-weight: 700; }
.gmm-result-tag { font-size: 11px; font-weight: 700; color: #059669; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 3px 10px; border-radius: 999px; }

/* ── Shop Cards (Grid & List) ── */
.gmm-list { display: flex; flex-direction: column; gap: 14px; margin-top: 14px; }
.gmm-card-anim { animation: gmmPop .38s cubic-bezier(.2,.8,.2,1) both; animation-delay: calc(var(--i, 0) * 28ms); }
@keyframes gmmPop { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

.gmm-card { position: relative; border-radius: 12px; border: 1px solid #e2e8f0; background: #fff; overflow: hidden; transition: transform .25s, box-shadow .25s, border-color .25s; display: flex; flex-direction: column; height: 100%; }
.gmm-card:hover { transform: translateY(-5px); border-color: #a5b4fc; box-shadow: 0 22px 40px -22px rgba(79,70,229,.48); }
.gmm-card.is-closed .gmm-card-img { filter: grayscale(38%) brightness(.9); }
.gmm-card-media { height: 162px; position: relative; overflow: hidden; flex-shrink: 0; }
.gmm-card-img { width: 100%; height: 100%; object-fit: cover; transition: transform .45s ease; }
.gmm-card:hover .gmm-card-img { transform: scale(1.06); }

/* Strict Badge Positioning: Sponsored TOP-LEFT, Open/Closed TOP-RIGHT */
.gmm-sponsored-badge { position: absolute; top: 10px; left: 10px; z-index: 3; background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; font-size: 10.5px; font-weight: 800; padding: 5px 11px; border-radius: 7px; box-shadow: 0 6px 16px rgba(245,158,11,.5); letter-spacing: .02em; }
.gmm-open-badge { position: absolute; top: 10px; right: 10px; z-index: 3; background: linear-gradient(135deg, #10b981, #059669); color: #fff; font-size: 10.5px; font-weight: 800; padding: 5px 11px; border-radius: 7px; box-shadow: 0 6px 16px rgba(16,185,129,.45); }
.gmm-closed-badge { position: absolute; top: 10px; right: 10px; z-index: 3; background: rgba(15,23,42,.82); backdrop-filter: blur(6px); color: #fecaca; font-size: 10.5px; font-weight: 800; padding: 5px 11px; border-radius: 7px; }

.gmm-logo-wrap { position: absolute; top: 122px; left: 50%; transform: translateX(-50%); z-index: 4; }
.gmm-card-logo { width: 72px; height: 72px; border-radius: 10px; border: 4px solid #fff; object-fit: cover; background: #fff; box-shadow: 0 10px 24px rgba(15,23,42,.2); }

.gmm-card-body { padding: 40px 14px 14px; display: flex; flex-direction: column; flex: 1; }
.gmm-card-head { text-align: center; }
.gmm-card-title { font-size: 15.5px; font-weight: 800; color: #0f172a; line-height: 1.3; }
.gmm-card-addr { font-size: 12px; color: #64748b; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gmm-card-submeta { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; font-size: 11px; font-weight: 700; color: #6366f1; margin-top: 6px; }
.gmm-mini-tag { font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px; }
.gmm-mini-tag.hot { background: #fff1f2; color: #be123c; }
.gmm-mini-tag.fast { background: #ecfdf5; color: #047857; }

.gmm-stat-pills { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 12px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.gmm-stat-pill { display: inline-flex; align-items: center; justify-content: center; gap: 3px; padding: 5px 4px; border-radius: 7px; font-size: 11.5px; font-weight: 800; }
.gmm-stat-pill--star { background: #fffbeb; color: #b45309; }
.gmm-stat-pill--heart { background: #fff1f2; color: #be123c; }
.gmm-stat-pill--msg { background: #eef2ff; color: #4338ca; }
.gmm-stat-pill--box { background: #ecfdf5; color: #047857; }

.gmm-eta-row { display: flex; gap: 7px; flex-wrap: wrap; justify-content: center; margin-top: 10px; }
.gmm-eta-pill { display: inline-flex; align-items: center; gap: 4px; border-radius: 8px; padding: 4px 11px; font-size: 11.5px; font-weight: 700; }
.gmm-eta-pill--dist { background: #eef2ff; color: #3730a3; border: 1px solid #c7d2fe; }
.gmm-eta-pill--time { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }

.gmm-card-actions { display: flex; align-items: center; gap: 7px; margin-top: auto; padding-top: 12px; }
.gmm-card-actions .gmp-card-btn { border-radius: 8px; }
.gmm-share-btn { width: 36px; height: 36px; flex-shrink: 0; border-radius: 7px; border: 1px solid #e2e8f0; background: #f8fafc; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all .2s; }
.gmm-share-btn:hover { background: #eef2ff; border-color: #a5b4fc; transform: translateY(-1px); }
.gmm-btn-view { background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; box-shadow: 0 8px 18px -10px rgba(79,70,229,.78); }
.gmm-btn-view:hover { filter: brightness(1.07); }

/* ── List View Override ── */
.gmm-card.is-list { flex-direction: row; align-items: stretch; }
.gmm-card.is-list .gmm-card-media { width: 240px; height: auto; min-height: 156px; }
.gmm-card.is-list .gmm-logo-wrap { top: 50%; left: 204px; transform: translateY(-50%); }
.gmm-card.is-list .gmm-card-body { padding: 16px 18px 16px 52px; justify-content: center; }
.gmm-card.is-list .gmm-card-head { text-align: left; }
.gmm-card.is-list .gmm-card-submeta { justify-content: flex-start; }
.gmm-card.is-list .gmm-stat-pills { max-width: 340px; margin-top: 10px; padding-top: 10px; }
.gmm-card.is-list .gmm-eta-row { justify-content: flex-start; }
.gmm-card.is-list .gmm-card-actions { max-width: 320px; padding-top: 10px; }

/* ── Skeletons & Empty ── */
.gmm-skel-card { height: 340px; border-radius: 12px; background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; animation: gmmShim 1.2s infinite; }
.gmm-skel-card.is-list { height: 156px; }
@keyframes gmmShim { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

.gmm-empty-box { background: #fff; border: 1.5px dashed #cbd5e1; border-radius: 12px; margin-top: 16px; padding: 48px 20px; }
.gmm-empty-title { font-weight: 800; font-size: 16px; color: #0f172a; margin: 0 0 6px; }
.gmm-empty-sub { font-size: 13px; color: #64748b; margin: 0 0 16px; }
.gmm-reset-btn { height: 40px; padding: 0 20px; border-radius: 8px; border: none; background: linear-gradient(135deg, #4f46e5, #ec4899); color: #fff; font-weight: 800; font-size: 13px; cursor: pointer; box-shadow: 0 10px 20px -10px rgba(79,70,229,.7); }
.gmm-loading-more { text-align: center; color: #6366f1; font-weight: 700; padding: 18px; }

.gmm-scroll-top { position: fixed; right: 20px; bottom: 24px; z-index: 800; width: 44px; height: 44px; border-radius: 50%; border: none; background: linear-gradient(135deg, #4f46e5, #ec4899); color: #fff; font-size: 18px; font-weight: 800; cursor: pointer; box-shadow: 0 12px 24px -8px rgba(79,70,229,.65); transition: transform .2s; }
.gmm-scroll-top:hover { transform: translateY(-3px); }

@media (max-width: 720px) {
  .gmm-card.is-list { flex-direction: column; }
  .gmm-card.is-list .gmm-card-media { width: 100%; height: 150px; }
  .gmm-card.is-list .gmm-logo-wrap { top: 110px; left: 50%; transform: translateX(-50%); }
  .gmm-card.is-list .gmm-card-body { padding: 40px 14px 14px; }
  .gmm-card.is-list .gmm-card-head { text-align: center; }
  .gmm-card.is-list .gmm-card-submeta,
  .gmm-card.is-list .gmm-eta-row { justify-content: center; }
  .gmm-card.is-list .gmm-stat-pills,
  .gmm-card.is-list .gmm-card-actions { max-width: none; }
  .gmm-dock-controls { width: 100%; }
  .gmm-select { flex: 1; min-width: 110px; }
}
@media (prefers-reduced-motion: reduce) {
  .gmm-card-anim, .gmm-skel-card, .gmm-spin-icon { animation: none; }
}
`;

export default GoMarketMarket;
