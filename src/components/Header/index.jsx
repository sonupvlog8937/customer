import React, { useState, useCallback, useEffect, useRef, lazy, Suspense } from "react";
import { useDispatch, useSelector } from "react-redux";
import { clearContentAuthState } from "../../store/contentSlice";
import { clearAuthSession, getRefreshToken } from "../../utils/authStorage";
import Search from "../Search";
import SearchModal from "../SearchModal";
import Badge from "@mui/material/Badge";
import { styled } from "@mui/material/styles";
import IconButton from "@mui/material/IconButton";
import { MdOutlineShoppingCart } from "react-icons/md";
import { FaRegHeart } from "react-icons/fa6";
import Tooltip from "@mui/material/Tooltip";
import { useAppContext } from "../../hooks/useAppContext";
import { Button } from "@mui/material";
import {
  IoSearch,
  IoChevronBack,
  IoBagCheckOutline,
  IoStorefrontOutline,
  IoNotificationsOutline,
  IoSettingsOutline,
  IoGiftOutline,
  IoHeartOutline,
  IoGridOutline,
  IoHelpCircleOutline,
  IoHeadsetOutline,
  IoShareSocialOutline,
  IoCheckmarkCircle,
  IoClose,
  IoChevronForward,
  IoFlashOutline,
  IoSparkles,
  IoPersonOutline,
  IoOpenOutline,
  IoNewspaperOutline,
  IoPricetagOutline,
  IoCartOutline,
  IoInformationCircleOutline,
} from "react-icons/io5";
import { FaRegUser } from "react-icons/fa";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { IoMdHeartEmpty } from "react-icons/io";
import { IoIosLogOut } from "react-icons/io";
import { clearApiCache, fetchDataFromApi } from "../../utils/api";
import { goBack } from "../../utils/goBack";
import { LuMapPin } from "react-icons/lu";
import { HiOutlineMenu } from "react-icons/hi";
import "./Navigation/style.css";
import { Link, useLocation, useNavigate } from "react-router-dom";

const Navigation = lazy(() => import("./Navigation"));
import CategoryPanel from "./Navigation/CategoryPanel";
import { RiMenu2Fill } from "react-icons/ri";
import { LiaAngleDownSolid } from "react-icons/lia";

const StyledBadge = styled(Badge)(() => ({
  "& .MuiBadge-badge": {
    right: -4,
    top: 2,
    minWidth: 17,
    height: 17,
    fontSize: 10,
    fontWeight: 800,
    color: "#ffffff",
    background: "linear-gradient(135deg, #FF6B2B 0%, #EC4899 60%, #7C3AED 100%)",
    border: "1.5px solid #ffffff",
    padding: "0 4px",
    boxShadow: "0 2px 6px rgba(236, 72, 153, 0.35)",
  },
}));

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.zeedaddy.app&pcampaignid=web_share";

