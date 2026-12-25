import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Sidebar } from "../../components/Sidebar";
import ProductItem, { ProductItemList } from "../../components/ProductItem";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useAppContext } from "../../hooks/useAppContext";
import { MdTune, MdClose, MdKeyboardArrowDown } from "react-icons/md";
import { HiViewGrid, HiViewList } from "react-icons/hi";
import { FiShare2, FiArrowUp } from "react-icons/fi";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useInfiniteScroll } from "../GoMarket/hooks/useInfiniteScroll";
import InfiniteScrollFooter from "../GoMarket/InfiniteScrollFooter";
import "../GoMarket/outlet-enhanced.css";

/* ══════════════════════════════════════════════════════════════════
   HELPERS — URL parsing & category lookup
══════════════════════════════════════════════════════════════════ */
const parseList = (params, key) => {
  const raw = params.get(key);
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
};

const parseNullableNum = (params, key) => {
  const raw = params.get(key);
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};

const findCategoryName = (cats = [], { catId, subCatId, thirdLavelCatId }) => {
  if (!Array.isArray(cats) || cats.length === 0) return "";
  for (const main of cats) {
    if (thirdLavelCatId) {
      for (const sub of main?.children || []) {
        for (const third of sub?.children || []) {
          if (String(third?._id) === String(thirdLavelCatId)) return third?.name || "";
        }
      }
    }
    if (subCatId) {
      for (const sub of main?.children || []) {
        if (String(sub?._id) === String(subCatId)) return sub?.name || "";
      }
    }
    if (catId && String(main?._id) === String(catId)) return main?.name || "";
  }
  return "";
};

const SORT_OPTIONS = [
  { value: "bestseller", label: "🏆 Best Seller" },
  { value: "latest",     label: "🆕 Latest" },
  { value: "popular",    label: "⭐ Most Popular" },
  { value: "featured",   label: "🎖️ Featured" },
  { value: "priceAsc",   label: "💰 Price: Low → High" },
  { value: "priceDesc",  label: "💰 Price: High → Low" },
  { value: "nameAsc",    label: "🔤 Name: A → Z" },
  { value: "nameDesc",   label: "🔤 Name: Z → A" },
];

