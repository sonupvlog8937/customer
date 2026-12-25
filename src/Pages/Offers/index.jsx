import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoPricetagOutline,
  IoFlashOutline,
  IoCopyOutline,
  IoCheckmark,
  IoBookmark,
  IoBookmarkOutline,
  IoArrowForward,
  IoSparkles,
} from "react-icons/io5";
import ProductItem from "../../components/ProductItem";
import { fetchActiveCoupons, fetchFlashDeals } from "../../store/contentSlice";
import { useAppContext } from "../../hooks/useAppContext";

const SAVED_COUPONS_KEY = "zd_saved_coupons";
const TABS = ["All Offers", "Percentage", "Flat Off", "Saved"];

const getSecondsToMidnight = () => {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
};

const formatTimer = (sec) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return {
    h: String(h).padStart(2, "0"),
    m: String(m).padStart(2, "0"),
    s: String(s).padStart(2, "0"),
  };
};

const CARD_PALETTES = [
  { bg: "linear-gradient(135deg, #fff7ed, #fdf2f8)", accent: "#ea580c", border: "#fed7aa" },
  { bg: "linear-gradient(135deg, #eef2ff, #f5f3ff)", accent: "#4f46e5", border: "#c7d2fe" },
  { bg: "linear-gradient(135deg, #ecfdf5, #ecfeff)", accent: "#059669", border: "#a7f3d0" },
  { bg: "linear-gradient(135deg, #fdf4ff, #fff1f2)", accent: "#c026d3", border: "#f5d0fe" },
];