/* ─────────────────────────────────────────
   QUICK MENU STYLES
───────────────────────────────────────── */
const QM_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  /* Logo Styles */
  .logo-wrapper {
    display: inline-block;
  }

  .logo-wrapper img {
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.08));
  }

  .logo-wrapper:hover img {
    filter: drop-shadow(0 4px 12px rgba(255,107,43,0.25));
  }

  /* Mobile Search Overlay */
  .mobile-search-overlay {
    animation: slideInFromTop 0.3s ease-out;
  }

  @keyframes slideInFromTop {
    from {
      transform: translateY(-100%);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  /* Slide In Animation for inline search */
  .animate-slideIn {
    animation: slideInFromRight 0.3s ease-out;
  }

  @keyframes slideInFromRight {
    from {
      transform: translateX(20px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  /* ── Clean Light Three-Dot Trigger with Black Dots ── */
  .qm-trigger {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    min-width: 38px;
    border-radius: 50%;
    border: 1.5px solid rgba(0, 0, 0, 0.14);
    background: #ffffff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    flex-shrink: 0;
    outline: none;
    padding: 0;
  }
  .qm-trigger:hover {
    background: #f3f4f6;
    border-color: rgba(0, 0, 0, 0.24);
    transform: translateY(-1px) scale(1.06);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
  .qm-trigger:active {
    transform: scale(0.95);
  }
  .qm-trigger.qm-open {
    background: #111111;
    border-color: #111111;
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.28);
    transform: rotate(90deg) scale(1.04);
  }

  .qm-dots {
    display: flex;
    flex-direction: column;
    gap: 3.5px;
    align-items: center;
    justify-content: center;
  }
  .qm-dot {
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    background: #111111;
    transition: transform 0.2s ease, background 0.2s ease;
  }
  .qm-dot-1, .qm-dot-2, .qm-dot-3 { background: #111111; }
  .qm-trigger:hover .qm-dot-2 { transform: scale(1.15); }
  .qm-trigger.qm-open .qm-dot {
    background: #ffffff;
  }

  .qm-notif-pip {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: linear-gradient(135deg, #ef4444, #f97316);
    border: 1.5px solid #ffffff;
    animation: qmPulse 2.2s ease-in-out infinite;
  }
  @keyframes qmPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.45); }
    50% { box-shadow: 0 0 0 4px rgba(239, 68, 68, 0); }
  }

  /* ── Backdrop ── */
  .qm-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1200;
    background: rgba(15, 23, 42, 0.22);
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
    animation: qmBdIn 0.18s ease both;
  }
  @keyframes qmBdIn { from { opacity: 0; } to { opacity: 1; } }

  /* ── Panel Container ── */
  .qm-panel {
    position: fixed;
    top: 66px;
    right: 16px;
    z-index: 1201;
    width: 344px;
    max-height: calc(100vh - 80px);
    display: flex;
    flex-direction: column;
    background: rgba(255, 255, 255, 0.98);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border-radius: 6px;
    border: 1px solid rgba(226, 232, 240, 0.9);
    box-shadow:
      0 12px 36px rgba(15, 23, 42, 0.16),
      0 32px 72px rgba(76, 29, 149, 0.14),
      0 0 0 1px rgba(255, 255, 255, 0.8) inset;
    overflow: hidden;
    transform-origin: top right;
    animation: qmIn 0.24s cubic-bezier(0.34, 1.4, 0.64, 1) both;
    font-family: 'Plus Jakarta Sans', sans-serif;
  }
  @keyframes qmIn {
    from { opacity: 0; transform: scale(0.88) translateY(-12px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }

  .qm-accent-bar {
    height: 3.5px;
    width: 100%;
    flex-shrink: 0;
    background: linear-gradient(90deg, #FF6B2B 0%, #EC4899 25%, #7C3AED 52%, #06B6D4 78%, #10B981 100%);
  }

  /* ── Header ── */
  .qm-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 13px 15px 12px;
    flex-shrink: 0;
    background:
      radial-gradient(circle at 0% 0%, rgba(255, 107, 43, 0.11), transparent 55%),
      radial-gradient(circle at 100% 0%, rgba(124, 58, 237, 0.12), transparent 55%),
      linear-gradient(180deg, #ffffff 0%, #faf8ff 100%);
    border-bottom: 1px solid #f1f5f9;
  }
  .qm-head-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .qm-head-icon {
    width: 34px;
    height: 34px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #ffffff;
    font-size: 16px;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 52%, #7C3AED 100%);
    box-shadow: 0 4px 12px rgba(236, 72, 153, 0.3);
  }
  .qm-head-meta { min-width: 0; }
  .qm-head-title {
    margin: 0;
    font-size: 14px;
    font-weight: 800;
    letter-spacing: -0.02em;
    background: linear-gradient(90deg, #0f172a 0%, #4c1d95 55%, #be185d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    line-height: 1.25;
  }
  .qm-head-sub {
    margin: 1px 0 0;
    font-size: 11px;
    font-weight: 500;
    color: #64748b;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .qm-head-close {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 16px;
    color: #475569;
    transition: all 0.2s ease;
    padding: 0;
    flex-shrink: 0;
  }
  .qm-head-close:hover {
    background: #fff1f2;
    border-color: #fecdd3;
    color: #e11d48;
    transform: rotate(90deg);
  }

  /* ── Scrollable Body ── */
  .qm-body {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: thin;
    scrollbar-color: #cbd5e1 transparent;
  }
  .qm-body::-webkit-scrollbar { width: 5px; }
  .qm-body::-webkit-scrollbar-track { background: transparent; }
  .qm-body::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }

  /* ── 4-Tile Colorful Shortcuts Grid ── */
  .qm-tiles {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    padding: 12px 14px 10px;
  }
  .qm-tile {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 10px 4px 9px;
    border-radius: 6px;
    border: 1px solid transparent;
    cursor: pointer;
    font-family: 'Plus Jakarta Sans', sans-serif;
    transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
    text-align: center;
  }
  .qm-tile:hover {
    transform: translateY(-2.5px);
  }
  .qm-tile:active { transform: scale(0.96); }

  .qm-tile-orders {
    background: linear-gradient(160deg, #eff6ff 0%, #ecfeff 100%);
    border-color: #bfdbfe;
  }
  .qm-tile-orders:hover { box-shadow: 0 8px 18px rgba(37, 99, 235, 0.16); }

  .qm-tile-offers {
    background: linear-gradient(160deg, #fff7ed 0%, #fdf2f8 100%);
    border-color: #fed7aa;
  }
  .qm-tile-offers:hover { box-shadow: 0 8px 18px rgba(236, 72, 153, 0.16); }

  .qm-tile-market {
    background: linear-gradient(160deg, #eef2ff 0%, #faf5ff 100%);
    border-color: #c7d2fe;
  }
  .qm-tile-market:hover { box-shadow: 0 8px 18px rgba(79, 70, 229, 0.18); }

  .qm-tile-wish {
    background: linear-gradient(160deg, #fdf2f8 0%, #fff1f2 100%);
    border-color: #fbcfe8;
  }
  .qm-tile-wish:hover { box-shadow: 0 8px 18px rgba(244, 63, 94, 0.16); }

  .qm-tile-icon {
    width: 34px;
    height: 34px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    font-size: 17px;
    position: relative;
  }
  .qm-ti-orders {
    background: linear-gradient(135deg, #2563EB 0%, #06B6D4 100%);
    box-shadow: 0 4px 10px rgba(37, 99, 235, 0.28);
  }
  .qm-ti-offers {
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 100%);
    box-shadow: 0 4px 10px rgba(255, 107, 43, 0.28);
  }
  .qm-ti-market {
    background: linear-gradient(135deg, #4F46E5 0%, #9333EA 100%);
    box-shadow: 0 4px 10px rgba(79, 70, 229, 0.28);
  }
  .qm-ti-wish {
    background: linear-gradient(135deg, #EC4899 0%, #F43F5E 100%);
    box-shadow: 0 4px 10px rgba(244, 63, 94, 0.28);
  }

  .qm-tile-label {
    font-size: 10.5px;
    font-weight: 700;
    color: #1e293b;
    line-height: 1.1;
    white-space: nowrap;
  }

  .qm-tile-badge {
    position: absolute;
    top: -5px;
    right: -5px;
    font-size: 8.5px;
    font-weight: 800;
    padding: 1.5px 4.5px;
    border-radius: 99px;
    line-height: 1.1;
    letter-spacing: 0.03em;
    border: 1.5px solid #ffffff;
  }
  .qm-tb-hot { background: linear-gradient(135deg, #f97316, #ef4444); color: #fff; }
  .qm-tb-fast { background: #10b981; color: #fff; }
  .qm-tb-count { background: #e11d48; color: #fff; min-width: 17px; text-align: center; }

  /* ── Featured Play Store Card ── */
  .qm-app-card {
    margin: 2px 14px 8px;
    padding: 13px;
    border-radius: 6px;
    position: relative;
    overflow: hidden;
    color: #ffffff;
    background: linear-gradient(135deg, #0f172a 0%, #312e81 42%, #7c3aed 78%, #ec4899 100%);
    box-shadow: 0 10px 24px rgba(76, 29, 149, 0.26);
  }
  .qm-app-card::before {
    content: '';
    position: absolute;
    top: -32px;
    right: -24px;
    width: 110px;
    height: 110px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.22) 0%, transparent 70%);
    pointer-events: none;
  }
  .qm-app-top {
    display: flex;
    align-items: center;
    gap: 11px;
    position: relative;
    z-index: 1;
  }
  .qm-play-box {
    width: 42px;
    height: 42px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(255, 255, 255, 0.28);
    backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .qm-app-info { flex: 1; min-width: 0; }
  .qm-app-title-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .qm-app-title {
    font-size: 13px;
    font-weight: 800;
    color: #ffffff;
    line-height: 1.2;
  }
  .qm-play-pill {
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.06em;
    padding: 2px 6px;
    border-radius: 99px;
    background: linear-gradient(90deg, #34d399, #22d3ee);
    color: #0f172a;
    text-transform: uppercase;
  }
  .qm-app-sub {
    margin: 3px 0 0;
    font-size: 10.5px;
    color: rgba(255, 255, 255, 0.82);
    line-height: 1.3;
  }
  .qm-app-cta {
    margin-top: 10px;
    width: 100%;
    height: 34px;
    border-radius: 6px;
    background: #ffffff;
    color: #1e1b4b;
    font-size: 12px;
    font-weight: 800;
    text-decoration: none;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    position: relative;
    z-index: 1;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .qm-app-cta:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.25);
  }

  /* ── Section Label ── */
  .qm-sec-label {
    padding: 6px 16px 4px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #94a3b8;
  }

  /* ── Action Rows ── */
  .qm-list { padding: 2px 8px 8px; }

  .qm-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 10px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.15s ease;
    text-decoration: none;
    color: inherit;
    border: none;
    background: none;
    width: 100%;
    text-align: left;
    font-family: 'Plus Jakarta Sans', sans-serif;
    position: relative;
  }
  .qm-row:hover {
    background: linear-gradient(90deg, #f8fafc 0%, #f5f3ff 100%);
    transform: translateX(2px);
  }
  .qm-row:hover .qm-icon { transform: scale(1.08) rotate(-4deg); }
  .qm-row:active { background: #eef2ff; transform: scale(0.99); }

  .qm-icon {
    width: 38px;
    height: 38px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    font-size: 18px;
    flex-shrink: 0;
    transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .qm-text { flex: 1; min-width: 0; }
  .qm-name-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .qm-name {
    font-size: 13px;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .qm-desc {
    font-size: 11px;
    color: #64748b;
    display: block;
    margin-top: 1px;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .qm-pill {
    font-size: 9px;
    font-weight: 800;
    padding: 2px 6.5px;
    border-radius: 99px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    flex-shrink: 0;
  }
  .qm-pill-earn {
    background: linear-gradient(135deg, #fdf2f8, #ffe4e6);
    color: #be123c;
    border: 1px solid #fecdd3;
  }
  .qm-pill-copied {
    background: #dcfce7;
    color: #15803d;
    border: 1px solid #86efac;
  }
  .qm-pill-new {
    background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
    color: #fff;
  }
  .qm-pill-count {
    background: linear-gradient(135deg, #f43f5e 0%, #ec4899 100%);
    color: #fff;
  }
  .qm-pill-live {
    background: #e0f2fe;
    color: #0369a1;
    border: 1px solid #bae6fd;
  }

  .qm-chev {
    color: #cbd5e1;
    font-size: 15px;
    transition: transform 0.16s ease, color 0.16s ease;
    flex-shrink: 0;
  }
  .qm-row:hover .qm-chev {
    transform: translateX(3px);
    color: #7c3aed;
  }

  .qm-sep {
    height: 1px;
    background: linear-gradient(90deg, transparent, #e2e8f0, transparent);
    margin: 4px 12px;
  }

  /* Glossy Multi-Color Icon Backgrounds */
  .ic-seller   { background: linear-gradient(135deg, #ec4899 0%, #f43f5e 100%); box-shadow: 0 4px 12px rgba(244, 63, 94, 0.28); }
  .ic-cats     { background: linear-gradient(135deg, #10b981 0%, #0d9488 100%); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.28); }
  .ic-notif    { background: linear-gradient(135deg, #22c55e 0%, #06b6d4 100%); box-shadow: 0 4px 12px rgba(6, 182, 212, 0.28); }
  .ic-help     { background: linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%); box-shadow: 0 4px 12px rgba(37, 99, 235, 0.28); }
  .ic-faq      { background: linear-gradient(135deg, #f59e0b 0%, #f97316 100%); box-shadow: 0 4px 12px rgba(249, 115, 22, 0.28); }
  .ic-settings { background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%); box-shadow: 0 4px 12px rgba(139, 92, 246, 0.28); }
  .ic-share    { background: linear-gradient(135deg, #6366f1 0%, #06b6d4 100%); box-shadow: 0 4px 12px rgba(99, 102, 241, 0.28); }
  .ic-copied   { background: linear-gradient(135deg, #10b981 0%, #22c55e 100%); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.34); }
  .ic-blog     { background: linear-gradient(135deg, #f97316 0%, #f59e0b 100%); box-shadow: 0 4px 12px rgba(249, 115, 22, 0.3); }
  .ic-offers   { background: linear-gradient(135deg, #ec4899 0%, #9333ea 100%); box-shadow: 0 4px 12px rgba(236, 72, 153, 0.3); }
  .ic-cart     { background: linear-gradient(135deg, #ff6b2b 0%, #ef4444 100%); box-shadow: 0 4px 12px rgba(255, 107, 43, 0.3); }
  .ic-about    { background: linear-gradient(135deg, #4f46e5 0%, #0ea5e9 100%); box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3); }

  /* ── Footer ── */
  .qm-foot {
    padding: 10px 14px 12px;
    border-top: 1px solid #f1f5f9;
    background: linear-gradient(180deg, #fafbfc 0%, #f5f3ff 100%);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
  }
  .qm-foot-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .qm-foot-ver {
    font-size: 10px;
    font-weight: 600;
    color: #94a3b8;
    white-space: nowrap;
  }
  .qm-auth-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 9px;
    border-radius: 99px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    font-size: 10.5px;
    font-weight: 700;
    color: #334155;
    cursor: pointer;
    font-family: 'Plus Jakarta Sans', sans-serif;
    transition: all 0.16s ease;
    white-space: nowrap;
  }
  .qm-auth-chip:hover {
    border-color: #c4b5fd;
    color: #6d28d9;
    background: #f5f3ff;
  }
  .qm-dl-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 11px;
    border-radius: 99px;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    font-size: 11px;
    font-weight: 700;
    color: #ffffff;
    text-decoration: none;
    box-shadow: 0 3px 10px rgba(236, 72, 153, 0.28);
    transition: transform 0.16s ease, box-shadow 0.16s ease;
    white-space: nowrap;
  }
  .qm-dl-chip:hover {
    transform: translateY(-1px);
    box-shadow: 0 5px 14px rgba(236, 72, 153, 0.36);
  }

  @media (max-width: 600px) {
    .qm-panel {
      right: 8px;
      left: 8px;
      width: auto;
      top: 58px;
      max-height: calc(100vh - 70px);
      border-radius: 6px;
    }
  }
  /* ── Premium Glassmorphic Header Surface ── */
  .zd-header {
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border-bottom: 1px solid rgba(15, 23, 42, 0.08);
    box-shadow: 0 2px 12px rgba(15, 23, 42, 0.04);
    transition: box-shadow 0.24s ease, background 0.24s ease, border-color 0.24s ease;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  }
  .zd-header.scrolled {
    background: rgba(255, 255, 255, 0.97);
    border-bottom-color: rgba(124, 58, 237, 0.14);
    box-shadow: 0 8px 28px rgba(15, 23, 42, 0.09), 0 2px 8px rgba(76, 29, 149, 0.06);
  }
  .zd-header-accent {
    height: 2.5px;
    width: 100%;
    background: linear-gradient(90deg, #FF6B2B 0%, #EC4899 35%, #7C3AED 70%, #06B6D4 100%);
  }

  /* ── Mobile Header Layout ── */
  .mobile-logo-section {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .mobile-logo-section > a:first-child {
    flex-shrink: 1;
    min-width: 0;
  }
  .mobile-logo-section img {
    height: 28px !important;
    max-width: 122px !important;
    width: auto;
  }

  /* ── Header Back Button ── */
  .header-back-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 36px;
    padding: 0 12px 0 8px;
    border-radius: 6px;
    border: 1.5px solid rgba(15, 23, 42, 0.12);
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
    color: #0f172a;
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    position: relative;
    z-index: 2;
    pointer-events: auto;
    outline: none;
  }
  .header-back-btn svg {
    width: 18px;
    height: 18px;
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }
  .header-back-btn:hover {
    background: linear-gradient(135deg, #0f172a 0%, #312e81 60%, #7c3aed 100%);
    border-color: transparent;
    color: #ffffff;
    box-shadow: 0 6px 18px rgba(76, 29, 149, 0.28);
  }
  .header-back-btn:hover svg {
    transform: translateX(-2.5px);
  }
  .header-back-btn:active {
    transform: scale(0.95);
  }
  .header-back-label {
    line-height: 1;
    white-space: nowrap;
  }
  @media (max-width: 640px) {
    .header-back-btn {
      width: 36px;
      height: 36px;
      min-width: 36px;
      padding: 0;
      border-radius: 6px;
    }
    .header-back-label {
      display: none;
    }
    .header-back-btn svg {
      width: 20px;
      height: 20px;
    }
  }

  .logo-container {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: nowrap;
  }
  .logo-container > a:first-child { flex-shrink: 0; }
  .logo-container img { max-width: 165px; height: auto; }

  /* ── Go Market Button ── */
  .go-market-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    background: linear-gradient(135deg, #1e1b4b 0%, #3730a3 55%, #6d28d9 100%);
    border: 1px solid rgba(167, 139, 250, 0.38);
    color: #fff;
    text-decoration: none;
    border-radius: 6px;
    box-shadow: 0 4px 14px rgba(79, 70, 229, 0.24);
    flex-shrink: 0;
    transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
  }
  .go-market-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 7px 20px rgba(79, 70, 229, 0.34);
    filter: brightness(1.06);
  }
  .go-market-btn:active { transform: scale(0.97); }
  .gm-content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    line-height: 1.1;
  }
  .gm-title {
    font-weight: 800;
    color: #fff;
    margin: 0;
    letter-spacing: -0.01em;
  }
  .gm-subtitle {
    color: rgba(255, 255, 255, 0.84);
    margin: 1px 0 0;
    font-weight: 500;
  }
  @keyframes gmPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.55); transform: scale(1); }
    50%      { box-shadow: 0 0 0 5px rgba(34, 197, 94, 0); transform: scale(1.1); }
  }
  .gm-pulse {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #22c55e;
    animation: gmPulse 2s ease-in-out infinite;
    flex-shrink: 0;
  }

  /* ── Desktop Auth Pills ── */
  .zd-auth-group {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .zd-login-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 36px;
    padding: 0 15px;
    border-radius: 6px;
    border: 1.5px solid rgba(15, 23, 42, 0.14);
    background: #ffffff;
    color: #0f172a;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
    transition: all 0.18s ease;
    white-space: nowrap;
  }
  .zd-login-btn:hover {
    border-color: #c4b5fd;
    background: #f5f3ff;
    color: #6d28d9;
    transform: translateY(-1px);
  }
  .zd-register-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 36px;
    padding: 0 16px;
    border-radius: 6px;
    border: none;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    color: #ffffff;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
    box-shadow: 0 4px 14px rgba(236, 72, 153, 0.28);
    transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
    white-space: nowrap;
  }
  .zd-register-btn:hover {
    transform: translateY(-1px);
    filter: brightness(1.05);
    box-shadow: 0 7px 18px rgba(236, 72, 153, 0.36);
  }

  /* ── Desktop Logged-in Account Pill ── */
  .zd-account-pill {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    height: 40px;
    padding: 3px 10px 3px 4px;
    border-radius: 999px;
    border: 1.5px solid rgba(15, 23, 42, 0.1);
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
    cursor: pointer;
    transition: all 0.18s ease;
    outline: none;
    font-family: 'Plus Jakarta Sans', sans-serif;
    max-width: 210px;
  }
  .zd-account-pill:hover {
    border-color: #c4b5fd;
    background: #f5f3ff;
    box-shadow: 0 4px 14px rgba(124, 58, 237, 0.12);
  }
  .zd-account-avatar {
    width: 31px;
    height: 31px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    color: #ffffff;
    font-size: 13px;
    font-weight: 800;
    flex-shrink: 0;
    text-transform: uppercase;
  }
  .zd-account-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
    line-height: 1.15;
  }
  .zd-account-name {
    font-size: 12.5px;
    font-weight: 700;
    color: #0f172a;
    max-width: 125px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-transform: capitalize;
  }
  .zd-account-email {
    font-size: 10.5px;
    color: #64748b;
    max-width: 125px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .zd-account-chev {
    color: #64748b;
    font-size: 12px;
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }
  .zd-account-pill[aria-expanded="true"] .zd-account-chev {
    transform: rotate(180deg);
  }

  /* ── Unified Right-Side Icon Buttons ── */
  .zd-icon-btn {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid rgba(15, 23, 42, 0.1);
    background: #ffffff;
    color: #1e293b;
    font-size: 18px;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
    transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    text-decoration: none;
  }
  .zd-icon-btn:hover {
    transform: translateY(-1px) scale(1.06);
  }
  .zd-icon-wish:hover {
    border-color: #fbcfe8;
    background: #fdf2f8;
    color: #e11d48;
    box-shadow: 0 5px 14px rgba(244, 63, 94, 0.18);
  }
  .zd-icon-cart:hover {
    border-color: #c7d2fe;
    background: #eef2ff;
    color: #4f46e5;
    box-shadow: 0 5px 14px rgba(79, 70, 229, 0.18);
  }
  .zd-mobile-search-btn {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid rgba(15, 23, 42, 0.12);
    background: #f8fafc;
    color: #0f172a;
    font-size: 18px;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
    transition: all 0.2s ease;
    outline: none;
    padding: 0;
  }
  .zd-mobile-search-btn:hover {
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 100%);
    border-color: transparent;
    color: #ffffff;
    transform: scale(1.06);
    box-shadow: 0 5px 14px rgba(236, 72, 153, 0.28);
  }

  /* MOBILE */
  @media (max-width: 992px) {
    .header .container {
      padding-left: 8px;
      padding-right: 8px;
      gap: 6px;
    }
    .col3 {
      gap: 6px !important;
      padding-left: 0 !important;
    }
    .go-market-btn {
      padding: 0 9px;
      min-height: 32px;
      height: 32px;
      gap: 5px;
      border-radius: 6px;
    }
    .gm-title { font-size: 11px; }
    .gm-subtitle { font-size: 7.5px; }
    .gm-icon { font-size: 12px; }
    .gm-pulse { width: 6px; height: 6px; }
  }

  /* DESKTOP */
  @media (min-width: 993px) {
    .go-market-btn {
      padding: 5px 12px;
      min-height: 36px;
      height: 36px;
      gap: 8px;
    }
    .gm-title { font-size: 12.5px; }
    .gm-subtitle { font-size: 8.5px; }
    .gm-icon { font-size: 13px; }
  }
`;

/* ─────────────────────────────────────────
   GOOGLE PLAY ICON SVG (4-Color)
───────────────────────────────────────── */
const GooglePlayIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#00E676" d="M3.609 1.814L13.792 12 3.61 22.186a1.64 1.64 0 0 1-.61-1.277V3.09c0-.508.234-.966.609-1.276z" />
    <path fill="#00B0FF" d="M13.792 12l3.828-3.828-12.71-7.01c-.47-.259-.966-.272-1.301.652L13.792 12z" />
    <path fill="#FF3D00" d="M13.792 12L3.609 22.186c.335.924.831.91 1.301.652l12.71-7.01L13.792 12z" />
    <path fill="#FFC400" d="M21.02 10.676l-3.4-1.874L13.792 12l3.828 3.828 3.4-1.874c.93-.513.93-2.765 0-3.278z" />
  </svg>
);

/* ─────────────────────────────────────────
   QUICK MENU PANEL (PREMIUM QUICK HUB)
───────────────────────────────────────── */
const QuickMenu = ({ onClose, notifCount }) => {
  const nav = useNavigate();
  const dispatch = useDispatch();
  const context = useAppContext();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  const isLogin = Boolean(context?.isLogin);
  const firstName = String(context?.userData?.name || "").trim().split(" ")[0];
  const wishlistCount = context?.myListData?.length || 0;
  const cartQtyCount = Array.isArray(context?.cartData)
    ? context.cartData.reduce((s, i) => s + Math.max(1, Number(i?.quantity || 1)), 0)
    : 0;
  const couponsCount = useSelector((state) => state.content?.coupons?.length || 0);
  const unreadNotifCount = useSelector((state) => state.content?.unreadCount || notifCount || 0);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      clearTimeout(copyTimerRef.current);
    };
  }, [onClose]);

  const go = (path) => {
    nav(path);
    onClose();
  };

  const handleShareApp = async () => {
    try {
      if (navigator?.share) {
        await navigator.share({
          title: "ZeeDaddy Online Shopping App",
          text: "Shop smart with fast delivery & exclusive deals on ZeeDaddy!",
          url: PLAY_STORE_URL,
        });
        return;
      }
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(PLAY_STORE_URL);
      } else {
        const input = document.createElement("input");
        input.value = PLAY_STORE_URL;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopied(true);
      context?.alertBox?.("success", "App link copied to clipboard!");
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2400);
    } catch {
      // User dismissed share dialog or clipboard blocked
    }
  };

  const shortcutTiles = [
    {
      key: "orders",
      label: "Orders",
      tileCls: "qm-tile-orders",
      iconCls: "qm-ti-orders",
      icon: <IoBagCheckOutline />,
      action: () => go("/my-orders"),
    },
    {
      key: "offers",
      label: "Offers",
      tileCls: "qm-tile-offers",
      iconCls: "qm-ti-offers",
      icon: <IoGiftOutline />,
      badge: couponsCount > 0 ? `${couponsCount}` : "HOT",
      badgeCls: "qm-tb-hot",
      action: () => go("/offers"),
    },
    {
      key: "market",
      label: "Go Market",
      tileCls: "qm-tile-market",
      iconCls: "qm-ti-market",
      icon: <IoFlashOutline />,
      badge: "15m",
      badgeCls: "qm-tb-fast",
      action: () => go("/go-market"),
    },
    {
      key: "wish",
      label: "Wishlist",
      tileCls: "qm-tile-wish",
      iconCls: "qm-ti-wish",
      icon: <IoHeartOutline />,
      badge: wishlistCount > 0 ? (wishlistCount > 99 ? "99+" : wishlistCount) : null,
      badgeCls: "qm-tb-count",
      action: () => go("/my-list"),
    },
  ];

  const actionItems = [
    {
      key: "blog",
      label: "Blog & Shopping Guides",
      desc: "Style tips, deals & latest stories",
      icon: <IoNewspaperOutline />,
      ic: "ic-blog",
      pill: "NEW",
      pillCls: "qm-pill-new",
      action: () => go("/blog"),
    },
    {
      key: "offers-list",
      label: "Offers & Coupons",
      desc: couponsCount > 0 ? `${couponsCount} active coupon deals waiting` : "Save big on flash sales & codes",
      icon: <IoPricetagOutline />,
      ic: "ic-offers",
      pill: couponsCount > 0 ? `${couponsCount} LIVE` : "HOT",
      pillCls: "qm-pill-earn",
      action: () => go("/offers"),
    },
    {
      key: "cart-shortcut",
      label: "My Cart",
      desc: cartQtyCount > 0 ? `${cartQtyCount} item${cartQtyCount === 1 ? "" : "s"} ready for checkout` : "Review items & apply coupons",
      icon: <IoCartOutline />,
      ic: "ic-cart",
      pill: cartQtyCount > 0 ? `${cartQtyCount}` : null,
      pillCls: "qm-pill-count",
      action: () => go("/cart"),
    },
    {
      key: "seller",
      label: "Become a Seller",
      desc: "Start selling & grow your business",
      icon: <IoStorefrontOutline />,
      ic: "ic-seller",
      pill: "EARN",
      pillCls: "qm-pill-earn",
      action: () => go("/become-seller"),
    },
    {
      key: "categories",
      label: "All Categories",
      desc: "Browse fashion, electronics & more",
      icon: <IoGridOutline />,
      ic: "ic-cats",
      action: () => go("/categories"),
    },
    {
      key: "notif",
      label: "Notifications",
      desc: unreadNotifCount > 0 ? `${unreadNotifCount} unread alert${unreadNotifCount === 1 ? "" : "s"}` : "Stay updated on deals & orders",
      icon: <IoNotificationsOutline />,
      ic: "ic-notif",
      pill: unreadNotifCount > 0 ? `${unreadNotifCount}` : null,
      pillCls: "qm-pill-count",
      action: () => go("/notifications"),
    },
    {
      key: "about",
      label: "About ZeeDaddy",
      desc: "Our story, mission & promises",
      icon: <IoInformationCircleOutline />,
      ic: "ic-about",
      sepBefore: true,
      action: () => go("/about"),
    },
    {
      key: "help",
      label: "24×7 Help & Support",
      desc: "Order assistance & customer care",
      icon: <IoHeadsetOutline />,
      ic: "ic-help",
      pill: "LIVE",
      pillCls: "qm-pill-live",
      action: () => go("/contact"),
    },
    {
      key: "faq",
      label: "FAQs & Policies",
      desc: "Returns, shipping & quick answers",
      icon: <IoHelpCircleOutline />,
      ic: "ic-faq",
      action: () => go("/faq"),
    },
    {
      key: "settings",
      label: "Settings & Privacy",
      desc: "Alerts, haptics & preferences",
      icon: <IoSettingsOutline />,
      ic: "ic-settings",
      sepBefore: true,
      action: () => go("/settings"),
    },
    {
      key: "share",
      label: copied ? "Link Copied!" : "Share ZeeDaddy App",
      desc: copied ? "Ready to share with friends" : "Invite friends via Play Store link",
      icon: copied ? <IoCheckmarkCircle /> : <IoShareSocialOutline />,
      ic: copied ? "ic-copied" : "ic-share",
      pill: copied ? "COPIED" : null,
      pillCls: "qm-pill-copied",
      action: handleShareApp,
    },
  ];

  return (
    <>
      <div className="qm-backdrop" onClick={onClose} />
      <div className="qm-panel" role="dialog" aria-modal="true" aria-label="ZeeDaddy Quick Hub">
        <div className="qm-accent-bar" />

        {/* Header */}
        <div className="qm-head">
          <div className="qm-head-left">
            <div className="qm-head-icon">
              <IoSparkles />
            </div>
            <div className="qm-head-meta">
              <h3 className="qm-head-title">ZeeDaddy Quick Hub</h3>
              <p className="qm-head-sub">
                {isLogin && firstName
                  ? `Hi, ${firstName} • Quick shortcuts`
                  : "Explore deals, orders & app"}
              </p>
            </div>
          </div>
          <button className="qm-head-close" onClick={onClose} aria-label="Close">
            <IoClose />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="qm-body">
          {/* Multi-Color 4-Tile Quick Shortcuts */}
          <div className="qm-tiles">
            {shortcutTiles.map((tile) => (
              <button
                key={tile.key}
                type="button"
                className={`qm-tile ${tile.tileCls}`}
                onClick={tile.action}
              >
                <div className={`qm-tile-icon ${tile.iconCls}`}>
                  {tile.icon}
                  {tile.badge !== null && tile.badge !== undefined && (
                    <span className={`qm-tile-badge ${tile.badgeCls}`}>{tile.badge}</span>
                  )}
                </div>
                <span className="qm-tile-label">{tile.label}</span>
              </button>
            ))}
          </div>

          {/* Featured Google Play App Card */}
          <div className="qm-app-card">
            <div className="qm-app-top">
              <div className="qm-play-box">
                <GooglePlayIcon size={22} />
              </div>
              <div className="qm-app-info">
                <div className="qm-app-title-row">
                  <span className="qm-app-title">ZeeDaddy Android App</span>
                  <span className="qm-play-pill">Google Play</span>
                </div>
                <p className="qm-app-sub">
                  Faster checkout • Exclusive deals • Live tracking
                </p>
              </div>
            </div>
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="qm-app-cta"
              onClick={onClose}
            >
              <span>Install App</span>
              <IoOpenOutline size={14} />
            </a>
          </div>

          <div className="qm-sec-label">More Features</div>

          {/* Colorful Action List */}
          <div className="qm-list">
            {actionItems.map((item) => (
              <React.Fragment key={item.key}>
                {item.sepBefore && <div className="qm-sep" />}
                <button type="button" className="qm-row" onClick={item.action}>
                  <div className={`qm-icon ${item.ic}`}>{item.icon}</div>
                  <div className="qm-text">
                    <div className="qm-name-row">
                      <span className="qm-name">{item.label}</span>
                      {item.pill && (
                        <span className={`qm-pill ${item.pillCls}`}>{item.pill}</span>
                      )}
                    </div>
                    <span className="qm-desc">{item.desc}</span>
                  </div>
                  <IoChevronForward className="qm-chev" />
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="qm-foot">
          <div className="qm-foot-left">
            <span className="qm-foot-ver">ZeeDaddy v2.0</span>
            <button
              type="button"
              className="qm-auth-chip"
              onClick={() => go(isLogin ? "/my-account" : "/login")}
            >
              <IoPersonOutline size={11} />
              <span>{isLogin ? "My Account" : "Login / Sign Up"}</span>
            </button>
          </div>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="qm-dl-chip"
            onClick={onClose}
          >
            <GooglePlayIcon size={12} />
            <span>Get App</span>
          </a>
        </div>
      </div>
    </>
  );
};

/* ─────────────────────────────────────────
   HEADER
───────────────────────────────────────── */
const Header = () => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [isOpenCatPanel, setIsOpenCatPanel] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [logoUrl, setLogoUrl] = useState(() => {
    try {
      return localStorage.getItem("logo") || "";
    } catch {
      return "";
    }
  });
  const searchInputRef = useRef(null);

  const dispatch = useDispatch();
  const context = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === "/";

  // Replace with real count from context / API
  const notifCount = 3;

  const open = Boolean(anchorEl);
  const hideNavigationOnPage = [""].includes(location.pathname);
  const isDesktop = context?.windowWidth > 992;

  const handleClose = useCallback(() => setAnchorEl(null), []);
  const handleUserClick = useCallback((e) => setAnchorEl(e.currentTarget), []);

  const handleGoBack = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      goBack(navigate, location.pathname);
    },
    [navigate, location.pathname]
  );

  // Focus on search input when search bar appears
  useEffect(() => {
    if (showSearchBar && searchInputRef.current) {
      // Small delay to ensure DOM is updated
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [showSearchBar]);

  // Subtle header elevation when scrolled
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close search modal whenever path or query string changes
  useEffect(() => {
    setShowSearchModal(false);
    setShowSearchBar(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    fetchDataFromApi("/api/logo")
      .then((res) => {
        const url = res?.logo?.[0]?.logo;
        if (url) {
          localStorage.setItem("logo", url);
          setLogoUrl(url);
        }
      })
      .catch(() => {});
  }, []);

  const logout = useCallback(async () => {
    setAnchorEl(null);
    const refreshToken = getRefreshToken();
    try {
      const qs = refreshToken ? `?refreshToken=${encodeURIComponent(refreshToken)}` : "";
      await fetchDataFromApi(`/api/user/logout${qs}`, {
        forceRefresh: true,
      });
    } catch {
      // Proceed with local sign-out even if the server token is already expired
    } finally {
      clearAuthSession();
      clearApiCache();
      dispatch(clearContentAuthState());
      context.setIsLogin(false);
      context.setUserData(null);
      context?.setCartData([]);
      context?.setMyListData([]);
      context?.alertBox?.("success", "Logged out successfully");
      navigate("/");
    }
  }, [context, dispatch, navigate]);

  return (
    <>
      <style>{QM_STYLES}</style>

      {/* Search Modal */}
      <SearchModal
        isOpen={showSearchModal}
        onClose={() => {
          console.log("🔴 SearchModal onClose called");
          setShowSearchModal(false);
          setShowSearchBar(false);
        }}
        logoUrl={logoUrl}
      />

      <header className={`zd-header fixed lg:sticky left-0 w-full top-0 z-[101]${isScrolled ? " scrolled" : ""}`}>
        <div className="zd-header-accent" aria-hidden="true" />

        {/* Top strip */}
        {/* <div className="top-strip hidden lg:block py-2 border-t-[1px] border-gray-250 border-b-[1px]">
          <div className="container">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-[500] mt-0 mb-0 col1 w-[50%] hidden lg:block">
                Get up to 50% off new season styles, limited time only
              </p>
              <div className="col2 flex items-center justify-between w-full lg:w-[50%] lg:justify-end">
                <ul className="flex items-center gap-3 w-full justify-between lg:w-[200px]">
                  <li className="list-none">
                    <Link to="/help-center" className="text-[11px] lg:text-[13px] link font-[500] transition">Help Center</Link>
                  </li>
                  <li className="list-none">
                    <Link to="/order-tracking" className="text-[11px] lg:text-[13px] link font-[500] transition">Order Tracking</Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div> */}

        {/* Main bar */}
        <div className="header py-1.5 lg:py-1 border-b-[1px]" style={{ borderColor: 'rgba(255,255,255,0.2)' }}>
          <div className="container flex items-center justify-between gap-2">

            {/* {!isDesktop && (
              <Button className="!w-[40px] !min-w-[40px] !h-[40px] !rounded-full !text-gray-800 !bg-gray-100 hover:!bg-orange-500 hover:!text-white !transition-all"
                onClick={() => setIsOpenCatPanel(true)}>
                <HiOutlineMenu size={22} />
              </Button>
            )} */}

            {/* Logo - Mobile & Desktop */}
            <div
              className={`logo-container ${!isDesktop ? "mobile-logo-section" : ""
                } ${showSearchBar && !isDesktop ? "hidden" : ""}`}
            >
              {!isHomePage && (
                <Tooltip title="Go back" arrow>
                  <button
                    type="button"
                    className="header-back-btn"
                    onClick={handleGoBack}
                    aria-label="Go back"
                  >
                    <IoChevronBack />
                    <span className="header-back-label">Back</span>
                  </button>
                </Tooltip>
              )}
              <Link to="/" className="flex items-center">
                <div className=" relative group">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logo"
                      className="h-[34px] lg:h-[40px] w-auto"
                      style={{ maxWidth: '150px' }}
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="w-[34px] h-[34px] lg:w-[40px] lg:h-[40px] rounded-[6px] flex items-center justify-center bg-black text-white shadow-sm">
                        <span className="text-white font-[900] text-[16px] lg:text-[20px]">Z</span>
                      </div>
                      <span className="text-[16px] lg:text-[20px] font-[900] text-gray-900 hidden sm:block">Zeedaddy</span>
                    </div>
                  )}
                </div>
              </Link>
              <Link to="/go-market" className="go-market-btn">
                <span className="gm-icon">🛒</span>

                <span className="gm-content">
                  <span className="gm-title">Go Market</span>
                  <span className="gm-subtitle">Quick Delivery</span>
                </span>

                <span className="gm-pulse" />
              </Link>
            </div>

            {/* Mobile: Inline Expandable Search Bar */}
            {showSearchBar && !isDesktop && (
              <div className="flex-1 flex items-center gap-2 animate-slideIn">
                <div className="flex-1">
                  <Search
                    onSearchComplete={() => setShowSearchBar(false)}
                    inputRef={searchInputRef}
                  />
                </div>
                <button
                  onClick={() => setShowSearchBar(false)}
                  className="w-[36px] h-[36px] rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition flex-shrink-0"
                  aria-label="Close search"
                >
                  <span className="text-[18px] font-bold">✕</span>
                </button>
              </div>
            )}

            {/* Desktop: Category Button */}
            {/* <div className="col1 hidden lg:block lg:w-[22%]">
              <Button
                className="!text-black gap-2 w-full !justify-start !py-2.5 !px-4 !rounded-[6px] !font-[600] !text-[14px]"
                onClick={() => setIsOpenCatPanel(true)}
              >
                <RiMenu2Fill className="text-[18px]" />
                Shop By Categories
                <LiaAngleDownSolid className="text-[13px] ml-auto font-bold" />
              </Button>
            </div> */}

            {/* Desktop: Search Bar */}
            {/* <div className="col2 hidden lg:block flex-1 lg:w-[36%]">
              <Search />
            </div> */}

            {/* Desktop: Center Search Bar */}
            {isDesktop && (
              <div className="flex-1 min-w-[260px] max-w-[580px] mx-5 xl:mx-8">
                <Search />
              </div>
            )}

            {/* Right Side Actions */}
            <div className={`col3 flex-shrink-0 flex items-center justify-end gap-2 pl-2 ${showSearchBar && !isDesktop ? 'hidden' : ''}`}>
              <ul className="flex items-center justify-end gap-2 lg:gap-3 w-full">

                {/* Login/Register */}
                {!context.isLogin && isDesktop && (
                  <li className="list-none">
                    <div className="zd-auth-group">
                      <Link to="/login" className="zd-login-btn">Login</Link>
                      <Link to="/register" className="zd-register-btn">Sign Up</Link>
                    </div>
                  </li>
                )}

                {/* Account */}
                {context.isLogin && isDesktop && (
                  <li style={{ listStyle: "none" }}>
                    <button
                      type="button"
                      className="zd-account-pill"
                      onClick={handleUserClick}
                      aria-haspopup="menu"
                      aria-expanded={open}
                      aria-controls={open ? "account-menu" : undefined}
                    >
                      <span className="zd-account-avatar">
                        {String(context?.userData?.name || "U").trim().charAt(0)}
                      </span>
                      <span className="zd-account-meta">
                        <span className="zd-account-name">{context?.userData?.name || "Account"}</span>
                        <span className="zd-account-email">
                          {(() => {
                            const rawEmail = String(context?.userData?.email || "").trim();
                            if (rawEmail && !/^phone_\d+@zeedaddy\.in$/i.test(rawEmail)) {
                              return rawEmail;
                            }
                            const digits = String(context?.userData?.mobile || "").replace(/\D/g, "").slice(-10);
                            return digits.length === 10 ? `+91 ${digits}` : "";
                          })()}
                        </span>
                      </span>
                      <LiaAngleDownSolid className="zd-account-chev" />
                    </button>
                    <Menu anchorEl={anchorEl} id="account-menu" open={open} onClose={handleClose} onClick={handleClose}
                      slotProps={{ paper: { elevation: 0, sx: { overflow: "visible", filter: "drop-shadow(0px 6px 22px rgba(15,23,42,0.16))", borderRadius: "6px", border: "1px solid #e2e8f0", mt: 1.5, "& .MuiAvatar-root": { width: 32, height: 32, ml: -0.5, mr: 1 }, "&::before": { content: '""', display: "block", position: "absolute", top: 0, right: 18, width: 10, height: 10, bgcolor: "background.paper", transform: "translateY(-50%) rotate(45deg)", zIndex: 0 } } } }}
                      transformOrigin={{ horizontal: "right", vertical: "top" }}
                      anchorOrigin={{ horizontal: "right", vertical: "bottom" }}>
                      <Link to="/my-account" className="w-full block"><MenuItem onClick={handleClose} className="flex gap-2 !py-2"><FaRegUser className="text-[16px]" /><span className="text-[14px]">My Account</span></MenuItem></Link>
                      <Link to="/address" className="w-full block"><MenuItem onClick={handleClose} className="flex gap-2 !py-2"><LuMapPin className="text-[16px]" /><span className="text-[14px]">Address</span></MenuItem></Link>
                      <Link to="/my-orders" className="w-full block"><MenuItem onClick={handleClose} className="flex gap-2 !py-2"><IoBagCheckOutline className="text-[16px]" /><span className="text-[14px]">Orders</span></MenuItem></Link>
                      <Link to="/my-list" className="w-full block"><MenuItem onClick={handleClose} className="flex gap-2 !py-2"><IoMdHeartEmpty className="text-[16px]" /><span className="text-[14px]">My List</span></MenuItem></Link>
                      <MenuItem onClick={logout} className="flex gap-2 !py-2"><IoIosLogOut className="text-[16px]" /><span className="text-[14px]">Logout</span></MenuItem>
                    </Menu>
                  </li>
                )}

                {/* Wishlist */}
                {isDesktop && (
                  <li style={{ listStyle: "none" }}>
                    <Tooltip title="Wishlist" arrow>
                      <Link to="/my-list" className="zd-icon-btn zd-icon-wish" aria-label="wishlist">
                        <StyledBadge badgeContent={context?.myListData?.length || 0}>
                          <FaRegHeart />
                        </StyledBadge>
                      </Link>
                    </Tooltip>
                  </li>
                )}

                {/* Cart */}
                {isDesktop && (
                  <li style={{ listStyle: "none" }}>
                    <Tooltip title="Cart" arrow>
                      <Link to="/cart" className="zd-icon-btn zd-icon-cart" aria-label="cart">
                        <StyledBadge badgeContent={context?.cartData?.length || 0}>
                          <MdOutlineShoppingCart />
                        </StyledBadge>
                      </Link>
                    </Tooltip>
                  </li>
                )}

                {/* Search Icon - Mobile & Tablet Only */}
                {!isDesktop && (
                  <li style={{ listStyle: "none" }}>
                    <Tooltip title="Search Products" arrow>
                      <button
                        type="button"
                        aria-label="search"
                        className="zd-mobile-search-btn"
                        onClick={() => setShowSearchModal(true)}
                      >
                        <IoSearch />
                      </button>
                    </Tooltip>
                  </li>
                )}

                {/* Three-dot Quick Menu - Mobile & Desktop */}
                <li style={{ position: "relative", listStyle: "none" }}>
                  <Tooltip title="Quick Hub & App" arrow>
                    <button
                      type="button"
                      className={`qm-trigger${quickMenuOpen ? " qm-open" : ""}`}
                      onClick={() => setQuickMenuOpen(p => !p)}
                      aria-label="More options"
                      aria-expanded={quickMenuOpen}
                      aria-haspopup="dialog"
                    >
                      <span className="qm-dots">
                        <span className="qm-dot qm-dot-1" />
                        <span className="qm-dot qm-dot-2" />
                        <span className="qm-dot qm-dot-3" />
                      </span>
                    </button>
                  </Tooltip>
                </li>

              </ul>
            </div>
          </div>
        </div>

      </header>

      {(!hideNavigationOnPage || isOpenCatPanel) && (
        <Suspense fallback={null}>
          <Navigation isOpenCatPanel={isOpenCatPanel} setIsOpenCatPanel={setIsOpenCatPanel} />
        </Suspense>
      )}

      {/* Category Panel - logo ki jagah Shop By Categories button se open hoga */}
      {context?.catData?.length !== 0 && (
        <CategoryPanel
          isOpenCatPanel={isOpenCatPanel}
          setIsOpenCatPanel={setIsOpenCatPanel}
          propsSetIsOpenCatPanel={setIsOpenCatPanel}
          data={context?.catData}
        />
      )}

      {/* Quick menu — outside header for correct z-index */}
      {quickMenuOpen && (
        <QuickMenu onClose={() => setQuickMenuOpen(false)} notifCount={notifCount} />
      )}

      <div className="afterHeader mt-[65px] lg:mt-0" />
    </>
  );
};

export default Header; 