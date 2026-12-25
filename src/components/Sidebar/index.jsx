import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import "../Sidebar/style.css";
import { Collapse } from "react-collapse";
import { FaAngleDown, FaAngleRight, FaAngleUp } from "react-icons/fa6";
import RangeSlider from "react-range-slider-input";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import "react-range-slider-input/dist/style.css";
import Rating from "@mui/material/Rating";
import { useAppContext } from "../../hooks/useAppContext";
import { useLocation } from "react-router-dom";
import { postData, fetchDataFromApi } from "../../utils/api";
import { MdOutlineFilterAlt, MdRefresh, MdFilterList } from "react-icons/md";
import { FiSearch, FiX, FiCheck, FiSliders } from "react-icons/fi";

/* ═══════════════════════════════════════════════════════════════
   PREMIUM MULTI-COLOR SIDEBAR THEME (8px–12px crisp corners)
═══════════════════════════════════════════════════════════════ */
const CSS = `
  .sb-root { font-family: 'DM Sans', 'Outfit', system-ui, sans-serif; }
  .sb-root * { box-sizing: border-box; font-family: 'DM Sans', 'Outfit', system-ui, sans-serif; }

  .sb-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
    box-shadow: 0 10px 28px -18px rgba(15, 23, 42, 0.22);
    position: relative;
  }

  .sb-rainbow {
    height: 4px;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981, #0ea5e9);
  }

  /* ── Hero summary header ── */
  .sb-hero {
    padding: 13px 14px 12px;
    background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 58%, #312e81 100%);
    color: #ffffff;
  }

  .sb-hero-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .sb-hero-close {
    width: 34px;
    height: 34px;
    border-radius: 5px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.16s ease, transform 0.16s ease;
  }

  .sb-hero-close:hover {
    background: rgba(255, 255, 255, 0.24);
    transform: scale(1.04);
  }

  .sb-hero-close:active {
    transform: scale(0.95);
  }

  .sb-hero-brand {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .sb-hero-icon {
    width: 32px;
    height: 32px;
    border-radius: 5px;
    background: linear-gradient(135deg, #6366f1, #ec4899);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(236, 72, 153, 0.35);
    flex-shrink: 0;
  }

  .sb-hero-title {
    font-size: 13.5px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.01em;
    color: #ffffff;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .sb-hero-sub {
    font-size: 11px;
    color: rgba(255, 255, 255, 0.72);
    margin-top: 2px;
    font-weight: 500;
  }

  .sb-active-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 19px;
    height: 19px;
    padding: 0 6px;
    border-radius: 4px;
    background: linear-gradient(135deg, #f59e0b, #ec4899);
    color: #ffffff;
    font-size: 10.5px;
    font-weight: 800;
  }

  .sb-hero-tools {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
  }

  .sb-hero-btn {
    flex: 1;
    height: 28px;
    border-radius: 4px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    transition: background 0.15s ease, transform 0.12s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .sb-hero-btn:hover {
    background: rgba(255, 255, 255, 0.22);
  }

  .sb-hero-btn.reset:hover {
    background: rgba(239, 68, 68, 0.38);
    border-color: rgba(252, 165, 165, 0.65);
  }

  /* ── Quick toggles ── */
  .sb-quick-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 12px;
    border-bottom: 1px solid #f1f5f9;
    background: #f8fafc;
  }

  .sb-qpill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 5px 9px;
    border-radius: 5px;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #334155;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.16s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .sb-qpill:hover {
    border-color: #cbd5e1;
    transform: translateY(-1px);
  }

  .sb-qpill.sale.on {
    background: linear-gradient(135deg, #f97316, #ec4899);
    color: #ffffff;
    border-color: transparent;
    box-shadow: 0 4px 10px rgba(236, 72, 153, 0.28);
  }

  .sb-qpill.stock.on {
    background: linear-gradient(135deg, #10b981, #059669);
    color: #ffffff;
    border-color: transparent;
    box-shadow: 0 4px 10px rgba(16, 185, 129, 0.28);
  }

  .sb-qpill.rate.on {
    background: linear-gradient(135deg, #f59e0b, #d97706);
    color: #ffffff;
    border-color: transparent;
    box-shadow: 0 4px 10px rgba(245, 158, 11, 0.28);
  }

  /* ── Active Filter Chips ── */
  .sb-chips-wrap {
    padding: 9px 12px 10px;
    border-bottom: 1px solid #f1f5f9;
    background: linear-gradient(180deg, #fafaff 0%, #ffffff 100%);
  }

  .sb-chips-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #4f46e5;
    margin-bottom: 7px;
  }

  .sb-chips-clear {
    background: none;
    border: none;
    color: #e11d48;
    font-size: 10.5px;
    font-weight: 800;
    cursor: pointer;
    padding: 0;
    text-transform: none;
    letter-spacing: 0;
  }

  .sb-chips-list {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .sb-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3.5px 6px 3.5px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;
    border: 1px solid transparent;
    max-width: 100%;
  }

  .sb-chip button {
    width: 15px;
    height: 15px;
    border-radius: 3px;
    border: none;
    background: rgba(15, 23, 42, 0.12);
    color: inherit;
    font-size: 11px;
    line-height: 1;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    flex-shrink: 0;
  }

  .sb-chip button:hover {
    background: rgba(15, 23, 42, 0.22);
  }

  /* ── Collapsible sections ── */
  .sb-scroll-body {
    padding: 0 12px;
  }

  .sb-box {
    border-bottom: 1px solid #f1f5f9;
    padding: 12px 0;
  }

  .sb-box:last-child { border-bottom: none; }

  .sb-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    padding: 3px 2px;
    border-radius: 5px;
    gap: 8px;
    -webkit-tap-highlight-color: transparent;
    user-select: none;
    transition: background 0.15s ease;
  }

  .sb-head:hover { background: #f8fafc; }

  .sb-head-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .sb-sec-dot {
    width: 24px;
    height: 24px;
    border-radius: 4px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    flex-shrink: 0;
  }

  .sb-head-title {
    font-size: 11.5px;
    font-weight: 800;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: #1e293b;
  }

  .sb-sec-count {
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 800;
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .sb-head-arrow {
    width: 22px;
    height: 22px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #64748b;
    flex-shrink: 0;
    background: #f1f5f9;
    transition: all 0.18s ease;
  }

  .sb-head:hover .sb-head-arrow {
    background: #e2e8f0;
    color: #0f172a;
  }

  .sb-root .MuiFormControlLabel-root { margin: 0 !important; width: 100%; }
  .sb-root .MuiFormControlLabel-label {
    font-size: 12.5px !important;
    font-weight: 500 !important;
    color: #334155 !important;
    line-height: 1.35 !important;
  }
  .sb-root .MuiCheckbox-root {
    padding: 4px 7px 4px 2px !important;
    color: #cbd5e1 !important;
  }
  .sb-root .MuiCheckbox-root.Mui-checked { color: #4f46e5 !important; }
  .sb-root .MuiFormControlLabel-root:hover .MuiFormControlLabel-label { color: #0f172a !important; }

  /* ── Category search + tree ── */
  .sb-mini-search {
    position: relative;
    margin-bottom: 8px;
  }

  .sb-mini-search input {
    width: 100%;
    height: 32px;
    padding: 0 26px 0 28px;
    border-radius: 5px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #0f172a;
    font-size: 12px;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
  }

  .sb-mini-search input:focus {
    background: #ffffff;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
  }

  .sb-mini-search-icon {
    position: absolute;
    left: 9px;
    top: 50%;
    transform: translateY(-50%);
    color: #94a3b8;
    pointer-events: none;
  }

  .sb-mini-clear {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    width: 18px;
    height: 18px;
    border-radius: 3px;
    border: none;
    background: #e2e8f0;
    color: #475569;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }

  .sb-cat-row {
    display: flex;
    align-items: center;
    gap: 2px;
    border-radius: 4px;
    transition: background 0.15s;
    padding: 1px 3px;
  }
  .sb-cat-row:hover { background: #f1f5f9; }
  .sb-cat-row.active { background: #eef2ff; }
  .sb-cat-btn {
    text-align: left;
    font-size: 12.5px;
    font-weight: 500;
    color: #475569;
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px 2px;
    line-height: 1.35;
    flex: 1;
    transition: color 0.15s ease;
    -webkit-tap-highlight-color: transparent;
  }
  .sb-cat-btn:hover { color: #0f172a; }
  .sb-cat-btn.active { color: #4338ca; font-weight: 700; }
  .sb-cat-expand {
    width: 21px;
    height: 21px;
    border-radius: 4px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    cursor: pointer;
    color: #94a3b8;
    flex-shrink: 0;
    transition: all 0.16s ease;
  }
  .sb-cat-expand:hover { background: #e2e8f0; color: #0f172a; }
  .sb-cat-expand.open { color: #4f46e5; background: #e0e7ff; }
  .sb-subcat-wrap {
    border-left: 2px solid #e0e7ff;
    margin-left: 10px;
    padding-left: 8px;
    margin-top: 2px;
    overflow: hidden;
  }
  .sb-selected-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #ec4899;
    margin-left: 6px;
    vertical-align: middle;
  }

  /* ── Size Pill Grid ── */
  .sb-size-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .sb-size-pill {
    min-width: 42px;
    padding: 6px 10px;
    border-radius: 5px;
    border: 1.5px solid #e2e8f0;
    background: #f8fafc;
    color: #334155;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
    text-align: center;
  }

  .sb-size-pill:hover {
    border-color: #818cf8;
    background: #eef2ff;
    color: #3730a3;
  }

  .sb-size-pill.active {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    border-color: transparent;
    color: #ffffff;
    box-shadow: 0 4px 10px rgba(79, 70, 229, 0.28);
  }

  /* ── Colour Swatch Chips ── */
  .sb-color-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .sb-color-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 9px;
    border-radius: 5px;
    border: 1.5px solid #e2e8f0;
    background: #f8fafc;
    color: #334155;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .sb-color-chip:hover {
    border-color: #a5b4fc;
    background: #ffffff;
  }

  .sb-color-chip.active {
    border-color: #4f46e5;
    background: #eef2ff;
    color: #312e81;
    font-weight: 700;
  }

  .sb-color-swatch {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1.5px solid rgba(15, 23, 42, 0.16);
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  /* ── Price presets + inputs ── */
  .sb-price-presets {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-bottom: 12px;
    max-height: 240px;
    overflow-y: auto;
    padding-right: 2px;
  }
  @media (min-width: 1024px) {
    .sb-price-presets {
      max-height: none;
      overflow: visible;
    }
  }
  .sb-price-presets::-webkit-scrollbar { width: 4px; }
  .sb-price-presets::-webkit-scrollbar-track { background: #f8fafc; border-radius: 4px; }
  .sb-price-presets::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
  .sb-price-opt {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 6px 9px;
    border-radius: 5px;
    cursor: pointer;
    border: 1px solid transparent;
    transition: all 0.14s ease;
  }
  .sb-price-opt:hover { background: #f8fafc; border-color: #e2e8f0; }
  .sb-price-opt.active { background: #eef2ff; border-color: #c7d2fe; }
  .sb-price-radio {
    width: 15px;
    height: 15px;
    border-radius: 50%;
    border: 2px solid #cbd5e1;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.14s ease;
  }
  .sb-price-opt.active .sb-price-radio { border-color: #4f46e5; background: #4f46e5; }
  .sb-price-radio-dot { width: 5px; height: 5px; border-radius: 50%; background: #fff; opacity: 0; }
  .sb-price-opt.active .sb-price-radio-dot { opacity: 1; }
  .sb-price-lbl { font-size: 12.5px; font-weight: 500; color: #334155; flex: 1; }
  .sb-price-opt.active .sb-price-lbl { color: #312e81; font-weight: 700; }

  .sb-price-divider {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 10px 0 9px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #94a3b8;
  }
  .sb-price-divider::before, .sb-price-divider::after { content: ''; flex: 1; height: 1px; background: #e2e8f0; }

  .sb-price-inputs {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
  }

  .sb-price-input-box {
    display: flex;
    align-items: center;
    gap: 4px;
    background: #f8fafc;
    border: 1.5px solid #e2e8f0;
    border-radius: 5px;
    padding: 5px 8px;
    transition: border-color 0.15s ease, background 0.15s ease;
  }

  .sb-price-input-box:focus-within {
    border-color: #6366f1;
    background: #ffffff;
  }

  .sb-price-input-box span {
    font-size: 11.5px;
    font-weight: 800;
    color: #64748b;
  }

  .sb-price-input-box input {
    width: 100%;
    border: none;
    background: transparent;
    color: #0f172a;
    font-size: 12px;
    font-weight: 700;
    outline: none;
    min-width: 0;
  }

  .sb-rating-row {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 3px 6px;
    border-radius: 5px;
    cursor: pointer;
    border: 1px solid transparent;
    transition: all 0.14s ease;
  }
  .sb-rating-row:hover { background: #fffbeb; border-color: #fde68a; }
  .sb-rating-row.active { background: #fffbeb; border-color: #fbbf24; }

  .sb-more-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 8px;
    padding: 4px 10px;
    border-radius: 4px;
    border: 1px solid #c7d2fe;
    background: #eef2ff;
    font-size: 11.5px;
    font-weight: 700;
    color: #4338ca;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .sb-more-btn:hover { background: #4f46e5; color: #ffffff; border-color: transparent; }

  .sb-actions {
    display: flex;
    gap: 8px;
    padding: 12px;
    border-top: 1px solid #e2e8f0;
    background: #f8fafc;
  }

  .sb-apply-btn {
    flex: 1;
    height: 38px;
    border-radius: 5px;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #fff;
    border: none;
    cursor: pointer;
    font-size: 12.5px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    box-shadow: 0 6px 16px -8px rgba(79, 70, 229, 0.75);
    transition: all 0.16s ease;
  }
  .sb-apply-btn:hover { transform: translateY(-1px); filter: brightness(1.06); }
  .sb-apply-btn .sb-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    background: rgba(255, 255, 255, 0.24);
    border-radius: 4px;
    font-size: 10.5px;
    font-weight: 800;
  }

  .sb-reset-btn {
    height: 38px;
    padding: 0 12px;
    border-radius: 5px;
    background: #ffffff;
    color: #334155;
    border: 1.5px solid #cbd5e1;
    cursor: pointer;
    font-size: 12.5px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 4px;
    transition: all 0.16s ease;
  }
  .sb-reset-btn:hover { border-color: #e11d48; color: #e11d48; background: #fff1f2; }

  .sb-cancel-btn {
    width: calc(100% - 24px);
    height: 36px;
    margin: 0 12px 12px;
    border-radius: 5px;
    background: #ffffff;
    color: #334155;
    border: 1.5px solid #e2e8f0;
    cursor: pointer;
    font-size: 12.5px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
  }

  /* ═══════════════════════════════════════════
     DIALOG — crisp 12px corners + rainbow top
  ═══════════════════════════════════════════ */
  .sbd-overlay .MuiDialog-paper {
    border-radius: 6px !important;
    box-shadow: 0 24px 64px rgba(15, 23, 42, 0.22) !important;
    max-height: 88vh !important;
    overflow: hidden !important;
    margin: 16px !important;
  }
  .sbd-search-wrap { position: relative; }
  .sbd-search-input {
    width: 100%;
    padding: 9px 34px 9px 36px;
    border: 1.5px solid #e2e8f0;
    border-radius: 5px;
    background: #f8fafc;
    color: #0f172a;
    font-size: 13px;
    outline: none;
    transition: all 0.18s ease;
  }
  .sbd-search-input:focus { border-color: #6366f1; background: #fff; box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12); }
  .sbd-search-icon { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
  .sbd-clear-btn {
    position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
    width: 20px; height: 20px; border-radius: 4px; border: none;
    background: #e2e8f0; color: #475569; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
  }
  .sbd-opt-list { display: flex; flex-direction: column; gap: 3px; }
  .sbd-opt-row {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 11px; border-radius: 5px; cursor: pointer;
    border: 1px solid transparent; transition: all 0.14s ease;
  }
  .sbd-opt-row:hover { background: #f8fafc; border-color: #e2e8f0; }
  .sbd-opt-row.sbd-checked { background: #eef2ff; border-color: #c7d2fe; }
  .sbd-checkbox {
    width: 18px; height: 18px; border-radius: 3px;
    border: 2px solid #cbd5e1; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    background: #fff; transition: all 0.14s ease;
  }
  .sbd-opt-row.sbd-checked .sbd-checkbox {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    border-color: transparent;
  }
  .sbd-opt-label { font-size: 13px; font-weight: 500; color: #334155; flex: 1; }
  .sbd-opt-row.sbd-checked .sbd-opt-label { color: #312e81; font-weight: 700; }
  .sbd-no-results { padding: 30px 18px; text-align: center; color: #64748b; font-size: 13px; }
  .sbd-footer { display: flex; gap: 8px; padding: 12px 18px 16px; border-top: 1px solid #f1f5f9; background: #f8fafc; }
  .sbd-footer-apply {
    flex: 1; height: 40px; border-radius: 5px;
    background: linear-gradient(135deg, #4f46e5, #ec4899);
    color: #fff; border: none; cursor: pointer;
    font-size: 13px; font-weight: 800;
    display: flex; align-items: center; justify-content: center; gap: 6px;
  }
  .sbd-footer-cancel {
    height: 40px; padding: 0 16px; border-radius: 5px;
    background: #fff; color: #334155; border: 1.5px solid #cbd5e1;
    cursor: pointer; font-size: 13px; font-weight: 700;
  }
  .sbd-sel-badge {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 19px; height: 19px; padding: 0 6px;
    background: rgba(255, 255, 255, 0.25); color: #fff;
    border-radius: 4px; font-size: 10.5px; font-weight: 800;
  }
  .sbd-match { background: #e0e7ff; color: #3730a3; border-radius: 3px; padding: 0 2px; font-weight: 700; }
`;

