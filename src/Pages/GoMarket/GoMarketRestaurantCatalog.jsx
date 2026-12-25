import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { deleteData, fetchDataFromApi, postData } from "../../utils/api";
import { img } from "../../utils/goMarketMedia";
import { useDebouncedValue } from "./shared";
import { useInfiniteScroll } from "./hooks/useInfiniteScroll";
import InfiniteScrollFooter from "./InfiniteScrollFooter";
import { getGoMarketReviewsVersion } from "./reviewHelpers";
import { addToCart, fetchMyListData } from "../../store/appSlice";
import { normalizeProductOptions } from "./GoMarketProductOptions";
import "./style.css";
import "./outlet-enhanced.css";

const CACHE_TTL_MS = 30 * 1000;
const restCatalogCache = new Map();
const restDefaultsCache = new Map();

const TABS = [
  { key: "all", label: "All Dishes", icon: "✨", color: "#f97316" },
  { key: "featured", label: "Chef Picks", icon: "⭐", color: "#f59e0b" },
  { key: "popular", label: "Best Sellers", icon: "🔥", color: "#ef4444" },
  { key: "latest", label: "New Arrivals", icon: "🆕", color: "#10b981" },
];

const SORT_OPTIONS = [
  { value: "", label: "Smart Order" },
  { value: "popular", label: "Most Ordered 🔥" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "discount", label: "Biggest Discount 🏷️" },
  { value: "rating", label: "Top Rated ⭐" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name A–Z" },
];

const getFoodTypeLabel = (item = {}) =>
  String(item.foodType || item.food_type || item.foodtype || "").trim();

const getFoodTypeClass = (label = "") => {
  const n = label.toLowerCase();
  if (n.includes("non")) return "non-veg";
  if (n.includes("egg")) return "egg";
  if (n.includes("veg")) return "veg";
  return "";
};

export default function GoMarketRestaurantCatalog({
  restaurantId,
  searchMode = false,
  initialQuery = "",
  onRestaurant,
}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLogin, userData, myListData, cartData } = useSelector((s) => s.app);

  const [search, setSearch] = useState(initialQuery);
  const debouncedSearch = useDebouncedValue(search, 300);
  const [appliedSearch, setAppliedSearch] = useState(initialQuery);
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [onOffer, setOnOffer] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [subSubCategoryId, setSubSubCategoryId] = useState("");
  const [menuId, setMenuId] = useState("");
  const [foodType, setFoodType] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [items, setItems] = useState([]);
  const [filterMeta, setFilterMeta] = useState(null);
  const [searchMeta, setSearchMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [defaults, setDefaults] = useState({ recentSearches: [], trendingSearches: [], popularProducts: [], topSearches: [] });
  const [suggestions, setSuggestions] = useState({ suggestions: [], popularProducts: [] });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);

  const [optionProduct, setOptionProduct] = useState(null);
  const [quickSelections, setQuickSelections] = useState({});
  const [optionQty, setOptionQty] = useState(1);
  const [addingMap, setAddingMap] = useState({});
  const [wishlistBusyMap, setWishlistBusyMap] = useState({});
  const [restaurantData, setRestaurantData] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(false);

  useEffect(() => {
    const onReviewUpdated = () => restCatalogCache.clear();
    window.addEventListener("zd:gomarket-review-updated", onReviewUpdated);
    return () => window.removeEventListener("zd:gomarket-review-updated", onReviewUpdated);
  }, []);

  // Lock page scroll & allow Escape key while option dialog is open
  useEffect(() => {
    if (!optionProduct) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setOptionProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [optionProduct]);

  const reqSeqRef = useRef(0);
  const searchWrapRef = useRef(null);
  const tabsRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    setSearch(initialQuery);
    setAppliedSearch(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setAppliedSearch(debouncedSearch.trim());
  }, [debouncedSearch]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onDoc = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    setFilterMeta(null);
    setSearchMeta(null);
    setCategoryId("");
    setSubCategoryId("");
    setSubSubCategoryId("");
    setMenuId("");
    setFoodType("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating(0);
    setAvailableOnly(false);
    setOnOffer(false);
    setTab("all");
    setSort("");
  }, [restaurantId]);

  useEffect(() => {
    if (!restaurantId) return;
    if (restDefaultsCache.has(restaurantId)) {
      setDefaults(restDefaultsCache.get(restaurantId));
      return;
    }
    fetchDataFromApi(`/api/go-market/restaurants/${restaurantId}/search-defaults`)
      .then((res) => {
        if (res?.success || res?.error === false) {
          const d = res.data || {};
          restDefaultsCache.set(restaurantId, d);
          setDefaults(d);
        }
      })
      .catch(() => {});
  }, [restaurantId]);

  const syncTabArrows = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 8);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    syncTabArrows();
    window.addEventListener("resize", syncTabArrows);
    return () => window.removeEventListener("resize", syncTabArrows);
  }, [syncTabArrows, filterMeta]);

  const apiPath = searchMode
    ? `/api/go-market/restaurants/${restaurantId}/search`
    : `/api/go-market/restaurants/${restaurantId}/catalog`;

  const cacheKey = `${apiPath}|${tab}|${sort}|${availableOnly}|${onOffer}|${categoryId}|${subCategoryId}|${subSubCategoryId}|${menuId}|${foodType}|${minRating}|${minPrice}|${maxPrice}|${appliedSearch}`;

  const loadPage = useCallback(
    async (pageNum, append, bypassCache = false) => {
      if (!restaurantId) return;
      const seq = ++reqSeqRef.current;

      const currentReviewsVersion = getGoMarketReviewsVersion();
      if (!append && pageNum === 1 && !bypassCache) {
        const hit = restCatalogCache.get(cacheKey);
        if (hit && hit.reviewsVersion === currentReviewsVersion && Date.now() - hit.at < CACHE_TTL_MS) {
          setItems(hit.rows);
          if (hit.filterMeta) setFilterMeta(hit.filterMeta);
          setSearchMeta(hit.searchMeta || null);
          setTotalPages(hit.totalPages);
          setTotal(hit.total);
          if (hit.restaurant) {
            setRestaurantData(hit.restaurant);
            onRestaurant?.(hit.restaurant);
          }
          setPage(1);
          setLoading(false);
          if (Date.now() - hit.at < 10000) return;
        }
      }

      setLoadMoreError(false);
      if (append) setLoadingMore(true);
      else setLoading(true);

      const p = new URLSearchParams({
        page: String(pageNum),
        limit: "16",
        tab,
        ...(sort ? { sort } : {}),
        ...(appliedSearch ? { search: appliedSearch } : {}),
        ...(searchMode && appliedSearch ? { q: appliedSearch } : {}),
        ...(availableOnly ? { availableOnly: "true" } : {}),
        ...(onOffer ? { onOffer: "true" } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(subCategoryId ? { subCategoryId } : {}),
        ...(subSubCategoryId ? { subSubCategoryId } : {}),
        ...(menuId ? { menuId } : {}),
        ...(foodType ? { foodType } : {}),
        ...(minRating > 0 ? { minRating: String(minRating) } : {}),
        ...(minPrice ? { minPrice } : {}),
        ...(maxPrice ? { maxPrice } : {}),
      });

      try {
        const res = await fetchDataFromApi(`${apiPath}?${p}`);
        if (seq !== reqSeqRef.current) return;
        if (res?.success || res?.error === false) {
          const rows = res.data || [];
          const nextTotalPages = res.pagination?.totalPages || 1;
          const nextTotal = res.pagination?.total ?? rows.length;
          if (res.filterMeta) setFilterMeta(res.filterMeta);
          setSearchMeta(res.searchMeta || null);
          setItems((prev) => {
            if (!append) return rows;
            const seen = new Set(prev.map((x) => String(x._id)));
            const fresh = rows.filter((x) => !seen.has(String(x._id)));
            return [...prev, ...fresh];
          });
          setTotalPages(nextTotalPages);
          setTotal(nextTotal);
          setPage(pageNum);
          if (res.restaurant) {
            setRestaurantData(res.restaurant);
            onRestaurant?.(res.restaurant);
          }
          if (!append && pageNum === 1) {
            restCatalogCache.set(cacheKey, {
              at: Date.now(),
              reviewsVersion: currentReviewsVersion,
              rows,
              filterMeta: res.filterMeta || null,
              searchMeta: res.searchMeta || null,
              totalPages: nextTotalPages,
              total: nextTotal,
              restaurant: res.restaurant || null,
            });
          }
        }
      } catch {
        if (append && seq === reqSeqRef.current) setLoadMoreError(true);
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [restaurantId, apiPath, searchMode, tab, sort, availableOnly, onOffer, categoryId, subCategoryId, subSubCategoryId, menuId, foodType, minRating, minPrice, maxPrice, appliedSearch, cacheKey],
  );

  useEffect(() => {
    loadPage(1, false);
  }, [loadPage]);

  useEffect(() => {
    const q = search.trim();
    if (!restaurantId || !q) {
      setSuggestions({ suggestions: [], popularProducts: [] });
      setFocusedIdx(-1);
      return;
    }
    const t = setTimeout(() => {
      setSuggestionsLoading(true);
      fetchDataFromApi(`/api/go-market/restaurants/${restaurantId}/search-suggestions?q=${encodeURIComponent(q)}`)
        .then((res) => {
          if (res?.success || res?.error === false) {
            const payload = res.data || {};
            setSuggestions({
              suggestions: Array.isArray(payload) ? payload : (payload.suggestions || res.suggestions || []),
              popularProducts: payload.popularProducts || [],
            });
            setFocusedIdx(-1);
          }
        })
        .catch(() => {})
        .finally(() => setSuggestionsLoading(false));
    }, 220);
    return () => clearTimeout(t);
  }, [restaurantId, search]);

  const hasMore = page < totalPages;
  const sentinelRef = useInfiniteScroll({
    enabled: true,
    hasMore: hasMore && !loadMoreError,
    loading: loading || loadingMore,
    onLoadMore: () => loadPage(page + 1, true),
    rootMargin: "520px 0px",
  });

  const wishlistSet = useMemo(
    () => new Set((myListData || []).map((it) => String(it?.productId))),
    [myListData]
  );
  const cartQtyMap = useMemo(() => {
    const m = new Map();
    for (const item of cartData || []) {
      const id = String(item?.productId || item?._id || "");
      if (id) m.set(id, (m.get(id) || 0) + Number(item?.quantity || 1));
    }
    return m;
  }, [cartData]);
  const totalCartItems = useMemo(
    () => (cartData || []).reduce((s, it) => s + Number(it?.quantity || 1), 0),
    [cartData]
  );
  const totalCartValue = useMemo(
    () => (cartData || []).reduce((s, it) => s + Number(it?.price || 0) * Number(it?.quantity || 1), 0),
    [cartData]
  );

  const subCats = (filterMeta?.subCategories || []).filter((s) => !categoryId || String(s.parentId || s.categoryId) === String(categoryId));
  const subSubCats = (filterMeta?.subSubCategories || []).filter((s) => !subCategoryId || String(s.subCategoryId) === String(subCategoryId));
  const availableFoodTypes = filterMeta?.foodTypes?.length
    ? filterMeta.foodTypes
    : [{ _id: "veg", name: "Veg" }, { _id: "non-veg", name: "Non-veg" }, { _id: "egg", name: "Egg" }];

  const activeFilterCount = [
    categoryId, subCategoryId, subSubCategoryId, menuId, foodType,
    minPrice, maxPrice, minRating > 0, availableOnly, onOffer, appliedSearch,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setCategoryId("");
    setSubCategoryId("");
    setSubSubCategoryId("");
    setMenuId("");
    setFoodType("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating(0);
    setAvailableOnly(false);
    setOnOffer(false);
    setSearch("");
    setAppliedSearch("");
    setSort("");
    setTab("all");
  };

  const applySuggestionSearch = (q) => {
    const query = String(q || "").trim();
    if (!query) return;
    setSearch(query);
    setAppliedSearch(query);
    setShowSuggestions(false);
  };

  const handleKeyDown = (e) => {
    const list = suggestions.suggestions || [];
    if (!showSuggestions || !list.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIdx((p) => (p < list.length - 1 ? p + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIdx((p) => (p > 0 ? p - 1 : list.length - 1));
    } else if (e.key === "Enter" && focusedIdx >= 0) {
      e.preventDefault();
      applySuggestionSearch(list[focusedIdx].label || list[focusedIdx]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const optionGroups = normalizeProductOptions(optionProduct?.productOptions || []);
  const quickPrice = optionGroups.reduce((price, opt) => {
    const key = opt.name || opt.label;
    const found = (opt.values || []).find((v) => v.label === quickSelections[key] || v.value === quickSelections[key]);
    return Number(found?.price) > 0 ? Number(found.price) : price;
  }, Number(optionProduct?.price || 0));
  const quickOldPrice = optionGroups.reduce((oldPrice, opt) => {
    const key = opt.name || opt.label;
    const found = (opt.values || []).find((v) => v.label === quickSelections[key] || v.value === quickSelections[key]);
    return Number(found?.oldPrice) > 0 ? Number(found.oldPrice) : oldPrice;
  }, Number(optionProduct?.oldPrice || optionProduct?.price || 0));

  const addProductWithOptions = async (product, selectedOptions = {}, priceOverride = null, qty = 1) => {
    if (!isLogin) { toast.error("Please login first"); navigate("/login"); return; }
    if (restaurantData && restaurantData.isOpen === false) {
      toast.error("Restaurant is currently closed. You cannot add items to cart.");
      return;
    }
    const name = product.itemName || product.name;
    const pid = String(product._id);
    setAddingMap((m) => ({ ...m, [pid]: true }));
    try {
      await dispatch(addToCart({
        product: {
          _id: product._id,
          name,
          price: priceOverride ?? product.price,
          oldPrice: product.oldPrice || product.price,
          image: product.image,
          images: product.images || [product.image],
          countInStock: product.countInStock ?? 99,
          rating: product.rating || product.averageRating || 0,
          brand: product.brand || "GoMarket Restaurant",
          source: "goMarket",
          discount: product.discount,
          selectedOptions,
        },
        userId: userData?._id,
        quantity: qty,
      }));
    } finally {
      setAddingMap((m) => {
        const next = { ...m };
        delete next[pid];
        return next;
      });
    }
  };

  const handleQuickAdd = (e, product) => {
    e.preventDefault();
    e.stopPropagation();
    const options = normalizeProductOptions(product.productOptions || []);
    if (options.length) {
      const defaultsSel = {};
      options.forEach((opt) => {
        const key = opt.name || opt.label;
        const firstVal = opt.values?.[0];
        if (firstVal) defaultsSel[key] = firstVal.label || firstVal.value;
      });
      setOptionProduct(product);
      setQuickSelections(defaultsSel);
      setOptionQty(1);
      return;
    }
    addProductWithOptions(product);
  };

  const handleQuickWishlist = async (e, product) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLogin) { toast.error("Please login first"); navigate("/login"); return; }
    const pid = String(product._id);
    if (wishlistBusyMap[pid]) return;
    setWishlistBusyMap((prev) => ({ ...prev, [pid]: true }));
    try {
      const existing = (myListData || []).find(
        (it) => String(it?.productId) === pid,
      );
      if (existing?._id) {
        const delRes = await deleteData(`/api/myList/${existing._id}`);
        if (delRes?.error === false || delRes?.success) {
          toast.success("Removed from wishlist");
          dispatch(fetchMyListData());
        } else {
          toast.error(delRes?.message || "Wishlist update failed");
        }
        return;
      }
      const name = product.itemName || product.name;
      const res = await postData("/api/myList/add", {
        productTitle: name,
        image: product.image,
        rating: product.rating || product.averageRating || 0,
        price: product.price,
        oldPrice: product.oldPrice || product.price,
        productId: product._id,
        brand: product.brand || "GoMarket Restaurant",
        discount: product.discount,
      });
      if (res?.error === false) {
        toast.success("Saved to wishlist");
        dispatch(fetchMyListData());
      } else {
        toast.error(res?.message || "Wishlist failed");
      }
    } catch {
      toast.error("Wishlist action failed");
    } finally {
      setWishlistBusyMap((prev) => {
        const next = { ...prev };
        delete next[pid];
        return next;
      });
    }
  };

  const confirmOptionAdd = async () => {
    if (!optionGroups.every((opt) => quickSelections[opt.name || opt.label])) {
      toast.error("Select all options");
      return;
    }
    await addProductWithOptions(optionProduct, quickSelections, quickPrice, optionQty);
    setOptionProduct(null);
    setQuickSelections({});
    setOptionQty(1);
  };

  const isClosed = restaurantData && restaurantData.isOpen === false;
  const isPendingSearch = search.trim() !== appliedSearch;
  const isFetchingResults = loading || isPendingSearch;
  const isSearchBusy = isFetchingResults && Boolean(search.trim() || appliedSearch);

  return (
    <div>
      {/* ── Command Search & Controls Dock ── */}
      <div className="gmo-dock">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(search.trim());
            setShowSuggestions(false);
          }}
          className="gmo-search-form"
          ref={searchWrapRef}
        >
          <div className="gmo-search-box">
            <span className="gmo-search-icon">🔍</span>
            <input
              className="gmo-search-input"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setShowSuggestions(true); }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleKeyDown}
              placeholder="Search dishes, 'paneer under 150', 'veg momos', 'biryni'…"
              autoComplete="off"
            />
            {search && (
              <button
                type="button"
                className="gmo-search-clear"
                onClick={() => { setSearch(""); setAppliedSearch(""); setSuggestions({ suggestions: [], popularProducts: [] }); }}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}

            {showSuggestions && (
              <div className="gmo-dropdown">
                {search.trim() ? (
                  <>
                    {suggestionsLoading && <div className="gmo-dd-section">Searching dishes…</div>}
                    {suggestions.suggestions?.length > 0 && (
                      <>
                        <div className="gmo-dd-section">Smart Suggestions</div>
                        {suggestions.suggestions.map((s, idx) => (
                          <button
                            key={s._id || s.label || s}
                            type="button"
                            className={`gmo-dd-row${focusedIdx === idx ? " is-focus" : ""}`}
                            onMouseEnter={() => setFocusedIdx(idx)}
                            onMouseDown={() => applySuggestionSearch(s.label || s)}
                          >
                            <span>🔍</span>
                            <span style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{s.label || s}</span>
                          </button>
                        ))}
                      </>
                    )}
                    {suggestions.popularProducts?.length > 0 && (
                      <>
                        <div className="gmo-dd-section">Matching Dishes</div>
                        {suggestions.popularProducts.slice(0, 5).map((p) => (
                          <button
                            key={p._id}
                            type="button"
                            className="gmo-dd-row"
                            onMouseDown={() => { navigate(`/go-market/product/restaurant/${p._id}`); setShowSuggestions(false); }}
                          >
                            <img className="gmo-dd-thumb" src={img(p.image)} alt={p.name} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: "#ea580c", fontWeight: 700 }}>₹{p.price}</div>
                            </div>
                          </button>
                        ))}
                      </>
                    )}
                    {!suggestionsLoading && !suggestions.suggestions?.length && !suggestions.popularProducts?.length && (
                      <div className="gmo-dd-section">Press Enter to run smart search for “{search.trim()}”</div>
                    )}
                  </>
                ) : (
                  <>
                    {defaults.recentSearches?.length > 0 && (
                      <>
                        <div className="gmo-dd-section">🕒 Recent Searches</div>
                        <div className="gmo-dd-chips">
                          {defaults.recentSearches.map((item, idx) => (
                            <button key={idx} type="button" className="gmo-dd-chip" onMouseDown={() => applySuggestionSearch(item)}>{item}</button>
                          ))}
                        </div>
                      </>
                    )}
                    {defaults.trendingSearches?.length > 0 && (
                      <>
                        <div className="gmo-dd-section">🔥 Trending in this restaurant</div>
                        <div className="gmo-dd-chips">
                          {defaults.trendingSearches.map((item, idx) => (
                            <button key={idx} type="button" className="gmo-dd-chip pink" onMouseDown={() => applySuggestionSearch(item)}>{item}</button>
                          ))}
                        </div>
                      </>
                    )}
                    {defaults.popularProducts?.length > 0 && (
                      <>
                        <div className="gmo-dd-section">Popular Dishes</div>
                        {defaults.popularProducts.slice(0, 5).map((p) => (
                          <button
                            key={p._id}
                            type="button"
                            className="gmo-dd-row"
                            onMouseDown={() => { navigate(`/go-market/product/restaurant/${p._id}`); setShowSuggestions(false); }}
                          >
                            <img className="gmo-dd-thumb" src={img(p.image)} alt={p.name} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: "#ea580c", fontWeight: 700 }}>₹{p.price}</div>
                            </div>
                          </button>
                        ))}
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          <button type="submit" className="gmo-search-btn is-rest" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            {isSearchBusy ? (<><span className="gmo-spin" />Searching…</>) : "Search"}
          </button>
        </form>

        <div className="gmo-dock-controls">
          <select className="gmo-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort dishes">
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          <button
            type="button"
            className={`gmo-filter-btn${filterOpen || activeFilterCount > 0 ? " active" : ""}`}
            onClick={() => setFilterOpen((o) => !o)}
          >
            Filters
            {activeFilterCount > 0 && <span className="gmo-filter-badge">{activeFilterCount}</span>}
          </button>

          <div className="gmo-view-toggle" role="group" aria-label="Dish view">
            <button type="button" className={viewMode === "grid" ? "active" : ""} onClick={() => setViewMode("grid")} title="Grid view">▦</button>
            <button type="button" className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")} title="List view">☰</button>
          </div>
        </div>
      </div>

      {/* ── Horizontal Tabs + Dynamic Menu Tabs (Hidden Scrollbar + Arrows) ── */}
      <div className="gmo-tabs-shell">
        {canLeft && <button type="button" className="gmo-tab-arrow left" onClick={() => tabsRef.current?.scrollBy({ left: -220, behavior: "smooth" })}>‹</button>}
        <div className="gmo-tabs-bar" ref={tabsRef} onScroll={syncTabArrows}>
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`gmo-tab${tab === t.key && !menuId ? " active" : ""}`}
              style={{ "--cc": t.color }}
              onClick={() => { setTab(t.key); setMenuId(""); }}
            >
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
          {(filterMeta?.menus || []).map((m) => (
            <button
              key={m._id}
              type="button"
              className={`gmo-tab${String(menuId) === String(m._id) ? " active" : ""}`}
              style={{ "--cc": "#ec4899" }}
              onClick={() => { setMenuId(String(menuId) === String(m._id) ? "" : m._id); setTab("all"); }}
            >
              <span>🍴</span>{m.name}
            </button>
          ))}
        </div>
        {canRight && <button type="button" className="gmo-tab-arrow right" onClick={() => tabsRef.current?.scrollBy({ left: 220, behavior: "smooth" })}>›</button>}
      </div>

      {/* ── Quick Filter Pills (Veg / Non-Veg / Egg + Offers + Price + Rating) ── */}
      <div className="gmo-quick-strip">
        <button type="button" className={`gmo-qpill${foodType.toLowerCase() === "veg" ? " active green" : ""}`} onClick={() => setFoodType((f) => (f.toLowerCase() === "veg" ? "" : "veg"))}>🟢 Veg</button>
        <button type="button" className={`gmo-qpill${foodType.toLowerCase() === "non-veg" ? " active red" : ""}`} onClick={() => setFoodType((f) => (f.toLowerCase() === "non-veg" ? "" : "non-veg"))}>🔴 Non-Veg</button>
        <button type="button" className={`gmo-qpill${foodType.toLowerCase() === "egg" ? " active amber" : ""}`} onClick={() => setFoodType((f) => (f.toLowerCase() === "egg" ? "" : "egg"))}>🟡 Egg</button>
        <button type="button" className={`gmo-qpill${onOffer ? " active orange" : ""}`} onClick={() => setOnOffer((p) => !p)}>🏷️ On Offer</button>
        <button type="button" className={`gmo-qpill${maxPrice === "99" ? " active indigo" : ""}`} onClick={() => { setMinPrice(""); setMaxPrice((p) => (p === "99" ? "" : "99")); }}>💸 Under ₹99</button>
        <button type="button" className={`gmo-qpill${maxPrice === "199" ? " active indigo" : ""}`} onClick={() => { setMinPrice(""); setMaxPrice((p) => (p === "199" ? "" : "199")); }}>💸 Under ₹199</button>
        <button type="button" className={`gmo-qpill${minRating >= 4 ? " active amber" : ""}`} onClick={() => setMinRating((r) => (r >= 4 ? 0 : 4))}>⭐ 4★+</button>
        {activeFilterCount > 0 && (
          <button type="button" className="gmo-qpill clear" onClick={resetFilters}>✕ Clear {activeFilterCount} filter{activeFilterCount > 1 ? "s" : ""}</button>
        )}
      </div>

      {/* ── Expandable Filter Drawer ── */}
      {filterOpen && (
        <div className="gmo-filter-drawer">
          <div className="gmo-filter-grid">
            <select className="gmo-filter-input" value={foodType} onChange={(e) => setFoodType(e.target.value)}>
              <option value="">All food types</option>
              {availableFoodTypes.map((ft) => <option key={ft._id || ft.name} value={ft._id || ft.name}>{ft.name}</option>)}
            </select>
            <select className="gmo-filter-input" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setSubCategoryId(""); setSubSubCategoryId(""); }}>
              <option value="">All categories</option>
              {(filterMeta?.categories || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select className="gmo-filter-input" value={subCategoryId} onChange={(e) => { setSubCategoryId(e.target.value); setSubSubCategoryId(""); }} disabled={!subCats.length}>
              <option value="">All sub categories</option>
              {subCats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select className="gmo-filter-input" value={subSubCategoryId} onChange={(e) => setSubSubCategoryId(e.target.value)} disabled={!subCategoryId}>
              <option value="">All sub-sub categories</option>
              {subSubCats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select className="gmo-filter-input" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
              <option value={0}>Any rating</option>
              <option value={4}>4★ &amp; up</option>
              <option value={3}>3★ &amp; up</option>
              <option value={2}>2★ &amp; up</option>
            </select>
            <input className="gmo-filter-input" type="number" placeholder="Min ₹" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
            <input className="gmo-filter-input" type="number" placeholder="Max ₹" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700 }}>
              <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} /> Available only
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700 }}>
              <input type="checkbox" checked={onOffer} onChange={(e) => setOnOffer(e.target.checked)} /> Discounted dishes only
            </label>
            <button type="button" className="gmo-qpill clear" onClick={resetFilters}>Reset All</button>
          </div>
        </div>
      )}

      {/* ── Smart Search Hint Banner ── */}
      {!isFetchingResults && searchMeta && (searchMeta.parsedPriceMax || searchMeta.parsedPriceMin || searchMeta.correctedHint || searchMeta.matchMode === "related" || searchMeta.isRelatedFallback) && (
        <div
          className="gmo-search-hint"
          style={searchMeta.matchMode === "popular_fallback" ? { background: "#fffbeb", borderColor: "#fde68a", color: "#92400e" } : undefined}
        >
          {searchMeta.matchMode === "popular_fallback" ? (
            <span>💡 No exact match for “{searchMeta.query}” — showing popular dishes from this restaurant</span>
          ) : (
            <>
              <span>✨ {searchMeta.matchMode === "related" ? `Showing related dishes for “${searchMeta.query}”` : "Smart Search:"}</span>
              {searchMeta.correctedHint && <span>Matched “{searchMeta.correctedHint}”</span>}
              {searchMeta.parsedPriceMax && <span>Under ₹{searchMeta.parsedPriceMax}</span>}
              {searchMeta.parsedPriceMin && <span>Above ₹{searchMeta.parsedPriceMin}</span>}
            </>
          )}
        </div>
      )}

      {/* ── Search Loading Banner ── */}
      {isSearchBusy && (
        <div className="gmo-searching-banner is-rest" role="status" aria-live="polite">
          <span className="gmo-spin" />
          <span>Searching dishes for “{search.trim() || appliedSearch}”…</span>
        </div>
      )}

      {/* ── Result Bar ── */}
      <div className="gmo-result-bar">
        <span>
          {isFetchingResults ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#ea580c" }}>
              <span className="gmo-spin" style={{ width: 12, height: 12 }} />
              {isSearchBusy ? "Searching dishes…" : "Loading dishes…"}
            </span>
          ) : (
            <><b>{total}</b> dish{total !== 1 ? "es" : ""}{appliedSearch ? ` for “${appliedSearch}”` : ""}</>
          )}
        </span>
        <span style={{ fontSize: 11.5, color: "#ea580c", fontWeight: 700 }}>🔥 Freshly Prepared</span>
      </div>

      {/* ── Dishes Grid / List ── */}
      {isFetchingResults ? (
        <div className={viewMode === "list" ? "gmo-list" : "gmo-grid"}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="gmo-skel" style={{ height: viewMode === "list" ? 132 : 290 }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="gmp-empty" style={{ background: "#fff", borderRadius: 12, border: "1.5px dashed #cbd5e1", marginTop: 10 }}>
          <span className="gmp-empty-icon">🍽️</span>
          <p style={{ fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>No dishes match your search/filters</p>
          {activeFilterCount > 0 && (
            <button type="button" className="gmo-search-btn is-rest" onClick={resetFilters}>Reset All Filters</button>
          )}
        </div>
      ) : (
        <div className={viewMode === "list" ? "gmo-list" : "gmo-grid"}>
          {items.map((item) => {
            const discountPct = item.oldPrice > item.price
              ? Math.round(((item.oldPrice - item.price) / item.oldPrice) * 100)
              : (item.discount || 0);
            const saveAmount = item.oldPrice > item.price ? item.oldPrice - item.price : 0;
            const rating = Number(item.rating || item.averageRating || 0);
            const reviewCount = item.reviewCount || item.totalReviews || 0;
            const ftLabel = getFoodTypeLabel(item);
            const ftCls = getFoodTypeClass(ftLabel);
            const wished = wishlistSet.has(String(item._id));
            const inCartQty = cartQtyMap.get(String(item._id)) || 0;
            const unavailable = item.isAvailable === false;

            return (
              <Link
                to={`/go-market/product/restaurant/${item._id}`}
                className={`gmo-card${viewMode === "list" ? " is-list" : ""}`}
                key={item._id}
              >
                <div className="gmo-card__media">
                  <img src={img(item.image)} alt={item.itemName} loading="lazy" />
                  {discountPct > 0 && <span className="gmo-card__discount">{discountPct}% OFF</span>}
                  <button
                    type="button"
                    className={`gmo-card__wish${wished ? " active" : ""}`}
                    onClick={(e) => handleQuickWishlist(e, item)}
                    disabled={Boolean(wishlistBusyMap[String(item._id)])}
                    aria-busy={Boolean(wishlistBusyMap[String(item._id)])}
                    aria-label="Toggle wishlist"
                  >
                    {wishlistBusyMap[String(item._id)] ? (
                      <span className="gmo-spin--current" style={{ width: 13, height: 13 }} />
                    ) : wished ? (
                      "♥"
                    ) : (
                      "♡"
                    )}
                  </button>
                  {unavailable && <div className="gmo-card__oos">Unavailable</div>}
                </div>

                <div className="gmo-card__body">
                  {ftLabel && (
                    <span className={`gmo-food-pill ${ftCls}`}>
                      {ftCls === "veg" ? "●" : ftCls === "non-veg" ? "▲" : "◆"} {ftLabel}
                    </span>
                  )}
                  <div className="gmo-card__title">{item.itemName}</div>
                  {item.description && <div className="gmo-card__desc">{item.description}</div>}
                  {rating > 0 && (
                    <div className="gmo-card__rating">
                      ★ {rating.toFixed(1)}{reviewCount > 0 ? ` (${reviewCount})` : ""}
                    </div>
                  )}
                  <div className="gmo-card__prices">
                    <span className="gmo-card__price">₹{item.price}</span>
                    {item.oldPrice > item.price && <del className="gmo-card__mrp">₹{item.oldPrice}</del>}
                    {saveAmount > 0 && <span className="gmo-card__save">Save ₹{saveAmount}</span>}
                  </div>
                  <div className="gmo-card__foot">
                    <span className="gmo-card__stock" style={{ color: unavailable ? "#dc2626" : "#059669" }}>
                      {unavailable ? "✕ Unavailable" : `${item.soldCount || 0} sold`}
                    </span>
                    <button
                      type="button"
                      className={`gmo-add-btn is-rest${inCartQty > 0 ? " in-cart" : ""}`}
                      onClick={(e) => handleQuickAdd(e, item)}
                      disabled={isClosed || unavailable || Boolean(addingMap[String(item._id)])}
                      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 74 }}
                    >
                      {addingMap[String(item._id)] ? (
                        <span className="gmo-spin" />
                      ) : inCartQty > 0 ? (
                        `✓ In Cart (${inCartQty})`
                      ) : (
                        "+ Add"
                      )}
                    </button>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* ── Variant / Option Sheet Modal (Portal to body for exact center visibility) ── */}
      {optionProduct && createPortal(
        <div
          className="gmo-opt-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Select options for ${optionProduct.itemName || optionProduct.name}`}
          onClick={() => setOptionProduct(null)}
        >
          <div className="gmo-opt-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="gmo-opt-rainbow" />
            <div className="gmo-opt-head">
              {optionProduct.image && (
                <img
                  src={img(optionProduct.image)}
                  alt={optionProduct.itemName || optionProduct.name}
                  className="gmo-opt-thumb"
                />
              )}
              <div className="gmo-opt-meta">
                <h3 className="gmo-opt-title">{optionProduct.itemName || optionProduct.name}</h3>
                {optionProduct.description && <p className="gmo-opt-desc">{optionProduct.description}</p>}
                <div className="gmo-card__prices">
                  <span className="gmo-card__price">₹{quickPrice}</span>
                  {quickOldPrice > quickPrice && <del className="gmo-card__mrp">₹{quickOldPrice}</del>}
                  {quickOldPrice > quickPrice && (
                    <span className="gmo-card__save">
                      {Math.round(((quickOldPrice - quickPrice) / quickOldPrice) * 100)}% OFF
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="gmo-opt-close"
                onClick={() => setOptionProduct(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="gmo-opt-body">
              <p className="gmo-opt-hint">✨ Select your option — price updates live</p>
              {optionGroups.map((opt) => (
                <div key={opt.name || opt.label} className="gmo-opt-group">
                  <span className="gmo-opt-group-label">{opt.label || opt.name}</span>
                  <div className="gmo-opt-chips">
                    {opt.values.map((v) => {
                      const optPrice = Number(v.price) > 0 ? Number(v.price) : optionProduct.price;
                      const optOldPrice = Number(v.oldPrice) > 0 ? Number(v.oldPrice) : (optionProduct.oldPrice || optionProduct.price);
                      const active = quickSelections[opt.name || opt.label] === (v.label || v.value);
                      return (
                        <button
                          key={v.value || v.label}
                          type="button"
                          className={`gmo-opt-chip is-rest${active ? " active" : ""}`}
                          onClick={() => setQuickSelections((prev) => ({ ...prev, [opt.name || opt.label]: v.label || v.value }))}
                        >
                          <span className="gmo-opt-chip__top">
                            <span>{v.label}</span>
                            {active && <span style={{ color: "#ea580c" }}>✓</span>}
                          </span>
                          <span className="gmo-opt-chip__price">
                            ₹{optPrice}
                            {optOldPrice > optPrice && <del>₹{optOldPrice}</del>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="gmo-opt-foot">
              <div className="gmo-opt-qty">
                <button
                  type="button"
                  disabled={optionQty <= 1}
                  onClick={() => setOptionQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span>{optionQty}</span>
                <button
                  type="button"
                  onClick={() => setOptionQty((q) => q + 1)}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <div className="gmo-opt-total">
                <small>Total</small>
                <b>₹{quickPrice * optionQty}</b>
              </div>
              <button
                type="button"
                className="gmo-opt-cta is-rest"
                disabled={Boolean(addingMap[String(optionProduct._id)])}
                onClick={confirmOptionAdd}
                style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7 }}
              >
                {addingMap[String(optionProduct._id)] ? (
                  <><span className="gmo-spin" /> Adding…</>
                ) : (
                  "🛒 Add to Cart"
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <InfiniteScrollFooter
        sentinelRef={sentinelRef}
        loadingMore={loadingMore}
        hasMore={hasMore}
        loadedCount={items.length}
        totalCount={total}
        itemLabel="dishes"
        viewMode={viewMode}
        variant="orange"
        error={loadMoreError}
        onRetry={() => loadPage(page + 1, true)}
        onLoadMore={() => loadPage(page + 1, true)}
        onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      />

      {totalCartItems > 0 && (
        <Link to="/cart" className="gmo-minicart">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>🛒 {totalCartItems} item{totalCartItems > 1 ? "s" : ""} in cart</div>
            <div style={{ fontSize: 11.5, opacity: 0.8 }}>Subtotal: ₹{totalCartValue.toLocaleString("en-IN")}</div>
          </div>
          <span className="gmo-minicart__cta">View Cart →</span>
        </Link>
      )}

      {showScrollTop && (
        <button type="button" className="gmo-scroll-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button>
      )}
    </div>
  );
}
