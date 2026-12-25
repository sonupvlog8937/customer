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
const shopCatalogCache = new Map();
const shopDefaultsCache = new Map();

const SORT_OPTIONS = [
  { value: "", label: "Smart Order" },
  { value: "popular", label: "Best Selling 🔥" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "discount", label: "Biggest Discount 🏷️" },
  { value: "rating", label: "Top Rated ⭐" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name A–Z" },
  { value: "stock", label: "In Stock First" },
];

const TABS = [
  { key: "all", label: "All", icon: "✨", color: "#6366f1" },
  { key: "featured", label: "Featured", icon: "⭐", color: "#f59e0b" },
  { key: "popular", label: "Popular", icon: "🔥", color: "#ef4444" },
  { key: "latest", label: "Latest", icon: "🆕", color: "#10b981" },
];

export const GoMarketShopCatalog = ({
  shopId,
  searchMode = false,
  initialQuery = "",
  onQueryChange,
  onShop,
}) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLogin, userData, myListData, cartData } = useSelector((s) => s.app);

  const [search, setSearch] = useState(initialQuery);
  const debouncedSearch = useDebouncedValue(search, 300);
  const [appliedSearch, setAppliedSearch] = useState(initialQuery);
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState("");
  const [inStock, setInStock] = useState(false);
  const [onOffer, setOnOffer] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [subSubCategoryId, setSubSubCategoryId] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [products, setProducts] = useState([]);
  const [filterMeta, setFilterMeta] = useState(null);
  const [searchMeta, setSearchMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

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
  const [shopData, setShopData] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(false);

  useEffect(() => {
    const onReviewUpdated = () => shopCatalogCache.clear();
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
    onQueryChange?.(search);
  }, [search, onQueryChange]);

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

  // Reset cleanly on shopId switch
  useEffect(() => {
    setFilterMeta(null);
    setSearchMeta(null);
    setCategoryId("");
    setSubCategoryId("");
    setSubSubCategoryId("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating(0);
    setInStock(false);
    setOnOffer(false);
    setTab("all");
    setSort("");
  }, [shopId]);

  // Cache search defaults once per shop
  useEffect(() => {
    if (!shopId) return;
    if (shopDefaultsCache.has(shopId)) {
      setDefaults(shopDefaultsCache.get(shopId));
      return;
    }
    fetchDataFromApi(`/api/go-market/grocery-shops/${shopId}/search-defaults`)
      .then((res) => {
        if (res?.success || res?.error === false) {
          const d = res.data || {};
          shopDefaultsCache.set(shopId, d);
          setDefaults(d);
        }
      })
      .catch(() => {});
  }, [shopId]);

  // Tab bar arrows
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
    ? `/api/go-market/grocery-shops/${shopId}/search`
    : `/api/go-market/grocery-shops/${shopId}/catalog`;

  const cacheKey = `${apiPath}|${tab}|${sort}|${appliedSearch}|${inStock}|${onOffer}|${categoryId}|${subCategoryId}|${subSubCategoryId}|${minPrice}|${maxPrice}|${minRating}`;

  const loadPage = useCallback(
    async (pageNum, append, bypassCache = false) => {
      if (!shopId) return;
      const seq = ++reqSeqRef.current;

      const currentReviewsVersion = getGoMarketReviewsVersion();
      if (!append && pageNum === 1 && !bypassCache) {
        const hit = shopCatalogCache.get(cacheKey);
        if (hit && hit.reviewsVersion === currentReviewsVersion && Date.now() - hit.at < CACHE_TTL_MS) {
          setProducts(hit.rows);
          if (hit.filterMeta) setFilterMeta(hit.filterMeta);
          setSearchMeta(hit.searchMeta || null);
          setTotalPages(hit.totalPages);
          setTotal(hit.total);
          if (hit.shop) {
            setShopData(hit.shop);
            onShop?.(hit.shop);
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
        ...(inStock ? { inStock: "true" } : {}),
        ...(onOffer ? { onOffer: "true" } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(subCategoryId ? { subCategoryId } : {}),
        ...(subSubCategoryId ? { subSubCategoryId } : {}),
        ...(minPrice ? { minPrice } : {}),
        ...(maxPrice ? { maxPrice } : {}),
        ...(minRating > 0 ? { minRating: String(minRating) } : {}),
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
          setProducts((prev) => {
            if (!append) return rows;
            const seen = new Set(prev.map((x) => String(x._id)));
            const fresh = rows.filter((x) => !seen.has(String(x._id)));
            return [...prev, ...fresh];
          });
          setTotalPages(nextTotalPages);
          setTotal(nextTotal);
          setPage(pageNum);
          if (res.shop) {
            setShopData(res.shop);
            onShop?.(res.shop);
          }
          if (!append && pageNum === 1) {
            shopCatalogCache.set(cacheKey, {
              at: Date.now(),
              reviewsVersion: currentReviewsVersion,
              rows,
              filterMeta: res.filterMeta || null,
              searchMeta: res.searchMeta || null,
              totalPages: nextTotalPages,
              total: nextTotal,
              shop: res.shop || null,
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
    [shopId, apiPath, searchMode, tab, sort, appliedSearch, inStock, onOffer, categoryId, subCategoryId, subSubCategoryId, minPrice, maxPrice, minRating, cacheKey],
  );

  // Single unified effect — search + filters + sort ALL compose cleanly!
  useEffect(() => {
    loadPage(1, false);
  }, [loadPage]);

  // Debounced search suggestions
  useEffect(() => {
    const q = search.trim();
    if (!shopId || !q) {
      setSuggestions({ suggestions: [], popularProducts: [] });
      setFocusedIdx(-1);
      return;
    }
    const t = setTimeout(() => {
      setSuggestionsLoading(true);
      fetchDataFromApi(`/api/go-market/grocery-shops/${shopId}/search-suggestions?q=${encodeURIComponent(q)}`)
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
  }, [shopId, search]);

  const hasMore = page < totalPages;
  const sentinelRef = useInfiniteScroll({
    enabled: true,
    hasMore: hasMore && !loadMoreError,
    loading: loading || loadingMore,
    onLoadMore: () => loadPage(page + 1, true),
    rootMargin: "520px 0px",
  });

  // Live Cart & Wishlist lookups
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

  const activeFilterCount = [
    categoryId,
    subCategoryId,
    subSubCategoryId,
    minPrice,
    maxPrice,
    inStock,
    onOffer,
    minRating > 0,
    appliedSearch,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setCategoryId("");
    setSubCategoryId("");
    setSubSubCategoryId("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating(0);
    setInStock(false);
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

  const subCatsForCategory = (filterMeta?.subCategories || []).filter(
    (sc) => !categoryId || String(sc.parentId || sc.categoryId) === String(categoryId),
  );
  const subSubCatsForSubCategory = (filterMeta?.subSubCategories || []).filter(
    (ssc) => !subCategoryId || String(ssc.subCategoryId) === String(subCategoryId),
  );

  const optionGroups = normalizeProductOptions(optionProduct?.productOptions || []);
  const getSelectedOptionData = () => {
    let price = Number(optionProduct?.price || 0);
    let oldPrice = optionProduct?.oldPrice || optionProduct?.mrp || optionProduct?.price || 0;
    optionGroups.forEach((opt) => {
      const key = opt.name || opt.label;
      const selectedLabel = quickSelections[key];
      const found = (opt.values || []).find((v) => v.label === selectedLabel || v.value === selectedLabel);
      if (found) {
        if (Number(found.price) > 0) price = Number(found.price);
        if (Number(found.oldPrice) > 0) oldPrice = Number(found.oldPrice);
      }
    });
    return { price, oldPrice };
  };
  const { price: quickPrice, oldPrice: quickOldPrice } = optionProduct ? getSelectedOptionData() : { price: 0, oldPrice: 0 };

  const addProductWithOptions = async (product, selectedOptions = {}, priceOverride = null, qty = 1) => {
    if (!isLogin) { toast.error("Please login first"); navigate("/login"); return; }
    if (shopData && shopData.isOpen === false) {
      toast.error("Shop is currently closed. You cannot add items to cart.");
      return;
    }
    const cartProduct = {
      _id: product._id,
      name: product.name,
      price: priceOverride ?? (product.discountPrice > 0 ? product.discountPrice : product.price),
      oldPrice: product.oldPrice || product.price,
      image: product.image,
      images: product.images || [product.image],
      countInStock: product.countInStock ?? product.stock ?? 99,
      rating: product.rating || product.averageRating || 0,
      brand: product.brand || "GoMarket",
      source: "goMarket",
      discount: product.discount,
      selectedOptions,
    };
    const pid = String(product._id);
    setAddingMap((m) => ({ ...m, [pid]: true }));
    try {
      await dispatch(addToCart({ product: cartProduct, userId: userData?._id, quantity: qty }));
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
      const res = await postData("/api/myList/add", {
        productTitle: product.name,
        image: product.image,
        rating: product.rating || product.averageRating || 0,
        price: product.discountPrice > 0 ? product.discountPrice : product.price,
        oldPrice: product.oldPrice || product.price,
        productId: product._id,
        brand: product.brand || "GoMarket",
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

  const isClosed = shopData && shopData.isOpen === false;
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
              placeholder="Search items, brands, 'milk under 50', 'atta', 'chai'…"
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
                    {suggestionsLoading && <div className="gmo-dd-section">Searching…</div>}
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
                        <div className="gmo-dd-section">Matching Products</div>
                        {suggestions.popularProducts.slice(0, 5).map((p) => (
                          <button
                            key={p._id}
                            type="button"
                            className="gmo-dd-row"
                            onMouseDown={() => { navigate(`/go-market/product/grocery/${p._id}`); setShowSuggestions(false); }}
                          >
                            <img className="gmo-dd-thumb" src={img(p.image)} alt={p.name} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: "#059669", fontWeight: 700 }}>₹{p.price}</div>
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
                        <div className="gmo-dd-section">🔥 Trending in this shop</div>
                        <div className="gmo-dd-chips">
                          {defaults.trendingSearches.map((item, idx) => (
                            <button key={idx} type="button" className="gmo-dd-chip pink" onMouseDown={() => applySuggestionSearch(item)}>{item}</button>
                          ))}
                        </div>
                      </>
                    )}
                    {defaults.popularProducts?.length > 0 && (
                      <>
                        <div className="gmo-dd-section">Popular Products</div>
                        {defaults.popularProducts.slice(0, 5).map((p) => (
                          <button
                            key={p._id}
                            type="button"
                            className="gmo-dd-row"
                            onMouseDown={() => { navigate(`/go-market/product/grocery/${p._id}`); setShowSuggestions(false); }}
                          >
                            <img className="gmo-dd-thumb" src={img(p.image)} alt={p.name} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                              <div style={{ fontSize: 11.5, color: "#059669", fontWeight: 700 }}>₹{p.price}</div>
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
          <button type="submit" className="gmo-search-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            {isSearchBusy ? (<><span className="gmo-spin" />Searching…</>) : "Search"}
          </button>
        </form>

        <div className="gmo-dock-controls">
          <select className="gmo-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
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

          <div className="gmo-view-toggle" role="group" aria-label="Product view">
            <button type="button" className={viewMode === "grid" ? "active" : ""} onClick={() => setViewMode("grid")} title="Grid view">▦</button>
            <button type="button" className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")} title="List view">☰</button>
          </div>
        </div>
      </div>

      {/* ── Horizontal Tabs + Dynamic Category Tabs (Hidden Scrollbar + Arrows) ── */}
      <div className="gmo-tabs-shell">
        {canLeft && <button type="button" className="gmo-tab-arrow left" onClick={() => tabsRef.current?.scrollBy({ left: -220, behavior: "smooth" })}>‹</button>}
        <div className="gmo-tabs-bar" ref={tabsRef} onScroll={syncTabArrows}>
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`gmo-tab${tab === t.key && !categoryId ? " active" : ""}`}
              style={{ "--cc": t.color }}
              onClick={() => { setTab(t.key); setCategoryId(""); setSubCategoryId(""); setSubSubCategoryId(""); }}
            >
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
          {(filterMeta?.categories || []).map((c) => (
            <button
              key={c._id}
              type="button"
              className={`gmo-tab${String(categoryId) === String(c._id) ? " active" : ""}`}
              style={{ "--cc": "#0ea5e9" }}
              onClick={() => {
                const next = String(categoryId) === String(c._id) ? "" : c._id;
                setCategoryId(next);
                setSubCategoryId("");
                setSubSubCategoryId("");
                setTab("all");
              }}
            >
              <span>🏷️</span>{c.name}
            </button>
          ))}
        </div>
        {canRight && <button type="button" className="gmo-tab-arrow right" onClick={() => tabsRef.current?.scrollBy({ left: 220, behavior: "smooth" })}>›</button>}
      </div>

      {/* ── Quick Filter Pills ── */}
      <div className="gmo-quick-strip">
        <button type="button" className={`gmo-qpill${inStock ? " active green" : ""}`} onClick={() => setInStock((p) => !p)}>✓ In Stock</button>
        <button type="button" className={`gmo-qpill${onOffer ? " active red" : ""}`} onClick={() => setOnOffer((p) => !p)}>🏷️ On Offer</button>
        <button type="button" className={`gmo-qpill${maxPrice === "99" ? " active indigo" : ""}`} onClick={() => { setMinPrice(""); setMaxPrice((p) => (p === "99" ? "" : "99")); }}>💸 Under ₹99</button>
        <button type="button" className={`gmo-qpill${maxPrice === "199" ? " active indigo" : ""}`} onClick={() => { setMinPrice(""); setMaxPrice((p) => (p === "199" ? "" : "199")); }}>💸 Under ₹199</button>
        <button type="button" className={`gmo-qpill${minRating >= 4 ? " active amber" : ""}`} onClick={() => setMinRating((r) => (r >= 4 ? 0 : 4))}>⭐ 4★ &amp; up</button>
        {activeFilterCount > 0 && (
          <button type="button" className="gmo-qpill clear" onClick={resetFilters}>✕ Clear {activeFilterCount} filter{activeFilterCount > 1 ? "s" : ""}</button>
        )}
      </div>

      {/* ── Expandable Filter Drawer ── */}
      {filterOpen && (
        <div className="gmo-filter-drawer">
          <div className="gmo-filter-grid">
            <select className="gmo-filter-input" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setSubCategoryId(""); setSubSubCategoryId(""); }}>
              <option value="">All categories</option>
              {(filterMeta?.categories || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select className="gmo-filter-input" value={subCategoryId} onChange={(e) => { setSubCategoryId(e.target.value); setSubSubCategoryId(""); }} disabled={!subCatsForCategory.length}>
              <option value="">All sub categories</option>
              {subCatsForCategory.map((sc) => <option key={sc._id} value={sc._id}>{sc.name}</option>)}
            </select>
            <select className="gmo-filter-input" value={subSubCategoryId} onChange={(e) => setSubSubCategoryId(e.target.value)} disabled={!subCategoryId}>
              <option value="">All sub-sub categories</option>
              {subSubCatsForSubCategory.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <input className="gmo-filter-input" type="number" placeholder="Min ₹" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
            <input className="gmo-filter-input" type="number" placeholder="Max ₹" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
            <select className="gmo-filter-input" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
              <option value={0}>Any rating</option>
              <option value={4}>4★ &amp; up</option>
              <option value={3}>3★ &amp; up</option>
              <option value={2}>2★ &amp; up</option>
            </select>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700 }}>
              <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> In stock only
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700 }}>
              <input type="checkbox" checked={onOffer} onChange={(e) => setOnOffer(e.target.checked)} /> Discounted offers only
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
            <span>💡 No exact match for “{searchMeta.query}” — showing popular products from this shop</span>
          ) : (
            <>
              <span>✨ {searchMeta.matchMode === "related" ? `Showing related products for “${searchMeta.query}”` : "Smart Search:"}</span>
              {searchMeta.correctedHint && <span>Matched “{searchMeta.correctedHint}”</span>}
              {searchMeta.parsedPriceMax && <span>Under ₹{searchMeta.parsedPriceMax}</span>}
              {searchMeta.parsedPriceMin && <span>Above ₹{searchMeta.parsedPriceMin}</span>}
            </>
          )}
        </div>
      )}

      {/* ── Search Loading Banner ── */}
      {isSearchBusy && (
        <div className="gmo-searching-banner" role="status" aria-live="polite">
          <span className="gmo-spin" />
          <span>Searching products for “{search.trim() || appliedSearch}”…</span>
        </div>
      )}

      {/* ── Result Bar ── */}
      <div className="gmo-result-bar">
        <span>
          {isFetchingResults ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#4f46e5" }}>
              <span className="gmo-spin" style={{ width: 12, height: 12 }} />
              {isSearchBusy ? "Searching products…" : "Loading products…"}
            </span>
          ) : (
            <><b>{total}</b> product{total !== 1 ? "s" : ""}{appliedSearch ? ` for “${appliedSearch}”` : ""}</>
          )}
        </span>
        <span style={{ fontSize: 11.5, color: "#059669", fontWeight: 700 }}>⚡ Express Store Delivery</span>
      </div>

      {/* ── Product Grid / List ── */}
      {isFetchingResults ? (
        <div className={viewMode === "list" ? "gmo-list" : "gmo-grid"}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="gmo-skel" style={{ height: viewMode === "list" ? 132 : 290 }} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="gmp-empty" style={{ background: "#fff", borderRadius: 12, border: "1.5px dashed #cbd5e1", marginTop: 10 }}>
          <span className="gmp-empty-icon">📦</span>
          <p style={{ fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>No products match your search/filters</p>
          {activeFilterCount > 0 && (
            <button type="button" className="gmo-search-btn" onClick={resetFilters}>Reset All Filters</button>
          )}
        </div>
      ) : (
        <div className={viewMode === "list" ? "gmo-list" : "gmo-grid"}>
          {products.map((p) => {
            const sellingPrice = p.price || 0;
            const mrp = p.oldPrice || p.mrp || p.price;
            const hasDiscount = mrp > sellingPrice && sellingPrice > 0;
            const discountPct = p.discount || (hasDiscount ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0);
            const saveAmount = hasDiscount ? mrp - sellingPrice : 0;
            const rating = Number(p.rating || p.averageRating || 0);
            const reviewCount = p.reviewCount || p.totalReviews || 0;
            const wished = wishlistSet.has(String(p._id));
            const inCartQty = cartQtyMap.get(String(p._id)) || 0;
            const outOfStock = p.stock === 0;

            return (
              <Link
                to={`/go-market/product/grocery/${p._id}`}
                className={`gmo-card${viewMode === "list" ? " is-list" : ""}`}
                key={p._id}
              >
                <div className="gmo-card__media">
                  <img src={img(p.image)} alt={p.name} loading="lazy" />
                  {discountPct > 0 && <span className="gmo-card__discount">{discountPct}% OFF</span>}
                  <button
                    type="button"
                    className={`gmo-card__wish${wished ? " active" : ""}`}
                    onClick={(e) => handleQuickWishlist(e, p)}
                    disabled={Boolean(wishlistBusyMap[String(p._id)])}
                    aria-busy={Boolean(wishlistBusyMap[String(p._id)])}
                    aria-label="Toggle wishlist"
                  >
                    {wishlistBusyMap[String(p._id)] ? (
                      <span className="gmo-spin--current" style={{ width: 13, height: 13 }} />
                    ) : wished ? (
                      "♥"
                    ) : (
                      "♡"
                    )}
                  </button>
                  {outOfStock && <div className="gmo-card__oos">Out of Stock</div>}
                </div>

                <div className="gmo-card__body">
                  {p.brand && <div className="gmo-card__brand">{p.brand}</div>}
                  <div className="gmo-card__title">{p.name}</div>
                  {p.description && <div className="gmo-card__desc">{p.description}</div>}
                  {rating > 0 && (
                    <div className="gmo-card__rating">
                      ★ {rating.toFixed(1)}{reviewCount > 0 ? ` (${reviewCount})` : ""}
                    </div>
                  )}
                  <div className="gmo-card__prices">
                    <span className="gmo-card__price">₹{sellingPrice}</span>
                    {hasDiscount && <del className="gmo-card__mrp">₹{mrp}</del>}
                    {saveAmount > 0 && <span className="gmo-card__save">Save ₹{saveAmount}</span>}
                  </div>
                  <div className="gmo-card__foot">
                    <span className="gmo-card__stock" style={{ color: outOfStock ? "#dc2626" : "#059669" }}>
                      {outOfStock ? "✕ Out of stock" : `✓ ${p.stock} left`}
                    </span>
                    <button
                      type="button"
                      className={`gmo-add-btn${inCartQty > 0 ? " in-cart" : ""}`}
                      onClick={(e) => handleQuickAdd(e, p)}
                      disabled={isClosed || outOfStock || Boolean(addingMap[String(p._id)])}
                      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 74 }}
                    >
                      {addingMap[String(p._id)] ? (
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
          aria-label={`Select options for ${optionProduct.name}`}
          onClick={() => setOptionProduct(null)}
        >
          <div className="gmo-opt-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="gmo-opt-rainbow" />
            <div className="gmo-opt-head">
              {optionProduct.image && (
                <img src={img(optionProduct.image)} alt={optionProduct.name} className="gmo-opt-thumb" />
              )}
              <div className="gmo-opt-meta">
                {optionProduct.brand && <div className="gmo-card__brand">{optionProduct.brand}</div>}
                <h3 className="gmo-opt-title">{optionProduct.name}</h3>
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
                      const optOldPrice = Number(v.oldPrice) > 0 ? Number(v.oldPrice) : (optionProduct.oldPrice || optionProduct.mrp || optionProduct.price);
                      const active = quickSelections[opt.name || opt.label] === (v.label || v.value);
                      return (
                        <button
                          key={v.value || v.label}
                          type="button"
                          className={`gmo-opt-chip${active ? " active" : ""}`}
                          onClick={() => setQuickSelections((prev) => ({ ...prev, [opt.name || opt.label]: v.label || v.value }))}
                        >
                          <span className="gmo-opt-chip__top">
                            <span>{v.label}</span>
                            {active && <span style={{ color: "#4f46e5" }}>✓</span>}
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
                  disabled={optionProduct.stock > 0 && optionQty >= optionProduct.stock}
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
                className="gmo-opt-cta"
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
        loadedCount={products.length}
        totalCount={total}
        itemLabel="products"
        viewMode={viewMode}
        variant="indigo"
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
};

export default GoMarketShopCatalog;