const PRICE_RANGES = [
  { label: "Under ₹99",        min: 0,    max: 99 },
  { label: "₹99 – ₹199",       min: 99,   max: 199 },
  { label: "₹199 – ₹299",      min: 199,  max: 299 },
  { label: "₹299 – ₹499",      min: 299,  max: 499 },
  { label: "₹499 – ₹699",      min: 499,  max: 699 },
  { label: "₹699 – ₹999",      min: 699,  max: 999 },
  { label: "₹999 – ₹1,499",    min: 999,  max: 1499 },
  { label: "₹1,499 – ₹1,999",  min: 1499, max: 1999 },
  { label: "₹1,999 – ₹2,999",  min: 1999, max: 2999 },
  { label: "₹2,999 – ₹4,999",  min: 2999, max: 4999 },
  { label: "₹4,999 – ₹9,999",  min: 4999, max: 9999 },
  { label: "Above ₹9,999",     min: 9999, max: 60000 },
];

const FALLBACK_COLOR_HEX = {
  black: "#111827", white: "#ffffff", red: "#ef4444", blue: "#2563eb",
  navy: "#1e3a8a", green: "#16a34a", yellow: "#eab308", pink: "#ec4899",
  purple: "#7c3aed", violet: "#8b5cf6", orange: "#f97316", grey: "#6b7280",
  gray: "#6b7280", brown: "#92400e", beige: "#d6d3d1", gold: "#d97706",
  silver: "#94a3b8", maroon: "#881337", teal: "#0d9488", cyan: "#06b6d4",
  cream: "#fef3c7", olive: "#65a30d", peach: "#fdba74",
};

