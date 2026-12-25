import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Sidebar } from "../../components/Sidebar";
import ProductItem, { ProductItemList } from "../../components/ProductItem";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useAppContext } from "../../hooks/useAppContext";
import { MdTune, MdClose, MdKeyboardArrowDown } from "react-icons/md";
import { HiViewGrid, HiViewList } from "react-icons/hi";
import { FiShare2, FiArrowUp, FiClock, FiTrendingUp, FiX, FiSearch } from "react-icons/fi";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useInfiniteScroll } from "../GoMarket/hooks/useInfiniteScroll";
import InfiniteScrollFooter from "../GoMarket/InfiniteScrollFooter";
import "../GoMarket/outlet-enhanced.css";

/* ══════════════════════════════════════════════════════════════════
   CONSTANTS & RECENT SEARCH HELPERS
══════════════════════════════════════════════════════════════════ */
const RECENT_SEARCH_KEY = "zd_recent_searches_v1";

const TRENDING_TERMS = [
  "Shoes",
  "T-Shirt",
  "Jeans",
  "Watch",
  "Saree",
  "Mobile",
  "Headphones",
  "Kurti",
];

const DEPT_COLORS = [
  { bg: "#eef2ff", border: "#c7d2fe", color: "#3730a3" },
  { bg: "#fdf2f8", border: "#fbcfe8", color: "#9d174d" },
  { bg: "#fff7ed", border: "#fed7aa", color: "#9a3412" },
  { bg: "#ecfdf5", border: "#a7f3d0", color: "#065f46" },
  { bg: "#ecfeff", border: "#a5f3fc", color: "#155e75" },
  { bg: "#f5f3ff", border: "#ddd6fe", color: "#5b21b6" },
];

const SORT_OPTIONS = [
  { value: "relevance",  label: "✨ Relevance" },
  { value: "bestseller", label: "🏆 Best Seller" },
  { value: "latest",     label: "🆕 Latest" },
  { value: "popular",    label: "⭐ Most Popular" },
  { value: "priceAsc",   label: "💰 Price: Low → High" },
  { value: "priceDesc",  label: "💰 Price: High → Low" },
  { value: "nameAsc",    label: "🔤 Name: A → Z" },
  { value: "nameDesc",   label: "🔤 Name: Z → A" },
];

const readRecentSearches = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((s) => typeof s === "string" && s.trim()).slice(0, 6) : [];
  } catch {
    return [];
  }
};

const pushRecentSearch = (term) => {
  const clean = String(term || "").trim();
  if (clean.length < 2) return readRecentSearches();
  try {
    const next = [clean, ...readRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    return next;
  } catch {
    return readRecentSearches();
  }
};

const removeRecentSearch = (term) => {
  try {
    const next = readRecentSearches().filter((s) => s.toLowerCase() !== String(term || "").toLowerCase());
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    return next;
  } catch {
    return readRecentSearches();
  }
};

const clearRecentSearches = () => {
  try {
    localStorage.removeItem(RECENT_SEARCH_KEY);
  } catch { /* ignore */ }
  return [];
};

const toArr = (v) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);
const toNumArr = (v) => (v || "").split(",").map(Number).filter((n) => Number.isFinite(n) && n > 0);
const fromArr = (a) => (a || []).join(",");

function readFiltersFromURL(params) {
  return {
    brands:      toArr(params.get("brands")),
    sizes:       toArr(params.get("sizes")),
    types:       toArr(params.get("types")),
    weights:     toArr(params.get("weights")),
    ram:         toArr(params.get("ram")),
    priceRanges: toArr(params.get("priceRanges")),
    minPrice:    params.get("minPrice") !== null && params.get("minPrice") !== "" ? Number(params.get("minPrice")) : null,
    maxPrice:    params.get("maxPrice") !== null && params.get("maxPrice") !== "" ? Number(params.get("maxPrice")) : null,
    colors:      toArr(params.get("colors")),
    stock:       params.get("stock") || "all",
    sale:        params.get("sale") === "1",
    discount:    toNumArr(params.get("discount")),
    rating:      toNumArr(params.get("rating")),
    sort:        params.get("sort") || "relevance",
    view:        params.get("view") === "list" ? "list" : "grid",
    query:       params.get("query") || params.get("q") || "",
    catId:       params.get("catId") || "",
    subCatId:    params.get("subCatId") || "",
    thirdCatId:  params.get("thirdLavelCatId") || "",
  };
}