export default function Offers() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const context = useAppContext();

  const coupons = useSelector((state) => state.content?.coupons || []);
  const couponsStatus = useSelector((state) => state.content?.couponsStatus || "idle");
  const flashDeals = useSelector((state) => state.content?.flashDeals || []);
  const flashStatus = useSelector((state) => state.content?.flashDealsStatus || "idle");

  const [activeTab, setActiveTab] = useState("All Offers");
  const [copiedCode, setCopiedCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(() => getSecondsToMidnight());
  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_COUPONS_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchActiveCoupons({}));
    dispatch(fetchFlashDeals({}));
  }, [dispatch]);

  useEffect(() => {
    const id = setInterval(() => setSecondsLeft(getSecondsToMidnight()), 1000);
    return () => clearInterval(id);
  }, []);

  const timer = formatTimer(secondsLeft);

  const toggleSave = (id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_COUPONS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    context?.alertBox?.("success", `Coupon ${code} copied!`);
    setTimeout(() => setCopiedCode(""), 2200);
  };

  const handleApplyAndGo = (code) => {
    try {
      localStorage.setItem("couponCode", String(code).toUpperCase());
    } catch {
      // ignore
    }
    handleCopy(code);
    navigate("/cart");
  };

  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      if (activeTab === "Percentage") return c.type === "percentage";
      if (activeTab === "Flat Off") return c.type !== "percentage";
      if (activeTab === "Saved") return savedIds.includes(c._id);
      return true;
    });
  }, [coupons, activeTab, savedIds]);

  return (
    <section className="zof2-page">
      <style>{OFFERS_STYLES}</style>
      <div className="zof2-container">
        {/* Hero */}
        <div className="zof2-hero">
          <div className="zof2-rainbow" />
          <div className="zof2-hero-body">
            <div>
              <span className="zof2-eyebrow"><IoSparkles size={12} /> Deals & Offers Hub</span>
              <h1>Grab Exclusive <span>Coupons & Flash Deals</span></h1>
              <p>Tap any coupon to apply it directly inside your Cart.</p>
            </div>

            <div className="zof2-timer-card">
              <span className="zof2-t-lbl"><IoFlashOutline size={13} /> Today's Deals End In</span>
              <div className="zof2-timer">
                <div><strong>{timer.h}</strong><small>HRS</small></div>
                <span>:</span>
                <div><strong>{timer.m}</strong><small>MIN</small></div>
                <span>:</span>
                <div><strong>{timer.s}</strong><small>SEC</small></div>
              </div>
            </div>
          </div>

          <div className="zof2-tabs">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                className={`zof2-tab ${activeTab === t ? "active" : ""}`}
                onClick={() => setActiveTab(t)}
              >
                {t}{t === "Saved" && savedIds.length > 0 ? ` (${savedIds.length})` : ""}
              </button>
            ))}
          </div>
        </div>

        {/* Coupons Grid */}
        <div>
          <div className="zof2-sec-head">
            <h2><IoPricetagOutline size={18} /> Active Coupons ({filteredCoupons.length})</h2>
          </div>

          {couponsStatus === "loading" && coupons.length === 0 ? (
            <div className="zof2-state"><CircularProgress size={30} /></div>
          ) : filteredCoupons.length === 0 ? (
            <div className="zof2-state">
              <p>{activeTab === "Saved" ? "No saved coupons yet. Tap the bookmark icon on any deal!" : "No active coupons in this category right now."}</p>
            </div>
          ) : (
            <div className="zof2-coupon-grid">
              {filteredCoupons.map((c, idx) => {
                const pal = CARD_PALETTES[idx % CARD_PALETTES.length];
                const isSaved = savedIds.includes(c._id);
                const code = String(c.code || "").toUpperCase();
                const discLabel = c.type === "percentage" ? `${c.value}% OFF` : `₹${c.value} OFF`;
                return (
                  <div
                    key={c._id || code}
                    className="zof2-ticket"
                    style={{ background: pal.bg, borderColor: pal.border, "--acc": pal.accent }}
                  >
                    <div className="zof2-t-top">
                      <span className="zof2-t-badge">{c.type === "percentage" ? "PERCENT DEAL" : "FLAT SAVING"}</span>
                      <button
                        type="button"
                        className={`zof2-bm ${isSaved ? "saved" : ""}`}
                        onClick={() => toggleSave(c._id)}
                        aria-label="Save coupon"
                      >
                        {isSaved ? <IoBookmark size={15} /> : <IoBookmarkOutline size={15} />}
                      </button>
                    </div>
                    <div className="zof2-t-disc">{discLabel}</div>
                    <h3 className="zof2-t-title">{c.title || c.description || `Save ${discLabel} on your order`}</h3>
                    <p className="zof2-t-meta">
                      Min order ₹{Number(c.minOrderAmount || 0).toLocaleString("en-IN")}
                      {c.maxDiscountAmount > 0 ? ` • Max ₹${Number(c.maxDiscountAmount).toLocaleString("en-IN")}` : ""}
                    </p>
                    <div className="zof2-t-foot">
                      <button type="button" className="zof2-code-btn" onClick={() => handleCopy(code)}>
                        <span>{code}</span>
                        {copiedCode === code ? <IoCheckmark size={14} /> : <IoCopyOutline size={13} />}
                      </button>
                      <button type="button" className="zof2-apply-btn" onClick={() => handleApplyAndGo(code)}>
                        Apply <IoArrowForward size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Flash Deals — EXACT Home Page ProductItem Cards */}
        <div>
          <div className="zof2-sec-head">
            <h2><IoFlashOutline size={18} /> Biggest Discount Deals</h2>
            <button type="button" className="zof2-view-all" onClick={() => navigate("/products")}>
              View All <IoArrowForward size={13} />
            </button>
          </div>

          {flashStatus === "loading" && flashDeals.length === 0 ? (
            <div className="zof2-state"><CircularProgress size={28} /></div>
          ) : (
            <div className="zof2-prod-grid">
              {flashDeals.slice(0, 10).map((item) => (
                <ProductItem key={item._id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

const OFFERS_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zof2-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(255, 107, 43, 0.10), transparent 36%), radial-gradient(circle at 88% 12%, rgba(236, 72, 153, 0.09), transparent 36%), #f8f7fc; }
  .zof2-page * { box-sizing: border-box; font-family: inherit; }
  .zof2-container { max-width: 1260px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 24px; }
  .zof2-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 12px 34px rgba(124, 58, 237, 0.08); }
  .zof2-rainbow { height: 5px; background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed, #06b6d4, #10b981); }
  .zof2-hero-body { padding: 26px 28px 20px; display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
  .zof2-eyebrow { display: inline-flex; align-items: center; gap: 5px; padding: 4px 11px; border-radius: 999px; font-size: 11px; font-weight: 800; color: #c2410c; background: #fff7ed; border: 1px solid #fed7aa; margin-bottom: 10px; }
  .zof2-hero-body h1 { margin: 0 0 6px; font-size: clamp(1.55rem, 3vw, 2.25rem); font-weight: 800; color: #0f172a; line-height: 1.15; }
  .zof2-hero-body h1 span { background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
  .zof2-hero-body p { margin: 0; font-size: 0.9rem; color: #64748b; }
  .zof2-timer-card { padding: 14px 18px; border-radius: 6px; background: linear-gradient(135deg, #0f172a, #312e81); color: #fff; text-align: center; }
  .zof2-t-lbl { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 700; color: #fcd34d; margin-bottom: 6px; }
  .zof2-timer { display: flex; align-items: center; gap: 6px; }
  .zof2-timer div { min-width: 44px; padding: 6px 8px; border-radius: 5px; background: rgba(255,255,255,0.12); }
  .zof2-timer strong { display: block; font-size: 1.15rem; font-weight: 800; line-height: 1; }
  .zof2-timer small { font-size: 8.5px; opacity: 0.72; }
  .zof2-tabs { padding: 12px 28px 16px; border-top: 1px solid #f1f5f9; background: #fafafe; display: flex; flex-wrap: wrap; gap: 8px; }
  .zof2-tab { padding: 7px 15px; border-radius: 999px; border: 1.5px solid #e2e8f0; background: #fff; color: #334155; font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .zof2-tab.active { background: linear-gradient(135deg, #ff6b2b, #ec4899); border-color: transparent; color: #fff; }
  .zof2-sec-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .zof2-sec-head h2 { margin: 0; font-size: 1.15rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 7px; }
  .zof2-view-all { border: none; background: #eef2ff; color: #4338ca; padding: 6px 12px; border-radius: 5px; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
  .zof2-coupon-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .zof2-ticket { border-radius: 6px; padding: 18px; border: 1.5px dashed; display: flex; flex-direction: column; gap: 6px; box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05); }
  .zof2-t-top { display: flex; align-items: center; justify-content: space-between; }
  .zof2-t-badge { font-size: 9.5px; font-weight: 800; letter-spacing: 0.06em; color: var(--acc); background: #fff; padding: 3px 8px; border-radius: 999px; }
  .zof2-bm { width: 30px; height: 30px; border-radius: 5px; border: 1px solid rgba(15,23,42,0.08); background: #fff; color: #475569; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zof2-bm.saved { background: var(--acc); color: #fff; border-color: var(--acc); }
  .zof2-t-disc { font-size: 1.7rem; font-weight: 800; color: var(--acc); line-height: 1.1; margin-top: 4px; }
  .zof2-t-title { margin: 0; font-size: 0.92rem; font-weight: 800; color: #0f172a; }
  .zof2-t-meta { margin: 0 0 8px; font-size: 11.5px; color: #64748b; font-weight: 600; }
  .zof2-t-foot { margin-top: auto; display: flex; gap: 8px; }
  .zof2-code-btn { flex: 1; height: 36px; border-radius: 6px; border: 1.5px dashed var(--acc); background: #fff; color: var(--acc); font-size: 12px; font-weight: 800; letter-spacing: 0.05em; display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; }
  .zof2-apply-btn { height: 36px; padding: 0 14px; border: none; border-radius: 6px; background: var(--acc); color: #fff; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
  .zof2-prod-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
  .zof2-state { background: #fff; border-radius: 6px; padding: 40px 20px; text-align: center; color: #64748b; }
  @media (max-width: 1180px) { .zof2-prod-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 960px) { .zof2-coupon-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .zof2-prod-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 600px) { .zof2-coupon-grid { grid-template-columns: 1fr; } .zof2-prod-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } }
`;