const SECTION_THEMES = {
  category: { icon: "🗂️", bg: "#eef2ff", badge: "#4f46e5" },
  brand:    { icon: "🏷️", bg: "#fdf2f8", badge: "#db2777" },
  size:     { icon: "📐", bg: "#f5f3ff", badge: "#7c3aed" },
  type:     { icon: "📦", bg: "#ecfeff", badge: "#0891b2" },
  price:    { icon: "💰", bg: "#ecfdf5", badge: "#059669" },
  color:    { icon: "🎨", bg: "#fff7ed", badge: "#ea580c" },
  stock:    { icon: "✅", bg: "#f0fdf4", badge: "#16a34a" },
  discount: { icon: "🔥", bg: "#fff1f2", badge: "#e11d48" },
  weight:   { icon: "⚖️", bg: "#f8fafc", badge: "#475569" },
  ram:      { icon: "⚡", bg: "#eff6ff", badge: "#2563eb" },
  rating:   { icon: "⭐", bg: "#fffbeb", badge: "#d97706" },
};

const resolveColorHex = (name = "", code = "") => {
  if (code && String(code).trim()) return code;
  const k = String(name || "").toLowerCase().trim();
  if (FALLBACK_COLOR_HEX[k]) return FALLBACK_COLOR_HEX[k];
  const hit = Object.keys(FALLBACK_COLOR_HEX).find((c) => k.includes(c));
  return hit ? FALLBACK_COLOR_HEX[hit] : "#94a3b8";
};

