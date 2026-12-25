import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import ProductItem, { ProductItemList } from "../../components/ProductItem";
import { fetchDataFromApi } from "../../utils/api";
import { setGlobalLoading } from "../../store/appSlice";
import { useInfiniteScroll } from "../GoMarket/hooks/useInfiniteScroll";
import InfiniteScrollFooter from "../GoMarket/InfiniteScrollFooter";
import "../GoMarket/outlet-enhanced.css";
import toast from "react-hot-toast";
import { HiViewGrid, HiViewList } from "react-icons/hi";
import { MdTune, MdClose, MdRefresh, MdVerified } from "react-icons/md";
import {
  FiSearch,
  FiX,
  FiPhone,
  FiMapPin,
  FiShare2,
  FiCheck,
  FiChevronDown,
  FiChevronUp,
  FiArrowUp,
  FiShoppingBag,
  FiAlertTriangle,
  FiStar,
  FiTag,
} from "react-icons/fi";
import { FaWhatsapp, FaStar } from "react-icons/fa";

/* ══════════════════════════════════════════════════════════════════
   CONSTANTS & HELPERS
══════════════════════════════════════════════════════════════════ */
const FOLLOW_KEY = "zd_followed_stores";
const PAGE_LIMIT = 20;

const SORTS = [
  { v: "latest",         l: "🆕 Newest First" },
  { v: "popularity",     l: "🔥 Best Selling" },
  { v: "rating",         l: "⭐ Top Rated" },
  { v: "priceLowToHigh", l: "💰 Price: Low → High" },
  { v: "priceHighToLow", l: "💰 Price: High → Low" },
  { v: "discount",       l: "🏷️ Biggest Discount" },
  { v: "nameAZ",         l: "🔤 Name: A → Z" },
  { v: "nameZA",         l: "🔤 Name: Z → A" },
];

const QUICK_PRICES = [
  { l: "Under ₹500",       min: "",      max: "500"   },
  { l: "₹500 – ₹1,000",    min: "500",   max: "1000"  },
  { l: "₹1,000 – ₹5,000",  min: "1000",  max: "5000"  },
  { l: "₹5,000 – ₹10,000", min: "5000",  max: "10000" },
  { l: "Above ₹10,000",    min: "10000", max: ""      },
];

const DISCOUNT_OPTS = [
  { v: "10", l: "10% or more" },
  { v: "20", l: "20% or more" },
  { v: "30", l: "30% or more" },
  { v: "50", l: "50% or more" },
];

const COLOR_MAP = {
  red: "#ef4444", blue: "#3b82f6", green: "#22c55e", yellow: "#eab308",
  black: "#1f2937", white: "#f8fafc", orange: "#f97316", pink: "#ec4899",
  purple: "#a855f7", grey: "#9ca3af", gray: "#9ca3af", brown: "#92400e",
  navy: "#1e3a5f", gold: "#d97706", silver: "#94a3b8", cream: "#fef3c7",
  maroon: "#881337", teal: "#0d9488", beige: "#e7e5e4",
};

const CAT_PALETTES = [
  { bg: "#eef2ff", bd: "#c7d2fe", fg: "#3730a3", actBg: "linear-gradient(135deg,#4f46e5,#6366f1)" },
  { bg: "#fdf2f8", bd: "#fbcfe8", fg: "#9d174d", actBg: "linear-gradient(135deg,#db2777,#ec4899)" },
  { bg: "#fff7ed", bd: "#fed7aa", fg: "#9a3412", actBg: "linear-gradient(135deg,#ea580c,#f59e0b)" },
  { bg: "#ecfdf5", bd: "#a7f3d0", fg: "#065f46", actBg: "linear-gradient(135deg,#059669,#10b981)" },
  { bg: "#ecfeff", bd: "#a5f3fc", fg: "#155e75", actBg: "linear-gradient(135deg,#0284c7,#06b6d4)" },
  { bg: "#f5f3ff", bd: "#ddd6fe", fg: "#5b21b6", actBg: "linear-gradient(135deg,#7c3aed,#a855f7)" },
];

const swatch = (name) => COLOR_MAP[String(name || "").toLowerCase().trim()] || "#cbd5e1";

const getInitials = (name = "S") => {
  const parts = String(name || "S").trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
};