/* ══════════════════════════════════════════════════════════════════
   CSS — Ultra-clean single-line desktop top bar (8px–10px corners)
══════════════════════════════════════════════════════════════════ */
const CSS = `
  .pl-root { background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%); min-height: 100vh; }
  .pl-root * { font-family: 'DM Sans', 'Outfit', system-ui, sans-serif; box-sizing: border-box; }

  @keyframes pl-cardIn {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes pl-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  @keyframes pl-progress {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(300%); }
  }

  /* ── Single-Line Compact Sticky Top Bar (scroll-down hide / scroll-up show) ── */
  .pl-toolbar {
    position: sticky;
    top: 66px;
    z-index: 95;
    margin-bottom: 14px;
    transition: transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.22s ease;
    will-change: transform, opacity;
  }
  .pl-toolbar.pl-tb-show {
    transform: translateY(0);
    opacity: 1;
    pointer-events: auto;
  }
  .pl-toolbar.pl-tb-hide {
    transform: translateY(-130%);
    opacity: 0;
    pointer-events: none;
  }
  .pl-toolbar-inner {
    background: rgba(255, 255, 255, 0.97);
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    box-shadow: 0 6px 18px -14px rgba(15, 23, 42, 0.22);
    backdrop-filter: blur(12px);
    overflow: hidden;
  }
  .pl-topbar-accent {
    height: 3px;
    width: 100%;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981, #0ea5e9);
  }
  .pl-loadbar {
    height: 3px;
    width: 100%;
    background: #e2e8f0;
    overflow: hidden;
  }
  .pl-loadbar-inner {
    height: 100%;
    width: 42%;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981);
    animation: pl-progress 1s ease-in-out infinite;
  }

  .pl-tb-row1 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 48px;
    padding: 7px 12px;
  }
  .pl-tb-left {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .pl-tb-title {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.015em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pl-count-pill {
    display: inline-flex;
    align-items: center;
    padding: 3px 9px;
    border-radius: 4px;
    font-size: 11.5px;
    font-weight: 700;
    color: #3730a3;
    background: #eef2ff;
    border: 1px solid #c7d2fe;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .pl-filter-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 12px;
    background: linear-gradient(135deg, #0f172a, #312e81);
    color: #ffffff;
    border: none;
    border-radius: 5px;
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
    flex-shrink: 0;
  }
  .pl-badge {
    min-width: 17px;
    height: 17px;
    padding: 0 5px;
    border-radius: 3px;
    background: linear-gradient(135deg, #f59e0b, #ec4899);
    color: #fff;
    font-size: 10px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .pl-tb-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 1;
    min-width: 0;
  }
  .pl-icon-btn,
  .pl-vbtn {
    width: 34px;
    height: 34px;
    border-radius: 5px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    color: #475569;
    cursor: pointer;
    transition: all 0.14s ease;
    flex-shrink: 0;
  }
  .pl-icon-btn:hover,
  .pl-vbtn:hover { color: #0f172a; border-color: #cbd5e1; background: #ffffff; }
  .pl-vbtn.pl-vact {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #ffffff;
    border-color: transparent;
  }

  .pl-sort-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 34px;
    padding: 0 10px;
    max-width: 195px;
    min-width: 0;
    background: #f8fafc;
    color: #0f172a;
    border: 1px solid #e2e8f0;
    border-radius: 5px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    transition: all 0.14s ease;
  }
  .pl-sort-btn:hover { background: #ffffff; border-color: #6366f1; }
  .pl-sort-icon { transition: transform 0.2s ease; }
  .pl-sort-btn.pl-sort-open .pl-sort-icon { transform: rotate(180deg); }

  .pl-menu .MuiPaper-root {
    border-radius: 6px !important;
    border: 1px solid #e2e8f0 !important;
    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14) !important;
    min-width: 205px !important;
    margin-top: 6px !important;
  }
  .pl-menu .MuiMenuItem-root {
    font-size: 13px !important;
    font-weight: 600 !important;
    padding: 9px 14px !important;
  }
  .pl-menu .MuiMenuItem-root.Mui-selected {
    background: #eef2ff !important;
    color: #3730a3 !important;
    font-weight: 800 !important;
  }

  /* ── Mobile-only active filter pills ── */
  .pl-tb-row2 {
    padding: 6px 12px 8px;
    border-top: 1px solid #f1f5f9;
    background: #fafaff;
  }
  .pl-pills {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .pl-pills::-webkit-scrollbar { display: none; }
  .pl-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 26px;
    padding: 0 9px;
    border-radius: 4px;
    background: #eef2ff;
    color: #3730a3;
    border: 1px solid #c7d2fe;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .pl-pill-clear { background: #fff1f2; color: #be123c; border-color: #fecdd3; }

  /* ── Smooth Card Grid & Scroll Anchoring ── */
  .pl-grid {
    display: grid;
    gap: 14px;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    width: 100%;
    overflow-anchor: auto;
  }
  .pl-grid.pl-list { grid-template-columns: 1fr; gap: 12px; }
  .pl-item {
    width: 100%;
    min-width: 0;
    display: flex;
    animation: pl-cardIn 0.26s ease-out both;
    will-change: transform, opacity;
  }
  .pl-item > * { width: 100%; }

  @media (max-width: 1380px) { .pl-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 1024px) { .pl-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 640px) {
    .pl-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 10px; }
    .pl-grid.pl-list { grid-template-columns: 1fr !important; gap: 12px; }
    .pl-tb-title { font-size: 14px; }
  }

  /* ── Initial Shimmer Skeletons ── */
  .pl-skel-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 5px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .pl-skel-card.is-list { flex-direction: row; height: 168px; }
  .pl-skel-media {
    width: 100%;
    aspect-ratio: 1 / 1;
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%;
    animation: pl-shimmer 1.25s infinite linear;
  }
  .pl-skel-card.is-list .pl-skel-media { width: 170px; aspect-ratio: auto; height: 100%; flex-shrink: 0; }
  .pl-skel-body { padding: 11px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
  .pl-skel-line {
    height: 11px;
    border-radius: 4px;
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%;
    animation: pl-shimmer 1.25s infinite linear;
  }

  /* ── Empty State ── */
  .pl-empty {
    grid-column: 1 / -1;
    background: #ffffff;
    border: 1.5px dashed #cbd5e1;
    border-radius: 6px;
    padding: 54px 22px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .pl-empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
    justify-content: center;
  }
  .pl-reset-btn {
    height: 36px;
    padding: 0 16px;
    border-radius: 5px;
    border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #fff;
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .pl-explore-btn {
    height: 36px;
    padding: 0 16px;
    border-radius: 5px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #0f172a;
    font-size: 12.5px;
    font-weight: 700;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
  }

  /* ── Back to Top ── */
  .pl-scroll-top {
    position: fixed;
    right: 18px;
    bottom: 24px;
    z-index: 90;
    width: 40px;
    height: 40px;
    border-radius: 6px;
    border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #ffffff;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 10px 24px -8px rgba(79, 70, 229, 0.72);
    transition: transform 0.16s ease;
  }
  .pl-scroll-top:hover { transform: translateY(-2px); }

  /* ── Responsive Sidebar / Full-Screen Animated Filter Dialog ── */
  .pl-sidebar-wrap {
    width: 23%;
    flex-shrink: 0;
  }
  .pl-filter-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1249;
    background: rgba(15, 23, 42, 0.58);
    backdrop-filter: blur(4px);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.28s ease;
  }
  .pl-filter-backdrop.is-open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
  @media (max-width: 1023px) {
    .pl-sidebar-wrap {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100dvh;
      max-height: 100dvh;
      z-index: 1250;
      display: flex;
      flex-direction: column;
      background: #ffffff;
      padding: 0;
      border-radius: 0;
      overflow: hidden;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: translate3d(0, 26px, 0) scale(0.95);
      transform-origin: center center;
      transition:
        transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.25s cubic-bezier(0.22, 1, 0.36, 1),
        visibility 0.25s ease;
      will-change: transform, opacity;
    }
    .pl-sidebar-wrap.is-open {
      transform: translate3d(0, 0, 0) scale(1);
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .pl-sidebar-wrap .sb-root.sidebar {
      height: 100% !important;
      max-height: 100% !important;
      padding: 0 !important;
      overflow: hidden !important;
      display: flex;
      flex-direction: column;
    }
    .pl-sidebar-wrap .sb-card {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      border-radius: 0 !important;
      border: none !important;
      box-shadow: none !important;
    }
    .pl-sidebar-wrap .sb-rainbow,
    .pl-sidebar-wrap .sb-hero,
    .pl-sidebar-wrap .sb-quick-strip,
    .pl-sidebar-wrap .sb-chips-wrap,
    .pl-sidebar-wrap .sb-actions {
      flex-shrink: 0;
    }
    .pl-sidebar-wrap .sidebarFiltersScroll {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      max-height: none !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
    }
    .pl-sidebar-wrap .sb-actions {
      padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important;
    }
    .pl-sidebar-wrap .sb-cancel-btn {
      display: none !important;
    }
  }

  @media (max-width: 991px) {
    .pl-toolbar { top: 58px; z-index: 94; }
    .container { padding-left: 10px !important; padding-right: 10px !important; }
  }
  @media (max-width: 639px) {
    .pl-tb-row1 { gap: 6px; padding: 7px 9px; }
    .pl-tb-left { gap: 6px; flex-shrink: 0; }
    .pl-tb-right { gap: 5px; }
    .pl-filter-btn { padding: 0 9px; font-size: 12px; height: 32px; }
    .pl-vbtn { width: 32px; height: 32px; }
    .pl-sort-btn { max-width: 132px; height: 32px; padding: 0 8px; font-size: 11.5px; }
  }
`;