function buildURLSearch(filters) {
  const p = new URLSearchParams();
  if (filters.query)                                    p.set("query",           filters.query);
  if (filters.catId)                                    p.set("catId",           filters.catId);
  if (filters.subCatId)                                 p.set("subCatId",        filters.subCatId);
  if (filters.thirdCatId)                               p.set("thirdLavelCatId", filters.thirdCatId);
  if (filters.sort && filters.sort !== "relevance")     p.set("sort",            filters.sort);
  if (filters.view === "list")                          p.set("view",            "list");
  if (filters.brands?.length)                           p.set("brands",          fromArr(filters.brands));
  if (filters.sizes?.length)                            p.set("sizes",           fromArr(filters.sizes));
  if (filters.types?.length)                            p.set("types",           fromArr(filters.types));
  if (filters.weights?.length)                          p.set("weights",         fromArr(filters.weights));
  if (filters.ram?.length)                              p.set("ram",             fromArr(filters.ram));
  if (filters.priceRanges?.length)                      p.set("priceRanges",     fromArr(filters.priceRanges));
  if (filters.minPrice !== null && filters.minPrice !== undefined && filters.minPrice > 0) p.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== null && filters.maxPrice !== undefined && filters.maxPrice < 60000) p.set("maxPrice", String(filters.maxPrice));
  if (filters.colors?.length)                           p.set("colors",          fromArr(filters.colors));
  if (filters.stock && filters.stock !== "all")         p.set("stock",           filters.stock);
  if (filters.sale)                                     p.set("sale",            "1");
  if (filters.discount?.length)                         p.set("discount",        fromArr(filters.discount));
  if (filters.rating?.length)                           p.set("rating",          fromArr(filters.rating));
  return p.toString();
}