const normalizeWaPhone = (raw = "") => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const readFollowedStores = () => {
  try {
    const list = JSON.parse(localStorage.getItem(FOLLOW_KEY) || "[]");
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
};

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

/* ══════════════════════════════════════════════════════════════════
   SCOPED CSS — Crisp sharp corners (3px–6px), multi-color premium UX
══════════════════════════════════════════════════════════════════ */
const CSS = `
  .st-root {
    background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
    min-height: 100vh;
    padding-bottom: 56px;
    font-family: 'DM Sans', 'Outfit', system-ui, sans-serif;
    color: #0f172a;
  }
  .st-root * { box-sizing: border-box; }
  .st-root input[type=number]::-webkit-inner-spin-button,
  .st-root input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }

  @keyframes st-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  @keyframes st-progress {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(300%); }
  }
  @keyframes st-cardIn {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .st-wrap {
    width: 100%;
    max-width: 1440px;
    margin-inline: auto;
    padding: 12px 16px 0;
  }
  @media (max-width: 639px) { .st-wrap { padding: 10px 10px 0; } }

  /* ── Breadcrumb ── */
  .st-crumb {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    margin-bottom: 11px;
    overflow-x: auto;
    white-space: nowrap;
    scrollbar-width: none;
  }
  .st-crumb::-webkit-scrollbar { display: none; }
  .st-crumb a { color: #4f46e5; text-decoration: none; font-weight: 700; }
  .st-crumb a:hover { text-decoration: underline; }

  /* ── Hero Store Banner ── */
  .st-hero {
    position: relative;
    overflow: hidden;
    border-radius: 6px;
    background: linear-gradient(125deg, #0f172a 0%, #1e1b4b 44%, #6d28d9 78%, #be185d 100%);
    color: #ffffff;
    box-shadow: 0 14px 32px -18px rgba(49, 46, 129, 0.55);
    margin-bottom: 12px;
  }
  .st-rainbow {
    height: 3px;
    width: 100%;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981, #0ea5e9);
  }
  .st-hero-inner {
    padding: 18px 20px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 18px;
    flex-wrap: wrap;
  }
  @media (max-width: 639px) { .st-hero-inner { padding: 14px 13px; gap: 13px; } }

  .st-hero-left {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    flex: 1 1 320px;
    min-width: 0;
  }
  .st-avatar {
    width: 58px;
    height: 58px;
    border-radius: 6px;
    background: linear-gradient(135deg, #6366f1, #ec4899, #f59e0b);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 800;
    flex-shrink: 0;
    border: 2px solid rgba(255, 255, 255, 0.25);
    overflow: hidden;
    box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.45);
  }
  .st-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
  @media (max-width: 639px) { .st-avatar { width: 48px; height: 48px; font-size: 17px; } }

  .st-title-row {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
  }
  .st-title {
    margin: 0;
    font-size: clamp(18px, 2.2vw, 23px);
    font-weight: 800;
    color: #ffffff;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }
  .st-verified-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    border-radius: 4px;
    background: rgba(14, 165, 233, 0.22);
    border: 1px solid rgba(125, 211, 252, 0.45);
    color: #bae6fd;
    font-size: 10.5px;
    font-weight: 800;
  }
  .st-bio {
    margin: 6px 0 0;
    font-size: 12.5px;
    line-height: 1.55;
    color: rgba(255, 255, 255, 0.82);
    max-width: 720px;
  }
  .st-bio-toggle {
    background: none;
    border: none;
    color: #fde68a;
    font-size: 11.5px;
    font-weight: 800;
    padding: 0;
    margin-left: 6px;
    cursor: pointer;
  }
  .st-hero-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 11px;
  }
  .st-act-btn {
    height: 30px;
    padding: 0 11px;
    border-radius: 5px;
    font-size: 11.5px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    text-decoration: none;
    border: 1px solid rgba(255, 255, 255, 0.28);
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
    transition: all 0.15s ease;
    white-space: nowrap;
  }
  .st-act-btn:hover { background: rgba(255, 255, 255, 0.22); transform: translateY(-1px); }
  .st-act-btn.follow { background: #ffffff; border-color: #ffffff; color: #0f172a; }
  .st-act-btn.following { background: #10b981; border-color: #10b981; color: #ffffff; }
  .st-act-btn.wa { background: rgba(16, 185, 129, 0.22); border-color: rgba(52, 211, 153, 0.5); color: #d1fae5; }
  .st-loc-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11.5px;
    color: rgba(255, 255, 255, 0.78);
    font-weight: 600;
  }

  /* ── KPI Stat Tiles ── */
  .st-kpis {
    display: grid;
    grid-template-columns: repeat(4, minmax(72px, 1fr));
    gap: 8px;
    align-self: center;
  }
  @media (max-width: 767px) {
    .st-kpis { width: 100%; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  }
  .st-kpi {
    text-align: center;
    padding: 9px 12px;
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(6px);
  }
  @media (max-width: 639px) { .st-kpi { padding: 7px 5px; } }
  .st-kpi-btn { cursor: pointer; transition: background 0.15s ease, transform 0.15s ease; }
  .st-kpi-btn:hover { background: rgba(255, 255, 255, 0.22); transform: translateY(-1px); }
  .st-kpi-val {
    font-size: clamp(15px, 1.8vw, 19px);
    font-weight: 800;
    color: #ffffff;
    line-height: 1.1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
  }
  .st-kpi-lbl {
    font-size: 10px;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.72);
    margin-top: 3px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  /* ── Horizontal Category Tabs ── */
  .st-cat-tabs {
    display: flex;
    align-items: center;
    gap: 7px;
    overflow-x: auto;
    padding: 2px 0 8px;
    margin-bottom: 6px;
    scrollbar-width: none;
  }
  .st-cat-tabs::-webkit-scrollbar { display: none; }
  .st-cat-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 11px;
    border-radius: 4px;
    border: 1px solid transparent;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    transition: transform 0.14s ease, box-shadow 0.14s ease;
  }
  .st-cat-tab:hover { transform: translateY(-1px); }
  .st-cat-tab.active {
    color: #ffffff !important;
    border-color: transparent !important;
    box-shadow: 0 6px 14px -8px rgba(79, 70, 229, 0.65);
  }
  .st-cat-cnt {
    padding: 1px 6px;
    border-radius: 3px;
    font-size: 10px;
    font-weight: 800;
    background: rgba(15, 23, 42, 0.08);
  }
  .st-cat-tab.active .st-cat-cnt { background: rgba(255, 255, 255, 0.24); color: #ffffff; }

  /* ── Main Layout ── */
  .st-layout {
    display: flex;
    gap: 16px;
    align-items: flex-start;
  }

  /* ── Desktop Natural Full-Height Sidebar / Mobile Full-Screen Dialog ── */
  .st-sidebar-wrap {
    width: 248px;
    flex-shrink: 0;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
    box-shadow: 0 10px 26px -18px rgba(15, 23, 42, 0.2);
  }
  .st-filter-backdrop {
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
  .st-filter-backdrop.is-open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
  @media (max-width: 1023px) {
    .st-sidebar-wrap {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100dvh;
      max-height: 100dvh;
      z-index: 1250;
      border-radius: 0;
      border: none;
      display: flex;
      flex-direction: column;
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
    .st-sidebar-wrap.is-open {
      transform: translate3d(0, 0, 0) scale(1);
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
  }

  .st-sb-head {
    flex-shrink: 0;
    background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 58%, #312e81 100%);
    color: #ffffff;
    padding: 12px 13px;
  }
  .st-sb-head-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .st-sb-title {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 13.5px;
    font-weight: 800;
  }
  .st-sb-badge {
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 3px;
    background: linear-gradient(135deg, #f59e0b, #ec4899);
    color: #ffffff;
    font-size: 10px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .st-sb-close {
    width: 32px;
    height: 32px;
    border-radius: 5px;
    border: 1px solid rgba(255, 255, 255, 0.24);
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  .st-sb-tools {
    display: flex;
    gap: 6px;
    margin-top: 9px;
  }
  .st-sb-tool-btn {
    flex: 1;
    height: 27px;
    border-radius: 4px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }
  .st-sb-tool-btn:hover { background: rgba(255, 255, 255, 0.2); }
  .st-sb-body {
    flex: 1 1 auto;
    min-height: 0;
  }
  @media (max-width: 1023px) {
    .st-sb-body { overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
  }
  .st-sb-sec { border-bottom: 1px solid #f1f5f9; }
  .st-sb-sec:last-child { border-bottom: none; }
  .st-sb-sec-btn {
    width: 100%;
    padding: 11px 13px;
    background: none;
    border: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    color: #1e293b;
  }
  .st-sb-sec-btn:hover { background: #f8fafc; }
  .st-sb-sec-lbl {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .st-sb-sec-cnt {
    background: #4f46e5;
    color: #ffffff;
    border-radius: 3px;
    font-size: 9.5px;
    font-weight: 800;
    padding: 1px 5px;
  }
  .st-sb-sec-content { padding: 0 13px 12px; }
  .st-frow {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 4px;
    border-radius: 4px;
    background: none;
    border: none;
    cursor: pointer;
    text-align: left;
    font-size: 12.5px;
    color: #334155;
    transition: background 0.12s ease;
  }
  .st-frow:hover { background: #f8fafc; }
  .st-frow.on { color: #4338ca; font-weight: 700; background: #eef2ff; }
  .st-cb {
    width: 15px;
    height: 15px;
    border-radius: 3px;
    flex-shrink: 0;
    border: 1.8px solid #cbd5e1;
    background: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
  }
  .st-cb.on { background: linear-gradient(135deg, #4f46e5, #7c3aed); border-color: transparent; }

  .st-mini-input {
    width: 100%;
    height: 32px;
    padding: 0 8px;
    border: 1.5px solid #e2e8f0;
    border-radius: 4px;
    font-size: 12px;
    color: #0f172a;
    outline: none;
  }
  .st-mini-input:focus { border-color: #6366f1; }

  .st-sb-apply {
    width: 100%;
    height: 33px;
    border-radius: 5px;
    border: none;
    background: linear-gradient(135deg, #0f172a, #312e81);
    color: #ffffff;
    font-size: 12px;
    font-weight: 800;
    cursor: pointer;
  }
  .st-sb-footer {
    flex-shrink: 0;
    padding: 10px 13px calc(12px + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid #e2e8f0;
    background: #f8fafc;
    display: flex;
    gap: 8px;
  }
  .st-sb-foot-apply {
    flex: 1;
    height: 38px;
    border-radius: 5px;
    border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #ffffff;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
  }
  .st-sb-foot-reset {
    height: 38px;
    padding: 0 14px;
    border-radius: 5px;
    border: 1.5px solid #cbd5e1;
    background: #ffffff;
    color: #334155;
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
  }

  /* ── Rating Breakdown Bar ── */
  .st-bar-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    padding: 2px 4px;
    border-radius: 3px;
    border: none;
    background: none;
    cursor: pointer;
    margin-bottom: 4px;
  }
  .st-bar-btn:hover { background: #f8fafc; }
  .st-bar-track { flex: 1; height: 6px; border-radius: 99px; background: #e2e8f0; overflow: hidden; }
  .st-bar-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, #f59e0b, #f97316); transition: width 0.3s ease; }

  /* ── Sticky Hide-on-Scroll Toolbar ── */
  .st-main { flex: 1; min-width: 0; }
  .st-toolbar {
    position: sticky;
    top: 66px;
    z-index: 94;
    margin-bottom: 12px;
    transition: transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.22s ease;
    will-change: transform, opacity;
  }
  @media (max-width: 991px) { .st-toolbar { top: 58px; } }
  .st-toolbar.show { transform: translateY(0); opacity: 1; pointer-events: auto; }
  .st-toolbar.hide { transform: translateY(-130%); opacity: 0; pointer-events: none; }

  .st-toolbar-inner {
    background: rgba(255, 255, 255, 0.97);
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
    box-shadow: 0 8px 20px -16px rgba(15, 23, 42, 0.25);
    backdrop-filter: blur(10px);
  }
  .st-loadbar { height: 3px; width: 100%; background: #e2e8f0; overflow: hidden; }
  .st-loadbar-inner {
    height: 100%;
    width: 42%;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981);
    animation: st-progress 1s ease-in-out infinite;
  }
  .st-tb-row1 {
    padding: 9px 11px;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .st-search-box {
    flex: 1 1 210px;
    display: flex;
    align-items: center;
    height: 36px;
    border: 1.5px solid #cbd5e1;
    border-radius: 5px;
    background: #ffffff;
    overflow: hidden;
  }
  .st-search-box:focus-within { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1); }
  .st-search-ico { padding: 0 9px; color: #64748b; display: flex; align-items: center; }
  .st-search-input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    font-size: 13px;
    color: #0f172a;
    background: transparent;
  }
  .st-search-clear {
    width: 24px;
    height: 24px;
    margin-right: 4px;
    border-radius: 4px;
    border: none;
    background: #e2e8f0;
    color: #475569;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }
  .st-search-btn {
    height: 100%;
    padding: 0 14px;
    border: none;
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #ffffff;
    font-size: 12px;
    font-weight: 800;
    cursor: pointer;
    white-space: nowrap;
  }
  .st-ctrl-group {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .st-filter-btn {
    height: 36px;
    padding: 0 11px;
    border-radius: 5px;
    border: none;
    background: linear-gradient(135deg, #0f172a, #312e81);
    color: #ffffff;
    font-size: 12px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
  }
  .st-sort-sel {
    height: 36px;
    padding: 0 9px;
    border-radius: 5px;
    border: 1.5px solid #e2e8f0;
    background: #f8fafc;
    color: #0f172a;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    outline: none;
    max-width: 170px;
  }
  .st-vbtn {
    width: 34px;
    height: 36px;
    border-radius: 5px;
    border: 1.5px solid #e2e8f0;
    background: #f8fafc;
    color: #475569;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  .st-vbtn.act {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    border-color: transparent;
    color: #ffffff;
  }

  /* Quick filter pills & active chips */
  .st-tb-row2 {
    padding: 6px 11px 8px;
    border-top: 1px solid #f1f5f9;
    background: #fafaff;
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .st-tb-row2::-webkit-scrollbar { display: none; }
  .st-qchip {
    height: 26px;
    padding: 0 9px;
    border-radius: 4px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #334155;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    transition: all 0.14s ease;
  }
  .st-qchip:hover { border-color: #6366f1; color: #3730a3; }
  .st-qchip.on {
    background: linear-gradient(135deg, #ec4899, #f59e0b);
    border-color: transparent;
    color: #ffffff;
  }
  .st-chip {
    height: 25px;
    padding: 0 8px;
    border-radius: 4px;
    border: 1px solid #c7d2fe;
    background: #eef2ff;
    color: #3730a3;
    font-size: 11px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .st-chip.clear { background: #fff1f2; border-color: #fecdd3; color: #be123c; }

  /* ── Meta Line ── */
  .st-meta-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    color: #64748b;
    margin-bottom: 10px;
    padding-inline: 2px;
    gap: 8px;
    flex-wrap: wrap;
  }

  /* ── Product Grid (Exact Homepage ProductItem Cards) ── */
  .st-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 13px;
    width: 100%;
    overflow-anchor: auto;
  }
  .st-grid.list { grid-template-columns: 1fr; gap: 11px; }
  @media (max-width: 1279px) { .st-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 1023px) { .st-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 11px; } }
  @media (max-width: 639px) {
    .st-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 9px; }
    .st-grid.list { grid-template-columns: 1fr !important; gap: 11px; }
    .st-sort-sel { max-width: 132px; font-size: 11.5px; }
  }
  .st-item {
    min-width: 0;
    width: 100%;
    display: flex;
    animation: st-cardIn 0.24s ease-out both;
  }
  .st-item > * { width: 100%; }

  /* ── Skeletons ── */
  .st-skel-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
  }
  .st-skel-bar {
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%;
    animation: st-shimmer 1.2s infinite linear;
  }

  /* ── Empty / Error Cards ── */
  .st-state-card {
    background: #ffffff;
    border: 1.5px dashed #cbd5e1;
    border-radius: 6px;
    padding: 46px 20px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .st-state-btn {
    margin-top: 8px;
    height: 36px;
    padding: 0 18px;
    border-radius: 5px;
    border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }

  /* ── Back to Top ── */
  .st-scroll-top {
    position: fixed;
    right: 16px;
    bottom: 24px;
    z-index: 92;
    width: 38px;
    height: 38px;
    border-radius: 5px;
    border: none;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 10px 22px -8px rgba(79, 70, 229, 0.72);
  }
  @media (max-width: 1023px) { .st-scroll-top { bottom: 72px; } }
`;

const SbCheckbox = ({ checked }) => (
  <span className={`st-cb${checked ? " on" : ""}`}>
    {checked && <FiCheck size={10} strokeWidth={3} />}
  </span>
);

const SbSection = ({ title, open, onToggle, badge = 0, children }) => (
  <div className="st-sb-sec">
    <button type="button" className="st-sb-sec-btn" onClick={onToggle}>
      <span className="st-sb-sec-lbl">
        {title}
        {badge > 0 && <span className="st-sb-sec-cnt">{badge}</span>}
      </span>
      {open ? <FiChevronUp size={14} color="#64748b" /> : <FiChevronDown size={14} color="#64748b" />}
    </button>
    {open && <div className="st-sb-sec-content">{children}</div>}
  </div>
);

const StorePage = () => {
  const { sellerId } = useParams();
  const [sp, setSP] = useSearchParams();
  const dispatch = useDispatch();
  const scrollDir = useScrollDir(80);

  // Remote state
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const [sellerName, setSellerName] = useState("Seller Store");
  const [sellerProfile, setSellerProfile] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [categories, setCategories] = useState([]);
  const [filterOpts, setFilterOpts] = useState({
    brands: [], sizes: [], colors: [], ramOptions: [], weights: [],
    hasDiscount: false, hasOutOfStock: false,
  });
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, totalStoreProducts: 0, inStockCount: 0, saleCount: 0 });
  const [priceBounds, setPriceBounds] = useState({ min: 0, max: 0 });
  const [ratingStats, setRatingStats] = useState({ avg: 0, breakdown: {}, totalReviews: 0 });

  // UI state
  const [sbOpen, setSbOpen] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [brandQuery, setBrandQuery] = useState("");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1280
  );
  const [expanded, setExpanded] = useState({
    cat: true, price: true, rating: true, brand: true,
    color: true, size: false, ram: false, weight: false, discount: false, stock: false,
  });

  const [followed, setFollowed] = useState(() => readFollowedStores().includes(String(sellerId)));
  const [copiedStore, setCopiedStore] = useState(false);

  const reqIdRef = useRef(0);
  const abortRef = useRef(null);

  // URL params
  const p = (k) => sp.get(k) || "";
  const sortBy = p("sortBy") || "latest";
  const search = p("search");
  const catId = p("catId");
  const minPrice = p("minPrice");
  const maxPrice = p("maxPrice");
  const minRating = p("minRating");
  const stockStatus = p("stockStatus");
  const discountMin = p("discountMin");
  const saleOnly = p("saleOnly") === "true";
  const viewMode = p("view") === "list" ? "list" : "grid";

  const arrParam = useCallback(
    (key) => (sp.get(key) ? sp.get(key).split(",").filter(Boolean) : []),
    [sp]
  );
  const brands = useMemo(() => arrParam("brands"), [arrParam]);
  const colors = useMemo(() => arrParam("colors"), [arrParam]);
  const sizes = useMemo(() => arrParam("sizes"), [arrParam]);
  const ramOpts = useMemo(() => arrParam("ramOptions"), [arrParam]);
  const weights = useMemo(() => arrParam("weights"), [arrParam]);

  const [searchInput, setSearchInput] = useState(search);
  const [minPI, setMinPI] = useState(minPrice);
  const [maxPI, setMaxPI] = useState(maxPrice);

  // Sync local inputs & follow state
  useEffect(() => { setSearchInput(search); }, [search]);
  useEffect(() => { setMinPI(minPrice); setMaxPI(maxPrice); }, [minPrice, maxPrice]);
  useEffect(() => {
    setFollowed(readFollowedStores().includes(String(sellerId)));
    setLogoFailed(false);
    setBioExpanded(false);
    setSbOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [sellerId]);

  // Safety net: clear any leftover global loader
  useEffect(() => {
    dispatch(setGlobalLoading(false));
    return () => dispatch(setGlobalLoading(false));
  }, [dispatch]);

  // Track viewport width + scroll-top visibility
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Mobile/tablet full-screen filter dialog scroll lock, Escape, resize safety
  useEffect(() => {
    if (!sbOpen) return undefined;
    const shouldLock = window.innerWidth < 1024;
    const prevOverflow = document.body.style.overflow;
    if (shouldLock) document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") setSbOpen(false); };
    const onResize = () => { if (window.innerWidth >= 1024) setSbOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      if (shouldLock) document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [sbOpen]);

  // Helper to update URL search params cleanly
  const go = useCallback(
    (patches, opts = {}) => {
      setSP(
        (prev) => {
          const n = new URLSearchParams(prev);
          Object.entries(patches).forEach(([k, v]) => {
            if (v === "" || v === null || v === undefined || v === false || (Array.isArray(v) && v.length === 0)) {
              n.delete(k);
            } else {
              n.set(k, Array.isArray(v) ? v.join(",") : String(v));
            }
          });
          n.delete("page");
          return n;
        },
        { replace: true }
      );
      if (!opts.keepDrawer) setSbOpen(false);
    },
    [setSP]
  );

  const toggleArr = (key, cur, val) =>
    go({ [key]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] });

  const resetAll = useCallback(() => {
    setSearchInput("");
    setMinPI("");
    setMaxPI("");
    setBrandQuery("");
    const next = {};
    if (sortBy && sortBy !== "latest") next.sortBy = sortBy;
    if (viewMode === "list") next.view = "list";
    setSP(next, { replace: true });
    setSbOpen(false);
  }, [setSP, sortBy, viewMode]);

  // Reset to page 1 when any filter / search / sort / seller changes
  const filterKey = `${sellerId}|${sortBy}|${search}|${catId}|${minPrice}|${maxPrice}|${minRating}|${stockStatus}|${discountMin}|${saleOnly}|${brands.join(",")}|${colors.join(",")}|${sizes.join(",")}|${ramOpts.join(",")}|${weights.join(",")}`;
  useEffect(() => {
    setPage(1);
    setLoadMoreError(false);
    setLoadError(false);
  }, [filterKey]);

  // Fetch seller profile
  useEffect(() => {
    if (!sellerId) return;
    fetchDataFromApi(`/api/user/seller/store-profile/${sellerId}`).then((res) => {
      if (res?.success) {
        const prof = res?.seller?.storeProfile || null;
        setSellerProfile(prof);
        setSellerName(prof?.storeName || res?.seller?.name || "Seller Store");
      }
    });
  }, [sellerId]);

  // Build backend query string
  const buildApiQuery = useCallback(
    (pageNum) => {
      const q = new URLSearchParams();
      q.set("page", String(pageNum));
      q.set("limit", String(PAGE_LIMIT));
      q.set("sortBy", sortBy);
      if (search) q.set("search", search);
      if (catId) q.set("catId", catId);
      if (minPrice) q.set("minPrice", minPrice);
      if (maxPrice) q.set("maxPrice", maxPrice);
      if (minRating) q.set("minRating", minRating);
      if (stockStatus) q.set("stockStatus", stockStatus);
      if (discountMin) q.set("discountMin", discountMin);
      if (saleOnly) q.set("saleOnly", "true");
      if (brands.length) q.set("brands", brands.join(","));
      if (colors.length) q.set("colors", colors.join(","));
      if (sizes.length) q.set("sizes", sizes.join(","));
      if (ramOpts.length) q.set("ramOptions", ramOpts.join(","));
      if (weights.length) q.set("weights", weights.join(","));
      return q.toString();
    },
    [sortBy, search, catId, minPrice, maxPrice, minRating, stockStatus, discountMin, saleOnly, brands, colors, sizes, ramOpts, weights]
  );

  // Fetch products (initial replace or infinite append with AbortController + seq guard)
  useEffect(() => {
    if (!sellerId) return;
    const isAppend = page > 1;
    const myReqId = ++reqIdRef.current;

    if (!isAppend && abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    if (isAppend) {
      setLoadingMore(true);
      setLoadMoreError(false);
    } else {
      setLoading(true);
      setLoadError(false);
    }

    const qs = buildApiQuery(page);
    fetchDataFromApi(`/api/product/store/${sellerId}?${qs}`, { signal: controller.signal })
      .then((res) => {
        if (res?.aborted || myReqId !== reqIdRef.current) return;
        if (res?.success) {
          const list = Array.isArray(res.products) ? res.products : [];
          setProducts((prev) => {
            if (!isAppend) return list;
            const seen = new Set(prev.map((x) => String(x?._id || "")));
            return [...prev, ...list.filter((x) => !seen.has(String(x?._id || "")))];
          });

          const total = Number(res.total || 0);
          const totalStore = Number(res.totalStoreProducts ?? total);
          setMeta({
            total,
            totalPages: Number(res.totalPages || 1),
            totalStoreProducts: totalStore,
            inStockCount: Number(res.inStockCount ?? 0),
            saleCount: Number(res.saleCount ?? 0),
          });
          if (res.priceBounds) setPriceBounds(res.priceBounds);
          if (res.filterOptions) setFilterOpts(res.filterOptions);
          if (res.ratingStats) setRatingStats(res.ratingStats);

          // Use backend categories; fallback derive from products if backend hasn't restarted yet
          if (Array.isArray(res.categories) && res.categories.length > 0) {
            setCategories(res.categories);
          } else if (!catId && !search && list.length > 0) {
            const cMap = new Map();
            list.forEach((prod) => {
              if (!prod?.catId) return;
              const k = String(prod.catId);
              const cur = cMap.get(k) || { _id: k, name: prod.catName || "Category", total: 0 };
              cur.total += 1;
              cMap.set(k, cur);
            });
            setCategories((prev) => (prev.length > 0 ? prev : Array.from(cMap.values())));
          }

          if (list[0]) {
            setSellerName((prev) =>
              prev && prev !== "Seller Store"
                ? prev
                : list[0]?.seller?.storeProfile?.storeName || list[0]?.seller?.name || "Seller Store"
            );
          }
        } else {
          if (isAppend) setLoadMoreError(true);
          else setLoadError(true);
        }
      })
      .catch(() => {
        if (myReqId !== reqIdRef.current) return;
        if (isAppend) setLoadMoreError(true);
        else setLoadError(true);
      })
      .finally(() => {
        if (myReqId === reqIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      });

    return () => controller.abort();
  }, [sellerId, page, retryKey, buildApiQuery, catId, search]);

  const hasMore = page < meta.totalPages && products.length > 0 && products.length < meta.total;

  const handleLoadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    setLoadMoreError(false);
    setPage((pNum) => (pNum < meta.totalPages ? pNum + 1 : pNum));
  }, [loading, loadingMore, hasMore, meta.totalPages]);

  const handleRetryLoadMore = useCallback(() => {
    setLoadMoreError(false);
    setRetryKey((k) => k + 1);
  }, []);

  const sentinelRef = useInfiniteScroll({
    enabled: true,
    hasMore: hasMore && !loadMoreError,
    loading: loading || loadingMore,
    onLoadMore: handleLoadMore,
    rootMargin: "900px 0px",
  });

  // Follow / Share handlers
  const toggleFollow = () => {
    setFollowed((prev) => {
      const next = !prev;
      try {
        const set = new Set(readFollowedStores());
        if (next) set.add(String(sellerId));
        else set.delete(String(sellerId));
        localStorage.setItem(FOLLOW_KEY, JSON.stringify(Array.from(set)));
      } catch {
        // ignore
      }
      toast.success(next ? `Following ${sellerName}` : `Unfollowed ${sellerName}`);
      return next;
    });
  };

  const shareStore = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${sellerName} | ZeeDaddy`, url });
        return;
      }
    } catch {
      // dismissed or fallback
    }
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedStore(true);
      toast.success("Store link copied!");
      setTimeout(() => setCopiedStore(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const allExpanded = Object.values(expanded).every(Boolean);
  const toggleAllSections = () => {
    const next = !allExpanded;
    setExpanded({
      cat: next, price: next, rating: next, brand: next,
      color: next, size: next, ram: next, weight: next, discount: next, stock: next,
    });
  };

  const activeCount = [
    catId, minPrice, maxPrice, minRating, search, stockStatus, discountMin, saleOnly ? "1" : "",
    ...brands, ...colors, ...sizes, ...ramOpts, ...weights,
  ].filter(Boolean).length;

  const filteredBrands = useMemo(() => {
    const list = filterOpts.brands || [];
    const q = brandQuery.trim().toLowerCase();
    return q ? list.filter((b) => b.toLowerCase().includes(q)) : list;
  }, [filterOpts.brands, brandQuery]);

  const storeLogo = sellerProfile?.storeLogo || sellerProfile?.logo || sellerProfile?.avatar || "";
  const hasLogo = Boolean(storeLogo && !logoFailed);
  const bioText =
    sellerProfile?.description || "Verified ZeeDaddy Seller · Quality Assured · Fast Dispatch & Easy Returns";
  const isLongBio = bioText.length > 150;
  const shownBio = isLongBio && !bioExpanded ? `${bioText.slice(0, 150)}…` : bioText;
  const waPhone = normalizeWaPhone(sellerProfile?.contactNo || "");
  const useListCards = viewMode === "list" && windowWidth >= 640;
  const toolbarHidden = scrollDir === "down" && !sbOpen;

  /* ── Shared Sidebar Content ── */
  const renderSidebarContent = () => (
    <>
      <div className="st-sb-head">
        <div className="st-sb-head-top">
          <div className="st-sb-title">
            <MdTune size={16} />
            <span>Filters</span>
            {activeCount > 0 && <span className="st-sb-badge">{activeCount}</span>}
          </div>
          <button
            type="button"
            className="st-sb-close lg:!hidden"
            onClick={() => setSbOpen(false)}
            aria-label="Close filters"
          >
            <FiX size={17} />
          </button>
        </div>
        <div className="st-sb-tools">
          <button type="button" className="st-sb-tool-btn" onClick={toggleAllSections}>
            {allExpanded ? "Collapse All" : "Expand All"}
          </button>
          <button type="button" className="st-sb-tool-btn" onClick={resetAll}>
            <MdRefresh size={13} /> Reset
          </button>
        </div>
      </div>

      <div className="st-sb-body">
        {/* Category */}
        <SbSection
          title="Category"
          open={expanded.cat}
          onToggle={() => setExpanded((e) => ({ ...e, cat: !e.cat }))}
          badge={catId ? 1 : 0}
        >
          {[{ _id: "", name: "All Categories", total: meta.totalStoreProducts || meta.total }, ...categories].map((cat) => (
            <button
              key={cat._id || "all"}
              type="button"
              className={`st-frow${catId === cat._id ? " on" : ""}`}
              onClick={() => go({ catId: cat._id })}
            >
              <SbCheckbox checked={catId === cat._id} />
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {cat.name}
              </span>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>{cat.total}</span>
            </button>
          ))}
        </SbSection>

        {/* Price Range */}
        <SbSection
          title="Price Range"
          open={expanded.price}
          onToggle={() => setExpanded((e) => ({ ...e, price: !e.price }))}
          badge={minPrice || maxPrice ? 1 : 0}
        >
          {priceBounds.max > 0 && (
            <div style={{ fontSize: 11, color: "#64748b", marginBottom: 6, fontWeight: 600 }}>
              Store range: ₹{priceBounds.min.toLocaleString("en-IN")} – ₹{priceBounds.max.toLocaleString("en-IN")}
            </div>
          )}
          {QUICK_PRICES.map((r) => {
            const active = minPrice === r.min && maxPrice === r.max;
            return (
              <button
                key={r.l}
                type="button"
                className={`st-frow${active ? " on" : ""}`}
                onClick={() => {
                  setMinPI(r.min);
                  setMaxPI(r.max);
                  go({ minPrice: r.min, maxPrice: r.max });
                }}
              >
                <span>{r.l}</span>
              </button>
            );
          })}
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <input
              type="number"
              className="st-mini-input"
              placeholder="Min ₹"
              value={minPI}
              onChange={(e) => setMinPI(e.target.value)}
            />
            <input
              type="number"
              className="st-mini-input"
              placeholder="Max ₹"
              value={maxPI}
              onChange={(e) => setMaxPI(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="st-sb-apply"
            style={{ marginTop: 8 }}
            onClick={() => go({ minPrice: minPI, maxPrice: maxPI })}
          >
            Apply Price
          </button>
        </SbSection>

        {/* Customer Rating */}
        <SbSection
          title="Customer Rating"
          open={expanded.rating}
          onToggle={() => setExpanded((e) => ({ ...e, rating: !e.rating }))}
          badge={minRating ? 1 : 0}
        >
          {[4, 3, 2].map((r) => {
            const active = minRating === String(r);
            return (
              <button
                key={r}
                type="button"
                className={`st-frow${active ? " on" : ""}`}
                onClick={() => go({ minRating: active ? "" : String(r) })}
              >
                <SbCheckbox checked={active} />
                <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                  <FaStar size={11} color="#f59e0b" /> {r}★ &amp; above
                </span>
              </button>
            );
          })}

          {ratingStats?.totalReviews > 0 && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #f1f5f9" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", lineHeight: 1 }}>
                  {ratingStats.avg}
                </span>
                <div>
                  <div style={{ display: "flex", gap: 2 }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <FaStar key={s} size={11} color={s <= Math.round(ratingStats.avg) ? "#f59e0b" : "#e2e8f0"} />
                    ))}
                  </div>
                  <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 2 }}>
                    {ratingStats.totalReviews} ratings
                  </div>
                </div>
              </div>
              {[5, 4, 3, 2, 1].map((s) => {
                const cnt = ratingStats.breakdown?.[s] || 0;
                const pct = ratingStats.totalReviews > 0 ? Math.round((cnt / ratingStats.totalReviews) * 100) : 0;
                return (
                  <button
                    key={s}
                    type="button"
                    className="st-bar-btn"
                    onClick={() => go({ minRating: minRating === String(s) ? "" : String(s) })}
                    title={`Filter ${s}★ & above`}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, width: 10, color: "#475569" }}>{s}</span>
                    <FaStar size={10} color="#f59e0b" />
                    <span className="st-bar-track">
                      <span className="st-bar-fill" style={{ width: `${pct}%`, display: "block" }} />
                    </span>
                    <span style={{ fontSize: 10.5, color: "#64748b", width: 22, textAlign: "right" }}>{cnt}</span>
                  </button>
                );
              })}
            </div>
          )}
        </SbSection>

        {/* Brand */}
        {filterOpts.brands?.length > 0 && (
          <SbSection
            title="Brand"
            open={expanded.brand}
            onToggle={() => setExpanded((e) => ({ ...e, brand: !e.brand }))}
            badge={brands.length}
          >
            {filterOpts.brands.length > 6 && (
              <input
                type="text"
                className="st-mini-input"
                style={{ marginBottom: 7 }}
                placeholder="Search brand…"
                value={brandQuery}
                onChange={(e) => setBrandQuery(e.target.value)}
              />
            )}
            <div style={{ maxHeight: 190, overflowY: "auto" }}>
              {filteredBrands.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`st-frow${brands.includes(b) ? " on" : ""}`}
                  onClick={() => toggleArr("brands", brands, b)}
                >
                  <SbCheckbox checked={brands.includes(b)} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b}</span>
                </button>
              ))}
            </div>
          </SbSection>
        )}

        {/* Color */}
        {filterOpts.colors?.length > 0 && (
          <SbSection
            title="Color"
            open={expanded.color}
            onToggle={() => setExpanded((e) => ({ ...e, color: !e.color }))}
            badge={colors.length}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {filterOpts.colors.map((c) => {
                const active = colors.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    onClick={() => toggleArr("colors", colors, c)}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: "50%",
                      border: `2px solid ${active ? "#4f46e5" : "#cbd5e1"}`,
                      background: swatch(c),
                      cursor: "pointer",
                      boxShadow: active ? "0 0 0 2px #fff, 0 0 0 4px #4f46e5" : "none",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {active && <FiCheck size={11} color={String(c).toLowerCase() === "white" ? "#0f172a" : "#fff"} strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </SbSection>
        )}

        {/* Size */}
        {filterOpts.sizes?.length > 0 && (
          <SbSection
            title="Size"
            open={expanded.size}
            onToggle={() => setExpanded((e) => ({ ...e, size: !e.size }))}
            badge={sizes.length}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {filterOpts.sizes.map((s) => {
                const active = sizes.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleArr("sizes", sizes, s)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 4,
                      border: `1.5px solid ${active ? "#4f46e5" : "#cbd5e1"}`,
                      background: active ? "#eef2ff" : "#ffffff",
                      color: active ? "#3730a3" : "#334155",
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </SbSection>
        )}

        {/* RAM */}
        {filterOpts.ramOptions?.length > 0 && (
          <SbSection
            title="RAM"
            open={expanded.ram}
            onToggle={() => setExpanded((e) => ({ ...e, ram: !e.ram }))}
            badge={ramOpts.length}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {filterOpts.ramOptions.map((r) => {
                const active = ramOpts.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleArr("ramOptions", ramOpts, r)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 4,
                      border: `1.5px solid ${active ? "#4f46e5" : "#cbd5e1"}`,
                      background: active ? "#eef2ff" : "#ffffff",
                      color: active ? "#3730a3" : "#334155",
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </SbSection>
        )}

        {/* Weight */}
        {filterOpts.weights?.length > 0 && (
          <SbSection
            title="Weight"
            open={expanded.weight}
            onToggle={() => setExpanded((e) => ({ ...e, weight: !e.weight }))}
            badge={weights.length}
          >
            {filterOpts.weights.map((w) => (
              <button
                key={w}
                type="button"
                className={`st-frow${weights.includes(w) ? " on" : ""}`}
                onClick={() => toggleArr("weights", weights, w)}
              >
                <SbCheckbox checked={weights.includes(w)} />
                <span>{w}</span>
              </button>
            ))}
          </SbSection>
        )}

        {/* Discount */}
        {filterOpts.hasDiscount && (
          <SbSection
            title="Discount"
            open={expanded.discount}
            onToggle={() => setExpanded((e) => ({ ...e, discount: !e.discount }))}
            badge={discountMin ? 1 : 0}
          >
            {DISCOUNT_OPTS.map((d) => {
              const active = discountMin === d.v;
              return (
                <button
                  key={d.v}
                  type="button"
                  className={`st-frow${active ? " on" : ""}`}
                  onClick={() => go({ discountMin: active ? "" : d.v })}
                >
                  <SbCheckbox checked={active} />
                  <FiTag size={12} />
                  <span>{d.l}</span>
                </button>
              );
            })}
          </SbSection>
        )}

        {/* Availability */}
        <SbSection
          title="Availability"
          open={expanded.stock}
          onToggle={() => setExpanded((e) => ({ ...e, stock: !e.stock }))}
          badge={stockStatus ? 1 : 0}
        >
          {[
            { v: "", l: "All Items" },
            { v: "inStock", l: "In Stock Only" },
            ...(filterOpts.hasOutOfStock ? [{ v: "outOfStock", l: "Out of Stock" }] : []),
          ].map((s) => (
            <button
              key={s.v || "all"}
              type="button"
              className={`st-frow${stockStatus === s.v ? " on" : ""}`}
              onClick={() => go({ stockStatus: s.v })}
            >
              <SbCheckbox checked={stockStatus === s.v} />
              <span>{s.l}</span>
            </button>
          ))}
        </SbSection>
      </div>

      {/* Mobile full-screen footer */}
      <div className="st-sb-footer lg:!hidden">
        <button type="button" className="st-sb-foot-reset" onClick={resetAll}>
          Reset
        </button>
        <button type="button" className="st-sb-foot-apply" onClick={() => setSbOpen(false)}>
          Show {meta.total.toLocaleString("en-IN")} Products
        </button>
      </div>
    </>
  );

  return (
    <div className="st-root">
      <style>{CSS}</style>

      {/* Mobile / tablet filter dialog backdrop (always mounted for smooth fade-out) */}
      <div
        className={`st-filter-backdrop lg:!hidden${sbOpen ? " is-open" : ""}`}
        onClick={() => setSbOpen(false)}
        aria-hidden="true"
      />

      <div className="st-wrap">
        {/* ── Breadcrumb ── */}
        <div className="st-crumb">
          <Link to="/">Home</Link>
          <span style={{ color: "#cbd5e1" }}>/</span>
          <Link to="/products">Marketplace</Link>
          <span style={{ color: "#cbd5e1" }}>/</span>
          <span style={{ color: "#0f172a", fontWeight: 700 }}>{sellerName}</span>
        </div>

        {/* ── Seller Hero Banner ── */}
        <section className="st-hero">
          <div className="st-rainbow" />
          <div className="st-hero-inner">
            <div className="st-hero-left">
              <div className="st-avatar">
                {hasLogo ? (
                  <img src={storeLogo} alt={sellerName} onError={() => setLogoFailed(true)} />
                ) : (
                  getInitials(sellerName)
                )}
              </div>

              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="st-title-row">
                  <h1 className="st-title">{sellerName}</h1>
                  <span className="st-verified-badge">
                    <MdVerified size={13} /> Verified Seller
                  </span>
                </div>

                <p className="st-bio">
                  {shownBio}
                  {isLongBio && (
                    <button
                      type="button"
                      className="st-bio-toggle"
                      onClick={() => setBioExpanded((p) => !p)}
                    >
                      {bioExpanded ? "Show less" : "Read more"}
                    </button>
                  )}
                </p>

                <div className="st-hero-actions">
                  <button
                    type="button"
                    className={`st-act-btn ${followed ? "following" : "follow"}`}
                    onClick={toggleFollow}
                  >
                    {followed ? <><FiCheck size={12} /> Following</> : "+ Follow Store"}
                  </button>

                  <button type="button" className="st-act-btn" onClick={shareStore}>
                    {copiedStore ? <><FiCheck size={12} /> Copied!</> : <><FiShare2 size={12} /> Share Store</>}
                  </button>

                  {sellerProfile?.contactNo && (
                    <>
                      <a href={`tel:${sellerProfile.contactNo}`} className="st-act-btn">
                        <FiPhone size={12} /> Call
                      </a>
                      {waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${sellerName}, I saw your store on ZeeDaddy!`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="st-act-btn wa"
                        >
                          <FaWhatsapp size={13} /> WhatsApp
                        </a>
                      )}
                    </>
                  )}

                  {sellerProfile?.location && (
                    <span className="st-loc-pill">
                      <FiMapPin size={12} /> {sellerProfile.location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="st-kpis">
              <div className="st-kpi">
                <div className="st-kpi-val">{(meta.totalStoreProducts || meta.total).toLocaleString("en-IN")}</div>
                <div className="st-kpi-lbl">Products</div>
              </div>
              <button
                type="button"
                className="st-kpi st-kpi-btn"
                onClick={() => go({ minRating: minRating === "4" ? "" : "4" })}
                title="Filter 4★+ rated items"
              >
                <div className="st-kpi-val">
                  {ratingStats.avg > 0 ? ratingStats.avg : "—"}
                  <FaStar size={12} color="#fbbf24" />
                </div>
                <div className="st-kpi-lbl">Avg Rating</div>
              </button>
              <div className="st-kpi">
                <div className="st-kpi-val">{categories.length || "—"}</div>
                <div className="st-kpi-lbl">Categories</div>
              </div>
              <button
                type="button"
                className="st-kpi st-kpi-btn"
                onClick={() => go({ saleOnly: saleOnly ? false : true })}
                title="Toggle discounted offers"
              >
                <div className="st-kpi-val">{meta.saleCount || meta.inStockCount || "—"}</div>
                <div className="st-kpi-lbl">{meta.saleCount > 0 ? "On Offer" : "In Stock"}</div>
              </button>
            </div>
          </div>
        </section>

        {/* ── Dynamic Horizontal Category Tabs ── */}
        {categories.length > 0 && (
          <div className="st-cat-tabs" role="tablist" aria-label="Store categories">
            <button
              type="button"
              role="tab"
              aria-selected={!catId}
              className={`st-cat-tab${!catId ? " active" : ""}`}
              style={{
                background: !catId ? "linear-gradient(135deg,#0f172a,#312e81)" : "#ffffff",
                borderColor: !catId ? "transparent" : "#cbd5e1",
                color: !catId ? "#ffffff" : "#0f172a",
              }}
              onClick={() => go({ catId: "" })}
            >
              <FiShoppingBag size={12} />
              All Products
              <span className="st-cat-cnt">{meta.totalStoreProducts || meta.total}</span>
            </button>

            {categories.map((cat, idx) => {
              const pal = CAT_PALETTES[idx % CAT_PALETTES.length];
              const active = catId === cat._id;
              return (
                <button
                  key={cat._id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`st-cat-tab${active ? " active" : ""}`}
                  style={{
                    background: active ? pal.actBg : pal.bg,
                    borderColor: active ? "transparent" : pal.bd,
                    color: active ? "#ffffff" : pal.fg,
                  }}
                  onClick={() => go({ catId: active ? "" : cat._id })}
                >
                  {cat.name}
                  <span className="st-cat-cnt">{cat.total}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* ── Main Content Layout ── */}
        <div className="st-layout">
          {/* Desktop natural-height Sidebar / Mobile full-screen animated dialog */}
          <aside
            className={`st-sidebar-wrap${sbOpen ? " is-open" : ""}`}
            role={sbOpen ? "dialog" : undefined}
            aria-modal={sbOpen ? "true" : undefined}
            aria-label="Store filters"
          >
            {renderSidebarContent()}
          </aside>

          {/* Right Column */}
          <div className="st-main">
            {/* Sticky Hide-on-Scroll Toolbar */}
            <div className={`st-toolbar ${toolbarHidden ? "hide" : "show"}`}>
              <div className="st-toolbar-inner">
                {loading ? (
                  <div className="st-loadbar">
                    <div className="st-loadbar-inner" />
                  </div>
                ) : (
                  <div className="st-rainbow" />
                )}

                <div className="st-tb-row1">
                  <button
                    type="button"
                    className="st-filter-btn lg:!hidden"
                    onClick={() => setSbOpen(true)}
                  >
                    <MdTune size={14} />
                    <span>Filters</span>
                    {activeCount > 0 && <span className="st-sb-badge">{activeCount}</span>}
                  </button>

                  <form
                    className="st-search-box"
                    onSubmit={(e) => {
                      e.preventDefault();
                      go({ search: searchInput.trim() });
                    }}
                  >
                    <span className="st-search-ico"><FiSearch size={14} /></span>
                    <input
                      type="text"
                      className="st-search-input"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={`Search in ${sellerName}…`}
                      aria-label="Search products in this store"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        className="st-search-clear"
                        onClick={() => {
                          setSearchInput("");
                          if (search) go({ search: "" });
                        }}
                        aria-label="Clear search"
                      >
                        <FiX size={12} />
                      </button>
                    )}
                    <button type="submit" className="st-search-btn">Search</button>
                  </form>

                  <div className="st-ctrl-group">
                    <select
                      className="st-sort-sel"
                      value={sortBy}
                      onChange={(e) => go({ sortBy: e.target.value })}
                      aria-label="Sort store products"
                    >
                      {SORTS.map((o) => (
                        <option key={o.v} value={o.v}>{o.l}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className={`st-vbtn${viewMode === "grid" ? " act" : ""}`}
                      onClick={() => go({ view: "grid" })}
                      title="Grid view"
                      aria-label="Grid view"
                    >
                      <HiViewGrid size={15} />
                    </button>
                    <button
                      type="button"
                      className={`st-vbtn${viewMode === "list" ? " act" : ""}`}
                      onClick={() => go({ view: "list" })}
                      title="Single column view"
                      aria-label="Single column view"
                    >
                      <HiViewList size={15} />
                    </button>
                  </div>
                </div>

                {/* Quick Filters & Active Chips */}
                <div className="st-tb-row2">
                  <button
                    type="button"
                    className={`st-qchip${saleOnly ? " on" : ""}`}
                    onClick={() => go({ saleOnly: !saleOnly })}
                  >
                    🔥 On Sale
                  </button>
                  <button
                    type="button"
                    className={`st-qchip${stockStatus === "inStock" ? " on" : ""}`}
                    onClick={() => go({ stockStatus: stockStatus === "inStock" ? "" : "inStock" })}
                  >
                    ✅ In Stock
                  </button>
                  <button
                    type="button"
                    className={`st-qchip${minRating === "4" ? " on" : ""}`}
                    onClick={() => go({ minRating: minRating === "4" ? "" : "4" })}
                  >
                    ⭐ 4★+
                  </button>
                  <button
                    type="button"
                    className={`st-qchip${discountMin === "30" ? " on" : ""}`}
                    onClick={() => go({ discountMin: discountMin === "30" ? "" : "30" })}
                  >
                    ⚡ 30%+ Off
                  </button>
                  <button
                    type="button"
                    className={`st-qchip${!minPrice && maxPrice === "500" ? " on" : ""}`}
                    onClick={() =>
                      !minPrice && maxPrice === "500"
                        ? go({ minPrice: "", maxPrice: "" })
                        : go({ minPrice: "", maxPrice: "500" })
                    }
                  >
                    💰 Under ₹500
                  </button>

                  {search && (
                    <button type="button" className="st-chip" onClick={() => { setSearchInput(""); go({ search: "" }); }}>
                      &ldquo;{search}&rdquo; <MdClose size={11} />
                    </button>
                  )}
                  {(minPrice || maxPrice) && !( !minPrice && maxPrice === "500" ) && (
                    <button type="button" className="st-chip" onClick={() => { setMinPI(""); setMaxPI(""); go({ minPrice: "", maxPrice: "" }); }}>
                      ₹{minPrice || "0"}–₹{maxPrice || "∞"} <MdClose size={11} />
                    </button>
                  )}
                  {brands.map((b) => (
                    <button key={`b-${b}`} type="button" className="st-chip" onClick={() => toggleArr("brands", brands, b)}>
                      {b} <MdClose size={11} />
                    </button>
                  ))}
                  {colors.map((c) => (
                    <button key={`c-${c}`} type="button" className="st-chip" onClick={() => toggleArr("colors", colors, c)}>
                      {c} <MdClose size={11} />
                    </button>
                  ))}
                  {sizes.map((s) => (
                    <button key={`s-${s}`} type="button" className="st-chip" onClick={() => toggleArr("sizes", sizes, s)}>
                      Size: {s} <MdClose size={11} />
                    </button>
                  ))}
                  {ramOpts.map((r) => (
                    <button key={`r-${r}`} type="button" className="st-chip" onClick={() => toggleArr("ramOptions", ramOpts, r)}>
                      RAM: {r} <MdClose size={11} />
                    </button>
                  ))}
                  {weights.map((w) => (
                    <button key={`w-${w}`} type="button" className="st-chip" onClick={() => toggleArr("weights", weights, w)}>
                      Wt: {w} <MdClose size={11} />
                    </button>
                  ))}
                  {minRating && minRating !== "4" && (
                    <button type="button" className="st-chip" onClick={() => go({ minRating: "" })}>
                      {minRating}★+ <MdClose size={11} />
                    </button>
                  )}
                  {discountMin && discountMin !== "30" && (
                    <button type="button" className="st-chip" onClick={() => go({ discountMin: "" })}>
                      {discountMin}%+ Off <MdClose size={11} />
                    </button>
                  )}
                  {stockStatus === "outOfStock" && (
                    <button type="button" className="st-chip" onClick={() => go({ stockStatus: "" })}>
                      Out of Stock <MdClose size={11} />
                    </button>
                  )}
                  {activeCount > 0 && (
                    <button type="button" className="st-chip clear" onClick={resetAll}>
                      Clear all <MdClose size={11} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Count line */}
            {!loading && !loadError && (
              <div className="st-meta-line">
                <span>
                  Showing <strong style={{ color: "#0f172a" }}>{products.length}</strong> of{" "}
                  <strong style={{ color: "#0f172a" }}>{meta.total}</strong> product{meta.total === 1 ? "" : "s"}
                  {search && <> for &ldquo;<strong style={{ color: "#4f46e5" }}>{search}</strong>&rdquo;</>}
                </span>
                {activeCount > 0 && (
                  <span style={{ fontWeight: 700, color: "#4f46e5" }}>
                    {activeCount} filter{activeCount === 1 ? "" : "s"} active
                  </span>
                )}
              </div>
            )}

            {/* Products Grid / Skeletons / Error / Empty */}
            {loading ? (
              <div className={`st-grid${viewMode === "list" ? " list" : ""}`}>
                {Array.from({ length: useListCards ? 4 : 10 }).map((_, i) => (
                  <div key={i} className="st-skel-card">
                    <div className="st-skel-bar" style={{ aspectRatio: useListCards ? "auto" : "1 / 1", height: useListCards ? 120 : undefined }} />
                    <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 7 }}>
                      <div className="st-skel-bar" style={{ height: 9, width: "42%", borderRadius: 3 }} />
                      <div className="st-skel-bar" style={{ height: 11, width: "86%", borderRadius: 3 }} />
                      <div className="st-skel-bar" style={{ height: 13, width: "52%", borderRadius: 3 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="st-state-card" style={{ borderColor: "#fecdd3" }}>
                <FiAlertTriangle size={34} color="#e11d48" />
                <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>Could not load store products</div>
                <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>Please check your connection and try again.</p>
                <button type="button" className="st-state-btn" onClick={() => setRetryKey((k) => k + 1)}>
                  <MdRefresh size={15} /> Retry
                </button>
              </div>
            ) : products.length > 0 ? (
              <>
                <div className={`st-grid${viewMode === "list" ? " list" : ""}`}>
                  {products.map((item, idx) => (
                    <div
                      key={item?._id || idx}
                      className="st-item"
                      style={{ animationDelay: `${(idx % 10) * 16}ms` }}
                    >
                      {useListCards ? <ProductItemList item={item} /> : <ProductItem item={item} />}
                    </div>
                  ))}
                </div>

                <InfiniteScrollFooter
                  sentinelRef={sentinelRef}
                  loadingMore={loadingMore}
                  hasMore={hasMore}
                  loadedCount={products.length}
                  totalCount={meta.total}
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
            ) : (
              <div className="st-state-card">
                <div style={{ fontSize: 36 }}>🛍️</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>No matching products</div>
                <p style={{ margin: 0, fontSize: 13, color: "#64748b", maxWidth: 320 }}>
                  Try clearing a filter or searching with another keyword in this store.
                </p>
                {activeCount > 0 && (
                  <button type="button" className="st-state-btn" onClick={resetAll}>
                    <MdClose size={14} /> Clear All Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showScrollTop && (
        <button
          type="button"
          className="st-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
        >
          <FiArrowUp size={17} />
        </button>
      )}
    </div>
  );
};

export default StorePage;