function useScrollDir(threshold = 80) {
  const [dir, setDir] = useState("up");
  const lastY = useRef(typeof window !== "undefined" ? window.scrollY : 0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const diff = y - lastY.current;
      if (Math.abs(diff) < 8) return;
      if (y <= threshold) setDir("up");
      else setDir(diff > 0 ? "down" : "up");
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return dir;
}

const ProductListing = () => {
  const context = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const scrollDir = useScrollDir(80);

  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);

  const [anchorEl, setAnchorEl] = useState(null);
  const [productsData, setProductsData] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const initialSort = SORT_OPTIONS.find((o) => o.value === initialParams.get("sort")) || SORT_OPTIONS[0];
  const [selectedSortType, setSelectedSortType] = useState(initialSort.value);
  const [selectedSortVal, setSelectedSortVal] = useState(initialSort.label);

  // Hydrate ALL filters directly from URL on initial mount
  const [selectedBrands, setSelectedBrands] = useState(() => parseList(initialParams, "brands"));
  const [selectedSizes, setSelectedSizes] = useState(() => parseList(initialParams, "sizes"));
  const [selectedProductTypes, setSelectedProductTypes] = useState(() => parseList(initialParams, "types"));
  const [selectedPriceRanges, setSelectedPriceRanges] = useState(() => parseList(initialParams, "priceRanges"));
  const [selectedMinPrice, setSelectedMinPrice] = useState(() => parseNullableNum(initialParams, "minPrice"));
  const [selectedMaxPrice, setSelectedMaxPrice] = useState(() => parseNullableNum(initialParams, "maxPrice"));
  const [selectedSaleOnly, setSelectedSaleOnly] = useState(() => initialParams.get("sale") === "1");
  const [selectedStockStatus, setSelectedStockStatus] = useState(() => initialParams.get("stock") || "all");
  const [selectedDiscountRanges, setSelectedDiscountRanges] = useState(() => parseList(initialParams, "discount"));
  const [selectedWeights, setSelectedWeights] = useState(() => parseList(initialParams, "weights"));
  const [selectedRamOptions, setSelectedRamOptions] = useState(() => parseList(initialParams, "ram"));
  const [selectedColors, setSelectedColors] = useState(() => parseList(initialParams, "colors"));
  const [selectedRatingBands, setSelectedRatingBands] = useState(() => parseList(initialParams, "rating"));
  const [viewMode, setViewMode] = useState(() => (initialParams.get("view") === "list" ? "list" : "grid"));
  const [showScrollTop, setShowScrollTop] = useState(false);

  const open = Boolean(anchorEl);
  const toolbarHidden = scrollDir === "down" && !open;
  const didMountRef = useRef(false);

  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const catId = queryParams.get("catId") || "";
  const subCatId = queryParams.get("subCatId") || "";
  const thirdLavelCatId = queryParams.get("thirdLavelCatId") || "";
  const urlCatName = queryParams.get("catName") || "";

  const pageTitle = useMemo(
    () =>
      findCategoryName(context?.catData || [], { catId, subCatId, thirdLavelCatId }) ||
      urlCatName ||
      "All Products",
    [context?.catData, catId, subCatId, thirdLavelCatId, urlCatName],
  );

  const hasCustomPrice =
    (selectedMinPrice !== null && selectedMinPrice > 0) ||
    (selectedMaxPrice !== null && selectedMaxPrice < 60000);

  const activeFiltersCount = useMemo(
    () =>
      selectedBrands.length +
      selectedSizes.length +
      selectedProductTypes.length +
      selectedPriceRanges.length +
      (hasCustomPrice ? 1 : 0) +
      (selectedSaleOnly ? 1 : 0) +
      (selectedStockStatus !== "all" ? 1 : 0) +
      selectedDiscountRanges.length +
      selectedWeights.length +
      selectedRamOptions.length +
      selectedColors.length +
      selectedRatingBands.length,
    [
      selectedBrands, selectedSizes, selectedProductTypes, selectedPriceRanges,
      hasCustomPrice, selectedSaleOnly, selectedStockStatus, selectedDiscountRanges,
      selectedWeights, selectedRamOptions, selectedColors, selectedRatingBands,
    ],
  );

  const updateUrl = useCallback(
    (overrides = {}) => {
      const params = new URLSearchParams(location.search);
      const B = overrides.brands ?? selectedBrands;
      const Si = overrides.sizes ?? selectedSizes;
      const T = overrides.types ?? selectedProductTypes;
      const W = overrides.weights ?? selectedWeights;
      const R = overrides.ram ?? selectedRamOptions;
      const P = overrides.priceRanges ?? selectedPriceRanges;
      const C = overrides.colors ?? selectedColors;
      const St = overrides.stock ?? selectedStockStatus;
      const Sa = overrides.sale ?? selectedSaleOnly;
      const D = overrides.discount ?? selectedDiscountRanges;
      const Ra = overrides.rating ?? selectedRatingBands;
      const MinP = overrides.minPrice !== undefined ? overrides.minPrice : selectedMinPrice;
      const MaxP = overrides.maxPrice !== undefined ? overrides.maxPrice : selectedMaxPrice;
      const Sort = overrides.sort ?? selectedSortType;
      const View = overrides.view ?? viewMode;

      params.set("page", String(overrides.page ?? 1));
      B.length ? params.set("brands", B.join(",")) : params.delete("brands");
      Si.length ? params.set("sizes", Si.join(",")) : params.delete("sizes");
      T.length ? params.set("types", T.join(",")) : params.delete("types");
      W.length ? params.set("weights", W.join(",")) : params.delete("weights");
      R.length ? params.set("ram", R.join(",")) : params.delete("ram");
      P.length ? params.set("priceRanges", P.join(",")) : params.delete("priceRanges");
      C.length ? params.set("colors", C.join(",")) : params.delete("colors");
      St !== "all" ? params.set("stock", St) : params.delete("stock");
      Sa ? params.set("sale", "1") : params.delete("sale");
      D.length ? params.set("discount", D.join(",")) : params.delete("discount");
      Ra.length ? params.set("rating", Ra.join(",")) : params.delete("rating");
      MinP !== null && MinP > 0 ? params.set("minPrice", String(MinP)) : params.delete("minPrice");
      MaxP !== null && MaxP < 60000 ? params.set("maxPrice", String(MaxP)) : params.delete("maxPrice");
      Sort && Sort !== "bestseller" ? params.set("sort", Sort) : params.delete("sort");
      View === "list" ? params.set("view", "list") : params.delete("view");

      navigate(`${location.pathname}?${params.toString()}`, { replace: true });
    },
    [
      location, navigate, selectedBrands, selectedSizes, selectedProductTypes,
      selectedWeights, selectedRamOptions, selectedPriceRanges, selectedColors,
      selectedStockStatus, selectedSaleOnly, selectedDiscountRanges, selectedRatingBands,
      selectedMinPrice, selectedMaxPrice, selectedSortType, viewMode,
    ],
  );

  useEffect(() => {
    setPage(1);
    setLoadMoreError(false);
  }, [catId, subCatId, thirdLavelCatId]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setPage(1);
    setLoadMoreError(false);
    updateUrl({ page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedBrands, selectedSizes, selectedProductTypes, selectedWeights,
    selectedRamOptions, selectedPriceRanges, selectedColors, selectedStockStatus,
    selectedSaleOnly, selectedDiscountRanges, selectedRatingBands,
    selectedMinPrice, selectedMaxPrice,
  ]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!context?.openFilter) return;
    const shouldLock = window.innerWidth < 1024;
    const prevOverflow = document.body.style.overflow;
    if (shouldLock) {
      document.body.style.overflow = "hidden";
    }
    const onKeyDown = (e) => {
      if (e.key === "Escape") context?.setOpenFilter?.(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        context?.setOpenFilter?.(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      if (shouldLock) {
        document.body.style.overflow = prevOverflow;
      }
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context?.openFilter]);

  useEffect(() => {
    return () => {
      context?.setOpenFilter?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSortBy = useCallback(
    (sortType, label) => {
      setSelectedSortType(sortType);
      setSelectedSortVal(label);
      setAnchorEl(null);
      setPage(1);
      setLoadMoreError(false);
      updateUrl({ page: 1, sort: sortType });
    },
    [updateUrl],
  );

  const handleViewMode = useCallback(
    (next) => {
      setViewMode(next);
      updateUrl({ page: 1, view: next });
    },
    [updateUrl],
  );

  const resetAllFilters = useCallback(() => {
    setSelectedBrands([]);
    setSelectedSizes([]);
    setSelectedProductTypes([]);
    setSelectedPriceRanges([]);
    setSelectedMinPrice(null);
    setSelectedMaxPrice(null);
    setSelectedSaleOnly(false);
    setSelectedStockStatus("all");
    setSelectedDiscountRanges([]);
    setSelectedWeights([]);
    setSelectedRamOptions([]);
    setSelectedColors([]);
    setSelectedRatingBands([]);
  }, []);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${pageTitle} | ZeeDaddy`, url });
        return;
      }
    } catch { /* fallback to clipboard */ }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Page link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const filteredProducts = Array.isArray(productsData?.products) ? productsData.products : [];
  const effectiveTotal = Number(totalProducts || productsData?.totalProducts || productsData?.total || filteredProducts.length);
  const hasMore =
    page < totalPages &&
    filteredProducts.length > 0 &&
    (effectiveTotal <= 0 || filteredProducts.length < effectiveTotal);

  const handleLoadMore = useCallback(() => {
    if (isLoading || loadingMore || !hasMore) return;
    setLoadMoreError(false);
    setPage((p) => (p < totalPages ? p + 1 : p));
  }, [isLoading, loadingMore, hasMore, totalPages]);

  const handleRetryLoadMore = useCallback(() => {
    setLoadMoreError(false);
    setRetryKey((k) => k + 1);
  }, []);

  const sentinelRef = useInfiniteScroll({
    enabled: true,
    hasMore: hasMore && !loadMoreError,
    loading: isLoading || loadingMore,
    onLoadMore: handleLoadMore,
    rootMargin: "900px 0px",
  });

  const filterPills = useMemo(() => {
    const pills = [];
    selectedBrands.forEach((b) => pills.push({ label: b, clear: () => setSelectedBrands((p) => p.filter((x) => x !== b)) }));
    selectedSizes.forEach((s) => pills.push({ label: `Size: ${s}`, clear: () => setSelectedSizes((p) => p.filter((x) => x !== s)) }));
    selectedProductTypes.forEach((t) => pills.push({ label: t, clear: () => setSelectedProductTypes((p) => p.filter((x) => x !== t)) }));
    selectedColors.forEach((c) => pills.push({ label: c, clear: () => setSelectedColors((p) => p.filter((x) => x !== c)) }));
    selectedWeights.forEach((w) => pills.push({ label: w, clear: () => setSelectedWeights((p) => p.filter((x) => x !== w)) }));
    selectedRamOptions.forEach((r) => pills.push({ label: `RAM: ${r}`, clear: () => setSelectedRamOptions((p) => p.filter((x) => x !== r)) }));
    selectedPriceRanges.forEach((pr) => pills.push({ label: `₹${pr}`, clear: () => setSelectedPriceRanges((p) => p.filter((x) => x !== pr)) }));
    if (hasCustomPrice) {
      const minLbl = Number(selectedMinPrice || 0).toLocaleString("en-IN");
      const maxLbl = Number(selectedMaxPrice ?? 60000).toLocaleString("en-IN");
      pills.push({
        label: selectedMinPrice === 0 || selectedMinPrice === null ? `Under ₹${maxLbl}` : `₹${minLbl}–₹${maxLbl}`,
        clear: () => {
          setSelectedMinPrice(null);
          setSelectedMaxPrice(null);
        },
      });
    }
    selectedDiscountRanges.forEach((d) => pills.push({ label: `${d}%+ Off`, clear: () => setSelectedDiscountRanges((p) => p.filter((x) => x !== d)) }));
    selectedRatingBands.forEach((rb) => pills.push({ label: `★ ${rb}+`, clear: () => setSelectedRatingBands((p) => p.filter((x) => x !== rb)) }));
    if (selectedSaleOnly) pills.push({ label: "On Sale", clear: () => setSelectedSaleOnly(false) });
    if (selectedStockStatus !== "all") {
      pills.push({
        label: selectedStockStatus === "inStock" ? "In Stock" : "Out of Stock",
        clear: () => setSelectedStockStatus("all"),
      });
    }
    return pills;
  }, [
    selectedBrands, selectedSizes, selectedProductTypes, selectedColors,
    selectedWeights, selectedRamOptions, selectedPriceRanges, selectedDiscountRanges,
    selectedRatingBands, selectedSaleOnly, selectedStockStatus,
    hasCustomPrice, selectedMinPrice, selectedMaxPrice,
  ]);

  const useListCards = viewMode === "list" && (context?.windowWidth || 1200) >= 640;

  return (
    <div className="pl-root">
      <style>{CSS}</style>

      <section style={{ padding: "12px 0 56px" }}>
        <div className="container" style={{ display: "flex", gap: "18px", alignItems: "flex-start" }}>

          {/* ══ SIDEBAR (natural full height on desktop, full-screen dialog on mobile/tablet) ══ */}
          <div
            className={`pl-sidebar-wrap${context?.openFilter ? " is-open" : ""}`}
            role={context?.openFilter ? "dialog" : undefined}
            aria-modal={context?.openFilter ? "true" : undefined}
            aria-label="Filter products"
          >
            <Sidebar
              productsData={productsData}
              setProductsData={setProductsData}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
              page={page}
              infiniteScroll={true}
              setLoadingMore={setLoadingMore}
              setLoadMoreError={setLoadMoreError}
              retryKey={retryKey}
              setTotalPages={setTotalPages}
              setTotalProducts={setTotalProducts}
              selectedBrands={selectedBrands}
              setSelectedBrands={setSelectedBrands}
              selectedSizes={selectedSizes}
              setSelectedSizes={setSelectedSizes}
              selectedProductTypes={selectedProductTypes}
              setSelectedProductTypes={setSelectedProductTypes}
              selectedPriceRanges={selectedPriceRanges}
              setSelectedPriceRanges={setSelectedPriceRanges}
              selectedMinPrice={selectedMinPrice}
              setSelectedMinPrice={setSelectedMinPrice}
              selectedMaxPrice={selectedMaxPrice}
              setSelectedMaxPrice={setSelectedMaxPrice}
              selectedSaleOnly={selectedSaleOnly}
              setSelectedSaleOnly={setSelectedSaleOnly}
              selectedStockStatus={selectedStockStatus}
              setSelectedStockStatus={setSelectedStockStatus}
              selectedDiscountRanges={selectedDiscountRanges}
              setSelectedDiscountRanges={setSelectedDiscountRanges}
              selectedWeights={selectedWeights}
              setSelectedWeights={setSelectedWeights}
              selectedRamOptions={selectedRamOptions}
              setSelectedRamOptions={setSelectedRamOptions}
              selectedColors={selectedColors}
              setSelectedColors={setSelectedColors}
              selectedRatingBands={selectedRatingBands}
              setSelectedRatingBands={setSelectedRatingBands}
              selectedSortType={selectedSortType}
              activeFiltersCount={activeFiltersCount}
              onResetAllFilters={resetAllFilters}
            />
          </div>

          {/* Mobile/tablet filter dialog backdrop (always mounted for smooth fade out) */}
          <div
            className={`pl-filter-backdrop lg:!hidden${context?.openFilter ? " is-open" : ""}`}
            onClick={() => context?.setOpenFilter?.(false)}
            aria-hidden="true"
          />

          {/* ══ RIGHT CONTENT ══ */}
          <div style={{ flex: 1, minWidth: 0 }}>

            {/* ── Ultra-Clean Single-Line Top Bar (scroll down hides, scroll up shows) ── */}
            <div className={`pl-toolbar ${toolbarHidden ? "pl-tb-hide" : "pl-tb-show"}`}>
              <div className="pl-toolbar-inner">
                {isLoading ? (
                  <div className="pl-loadbar" aria-label="Loading products">
                    <div className="pl-loadbar-inner" />
                  </div>
                ) : (
                  <div className="pl-topbar-accent" />
                )}

                <div className="pl-tb-row1">
                  <div className="pl-tb-left">
                    {/* Mobile-only Filters trigger (Desktop already shows left Sidebar) */}
                    <button
                      type="button"
                      className="pl-filter-btn lg:!hidden"
                      onClick={() => context?.setOpenFilter(true)}
                    >
                      <MdTune size={15} />
                      <span>Filters</span>
                      {activeFiltersCount > 0 && <span className="pl-badge">{activeFiltersCount}</span>}
                    </button>

                    <h1 className="pl-tb-title hidden sm:block">{pageTitle}</h1>

                    {!isLoading && (
                      <span className="pl-count-pill hidden sm:!inline-flex">
                        {filteredProducts.length > 0 && effectiveTotal > filteredProducts.length
                          ? `${filteredProducts.length} / ${effectiveTotal.toLocaleString("en-IN")}`
                          : `${effectiveTotal.toLocaleString("en-IN")} item${effectiveTotal === 1 ? "" : "s"}`}
                      </span>
                    )}
                  </div>

                  <div className="pl-tb-right">
                    <button
                      type="button"
                      className={`pl-vbtn${viewMode === "grid" ? " pl-vact" : ""}`}
                      onClick={() => handleViewMode("grid")}
                      title="Grid view"
                      aria-label="Grid view"
                    >
                      <HiViewGrid size={15} />
                    </button>
                    <button
                      type="button"
                      className={`pl-vbtn${viewMode === "list" ? " pl-vact" : ""}`}
                      onClick={() => handleViewMode("list")}
                      title="Single column view"
                      aria-label="Single column view"
                    >
                      <HiViewList size={15} />
                    </button>

                    <button
                      type="button"
                      id="sort-btn"
                      className={`pl-sort-btn${open ? " pl-sort-open" : ""}`}
                      onClick={(e) => setAnchorEl(e.currentTarget)}
                    >
                      <span style={{ fontSize: 11, color: "#64748b", flexShrink: 0 }} className="hidden md:inline">Sort:</span>
                      <span style={{ maxWidth: 118, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {selectedSortVal}
                      </span>
                      <MdKeyboardArrowDown className="pl-sort-icon" size={16} style={{ color: "#64748b", flexShrink: 0 }} />
                    </button>

                    <button
                      type="button"
                      className="pl-icon-btn hidden sm:!inline-flex"
                      onClick={handleShare}
                      title="Share page"
                      aria-label="Share page"
                    >
                      <FiShare2 size={14} />
                    </button>

                    <Menu
                      id="sort-menu"
                      anchorEl={anchorEl}
                      open={open}
                      onClose={() => setAnchorEl(null)}
                      className="pl-menu"
                      MenuListProps={{ "aria-labelledby": "sort-btn" }}
                      transformOrigin={{ horizontal: "right", vertical: "top" }}
                      anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <MenuItem
                          key={opt.value}
                          selected={selectedSortType === opt.value}
                          onClick={() => handleSortBy(opt.value, opt.label)}
                        >
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Menu>
                  </div>
                </div>

                {/* Mobile-only active filter pills (desktop already has chips in left Sidebar) */}
                {filterPills.length > 0 && (
                  <div className="pl-tb-row2 lg:!hidden">
                    <div className="pl-pills">
                      {filterPills.map((pill, i) => (
                        <button key={`${pill.label}-${i}`} type="button" className="pl-pill" onClick={pill.clear}>
                          {pill.label} <MdClose size={11} />
                        </button>
                      ))}
                      <button type="button" className="pl-pill pl-pill-clear" onClick={resetAllFilters}>
                        Clear all <MdClose size={11} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ══ Exact Homepage Product Card Grid / Single-Column ══ */}
            <div className={`pl-grid${viewMode === "list" ? " pl-list" : ""}`}>
              {isLoading ? (
                Array.from({ length: useListCards ? 4 : 10 }).map((_, i) => (
                  <div key={i} className={`pl-skel-card${useListCards ? " is-list" : ""}`}>
                    <div className="pl-skel-media" />
                    <div className="pl-skel-body">
                      <div className="pl-skel-line" style={{ width: "42%", height: 9 }} />
                      <div className="pl-skel-line" style={{ width: "86%" }} />
                      <div className="pl-skel-line" style={{ width: "64%" }} />
                      <div className="pl-skel-line" style={{ width: "48%", height: 14, marginTop: 4 }} />
                    </div>
                  </div>
                ))
              ) : filteredProducts.length > 0 ? (
                filteredProducts.map((item, index) => (
                  <div
                    key={item?._id || item?.id || index}
                    className="pl-item"
                    style={{ animationDelay: `${(index % 10) * 16}ms` }}
                  >
                    {useListCards ? (
                      <ProductItemList item={item} />
                    ) : (
                      <ProductItem item={item} />
                    )}
                  </div>
                ))
              ) : (
                <div className="pl-empty">
                  <div style={{ fontSize: 40, marginBottom: 8 }}>🔍</div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>
                    No Products Found
                  </h3>
                  <p style={{ fontSize: 13.5, color: "#64748b", maxWidth: 320, lineHeight: 1.6, margin: 0 }}>
                    Try removing a few filters or exploring another category.
                  </p>
                  <div className="pl-empty-actions">
                    {activeFiltersCount > 0 && (
                      <button type="button" className="pl-reset-btn" onClick={resetAllFilters}>
                        <MdClose size={14} /> Clear All Filters
                      </button>
                    )}
                    <Link to="/products" className="pl-explore-btn" onClick={resetAllFilters}>
                      Explore All Products
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* ══ Smooth Zero-Jump Infinite Scroll Footer ══ */}
            <InfiniteScrollFooter
              sentinelRef={sentinelRef}
              loadingMore={loadingMore}
              hasMore={hasMore}
              loadedCount={filteredProducts.length}
              totalCount={effectiveTotal}
              itemLabel="products"
              viewMode={useListCards ? "list" : "grid"}
              variant="indigo"
              error={loadMoreError}
              onRetry={handleRetryLoadMore}
              onLoadMore={handleLoadMore}
              onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              smoothCompact={true}
            />
          </div>
        </div>
      </section>

      {showScrollTop && (
        <button
          type="button"
          className="pl-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
        >
          <FiArrowUp size={18} />
        </button>
      )}
    </div>
  );
};

export default ProductListing;