/* ══════════════════════════════════════════════════════════════════
   CSS — Matching Ultra-Clean Single-Line Toolbar + Smooth Infinite Scroll
══════════════════════════════════════════════════════════════════ */
const CSS = `
  .sp-root { background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%); min-height: 100vh; }
  .sp-root * { font-family: 'DM Sans', 'Outfit', system-ui, sans-serif; box-sizing: border-box; }

  @keyframes sp-cardIn {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes sp-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  @keyframes sp-progress {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(300%); }
  }

  /* ── Single-Line Compact Sticky Top Bar (scroll-down hide / scroll-up show) ── */
  .sp-toolbar {
    position: sticky;
    top: 66px;
    z-index: 95;
    margin-bottom: 12px;
    transition: transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.22s ease;
    will-change: transform, opacity;
  }
  .sp-toolbar.sp-show { transform: translateY(0); opacity: 1; pointer-events: auto; }
  .sp-toolbar.sp-hide { transform: translateY(-130%); opacity: 0; pointer-events: none; }

  .sp-toolbar-inner {
    background: rgba(255, 255, 255, 0.97);
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    box-shadow: 0 6px 18px -14px rgba(15, 23, 42, 0.22);
    backdrop-filter: blur(12px);
    overflow: hidden;
  }
  .sp-topbar-accent {
    height: 3px;
    width: 100%;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981, #0ea5e9);
  }
  .sp-loadbar { height: 3px; width: 100%; background: #e2e8f0; overflow: hidden; }
  .sp-loadbar-inner {
    height: 100%;
    width: 42%;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981);
    animation: sp-progress 1s ease-in-out infinite;
  }

  .sp-tb-row1 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 48px;
    padding: 7px 12px;
  }
  .sp-tb-left {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .sp-tb-title {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.015em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sp-query-hl {
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .sp-count-pill {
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

  .sp-filter-btn {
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
  .sp-badge {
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

  .sp-tb-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 1;
    min-width: 0;
  }
  .sp-icon-btn,
  .sp-vbtn {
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
  .sp-icon-btn:hover,
  .sp-vbtn:hover { color: #0f172a; border-color: #cbd5e1; background: #ffffff; }
  .sp-vbtn.sp-vact {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #ffffff;
    border-color: transparent;
  }

  .sp-sort-btn {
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
  }
  .sp-sort-icon { transition: transform 0.2s ease; }
  .sp-sort-btn.sp-sort-open .sp-sort-icon { transform: rotate(180deg); }

  .sp-menu .MuiPaper-root {
    border-radius: 6px !important;
    border: 1px solid #e2e8f0 !important;
    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14) !important;
    min-width: 205px !important;
    margin-top: 6px !important;
  }
  .sp-menu .MuiMenuItem-root { font-size: 13px !important; font-weight: 600 !important; padding: 9px 14px !important; }
  .sp-menu .MuiMenuItem-root.Mui-selected { background: #eef2ff !important; color: #3730a3 !important; font-weight: 800 !important; }

  /* Mobile-only active filter pills */
  .sp-tb-row2 {
    padding: 6px 12px 8px;
    border-top: 1px solid #f1f5f9;
    background: #fafaff;
  }
  .sp-pills { display: flex; align-items: center; gap: 6px; overflow-x: auto; scrollbar-width: none; }
  .sp-pills::-webkit-scrollbar { display: none; }
  .sp-pill {
    display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 9px;
    border-radius: 4px; background: #eef2ff; color: #3730a3; border: 1px solid #c7d2fe;
    font-size: 11px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0;
  }
  .sp-pill-clear { background: #fff1f2; color: #be123c; border-color: #fecdd3; }

  /* ── Smart Feedback Banners ── */
  .sp-intent-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; }
  .sp-intent-pill {
    display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px;
    border-radius: 4px; background: #f5f3ff; border: 1px solid #ddd6fe;
    color: #5b21b6; font-size: 11.5px; font-weight: 700;
  }
  .sp-correction {
    display: flex; align-items: center; gap: 8px; background: #eff6ff;
    border: 1px solid #bfdbfe; border-radius: 5px; padding: 8px 12px;
    margin-bottom: 10px; font-size: 12.5px; color: #1e40af; flex-wrap: wrap;
  }
  .sp-related-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin: 0 0 11px; }
  .sp-related-label { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin-right: 2px; }
  .sp-related-chip {
    display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px;
    border-radius: 4px; background: #ffffff; border: 1px solid #cbd5e1;
    color: #334155; font-size: 11.5px; font-weight: 600; cursor: pointer;
    transition: all 0.14s ease;
  }
  .sp-related-chip:hover { background: #4f46e5; color: #ffffff; border-color: #4f46e5; }

  .sp-ai-card {
    background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 6px; padding: 14px 16px; margin-bottom: 12px;
  }
  .sp-ai-label { font-size: 10px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #93c5fd; margin-bottom: 5px; }
  .sp-ai-summary { font-size: 13px; color: rgba(255, 255, 255, 0.9); line-height: 1.55; margin: 0 0 7px; }
  .sp-ai-highlights { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
  .sp-ai-highlights li { font-size: 11.5px; color: rgba(255, 255, 255, 0.72); display: flex; align-items: flex-start; gap: 7px; }
  .sp-ai-highlights li::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: #ec4899; margin-top: 6px; flex-shrink: 0; }

  /* ── Smooth Card Grid & Single-Column ── */
  .sp-grid {
    display: grid;
    gap: 14px;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    width: 100%;
    overflow-anchor: auto;
  }
  .sp-grid.sp-list { grid-template-columns: 1fr; gap: 12px; }
  .sp-item {
    width: 100%;
    min-width: 0;
    display: flex;
    animation: sp-cardIn 0.26s ease-out both;
    will-change: transform, opacity;
  }
  .sp-item > * { width: 100%; }

  @media (max-width: 1380px) { .sp-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 1024px) { .sp-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 640px) {
    .sp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 10px; }
    .sp-grid.sp-list { grid-template-columns: 1fr !important; gap: 12px; }
    .sp-tb-title { font-size: 14px; }
  }

  /* ── Initial Shimmer Skeletons ── */
  .sp-skel-card {
    background: #ffffff; border: 1px solid #e2e8f0; border-radius: 5px;
    overflow: hidden; display: flex; flex-direction: column;
  }
  .sp-skel-card.is-list { flex-direction: row; height: 168px; }
  .sp-skel-media {
    width: 100%; aspect-ratio: 1 / 1;
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%; animation: sp-shimmer 1.25s infinite linear;
  }
  .sp-skel-card.is-list .sp-skel-media { width: 170px; aspect-ratio: auto; height: 100%; flex-shrink: 0; }
  .sp-skel-body { padding: 11px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
  .sp-skel-line {
    height: 11px; border-radius: 4px;
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%; animation: sp-shimmer 1.25s infinite linear;
  }

  /* ── No-Query Discovery Card ── */
  .sp-discover {
    background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px;
    overflow: hidden; box-shadow: 0 8px 24px -16px rgba(15, 23, 42, 0.16);
  }
  .sp-discover-body { padding: 20px; }
  .sp-search-form { display: flex; gap: 8px; margin-bottom: 18px; }
  .sp-input-wrap { position: relative; flex: 1; min-width: 0; }
  .sp-input-wrap input {
    width: 100%; height: 40px; padding: 0 34px; border-radius: 5px;
    border: 1.5px solid #cbd5e1; background: #f8fafc; color: #0f172a; font-size: 13.5px; outline: none;
  }
  .sp-input-wrap input:focus { background: #fff; border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12); }
  .sp-input-icon { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: #64748b; pointer-events: none; }
  .sp-search-submit {
    height: 40px; padding: 0 18px; border-radius: 5px; border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  .sp-discover-sec { margin-top: 18px; }
  .sp-discover-head { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; font-weight: 800; color: #0f172a; margin-bottom: 9px; }
  .sp-dept-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 9px; }
  .sp-dept-card {
    display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 5px;
    border: 1px solid transparent; text-decoration: none; font-size: 12.5px; font-weight: 700;
  }

  /* ── Empty State ── */
  .sp-empty {
    grid-column: 1 / -1; background: #ffffff; border: 1.5px dashed #cbd5e1;
    border-radius: 6px; padding: 52px 22px; text-align: center;
    display: flex; flex-direction: column; align-items: center;
  }
  .sp-reset-btn {
    margin-top: 16px; height: 36px; padding: 0 16px; border-radius: 5px; border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899); color: #ffffff;
    font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
  }

  /* ── Back to Top ── */
  .sp-scroll-top {
    position: fixed; right: 18px; bottom: 24px; z-index: 90;
    width: 40px; height: 40px; border-radius: 6px; border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899); color: #ffffff;
    cursor: pointer; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 10px 24px -8px rgba(79, 70, 229, 0.72);
  }

  /* ── Responsive Sidebar / Full-Screen Animated Filter Dialog ── */
  .sp-sidebar-wrap {
    width: 23%;
    flex-shrink: 0;
  }
  .sp-filter-backdrop {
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
  .sp-filter-backdrop.is-open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
  @media (max-width: 1023px) {
    .sp-sidebar-wrap {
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
    .sp-sidebar-wrap.is-open {
      transform: translate3d(0, 0, 0) scale(1);
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .sp-sidebar-wrap .sb-root.sidebar {
      height: 100% !important;
      max-height: 100% !important;
      padding: 0 !important;
      overflow: hidden !important;
      display: flex;
      flex-direction: column;
    }
    .sp-sidebar-wrap .sb-card {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      border-radius: 0 !important;
      border: none !important;
      box-shadow: none !important;
    }
    .sp-sidebar-wrap .sb-rainbow,
    .sp-sidebar-wrap .sb-hero,
    .sp-sidebar-wrap .sb-quick-strip,
    .sp-sidebar-wrap .sb-chips-wrap,
    .sp-sidebar-wrap .sb-actions {
      flex-shrink: 0;
    }
    .sp-sidebar-wrap .sidebarFiltersScroll {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      max-height: none !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
    }
    .sp-sidebar-wrap .sb-actions {
      padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important;
    }
    .sp-sidebar-wrap .sb-cancel-btn {
      display: none !important;
    }
  }

  @media (max-width: 991px) {
    .sp-toolbar { top: 58px; z-index: 94; }
    .container { padding-left: 10px !important; padding-right: 10px !important; }
  }
  @media (max-width: 639px) {
    .sp-tb-row1 { gap: 6px; padding: 7px 9px; }
    .sp-tb-left { gap: 6px; flex-shrink: 0; }
    .sp-tb-right { gap: 5px; }
    .sp-filter-btn { padding: 0 9px; font-size: 12px; height: 32px; }
    .sp-vbtn { width: 32px; height: 32px; }
    .sp-sort-btn { max-width: 132px; height: 32px; padding: 0 8px; font-size: 11.5px; }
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

const SearchPage = () => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [productsData, setProductsData] = useState({});
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [page, setPage] = useState(1);
  const [aiInsights, setAiInsights] = useState(null);
  const [recentSearches, setRecentSearches] = useState(() => readRecentSearches());
  const [showScrollTop, setShowScrollTop] = useState(false);

  const context = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const scrollDir = useScrollDir(80);
  const open = Boolean(anchorEl);
  const toolbarHidden = scrollDir === "down" && !open;

  const filters = useMemo(
    () => readFiltersFromURL(new URLSearchParams(location.search)),
    [location.search],
  );

  const {
    brands: selectedBrands,
    sizes: selectedSizes,
    types: selectedProductTypes,
    weights: selectedWeights,
    ram: selectedRamOptions,
    priceRanges: selectedPriceRanges,
    minPrice: selectedMinPrice,
    maxPrice: selectedMaxPrice,
    colors: selectedColors,
    stock: selectedStockStatus,
    sale: selectedSaleOnly,
    discount: selectedDiscountRanges,
    rating: selectedRatingBands,
    sort: selectedSortType,
    view: itemView,
    query: searchQuery,
  } = filters;

  const [draftQuery, setDraftQuery] = useState(searchQuery);

  useEffect(() => {
    setDraftQuery(searchQuery);
    if (searchQuery && searchQuery.trim()) {
      setRecentSearches(pushRecentSearch(searchQuery.trim()));
    }
  }, [searchQuery]);

  const filterResetKey = `${searchQuery}|${selectedSortType}|${selectedBrands.join(",")}|${selectedSizes.join(",")}|${selectedProductTypes.join(",")}|${selectedWeights.join(",")}|${selectedRamOptions.join(",")}|${selectedPriceRanges.join(",")}|${selectedMinPrice}|${selectedMaxPrice}|${selectedColors.join(",")}|${selectedStockStatus}|${selectedSaleOnly}|${selectedDiscountRanges.join(",")}|${selectedRatingBands.join(",")}|${filters.catId}|${filters.subCatId}|${filters.thirdCatId}`;
  useEffect(() => {
    setPage(1);
    setLoadMoreError(false);
  }, [filterResetKey]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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

  const sortLabel = useMemo(
    () => SORT_OPTIONS.find((o) => o.value === selectedSortType)?.label || "✨ Relevance",
    [selectedSortType],
  );

  const updateURL = useCallback(
    (overrides) => {
      const merged = { ...filters, ...overrides };
      navigate(`${location.pathname}?${buildURLSearch(merged)}`, { replace: true });
    },
    [filters, location.pathname, navigate],
  );

  const handleResetAllFilters = useCallback(() => {
    navigate(
      `${location.pathname}?${buildURLSearch({
        query: filters.query,
        catId: filters.catId,
        subCatId: filters.subCatId,
        thirdCatId: filters.thirdCatId,
        sort: selectedSortType,
        view: itemView,
        minPrice: null,
        maxPrice: null,
      })}`,
      { replace: true },
    );
  }, [filters, selectedSortType, itemView, location.pathname, navigate]);

  const handleSortBy = useCallback(
    (sortType) => {
      setAnchorEl(null);
      updateURL({ sort: sortType });
    },
    [updateURL],
  );

  const handleViewMode = useCallback((next) => updateURL({ view: next }), [updateURL]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = draftQuery.trim();
    if (!q) {
      updateURL({ query: "" });
      return;
    }
    setRecentSearches(pushRecentSearch(q));
    updateURL({ query: q });
  };

  const makeUpdater = (key, current) => (v) => {
    const next = typeof v === "function" ? v(current) : v;
    updateURL({ [key]: next });
  };

  const setSelectedBrands         = makeUpdater("brands",      selectedBrands);
  const setSelectedSizes          = makeUpdater("sizes",       selectedSizes);
  const setSelectedProductTypes   = makeUpdater("types",       selectedProductTypes);
  const setSelectedWeights        = makeUpdater("weights",     selectedWeights);
  const setSelectedRamOptions     = makeUpdater("ram",         selectedRamOptions);
  const setSelectedPriceRanges    = makeUpdater("priceRanges", selectedPriceRanges);
  const setSelectedMinPrice       = makeUpdater("minPrice",    selectedMinPrice);
  const setSelectedMaxPrice       = makeUpdater("maxPrice",    selectedMaxPrice);
  const setSelectedColors         = makeUpdater("colors",      selectedColors);
  const setSelectedStockStatus    = makeUpdater("stock",       selectedStockStatus);
  const setSelectedSaleOnly       = makeUpdater("sale",        selectedSaleOnly);
  const setSelectedDiscountRanges = makeUpdater("discount",    selectedDiscountRanges);
  const setSelectedRatingBands    = makeUpdater("rating",      selectedRatingBands);

  const hasCustomPrice =
    (selectedMinPrice !== null && selectedMinPrice > 0) ||
    (selectedMaxPrice !== null && selectedMaxPrice < 60000);

  const activeFiltersCount = useMemo(
    () =>
      selectedBrands.length +
      selectedSizes.length +
      selectedProductTypes.length +
      selectedPriceRanges.length +
      (selectedSaleOnly ? 1 : 0) +
      (selectedStockStatus !== "all" ? 1 : 0) +
      selectedDiscountRanges.length +
      selectedWeights.length +
      selectedRamOptions.length +
      selectedColors.length +
      selectedRatingBands.length +
      (hasCustomPrice ? 1 : 0),
    [
      selectedBrands, selectedSizes, selectedProductTypes, selectedPriceRanges,
      selectedSaleOnly, selectedStockStatus, selectedDiscountRanges,
      selectedWeights, selectedRamOptions, selectedColors, selectedRatingBands,
      hasCustomPrice,
    ],
  );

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
        clear: () => updateURL({ minPrice: null, maxPrice: null }),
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
    hasCustomPrice, selectedMinPrice, selectedMaxPrice, updateURL,
  ]);

  useEffect(() => {
    if (!searchQuery) {
      setProductsData({});
      setTotalPages(1);
      setTotalProducts(0);
      setAiInsights(null);
      setIsLoading(false);
      return;
    }
    setAiInsights(productsData?.aiInsights || null);
  }, [productsData, searchQuery]);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: searchQuery ? `Search: ${searchQuery} | ZeeDaddy` : "Search | ZeeDaddy", url });
        return;
      }
    } catch { /* fallback */ }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Search link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const paginatedProducts = Array.isArray(productsData?.products) ? productsData.products : [];
  const effectiveTotal = Number(totalProducts || productsData?.totalProducts || productsData?.total || paginatedProducts.length);
  const hasMore =
    Boolean(searchQuery) &&
    page < totalPages &&
    paginatedProducts.length > 0 &&
    (effectiveTotal <= 0 || paginatedProducts.length < effectiveTotal);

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
    enabled: Boolean(searchQuery),
    hasMore: hasMore && !loadMoreError,
    loading: isLoading || loadingMore,
    onLoadMore: handleLoadMore,
    rootMargin: "900px 0px",
  });

  const useListCards = itemView === "list" && (context?.windowWidth || 1200) >= 640;

  return (
    <div className="sp-root">
      <style>{CSS}</style>

      <section style={{ padding: "12px 0 56px" }}>
        <div className="container" style={{ display: "flex", gap: "18px", alignItems: "flex-start" }}>

          {/* ══ SIDEBAR (natural full height on desktop, full-screen dialog on mobile/tablet) ══ */}
          <div
            className={`sp-sidebar-wrap${context?.openFilter ? " is-open" : ""}`}
            role={context?.openFilter ? "dialog" : undefined}
            aria-modal={context?.openFilter ? "true" : undefined}
            aria-label="Filter products"
          >
            <Sidebar
              productsData={productsData}
              setProductsData={setProductsData}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
              infiniteScroll={true}
              setLoadingMore={setLoadingMore}
              setLoadMoreError={setLoadMoreError}
              retryKey={retryKey}
              setTotalPages={setTotalPages}
              setTotalProducts={setTotalProducts}
              page={page}
              selectedBrands={selectedBrands}
              setSelectedBrands={setSelectedBrands}
              selectedSizes={selectedSizes}
              setSelectedSizes={setSelectedSizes}
              selectedProductTypes={selectedProductTypes}
              setSelectedProductTypes={setSelectedProductTypes}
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
              selectedPriceRanges={selectedPriceRanges}
              setSelectedPriceRanges={setSelectedPriceRanges}
              selectedMinPrice={selectedMinPrice}
              setSelectedMinPrice={setSelectedMinPrice}
              selectedMaxPrice={selectedMaxPrice}
              setSelectedMaxPrice={setSelectedMaxPrice}
              selectedColors={selectedColors}
              setSelectedColors={setSelectedColors}
              selectedRatingBands={selectedRatingBands}
              setSelectedRatingBands={setSelectedRatingBands}
              selectedSortType={selectedSortType}
              searchQuery={searchQuery}
              activeFiltersCount={activeFiltersCount}
              onResetAllFilters={handleResetAllFilters}
            />
          </div>

          {/* Mobile/tablet filter dialog backdrop (always mounted for smooth fade out) */}
          <div
            className={`sp-filter-backdrop lg:!hidden${context?.openFilter ? " is-open" : ""}`}
            onClick={() => context?.setOpenFilter?.(false)}
            aria-hidden="true"
          />

          {/* ══ RIGHT CONTENT ══ */}
          <div style={{ flex: 1, minWidth: 0 }}>

            {/* ── Single-Line Compact Sticky Top Bar (scroll down hides, scroll up shows) ── */}
            {searchQuery && (
              <div className={`sp-toolbar ${toolbarHidden ? "sp-hide" : "sp-show"}`}>
                <div className="sp-toolbar-inner">
                  {isLoading ? (
                    <div className="sp-loadbar" aria-label="Searching products">
                      <div className="sp-loadbar-inner" />
                    </div>
                  ) : (
                    <div className="sp-topbar-accent" />
                  )}

                  <div className="sp-tb-row1">
                    <div className="sp-tb-left">
                      <button
                        type="button"
                        className="sp-filter-btn lg:!hidden"
                        onClick={() => context?.setOpenFilter(true)}
                      >
                        <MdTune size={15} />
                        <span>Filters</span>
                        {activeFiltersCount > 0 && <span className="sp-badge">{activeFiltersCount}</span>}
                      </button>

                      <h1 className="sp-tb-title hidden sm:block">
                        Results for <span className="sp-query-hl">&ldquo;{searchQuery}&rdquo;</span>
                      </h1>

                      {!isLoading && (
                        <span className="sp-count-pill hidden sm:!inline-flex">
                          {paginatedProducts.length > 0 && effectiveTotal > paginatedProducts.length
                            ? `${paginatedProducts.length} / ${effectiveTotal.toLocaleString("en-IN")}`
                            : `${effectiveTotal.toLocaleString("en-IN")} item${effectiveTotal === 1 ? "" : "s"}`}
                        </span>
                      )}
                    </div>

                    <div className="sp-tb-right">
                      <button
                        type="button"
                        className={`sp-vbtn${itemView === "grid" ? " sp-vact" : ""}`}
                        onClick={() => handleViewMode("grid")}
                        title="Grid view"
                        aria-label="Grid view"
                      >
                        <HiViewGrid size={15} />
                      </button>
                      <button
                        type="button"
                        className={`sp-vbtn${itemView === "list" ? " sp-vact" : ""}`}
                        onClick={() => handleViewMode("list")}
                        title="Single column view"
                        aria-label="Single column view"
                      >
                        <HiViewList size={15} />
                      </button>

                      <button
                        type="button"
                        id="sort-btn"
                        className={`sp-sort-btn${open ? " sp-sort-open" : ""}`}
                        onClick={(e) => setAnchorEl(e.currentTarget)}
                      >
                        <span style={{ fontSize: 11, color: "#64748b", flexShrink: 0 }} className="hidden md:inline">Sort:</span>
                        <span style={{ maxWidth: 118, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {sortLabel}
                        </span>
                        <MdKeyboardArrowDown className="sp-sort-icon" size={16} style={{ color: "#64748b", flexShrink: 0 }} />
                      </button>

                      <button
                        type="button"
                        className="sp-icon-btn hidden sm:!inline-flex"
                        onClick={handleShare}
                        title="Share search"
                        aria-label="Share search"
                      >
                        <FiShare2 size={14} />
                      </button>

                      <Menu
                        id="sort-menu"
                        anchorEl={anchorEl}
                        open={open}
                        onClose={() => setAnchorEl(null)}
                        className="sp-menu"
                        MenuListProps={{ "aria-labelledby": "sort-btn" }}
                        transformOrigin={{ horizontal: "right", vertical: "top" }}
                        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                      >
                        {SORT_OPTIONS.map((opt) => (
                          <MenuItem
                            key={opt.value}
                            selected={selectedSortType === opt.value}
                            onClick={() => handleSortBy(opt.value)}
                          >
                            {opt.label}
                          </MenuItem>
                        ))}
                      </Menu>
                    </div>
                  </div>

                  {/* Mobile-only active filter pills */}
                  {filterPills.length > 0 && (
                    <div className="sp-tb-row2 lg:!hidden">
                      <div className="sp-pills">
                        {filterPills.map((pill, i) => (
                          <button key={`${pill.label}-${i}`} type="button" className="sp-pill" onClick={pill.clear}>
                            {pill.label} <MdClose size={11} />
                          </button>
                        ))}
                        <button type="button" className="sp-pill sp-pill-clear" onClick={handleResetAllFilters}>
                          Clear all <MdClose size={11} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Parsed Intent Pills */}
            {searchQuery && !isLoading && (productsData?.parsedIntent?.priceLabel || productsData?.parsedIntent?.genderIntent) && (
              <div className="sp-intent-bar">
                {productsData.parsedIntent.priceLabel && (
                  <span className="sp-intent-pill">✨ Auto-applied: {productsData.parsedIntent.priceLabel}</span>
                )}
                {productsData.parsedIntent.genderIntent && (
                  <span className="sp-intent-pill">
                    👤 For: {productsData.parsedIntent.genderIntent.charAt(0).toUpperCase() + productsData.parsedIntent.genderIntent.slice(1)}
                  </span>
                )}
              </div>
            )}

            {/* Spell Correction */}
            {searchQuery &&
              (productsData?.didYouMean || productsData?.correctedQuery) &&
              (productsData?.didYouMean || productsData?.correctedQuery).toLowerCase() !== searchQuery.trim().toLowerCase() && (
                <div className="sp-correction">
                  <span>✨</span>
                  {productsData?.isAutoCorrected ? (
                    <>
                      Showing results for <strong>&ldquo;{productsData.correctedQuery || productsData.didYouMean}&rdquo;</strong>{" "}
                      (instead of &ldquo;{searchQuery}&rdquo;)
                    </>
                  ) : (
                    <>
                      Did you mean{" "}
                      <button
                        type="button"
                        onClick={() => updateURL({ query: productsData.didYouMean || productsData.correctedQuery })}
                        style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: "#1d4ed8", fontWeight: 800, textDecoration: "underline" }}
                      >
                        &ldquo;{productsData.didYouMean || productsData.correctedQuery}&rdquo;
                      </button>
                      ?
                    </>
                  )}
                </div>
              )}

            {/* Related Searches */}
            {searchQuery && !isLoading && productsData?.suggestions?.length > 0 && paginatedProducts.length > 0 && (
              <div className="sp-related-bar">
                <span className="sp-related-label">Related:</span>
                {productsData.suggestions.slice(0, 8).map((term) => (
                  <button key={term} type="button" className="sp-related-chip" onClick={() => updateURL({ query: term })}>
                    {term}
                  </button>
                ))}
              </div>
            )}

            {/* AI Search Insights */}
            {aiInsights?.summary && (
              <div className="sp-ai-card">
                <div className="sp-ai-label">✨ {aiInsights?.title || "AI Search Assistant"}</div>
                <p className="sp-ai-summary">{aiInsights.summary}</p>
                {aiInsights?.highlights?.length > 0 && (
                  <ul className="sp-ai-highlights">
                    {aiInsights.highlights.map((point, i) => <li key={i}>{point}</li>)}
                  </ul>
                )}
              </div>
            )}

            {/* Discovery State (when no query entered) */}
            {!searchQuery && !isLoading && (
              <div className="sp-discover">
                <div className="sp-topbar-accent" />
                <div className="sp-discover-body">
                  <form className="sp-search-form" onSubmit={handleSearchSubmit}>
                    <div className="sp-input-wrap">
                      <FiSearch className="sp-input-icon" size={15} />
                      <input
                        type="text"
                        placeholder="Search shoes, jeans under 500, watch…"
                        value={draftQuery}
                        onChange={(e) => setDraftQuery(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="sp-search-submit">Search</button>
                  </form>

                  {recentSearches.length > 0 && (
                    <div className="sp-discover-sec" style={{ marginTop: 0 }}>
                      <div className="sp-discover-head">
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <FiClock size={14} color="#4f46e5" /> Recent Searches
                        </span>
                        <button
                          type="button"
                          onClick={() => setRecentSearches(clearRecentSearches())}
                          style={{ background: "none", border: "none", color: "#e11d48", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                        >
                          Clear all
                        </button>
                      </div>
                      <div className="sp-related-bar" style={{ marginBottom: 0 }}>
                        {recentSearches.map((term) => (
                          <span key={term} className="sp-related-chip" style={{ paddingRight: 6 }}>
                            <span onClick={() => updateURL({ query: term })}>{term}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRecentSearches(removeRecentSearch(term));
                              }}
                              style={{ background: "none", border: "none", color: "inherit", opacity: 0.65, cursor: "pointer", padding: 0, display: "flex" }}
                              aria-label={`Remove ${term}`}
                            >
                              <FiX size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="sp-discover-sec">
                    <div className="sp-discover-head">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <FiTrendingUp size={14} color="#ec4899" /> Trending Searches
                      </span>
                    </div>
                    <div className="sp-related-bar" style={{ marginBottom: 0 }}>
                      {TRENDING_TERMS.map((term) => (
                        <button key={term} type="button" className="sp-related-chip" onClick={() => updateURL({ query: term })}>
                          🔥 {term}
                        </button>
                      ))}
                    </div>
                  </div>

                  {Array.isArray(context?.catData) && context.catData.length > 0 && (
                    <div className="sp-discover-sec">
                      <div className="sp-discover-head">Browse by Department</div>
                      <div className="sp-dept-grid">
                        {context.catData.slice(0, 8).map((cat, idx) => {
                          const c = DEPT_COLORS[idx % DEPT_COLORS.length];
                          return (
                            <Link
                              key={cat._id || idx}
                              to={`/products?catId=${cat._id}&catName=${encodeURIComponent(cat.name || "")}&level=main`}
                              className="sp-dept-card"
                              style={{ background: c.bg, borderColor: c.border, color: c.color }}
                            >
                              {cat.icon && <span style={{ fontSize: 16 }}>{cat.icon}</span>}
                              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{cat.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ══ Exact Homepage Product Card Grid / Single-Column ══ */}
            {searchQuery && (
              <>
                <div className={`sp-grid${itemView === "list" ? " sp-list" : ""}`}>
                  {isLoading ? (
                    Array.from({ length: useListCards ? 4 : 10 }).map((_, i) => (
                      <div key={i} className={`sp-skel-card${useListCards ? " is-list" : ""}`}>
                        <div className="sp-skel-media" />
                        <div className="sp-skel-body">
                          <div className="sp-skel-line" style={{ width: "42%", height: 9 }} />
                          <div className="sp-skel-line" style={{ width: "86%" }} />
                          <div className="sp-skel-line" style={{ width: "64%" }} />
                          <div className="sp-skel-line" style={{ width: "48%", height: 14, marginTop: 4 }} />
                        </div>
                      </div>
                    ))
                  ) : paginatedProducts.length > 0 ? (
                    paginatedProducts.map((item, index) => (
                      <div
                        key={item?._id || item?.id || index}
                        className="sp-item"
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
                    <div className="sp-empty">
                      <div style={{ fontSize: 40, marginBottom: 8 }}>😕</div>
                      <h3 style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>
                        No Exact Match Found
                      </h3>
                      <p style={{ fontSize: 13.5, color: "#64748b", maxWidth: 340, lineHeight: 1.6, margin: 0 }}>
                        No results for <strong style={{ color: "#0f172a" }}>&ldquo;{searchQuery}&rdquo;</strong>.
                        Try another keyword or clear a few filters.
                      </p>
                      {productsData?.didYouMean && productsData.didYouMean.toLowerCase() !== searchQuery.trim().toLowerCase() && (
                        <button
                          type="button"
                          className="sp-related-chip"
                          style={{ marginTop: 12, background: "#eef2ff", color: "#3730a3", borderColor: "#c7d2fe", fontWeight: 700 }}
                          onClick={() => updateURL({ query: productsData.didYouMean })}
                        >
                          Search for &ldquo;{productsData.didYouMean}&rdquo;
                        </button>
                      )}
                      {productsData?.suggestions?.length > 0 && (
                        <div className="sp-related-bar" style={{ justifyContent: "center", marginTop: 14, marginBottom: 0 }}>
                          {productsData.suggestions.slice(0, 6).map((term) => (
                            <button key={term} type="button" className="sp-related-chip" onClick={() => updateURL({ query: term })}>
                              {term}
                            </button>
                          ))}
                        </div>
                      )}
                      {activeFiltersCount > 0 && (
                        <button type="button" className="sp-reset-btn" onClick={handleResetAllFilters}>
                          <MdClose size={14} /> Clear All Filters
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* ══ Smooth Zero-Jump Infinite Scroll Footer ══ */}
                <InfiniteScrollFooter
                  sentinelRef={sentinelRef}
                  loadingMore={loadingMore}
                  hasMore={hasMore}
                  loadedCount={paginatedProducts.length}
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
              </>
            )}
          </div>
        </div>
      </section>

      {showScrollTop && (
        <button
          type="button"
          className="sp-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
        >
          <FiArrowUp size={18} />
        </button>
      )}
    </div>
  );
};

export default SearchPage;