const isLightHex = (hex = "") => {
  const h = String(hex).replace("#", "");
  if (h.length !== 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 190;
};

const findCatNameById = (cats = [], id = "") => {
  const target = String(id || "");
  for (const c of cats) {
    if (String(c?._id) === target) return c?.name || "";
    if (c?.children?.length) {
      const nested = findCatNameById(c.children, target);
      if (nested) return nested;
    }
  }
  return "";
};

const filterCategoryTree = (cats = [], q = "") => {
  if (!q) return { nodes: cats, expandIds: [] };
  const lower = q.toLowerCase();
  const expandIds = [];
  const walk = (list) => {
    const out = [];
    for (const cat of list) {
      const nameMatch = String(cat?.name || "").toLowerCase().includes(lower);
      const childRes = cat?.children?.length ? walk(cat.children) : [];
      if (nameMatch || childRes.length > 0) {
        if (childRes.length > 0 && cat?._id) expandIds.push(cat._id);
        out.push({ ...cat, children: childRes.length > 0 ? childRes : cat.children || [] });
      }
    }
    return out;
  };
  return { nodes: walk(cats), expandIds };
};

const Section = ({ sectionKey, title, open, onToggle, count = 0, children }) => {
  const theme = SECTION_THEMES[sectionKey] || { icon: "•", bg: "#f1f5f9", badge: "#4f46e5" };
  return (
    <div className="sb-box">
      <div
        className="sb-head"
        onClick={onToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && onToggle()}
      >
        <div className="sb-head-left">
          <span className="sb-sec-dot" style={{ background: theme.bg }}>{theme.icon}</span>
          <span className="sb-head-title">{title}</span>
          {count > 0 && (
            <span className="sb-sec-count" style={{ background: theme.badge }}>{count}</span>
          )}
        </div>
        <span className="sb-head-arrow">{open ? <FaAngleUp size={10} /> : <FaAngleDown size={10} />}</span>
      </div>
      <Collapse isOpened={open}>
        <div style={{ paddingTop: 9 }}>{children}</div>
      </Collapse>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   FILTER DIALOG — search, Select All / Clear All, chips
══════════════════════════════════════════════════════════════ */
const FilterDialog = ({
  open,
  onClose,
  title,
  options,
  selectedValues,
  onApplySelection,
  getOptionKey,
  getOptionLabel,
}) => {
  const [query, setQuery] = useState("");
  const [selections, setSelections] = useState([]);
  const searchRef = useRef(null);

  useEffect(() => {
    if (open) {
      setSelections(selectedValues || []);
      setQuery("");
      setTimeout(() => searchRef.current?.focus(), 120);
    }
  }, [open, selectedValues]);

  const highlightText = (text, q) => {
    if (!q || typeof text !== "string") return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <span className="sbd-match">{text.slice(idx, idx + q.length)}</span>
        {text.slice(idx + q.length)}
      </>
    );
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((opt) => {
      const key = getOptionKey(opt);
      return String(key ?? "").toLowerCase().includes(q);
    });
  }, [query, options, getOptionKey]);

  const toggle = (key) =>
    setSelections((p) => (p.includes(key) ? p.filter((x) => x !== key) : [...p, key]));

  const handleSelectAllFiltered = () => {
    const keys = filtered.map(getOptionKey);
    setSelections((prev) => Array.from(new Set([...prev, ...keys])));
  };

  const handleApply = () => {
    onApplySelection(selections);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} className="sbd-overlay" fullWidth maxWidth="xs" TransitionProps={{ timeout: 200 }}>
      <DialogContent style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", maxHeight: "88vh" }}>
        <div className="sb-rainbow" />
        <div style={{ padding: "16px 18px 12px", borderBottom: "1px solid #f1f5f9", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 5,
                background: "linear-gradient(135deg,#4f46e5,#ec4899)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <MdFilterList size={16} color="#fff" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", lineHeight: 1.2 }}>{title}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>
                  {options.length} option{options.length !== 1 ? "s" : ""} · {selections.length} selected
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{
                width: 30, height: 30, borderRadius: 5,
                background: "#f1f5f9", border: "1px solid #e2e8f0",
                color: "#475569", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <FiX size={15} />
            </button>
          </div>

          <div className="sbd-search-wrap">
            <FiSearch className="sbd-search-icon" size={14} />
            <input
              ref={searchRef}
              type="text"
              className="sbd-search-input"
              placeholder={`Search ${title.toLowerCase()}…`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="sbd-clear-btn" onClick={() => setQuery("")}>
                <FiX size={11} />
              </button>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 9, gap: 8 }}>
            <button
              type="button"
              onClick={handleSelectAllFiltered}
              style={{
                fontSize: 11, fontWeight: 700, color: "#4338ca",
                background: "#eef2ff", border: "1px solid #c7d2fe",
                borderRadius: 4, padding: "4px 9px", cursor: "pointer",
              }}
            >
              Select All ({filtered.length})
            </button>
            {selections.length > 0 && (
              <button
                type="button"
                onClick={() => setSelections([])}
                style={{
                  fontSize: 11, fontWeight: 700, color: "#e11d48",
                  background: "#fff1f2", border: "1px solid #fecdd3",
                  borderRadius: 4, padding: "4px 9px", cursor: "pointer",
                }}
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {selections.length > 0 && !query && (
          <div style={{ padding: "9px 16px 0", display: "flex", flexWrap: "wrap", gap: 5, flexShrink: 0 }}>
            {selections.map((sel) => (
              <span
                key={String(sel)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 5,
                  padding: "3px 6px 3px 9px",
                  background: "#eef2ff", color: "#312e81",
                  border: "1px solid #c7d2fe",
                  borderRadius: 4, fontSize: 11, fontWeight: 700,
                }}
              >
                {String(sel)}
                <button
                  type="button"
                  onClick={() => toggle(sel)}
                  style={{
                    background: "rgba(79,70,229,0.16)", border: "none",
                    borderRadius: 4, width: 15, height: 15,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer", color: "#312e81", padding: 0,
                  }}
                >
                  <FiX size={9} />
                </button>
              </span>
            ))}
          </div>
        )}

        <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px 6px" }}>
          {filtered.length === 0 ? (
            <div className="sbd-no-results">
              <div style={{ fontSize: 28, marginBottom: 6 }}>🔍</div>
              No options match <strong>&ldquo;{query}&rdquo;</strong>
            </div>
          ) : (
            <div className="sbd-opt-list">
              {filtered.map((opt, i) => {
                const key = getOptionKey(opt);
                const checked = selections.includes(key);
                const displayLabel = getOptionLabel(opt);
                return (
                  <div
                    key={key ?? i}
                    className={`sbd-opt-row${checked ? " sbd-checked" : ""}`}
                    onClick={() => toggle(key)}
                  >
                    <div className="sbd-checkbox">
                      {checked && <FiCheck size={11} color="#fff" strokeWidth={3} />}
                    </div>
                    <span className="sbd-opt-label">
                      {query && typeof key === "string" ? highlightText(key, query) : displayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="sbd-footer">
          <button type="button" className="sbd-footer-cancel" onClick={onClose}>Cancel</button>
          <button type="button" className="sbd-footer-apply" onClick={handleApply}>
            <FiCheck size={14} strokeWidth={2.5} />
            Apply
            {selections.length > 0 && <span className="sbd-sel-badge">{selections.length}</span>}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ═══════════════════════════════════════════════════════════════
   SIDEBAR COMPONENT
═══════════════════════════════════════════════════════════════ */
export const Sidebar = (props) => {
  const [openSections, setOpenSections] = useState({
    category: true, brand: true, size: true, type: true,
    price: true, color: true, stock: false,
    discount: true, weight: false, ram: false, rating: true,
  });
  const toggleSection = (k) => setOpenSections((p) => ({ ...p, [k]: !p[k] }));
  const allExpanded = useMemo(() => Object.values(openSections).every(Boolean), [openSections]);
  const toggleAllSections = () => {
    const next = !allExpanded;
    setOpenSections({
      category: next, brand: next, size: next, type: next,
      price: next, color: next, stock: next,
      discount: next, weight: next, ram: next, rating: next,
    });
  };

  const [stableOptions, setStableOptions] = useState({
    brands: [], sizes: [], productTypes: [], weights: [], ramOptions: [],
  });
  const [availableColors, setAvailableColors] = useState([]);
  const [expandedCatIds, setExpandedCatIds] = useState([]);
  const [catQuery, setCatQuery] = useState("");

  const [internalCat, setInternalCat] = useState({ catId: [], subCatId: [], thirdsubCatId: [] });
  const [internalRating, setInternalRating] = useState([]);
  const [localColors, setLocalColors] = useState([]);
  const [price, setPrice] = useState([0, 60000]);
  const [minInput, setMinInput] = useState("0");
  const [maxInput, setMaxInput] = useState("60000");
  const [activePricePreset, setActivePricePreset] = useState(null);
  const [dialogCfg, setDialogCfg] = useState(null);

  const context = useAppContext();
  const location = useLocation();

  // Two-way color binding with parent when provided
  const activeColors = Array.isArray(props.selectedColors) ? props.selectedColors : localColors;
  const updateColors = useCallback(
    (updater) => {
      if (typeof props.setSelectedColors === "function") {
        const current = Array.isArray(props.selectedColors) ? props.selectedColors : [];
        const next = typeof updater === "function" ? updater(current) : updater;
        props.setSelectedColors(next);
      } else {
        setLocalColors(updater);
      }
    },
    [props.selectedColors, props.setSelectedColors],
  );

  // Sync numeric input boxes when slider/preset updates price
  useEffect(() => {
    setMinInput(String(price[0]));
    setMaxInput(String(price[1]));
  }, [price]);

  // Sequence guard + clean debounced fetch (no duplicate price effect!)
  const timerRef = useRef(null);
  const reqSeqRef = useRef(0);
  const safetyRef = useRef(null);
  const lastFacetKeyRef = useRef("");
  const latestRef = useRef({});
  latestRef.current = { props, internalCat, internalRating, activeColors, price };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (safetyRef.current) clearTimeout(safetyRef.current);
    };
  }, []);

  const fetchProducts = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const isImmediateAppend = Boolean(
      latestRef.current.props?.infiniteScroll && Number(latestRef.current.props?.page || 1) > 1,
    );
    const runFetch = () => {
      const {
        props: p,
        internalCat: cat,
        internalRating: rat,
        activeColors: col,
        price: pr,
      } = latestRef.current;

      if (typeof p.setProductsData !== "function" || typeof p.setIsLoading !== "function") return;

      const seq = ++reqSeqRef.current;
      const isLoadMore = Boolean(p.infiniteScroll && Number(p.page || 1) > 1);
      p.setLoadMoreError?.(false);
      if (isLoadMore) p.setLoadingMore?.(true);
      else p.setIsLoading(true);

      if (safetyRef.current) clearTimeout(safetyRef.current);
      safetyRef.current = setTimeout(() => {
        if (seq === reqSeqRef.current) {
          p.setIsLoading(false);
          p.setLoadingMore?.(false);
        }
      }, 10000);

      const minPrice =
        p.selectedMinPrice !== null && p.selectedMinPrice !== undefined ? p.selectedMinPrice : pr[0];
      const maxPrice =
        p.selectedMaxPrice !== null && p.selectedMaxPrice !== undefined ? p.selectedMaxPrice : pr[1];

      const payload = {
        catId: cat.catId,
        subCatId: cat.subCatId,
        thirdsubCatId: cat.thirdsubCatId,
        rating: rat,
        colors: col,
        minPrice,
        maxPrice,
        brands: p.selectedBrands || [],
        sizes: p.selectedSizes || [],
        productTypes: p.selectedProductTypes || [],
        priceRanges: p.selectedPriceRanges || [],
        saleOnly: p.selectedSaleOnly || false,
        stockStatus: p.selectedStockStatus || "all",
        discountRanges: p.selectedDiscountRanges || [],
        weights: p.selectedWeights || [],
        ramOptions: p.selectedRamOptions || [],
        ratingBands: p.selectedRatingBands || [],
        sortType: p.selectedSortType || "bestseller",
        query: p.searchQuery || "",
        page: p.page ?? 1,
        limit: 25,
      };

      const handleResponse = (res) => {
        if (seq !== reqSeqRef.current) return;
        clearTimeout(safetyRef.current);
        if (res && typeof res === "object") {
          if (isLoadMore) {
            const incoming = Array.isArray(res.products) ? res.products : [];
            p.setProductsData((prev) => {
              const existing = Array.isArray(prev?.products) ? prev.products : [];
              const seen = new Set(existing.map((x) => String(x?._id || x?.id || "")));
              const fresh = incoming.filter((x) => {
                const id = String(x?._id || x?.id || "");
                if (!id || seen.has(id)) return false;
                seen.add(id);
                return true;
              });
              return {
                ...prev,
                ...res,
                products: [...existing, ...fresh],
              };
            });
          } else {
            p.setProductsData(res);
          }
          p.setTotalPages?.(res?.totalPages || 1);
          p.setTotalProducts?.(res?.totalProducts || res?.total || 0);
        }
        p.setIsLoading(false);
        p.setLoadingMore?.(false);
        if (!isLoadMore && Number(p.page || 1) === 1) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };

      const handleError = () => {
        if (seq !== reqSeqRef.current) return;
        clearTimeout(safetyRef.current);
        if (isLoadMore) p.setLoadMoreError?.(true);
        p.setIsLoading(false);
        p.setLoadingMore?.(false);
      };

      if (p.searchQuery) {
        const sortMap = {
          relevance: "relevance",
          bestseller: "popular",
          popular: "popular",
          priceAsc: "priceAsc",
          priceDesc: "priceDesc",
          rating: "rating",
          latest: "latest",
          nameAsc: "nameAsc",
          nameDesc: "nameDesc",
        };
        const params = new URLSearchParams({
          q: p.searchQuery,
          page: String(p.page ?? 1),
          limit: "25",
          sortBy: sortMap[p.selectedSortType] || "relevance",
          scope: "products",
          platform: "website",
        });

        if (cat.catId?.length) params.set("catId", cat.catId.join(","));
        if (cat.subCatId?.length) params.set("subCatId", cat.subCatId.join(","));
        if (cat.thirdsubCatId?.length) params.set("thirdsubCatId", cat.thirdsubCatId.join(","));
        if (payload.brands?.length) params.set("brands", payload.brands.join(","));
        if (payload.sizes?.length) params.set("sizes", payload.sizes.join(","));
        if (payload.productTypes?.length) params.set("productTypes", payload.productTypes.join(","));
        if (col?.length) params.set("colors", [...new Set(col.filter(Boolean))].join(","));
        if (payload.weights?.length) params.set("weights", payload.weights.join(","));
        if (payload.ramOptions?.length) params.set("ramOptions", payload.ramOptions.join(","));
        if (payload.priceRanges?.length) params.set("priceRanges", payload.priceRanges.join(","));

        const hasExplicitPrice =
          (p.selectedMinPrice !== null && p.selectedMinPrice !== undefined) ||
          (p.selectedMaxPrice !== null && p.selectedMaxPrice !== undefined) ||
          pr[0] > 0 ||
          pr[1] < 60000;
        if (hasExplicitPrice) {
          if (minPrice != null) params.set("minPrice", String(minPrice));
          if (maxPrice != null) params.set("maxPrice", String(maxPrice));
        }

        if (payload.discountRanges?.length) {
          const validDiscounts = payload.discountRanges.map(Number).filter((n) => Number.isFinite(n) && n > 0);
          if (validDiscounts.length) params.set("minDiscount", String(Math.min(...validDiscounts)));
        }

        const ratingVals = [
          ...(rat || []).map(Number),
          ...(payload.ratingBands || []).map((rb) => (typeof rb === "number" ? rb : Number(rb?.min))),
        ].filter((n) => Number.isFinite(n) && n > 0);
        if (ratingVals.length) params.set("minRating", String(Math.min(...ratingVals)));

        if (payload.stockStatus === "inStock") {
          params.set("inStock", "true");
          params.set("stockStatus", "inStock");
        } else if (payload.stockStatus === "outOfStock") {
          params.set("stockStatus", "outOfStock");
        }
        if (payload.saleOnly) params.set("saleOnly", "true");

        fetchDataFromApi(`/api/search?${params}`)
          .then((res) => {
            if (!res) { handleError(); return; }
            const rawItems = Array.isArray(res.products) ? res.products : [];
            const marketplaceItems = rawItems.filter(
              (item) =>
                item?.source !== "grocery" &&
                item?.source !== "restaurant" &&
                !item?.shopId &&
                !item?.restaurantId,
            );
            const removedCount = rawItems.length - marketplaceItems.length;
            const nextTotal =
              removedCount > 0
                ? Math.max(marketplaceItems.length, Number(res.totalProducts || 0) - removedCount)
                : res.totalProducts || marketplaceItems.length;

            handleResponse({
              ...res,
              products: marketplaceItems,
              totalProducts: nextTotal,
              correctedQuery: res.correctedQuery || res.didYouMean,
              total: nextTotal,
              filterOptions: res.filterOptions,
            });
          })
          .catch(handleError);
        return;
      }

      postData("/api/product/filters", payload)
        .then((res) => {
          if (res) handleResponse(res);
          else handleError();
        })
        .catch(handleError);
    };
    if (isImmediateAppend) runFetch();
    else timerRef.current = setTimeout(runFetch, 140);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [
    props.page,
    props.selectedBrands,
    props.selectedSizes,
    props.selectedProductTypes,
    props.selectedPriceRanges,
    props.selectedSaleOnly,
    props.selectedStockStatus,
    props.selectedDiscountRanges,
    props.selectedWeights,
    props.selectedRamOptions,
    props.selectedRatingBands,
    props.selectedSortType,
    props.searchQuery,
    props.selectedMinPrice,
    props.selectedMaxPrice,
    props.retryKey,
    internalCat,
    internalRating,
    activeColors,
    price,
    fetchProducts,
  ]);

  useEffect(() => {
    const min = props.selectedMinPrice;
    const max = props.selectedMaxPrice;
    if (min !== null && min !== undefined && max !== null && max !== undefined) {
      setPrice([min, max]);
      const idx = PRICE_RANGES.findIndex((r) => r.min === min && r.max === max);
      setActivePricePreset(idx !== -1 ? idx : null);
    } else {
      setPrice([0, 60000]);
      setActivePricePreset(null);
    }
  }, [props.selectedMinPrice, props.selectedMaxPrice]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setInternalCat(() => {
      const catId = params.get("catId");
      const subCatId = params.get("subCatId");
      const thirdLavelCatId = params.get("thirdLavelCatId");
      if (thirdLavelCatId) return { catId: [], subCatId: [], thirdsubCatId: [thirdLavelCatId] };
      if (subCatId) return { catId: [], subCatId: [subCatId], thirdsubCatId: [] };
      if (catId) return { catId: [catId], subCatId: [], thirdsubCatId: [] };
      return { catId: [], subCatId: [], thirdsubCatId: [] };
    });
    context?.setSearchData?.([]);
  }, [location.search]);

  // Reset facet options dynamically when search query OR category changes
  const facetKey = `${props.searchQuery || ""}|${internalCat.catId.join(",")}|${internalCat.subCatId.join(",")}|${internalCat.thirdsubCatId.join(",")}`;
  useEffect(() => {
    if (lastFacetKeyRef.current !== facetKey) {
      lastFacetKeyRef.current = facetKey;
      setStableOptions({ brands: [], sizes: [], productTypes: [], weights: [], ramOptions: [] });
      setAvailableColors([]);
    }
  }, [facetKey]);

  useEffect(() => {
    const products = props?.productsData?.products || [];
    const filterOptions = props?.productsData?.filterOptions || {};
    if (products.length === 0 && Object.keys(filterOptions).length === 0) return;

    setStableOptions((prev) => {
      if (prev.brands.length > 0 || prev.sizes.length > 0 || prev.productTypes.length > 0) return prev;
      const brands =
        Array.isArray(filterOptions.brands) && filterOptions.brands.length > 0
          ? filterOptions.brands
          : [...new Set(products.map((p) => p?.brand?.trim()).filter(Boolean))];

      const sizeSet = new Set();
      (filterOptions.sizes?.length ? filterOptions.sizes : []).forEach((s) => sizeSet.add(s));
      products.forEach((p) => (p?.size || []).forEach((s) => s && sizeSet.add(s)));

      const typeSet = new Set();
      (filterOptions.productTypes?.length ? filterOptions.productTypes : []).forEach((t) => typeSet.add(t));
      products.forEach((p) => {
        const t = p?.productType || p?.thirdSubCatName || p?.subCatName || p?.catName;
        if (t) typeSet.add(t);
      });

      const weightSet = new Set();
      (filterOptions.weights?.length ? filterOptions.weights : []).forEach((w) => weightSet.add(w));
      products.forEach((p) => (p?.productWeight || []).forEach((w) => w && weightSet.add(w)));

      const ramSet = new Set();
      (filterOptions.ramOptions?.length ? filterOptions.ramOptions : []).forEach((r) => ramSet.add(r));
      products.forEach((p) => (p?.productRam || []).forEach((r) => r && ramSet.add(r)));

      const colorMap = new Map();
      if (filterOptions.colors?.length) {
        filterOptions.colors.forEach((name) => colorMap.set(name, ""));
      } else {
        products.forEach((p) =>
          (p?.colorOptions || []).forEach((c) => {
            if (c?.name && !colorMap.has(c.name)) colorMap.set(c.name, c.code || "");
          }),
        );
      }
      setAvailableColors(Array.from(colorMap, ([name, code]) => ({ name, code })));

      return {
        brands,
        sizes: Array.from(sizeSet),
        productTypes: Array.from(typeSet),
        weights: Array.from(weightSet),
        ramOptions: Array.from(ramSet),
      };
    });
  }, [props?.productsData]);

  // Clear local rating when parent signals 0 active filters
  useEffect(() => {
    if (props.activeFiltersCount === 0 && internalRating.length > 0) {
      setInternalRating([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.activeFiltersCount]);

  /* ══════ HANDLERS ══════ */
  const totalProducts = props?.productsData?.totalProducts || props?.productsData?.total || 0;
  const discountBands = useMemo(
    () => [
      { label: "10% & above", min: 10 },
      { label: "25% & above", min: 25 },
      { label: "40% & above", min: 40 },
      { label: "60% & above", min: 60 },
    ],
    [],
  );

  const handleMultiSelect = useCallback((selectedValues = [], setFn, value) => {
    if (typeof setFn !== "function") return;
    setFn(selectedValues.includes(value) ? selectedValues.filter((x) => x !== value) : [...selectedValues, value]);
  }, []);

  const handleCategorySelect = useCallback(
    ({ level, categoryId }) => {
      if (!categoryId) return;
      context?.setSearchData?.([]);
      if (level === 0) setInternalCat({ catId: [categoryId], subCatId: [], thirdsubCatId: [] });
      else if (level === 1) setInternalCat({ catId: [], subCatId: [categoryId], thirdsubCatId: [] });
      else setInternalCat({ catId: [], subCatId: [], thirdsubCatId: [categoryId] });
    },
    [context],
  );

  const toggleCatExpand = useCallback((id) => {
    if (!id) return;
    setExpandedCatIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }, []);

  const handlePricePreset = useCallback(
    (idx) => {
      if (activePricePreset === idx) {
        setActivePricePreset(null);
        setPrice([0, 60000]);
        props.setSelectedMinPrice?.(null);
        props.setSelectedMaxPrice?.(null);
      } else {
        const range = PRICE_RANGES[idx];
        setActivePricePreset(idx);
        setPrice([range.min, range.max]);
        props.setSelectedMinPrice?.(range.min);
        props.setSelectedMaxPrice?.(range.max);
      }
    },
    [activePricePreset, props],
  );

  const handleSliderInput = useCallback(
    (val) => {
      setPrice(val);
      setActivePricePreset(null);
      props.setSelectedMinPrice?.(val[0]);
      props.setSelectedMaxPrice?.(val[1]);
    },
    [props],
  );

  const commitPriceInputs = useCallback(() => {
    const rawMin = Math.max(0, Math.min(60000, Number(minInput) || 0));
    const rawMax = Math.max(rawMin, Math.min(60000, Number(maxInput) || 60000));
    setPrice([rawMin, rawMax]);
    setActivePricePreset(null);
    props.setSelectedMinPrice?.(rawMin);
    props.setSelectedMaxPrice?.(rawMax);
  }, [minInput, maxInput, props]);

  const handleResetFilters = useCallback(() => {
    setInternalCat({ catId: [], subCatId: [], thirdsubCatId: [] });
    setInternalRating([]);
    updateColors([]);
    setPrice([0, 60000]);
    setActivePricePreset(null);
    setCatQuery("");
    props.setSelectedMinPrice?.(null);
    props.setSelectedMaxPrice?.(null);
    props?.onResetAllFilters?.();
    context?.setOpenFilter?.(false);
  }, [props, context, updateColors]);

  const handleApplyFilters = useCallback(() => {
    context?.setOpenFilter?.(false);
  }, [context]);

  const openDialog = useCallback((cfg) => setDialogCfg(cfg), []);
  const closeDialog = useCallback(() => setDialogCfg(null), []);

  /* ── Active removable filter chips ── */
  const activeChips = useMemo(() => {
    const chips = [];
    const cats = context?.catData || [];

    internalCat.catId.forEach((id) =>
      chips.push({
        key: `cat-${id}`,
        label: findCatNameById(cats, id) || "Category",
        bg: "#eef2ff", color: "#3730a3", border: "#c7d2fe",
        remove: () => setInternalCat((p) => ({ ...p, catId: p.catId.filter((x) => x !== id) })),
      }),
    );
    internalCat.subCatId.forEach((id) =>
      chips.push({
        key: `sub-${id}`,
        label: findCatNameById(cats, id) || "Sub-category",
        bg: "#eef2ff", color: "#3730a3", border: "#c7d2fe",
        remove: () => setInternalCat((p) => ({ ...p, subCatId: p.subCatId.filter((x) => x !== id) })),
      }),
    );
    internalCat.thirdsubCatId.forEach((id) =>
      chips.push({
        key: `third-${id}`,
        label: findCatNameById(cats, id) || "Category",
        bg: "#eef2ff", color: "#3730a3", border: "#c7d2fe",
        remove: () => setInternalCat((p) => ({ ...p, thirdsubCatId: p.thirdsubCatId.filter((x) => x !== id) })),
      }),
    );
    (props.selectedBrands || []).forEach((b) =>
      chips.push({
        key: `brand-${b}`, label: b, bg: "#fdf2f8", color: "#9d174d", border: "#fbcfe8",
        remove: () => props.setSelectedBrands?.((props.selectedBrands || []).filter((x) => x !== b)),
      }),
    );
    (props.selectedSizes || []).forEach((s) =>
      chips.push({
        key: `size-${s}`, label: `Size: ${s}`, bg: "#f5f3ff", color: "#5b21b6", border: "#ddd6fe",
        remove: () => props.setSelectedSizes?.((props.selectedSizes || []).filter((x) => x !== s)),
      }),
    );
    (props.selectedProductTypes || []).forEach((t) =>
      chips.push({
        key: `type-${t}`, label: t, bg: "#ecfeff", color: "#155e75", border: "#a5f3fc",
        remove: () => props.setSelectedProductTypes?.((props.selectedProductTypes || []).filter((x) => x !== t)),
      }),
    );
    activeColors.forEach((c) =>
      chips.push({
        key: `color-${c}`, label: c, bg: "#fff7ed", color: "#9a3412", border: "#fed7aa",
        remove: () => updateColors((prev) => prev.filter((x) => x !== c)),
      }),
    );
    if (price[0] > 0 || price[1] < 60000) {
      chips.push({
        key: "price",
        label:
          activePricePreset !== null
            ? PRICE_RANGES[activePricePreset]?.label
            : `₹${price[0].toLocaleString("en-IN")}–₹${price[1].toLocaleString("en-IN")}`,
        bg: "#ecfdf5", color: "#065f46", border: "#a7f3d0",
        remove: () => {
          setActivePricePreset(null);
          setPrice([0, 60000]);
          props.setSelectedMinPrice?.(null);
          props.setSelectedMaxPrice?.(null);
        },
      });
    }
    if (props.selectedSaleOnly) {
      chips.push({
        key: "sale", label: "On Sale", bg: "#fff1f2", color: "#be123c", border: "#fecdd3",
        remove: () => props.setSelectedSaleOnly?.(false),
      });
    }
    if (props.selectedStockStatus && props.selectedStockStatus !== "all") {
      chips.push({
        key: "stock",
        label: props.selectedStockStatus === "inStock" ? "In Stock" : "Out of Stock",
        bg: "#f0fdf4", color: "#166534", border: "#bbf7d0",
        remove: () => props.setSelectedStockStatus?.("all"),
      });
    }
    (props.selectedDiscountRanges || []).forEach((d) =>
      chips.push({
        key: `disc-${d}`, label: `${d}%+ Off`, bg: "#fff1f2", color: "#9f1239", border: "#fecdd3",
        remove: () => props.setSelectedDiscountRanges?.((props.selectedDiscountRanges || []).filter((x) => x !== d)),
      }),
    );
    (props.selectedWeights || []).forEach((w) =>
      chips.push({
        key: `weight-${w}`, label: w, bg: "#f1f5f9", color: "#334155", border: "#cbd5e1",
        remove: () => props.setSelectedWeights?.((props.selectedWeights || []).filter((x) => x !== w)),
      }),
    );
    (props.selectedRamOptions || []).forEach((r) =>
      chips.push({
        key: `ram-${r}`, label: r, bg: "#eff6ff", color: "#1e40af", border: "#bfdbfe",
        remove: () => props.setSelectedRamOptions?.((props.selectedRamOptions || []).filter((x) => x !== r)),
      }),
    );
    internalRating.forEach((star) =>
      chips.push({
        key: `rat-${star}`, label: `${star}★+`, bg: "#fffbeb", color: "#92400e", border: "#fde68a",
        remove: () => setInternalRating((p) => p.filter((x) => x !== star)),
      }),
    );
    return chips;
  }, [
    context?.catData, internalCat, props, activeColors, updateColors,
    price, activePricePreset, internalRating,
  ]);

  const totalActiveCount = Math.max(props.activeFiltersCount || 0, activeChips.length);
  const selectedCatCount =
    internalCat.catId.length + internalCat.subCatId.length + internalCat.thirdsubCatId.length;

  const { nodes: visibleCats, expandIds: autoExpandIds } = useMemo(
    () => filterCategoryTree(context?.catData || [], catQuery.trim()),
    [context?.catData, catQuery],
  );

  const renderCategoryTree = (categories = [], level = 0) => {
    if (!Array.isArray(categories) || categories.length === 0) return null;
    return categories.map((cat) => {
      const hasChildren = (cat?.children || []).length > 0;
      const isExpanded = expandedCatIds.includes(cat?._id) || autoExpandIds.includes(cat?._id);
      const isSelected =
        (level === 0 && internalCat.catId?.includes(cat?._id)) ||
        (level === 1 && internalCat.subCatId?.includes(cat?._id)) ||
        (level >= 2 && internalCat.thirdsubCatId?.includes(cat?._id));

      const toggleSelect = () => {
        if (isSelected) {
          if (level === 0) setInternalCat((p) => ({ ...p, catId: [] }));
          else if (level === 1) setInternalCat((p) => ({ ...p, subCatId: [] }));
          else setInternalCat((p) => ({ ...p, thirdsubCatId: [] }));
        } else {
          handleCategorySelect({ level, categoryId: cat?._id });
          if (hasChildren && !isExpanded) toggleCatExpand(cat?._id);
        }
      };

      return (
        <div key={cat?._id}>
          <div className={`sb-cat-row${isSelected ? " active" : ""}`}>
            <Checkbox
              size="small"
              checked={isSelected}
              onChange={toggleSelect}
              style={{ padding: "3px 5px 3px 0", color: isSelected ? "#4f46e5" : "#cbd5e1", flexShrink: 0 }}
            />
            <button type="button" className={`sb-cat-btn${isSelected ? " active" : ""}`} onClick={toggleSelect}>
              {cat?.name}
              {isSelected && <span className="sb-selected-dot" />}
            </button>
            {hasChildren && (
              <button
                type="button"
                className={`sb-cat-expand${isExpanded ? " open" : ""}`}
                onClick={() => toggleCatExpand(cat?._id)}
              >
                {isExpanded ? <FaAngleDown size={10} /> : <FaAngleRight size={10} />}
              </button>
            )}
          </div>
          {hasChildren && (
            <Collapse isOpened={isExpanded}>
              <div className="sb-subcat-wrap">{renderCategoryTree(cat?.children, level + 1)}</div>
            </Collapse>
          )}
        </div>
      );
    });
  };

  const renderOptions = ({
    title,
    options = [],
    selectedValues = [],
    onToggle,
    onApplySelection,
    getOptionKey,
    getOptionLabel,
    limit = 6,
  }) => {
    const visible = options.slice(0, limit);
    const hasMore = options.length > limit;
    return (
      <>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {visible.map((opt) => {
            const key = getOptionKey(opt);
            return (
              <FormControlLabel
                key={key}
                control={<Checkbox size="small" />}
                checked={selectedValues.includes(key)}
                onChange={() => onToggle(opt)}
                label={getOptionLabel(opt)}
              />
            );
          })}
        </div>
        {hasMore && (
          <button
            type="button"
            className="sb-more-btn"
            onClick={() => openDialog({ title, options, selectedValues, onApplySelection, getOptionKey, getOptionLabel })}
          >
            +{options.length - limit} more
          </button>
        )}
      </>
    );
  };

  return (
    <aside className="sb-root sidebar py-2 lg:py-4 static pr-0 lg:pr-3">
      <style>{CSS}</style>

      <div className="sb-card">
        <div className="sb-rainbow" />

        {/* ── Hero Summary Header ── */}
        <div className="sb-hero">
          <div className="sb-hero-top">
            <div className="sb-hero-brand">
              <div className="sb-hero-icon">
                <FiSliders size={15} />
              </div>
              <div>
                <div className="sb-hero-title">
                  Filters
                  {totalActiveCount > 0 && <span className="sb-active-pill">{totalActiveCount}</span>}
                </div>
                <div className="sb-hero-sub">
                  {totalProducts > 0
                    ? `${totalProducts.toLocaleString("en-IN")} products found`
                    : "Refine your results"}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="sb-hero-close lg:!hidden"
              onClick={() => context?.setOpenFilter?.(false)}
              aria-label="Close filters"
              title="Close filters"
            >
              <FiX size={18} />
            </button>
          </div>

          <div className="sb-hero-tools">
            <button type="button" className="sb-hero-btn" onClick={toggleAllSections}>
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
            <button type="button" className="sb-hero-btn reset" onClick={handleResetFilters}>
              <MdRefresh size={13} /> Reset
            </button>
          </div>
        </div>

        {/* ── Quick Filter Toggles ── */}
        <div className="sb-quick-strip">
          {typeof props.setSelectedSaleOnly === "function" && (
            <button
              type="button"
              className={`sb-qpill sale${props.selectedSaleOnly ? " on" : ""}`}
              onClick={() => props.setSelectedSaleOnly(!props.selectedSaleOnly)}
            >
              🔥 On Sale
            </button>
          )}
          {typeof props.setSelectedStockStatus === "function" && (
            <button
              type="button"
              className={`sb-qpill stock${props.selectedStockStatus === "inStock" ? " on" : ""}`}
              onClick={() =>
                props.setSelectedStockStatus(props.selectedStockStatus === "inStock" ? "all" : "inStock")
              }
            >
              ✅ In Stock
            </button>
          )}
          <button
            type="button"
            className={`sb-qpill rate${internalRating.includes(4) ? " on" : ""}`}
            onClick={() =>
              setInternalRating((p) => (p.includes(4) ? p.filter((x) => x !== 4) : [...p, 4]))
            }
          >
            ⭐ 4★ &amp; Up
          </button>
        </div>

        {/* ── Removable Active Filter Chips ── */}
        {activeChips.length > 0 && (
          <div className="sb-chips-wrap">
            <div className="sb-chips-head">
              <span>Active ({activeChips.length})</span>
              <button type="button" className="sb-chips-clear" onClick={handleResetFilters}>
                Clear all
              </button>
            </div>
            <div className="sb-chips-list">
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="sb-chip"
                  style={{ background: chip.bg, color: chip.color, borderColor: chip.border }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 140 }}>
                    {chip.label}
                  </span>
                  <button type="button" onClick={chip.remove} aria-label={`Remove ${chip.label}`}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── Scrollable Sections (natural full height on desktop, scrollable on mobile) ── */}
        <div className="sidebarFiltersScroll sb-scroll-body max-h-[65vh] overflow-y-auto overflow-x-hidden lg:max-h-none lg:overflow-visible w-full">
          {/* Category */}
          <Section
            sectionKey="category"
            title="Category"
            open={openSections.category}
            onToggle={() => toggleSection("category")}
            count={selectedCatCount}
          >
            <div className="sb-mini-search">
              <FiSearch className="sb-mini-search-icon" size={12} />
              <input
                type="text"
                placeholder="Search category…"
                value={catQuery}
                onChange={(e) => setCatQuery(e.target.value)}
              />
              {catQuery && (
                <button type="button" className="sb-mini-clear" onClick={() => setCatQuery("")}>
                  <FiX size={10} />
                </button>
              )}
            </div>
            <div className="max-h-[240px] overflow-y-auto lg:max-h-none lg:overflow-visible" style={{ paddingRight: 3 }}>
              {visibleCats.length > 0 ? (
                renderCategoryTree(visibleCats)
              ) : (
                <div style={{ fontSize: 12, color: "#94a3b8", padding: "8px 4px", textAlign: "center" }}>
                  No matching categories
                </div>
              )}
            </div>
          </Section>

          {/* Brand */}
          {stableOptions.brands.length > 0 && (
            <Section
              sectionKey="brand"
              title="Brand"
              open={openSections.brand}
              onToggle={() => toggleSection("brand")}
              count={(props.selectedBrands || []).length}
            >
              {renderOptions({
                title: "Brand",
                options: stableOptions.brands,
                selectedValues: props.selectedBrands || [],
                onToggle: (b) => handleMultiSelect(props.selectedBrands, props.setSelectedBrands, b),
                onApplySelection: (v) => props.setSelectedBrands?.(v),
                getOptionKey: (b) => b,
                getOptionLabel: (b) => b,
              })}
            </Section>
          )}

          {/* Size Pill Grid */}
          {stableOptions.sizes.length > 0 && (
            <Section
              sectionKey="size"
              title="Size"
              open={openSections.size}
              onToggle={() => toggleSection("size")}
              count={(props.selectedSizes || []).length}
            >
              <div className="sb-size-grid">
                {stableOptions.sizes.slice(0, 12).map((s) => {
                  const active = (props.selectedSizes || []).includes(s);
                  return (
                    <button
                      type="button"
                      key={s}
                      className={`sb-size-pill${active ? " active" : ""}`}
                      onClick={() => handleMultiSelect(props.selectedSizes, props.setSelectedSizes, s)}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              {stableOptions.sizes.length > 12 && (
                <button
                  type="button"
                  className="sb-more-btn"
                  onClick={() =>
                    openDialog({
                      title: "Size",
                      options: stableOptions.sizes,
                      selectedValues: props.selectedSizes || [],
                      onApplySelection: (v) => props.setSelectedSizes?.(v),
                      getOptionKey: (s) => s,
                      getOptionLabel: (s) => s,
                    })
                  }
                >
                  +{stableOptions.sizes.length - 12} more
                </button>
              )}
            </Section>
          )}

          {/* Product Type */}
          {stableOptions.productTypes.length > 0 && (
            <Section
              sectionKey="type"
              title="Type"
              open={openSections.type}
              onToggle={() => toggleSection("type")}
              count={(props.selectedProductTypes || []).length}
            >
              {renderOptions({
                title: "Product Type",
                options: stableOptions.productTypes,
                selectedValues: props.selectedProductTypes || [],
                onToggle: (t) => handleMultiSelect(props.selectedProductTypes, props.setSelectedProductTypes, t),
                onApplySelection: (v) => props.setSelectedProductTypes?.(v),
                getOptionKey: (t) => t,
                getOptionLabel: (t) => t,
              })}
            </Section>
          )}

          {/* Price */}
          <Section
            sectionKey="price"
            title="Price"
            open={openSections.price}
            onToggle={() => toggleSection("price")}
            count={price[0] > 0 || price[1] < 60000 ? 1 : 0}
          >
            <div className="sb-price-presets">
              {PRICE_RANGES.map((r, i) => (
                <div
                  key={r.label}
                  className={`sb-price-opt${activePricePreset === i ? " active" : ""}`}
                  onClick={() => handlePricePreset(i)}
                >
                  <div className="sb-price-radio"><div className="sb-price-radio-dot" /></div>
                  <span className="sb-price-lbl">{r.label}</span>
                </div>
              ))}
            </div>
            <div className="sb-price-divider">or set custom range</div>
            <RangeSlider min={0} max={60000} step={100} value={price} onInput={handleSliderInput} />
            <div className="sb-price-inputs">
              <div className="sb-price-input-box">
                <span>₹</span>
                <input
                  type="number"
                  min={0}
                  max={60000}
                  value={minInput}
                  onChange={(e) => setMinInput(e.target.value)}
                  onBlur={commitPriceInputs}
                  onKeyDown={(e) => e.key === "Enter" && commitPriceInputs()}
                  aria-label="Minimum price"
                />
              </div>
              <span style={{ color: "#94a3b8", fontSize: 12, fontWeight: 700 }}>–</span>
              <div className="sb-price-input-box">
                <span>₹</span>
                <input
                  type="number"
                  min={0}
                  max={60000}
                  value={maxInput}
                  onChange={(e) => setMaxInput(e.target.value)}
                  onBlur={commitPriceInputs}
                  onKeyDown={(e) => e.key === "Enter" && commitPriceInputs()}
                  aria-label="Maximum price"
                />
              </div>
            </div>
          </Section>

          {/* Colour Swatch Chips */}
          {availableColors.length > 0 && (
            <Section
              sectionKey="color"
              title="Colour"
              open={openSections.color}
              onToggle={() => toggleSection("color")}
              count={activeColors.length}
            >
              <div className="sb-color-grid">
                {availableColors.slice(0, 10).map((c) => {
                  const active = activeColors.includes(c.name);
                  const hex = resolveColorHex(c.name, c.code);
                  return (
                    <button
                      type="button"
                      key={c.name}
                      className={`sb-color-chip${active ? " active" : ""}`}
                      onClick={() =>
                        updateColors((prev) =>
                          prev.includes(c.name) ? prev.filter((x) => x !== c.name) : [...prev, c.name],
                        )
                      }
                    >
                      <span className="sb-color-swatch" style={{ background: hex }}>
                        {active && <FiCheck size={9} color={isLightHex(hex) ? "#0f172a" : "#ffffff"} strokeWidth={3} />}
                      </span>
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
              {availableColors.length > 10 && (
                <button
                  type="button"
                  className="sb-more-btn"
                  onClick={() =>
                    openDialog({
                      title: "Colour",
                      options: availableColors,
                      selectedValues: activeColors,
                      onApplySelection: (v) => updateColors(v),
                      getOptionKey: (c) => c?.name,
                      getOptionLabel: (c) => (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <span
                            className="sb-color-swatch"
                            style={{ background: resolveColorHex(c?.name, c?.code) }}
                          />
                          <span>{c?.name}</span>
                        </span>
                      ),
                    })
                  }
                >
                  +{availableColors.length - 10} more
                </button>
              )}
            </Section>
          )}

          {/* Availability */}
          <Section
            sectionKey="stock"
            title="Availability"
            open={openSections.stock}
            onToggle={() => toggleSection("stock")}
            count={props.selectedStockStatus && props.selectedStockStatus !== "all" ? 1 : 0}
          >
            <FormControlLabel
              control={<Checkbox size="small" />}
              checked={props.selectedStockStatus === "inStock"}
              onChange={() => props.setSelectedStockStatus?.(props.selectedStockStatus === "inStock" ? "all" : "inStock")}
              label="In Stock"
            />
            <FormControlLabel
              control={<Checkbox size="small" />}
              checked={props.selectedStockStatus === "outOfStock"}
              onChange={() =>
                props.setSelectedStockStatus?.(props.selectedStockStatus === "outOfStock" ? "all" : "outOfStock")
              }
              label="Out of Stock"
            />
          </Section>

          {/* Discount */}
          <Section
            sectionKey="discount"
            title="Discount"
            open={openSections.discount}
            onToggle={() => toggleSection("discount")}
            count={(props.selectedDiscountRanges || []).length}
          >
            {renderOptions({
              title: "Discount",
              options: discountBands,
              selectedValues: props.selectedDiscountRanges || [],
              onToggle: (b) => handleMultiSelect(props.selectedDiscountRanges, props.setSelectedDiscountRanges, b.min),
              onApplySelection: (v) => props.setSelectedDiscountRanges?.(v),
              getOptionKey: (b) => b.min,
              getOptionLabel: (b) => b.label,
            })}
          </Section>

          {/* Weight */}
          {stableOptions.weights.length > 0 && (
            <Section
              sectionKey="weight"
              title="Weight"
              open={openSections.weight}
              onToggle={() => toggleSection("weight")}
              count={(props.selectedWeights || []).length}
            >
              {renderOptions({
                title: "Weight",
                options: stableOptions.weights,
                selectedValues: props.selectedWeights || [],
                onToggle: (w) => handleMultiSelect(props.selectedWeights, props.setSelectedWeights, w),
                onApplySelection: (v) => props.setSelectedWeights?.(v),
                getOptionKey: (w) => w,
                getOptionLabel: (w) => w,
              })}
            </Section>
          )}

          {/* RAM */}
          {stableOptions.ramOptions.length > 0 && (
            <Section
              sectionKey="ram"
              title="RAM"
              open={openSections.ram}
              onToggle={() => toggleSection("ram")}
              count={(props.selectedRamOptions || []).length}
            >
              {renderOptions({
                title: "RAM",
                options: stableOptions.ramOptions,
                selectedValues: props.selectedRamOptions || [],
                onToggle: (r) => handleMultiSelect(props.selectedRamOptions, props.setSelectedRamOptions, r),
                onApplySelection: (v) => props.setSelectedRamOptions?.(v),
                getOptionKey: (r) => r,
                getOptionLabel: (r) => r,
              })}
            </Section>
          )}

          {/* Rating */}
          <Section
            sectionKey="rating"
            title="Rating"
            open={openSections.rating}
            onToggle={() => toggleSection("rating")}
            count={internalRating.length}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const active = internalRating.includes(star);
                return (
                  <div
                    key={star}
                    className={`sb-rating-row${active ? " active" : ""}`}
                    onClick={() =>
                      setInternalRating((p) => (p.includes(star) ? p.filter((x) => x !== star) : [...p, star]))
                    }
                  >
                    <Checkbox
                      size="small"
                      checked={active}
                      onChange={() => {}}
                      style={{ padding: "2px 6px 2px 2px", color: active ? "#d97706" : "#cbd5e1" }}
                    />
                    <Rating value={star} size="small" readOnly />
                    <span style={{ fontSize: 11.5, color: active ? "#92400e" : "#64748b", fontWeight: 700 }}>
                      &amp; up
                    </span>
                  </div>
                );
              })}
            </div>
          </Section>
        </div>

        {/* ── Footer Actions ── */}
        <div className="sb-actions">
          <button type="button" className="sb-apply-btn" onClick={handleApplyFilters}>
            Apply Filters
            {totalActiveCount > 0 && <span className="sb-count">{totalActiveCount}</span>}
          </button>
          <button type="button" className="sb-reset-btn" onClick={handleResetFilters}>
            <MdRefresh size={15} /> Reset
          </button>
        </div>

        <button type="button" className="sb-cancel-btn lg:!hidden" onClick={() => context?.setOpenFilter?.(false)}>
          <MdOutlineFilterAlt size={15} /> Close Filters
        </button>
      </div>

      {dialogCfg && (
        <FilterDialog
          open={Boolean(dialogCfg)}
          onClose={closeDialog}
          title={dialogCfg.title}
          options={dialogCfg.options}
          selectedValues={dialogCfg.selectedValues}
          onApplySelection={dialogCfg.onApplySelection}
          getOptionKey={dialogCfg.getOptionKey}
          getOptionLabel={dialogCfg.getOptionLabel}
        />
      )}
    </aside>
  );
};
