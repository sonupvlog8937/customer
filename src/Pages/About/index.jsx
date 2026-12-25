import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  IoShieldCheckmarkOutline,
  IoFlashOutline,
  IoRefreshOutline,
  IoHeadsetOutline,
  IoRocketOutline,
  IoHeartOutline,
  IoSparkles,
  IoArrowForward,
  IoOpenOutline,
  IoStorefrontOutline,
  IoGlobeOutline,
  IoRibbonOutline,
} from "react-icons/io5";
import { fetchCommerceSettings, fetchPublicStats } from "../../store/contentSlice";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.zeedaddy.app&pcampaignid=web_share";

const PILLARS = [
  {
    key: "mission",
    label: "Our Mission",
    icon: <IoRocketOutline size={18} />,
    title: "Making Quality Shopping Simple & Fair",
    text: "We connect local shops and trusted national brands directly with shoppers — delivering great prices, transparent policies, and reliable doorstep service.",
  },
  {
    key: "vision",
    label: "Our Vision",
    icon: <IoGlobeOutline size={18} />,
    title: "Empowering Every Local & Digital Seller",
    text: "To build India's most beloved hybrid marketplace where traditional stores thrive online and customers enjoy 15-minute Go Market convenience alongside nationwide variety.",
  },
  {
    key: "values",
    label: "Core Values",
    icon: <IoHeartOutline size={18} />,
    title: "Trust, Speed & Customer First",
    text: "Every feature we ship — from verified reviews and honest search results to secure SSL checkout and instant refunds — puts real shopper trust first.",
  },
];

const FEATURES = [
  { icon: <IoShieldCheckmarkOutline />, title: "100% Secure Payments", desc: "256-bit encrypted UPI, Cards, NetBanking & Cash on Delivery.", bg: "#eef2ff", color: "#4338ca" },
  { icon: <IoFlashOutline />, title: "15-Min Go Market", desc: "Hyperlocal groceries, food & essentials delivered rapidly nearby.", bg: "#fdf2f8", color: "#be185d" },
  { icon: <IoRefreshOutline />, title: "Easy 7-Day Returns", desc: "Hassle-free doorstep pickup and quick refunds on eligible items.", bg: "#ecfdf5", color: "#047857" },
  { icon: <IoRibbonOutline />, title: "Verified Sellers", desc: "Strict quality checks and genuine product badges across categories.", bg: "#fffbeb", color: "#b45309" },
  { icon: <IoHeadsetOutline />, title: "Friendly Support", desc: "Real human support via Phone, WhatsApp, and Email.", bg: "#f0f9ff", color: "#0369a1" },
  { icon: <IoStorefrontOutline />, title: "Empowering Sellers", desc: "₹0 setup fee & direct payouts to help local stores grow online.", bg: "#f5f3ff", color: "#6d28d9" },
];

const About = () => {
  const dispatch = useDispatch();
  const [activePillar, setActivePillar] = useState("mission");

  const totalProducts = useSelector((state) => state.content?.publicStats?.totalProducts || 0);
  const categoriesCount = useSelector((state) => state.app?.catData?.length || 0);
  const freeShippingAbove = useSelector(
    (state) => state.content?.commerceSettings?.freeShippingAbove || 0,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchPublicStats({}));
    dispatch(fetchCommerceSettings({}));
  }, [dispatch]);

  const currentPillar = PILLARS.find((p) => p.key === activePillar) || PILLARS[0];

  return (
    <section className="zab-page">
      <style>{ABOUT_STYLES}</style>
      <div className="zab-container">
        {/* Hero */}
        <div className="zab-hero">
          <div className="zab-rainbow" />
          <div className="zab-hero-body">
            <span className="zab-eyebrow">
              <IoSparkles size={12} /> About ZeeDaddy
            </span>
            <h1 className="zab-title">
              Built for Smart Shoppers & <span>Growing Sellers</span>
            </h1>
            <p className="zab-sub">
              From Bihar to all across India, ZeeDaddy blends everyday value, curated marketplace products, and 15-minute hyperlocal Go Market delivery in one fast platform.
            </p>
            <div className="zab-hero-actions">
              <Link to="/products" className="zab-btn-main">
                Explore Store <IoArrowForward size={15} />
              </Link>
              <Link to="/become-seller" className="zab-btn-sec">
                <IoStorefrontOutline size={15} /> Become a Seller
              </Link>
            </div>
          </div>

          {/* Dynamic Metrics Strip */}
          <div className="zab-metrics">
            <div className="zab-metric m1">
              <strong>{totalProducts > 0 ? `${totalProducts.toLocaleString("en-IN")}+` : "100+"}</strong>
              <span>Live Products</span>
            </div>
            <div className="zab-metric m2">
              <strong>{categoriesCount > 0 ? `${categoriesCount}+` : "10+"}</strong>
              <span>Categories</span>
            </div>
            <div className="zab-metric m3">
              <strong>{freeShippingAbove > 0 ? `₹${freeShippingAbove}+` : "FREE"}</strong>
              <span>{freeShippingAbove > 0 ? "Free Shipping Above" : "Fast Delivery"}</span>
            </div>
            <div className="zab-metric m4">
              <strong>7 Days</strong>
              <span>Easy Returns</span>
            </div>
          </div>
        </div>

        {/* Interactive Mission / Vision / Values Tabs */}
        <div className="zab-card">
          <div className="zab-tabs" role="tablist">
            {PILLARS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`zab-tab ${activePillar === p.key ? "active" : ""}`}
                onClick={() => setActivePillar(p.key)}
              >
                {p.icon}
                <span>{p.label}</span>
              </button>
            ))}
          </div>
          <div className="zab-pillar-body">
            <h2>{currentPillar.title}</h2>
            <p>{currentPillar.text}</p>
          </div>
        </div>

        {/* 6 Colorful Feature Cards */}
        <div>
          <h2 className="zab-sec-head">Why Shoppers Love ZeeDaddy</h2>
          <div className="zab-feat-grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="zab-feat" style={{ "--fb": f.bg, "--fc": f.color }}>
                <span className="zab-feat-ico">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* App Download CTA */}
        <div className="zab-app-banner">
          <div>
            <span className="zab-app-pill">Official Android App</span>
            <h2>Carry ZeeDaddy in Your Pocket</h2>
            <p>Get faster checkout, app-only deals, live order tracking, and instant offer alerts.</p>
          </div>
          <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="zab-play-btn">
            <span>Get it on Google Play</span>
            <IoOpenOutline size={15} />
          </a>
        </div>
      </div>
    </section>
  );
};

const ABOUT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zab-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(99, 102, 241, 0.09), transparent 36%), radial-gradient(circle at 88% 12%, rgba(236, 72, 153, 0.09), transparent 36%), #f8f7fc; }
  .zab-page * { box-sizing: border-box; font-family: inherit; }
  .zab-container { max-width: 1140px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 22px; }
  .zab-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 14px 36px rgba(79, 70, 229, 0.08); }
  .zab-rainbow { height: 5px; background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed, #06b6d4, #10b981); }
  .zab-hero-body { padding: 40px 28px 28px; text-align: center; display: flex; flex-direction: column; align-items: center; }
  .zab-eyebrow { display: inline-flex; align-items: center; gap: 5px; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #6d28d9; background: #f5f3ff; border: 1px solid #ddd6fe; margin-bottom: 12px; }
  .zab-title { margin: 0 0 12px; font-size: clamp(1.85rem, 4vw, 2.8rem); font-weight: 800; color: #0f172a; line-height: 1.15; max-width: 720px; }
  .zab-title span { background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
  .zab-sub { margin: 0 0 22px; font-size: 0.96rem; color: #475569; max-width: 640px; line-height: 1.6; }
  .zab-hero-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
  .zab-btn-main { height: 44px; padding: 0 22px; border-radius: 6px; text-decoration: none; background: linear-gradient(135deg, #ff6b2b, #ec4899, #7c3aed); color: #fff; font-size: 13.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; box-shadow: 0 8px 20px rgba(236, 72, 153, 0.28); }
  .zab-btn-sec { height: 44px; padding: 0 18px; border-radius: 6px; text-decoration: none; background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; }
  .zab-metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; padding: 18px 24px 24px; background: #fafafe; border-top: 1px solid #f1f5f9; }
  .zab-metric { padding: 14px; border-radius: 6px; text-align: center; }
  .zab-metric strong { display: block; font-size: 1.4rem; font-weight: 800; }
  .zab-metric span { font-size: 11px; font-weight: 700; opacity: 0.85; }
  .zab-metric.m1 { background: #eef2ff; color: #4338ca; }
  .zab-metric.m2 { background: #fdf2f8; color: #be185d; }
  .zab-metric.m3 { background: #ecfdf5; color: #047857; }
  .zab-metric.m4 { background: #fff7ed; color: #c2410c; }
  .zab-card { background: #fff; border-radius: 6px; padding: 24px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05); }
  .zab-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
  .zab-tab { display: inline-flex; align-items: center; gap: 7px; padding: 9px 16px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #f8fafc; color: #334155; font-size: 13px; font-weight: 700; cursor: pointer; }
  .zab-tab.active { background: linear-gradient(135deg, #6366f1, #ec4899); border-color: transparent; color: #fff; box-shadow: 0 6px 16px rgba(99, 102, 241, 0.25); }
  .zab-pillar-body h2 { margin: 0 0 8px; font-size: 1.35rem; font-weight: 800; color: #0f172a; }
  .zab-pillar-body p { margin: 0; font-size: 0.94rem; color: #475569; line-height: 1.65; max-width: 780px; }
  .zab-sec-head { margin: 0 0 14px; font-size: 1.3rem; font-weight: 800; color: #0f172a; }
  .zab-feat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  .zab-feat { background: #fff; border-radius: 6px; padding: 20px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04); transition: transform 0.2s ease; }
  .zab-feat:hover { transform: translateY(-3px); }
  .zab-feat-ico { width: 44px; height: 44px; border-radius: 6px; background: var(--fb); color: var(--fc); font-size: 22px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 12px; }
  .zab-feat h3 { margin: 0 0 5px; font-size: 0.98rem; font-weight: 800; color: #0f172a; }
  .zab-feat p { margin: 0; font-size: 0.83rem; color: #64748b; line-height: 1.5; }
  .zab-app-banner { border-radius: 6px; padding: 28px; background: linear-gradient(135deg, #0f172a 0%, #312e81 55%, #701a75 100%); color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
  .zab-app-pill { display: inline-block; padding: 3px 10px; border-radius: 999px; background: rgba(255,255,255,0.14); font-size: 10.5px; font-weight: 800; margin-bottom: 8px; }
  .zab-app-banner h2 { margin: 0 0 6px; font-size: 1.45rem; font-weight: 800; }
  .zab-app-banner p { margin: 0; font-size: 0.9rem; color: rgba(255,255,255,0.8); max-width: 520px; }
  .zab-play-btn { height: 44px; padding: 0 22px; border-radius: 6px; text-decoration: none; background: #fff; color: #0f172a; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; }
  @media (max-width: 820px) { .zab-metrics { grid-template-columns: repeat(2, 1fr); } .zab-feat-grid { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 520px) { .zab-feat-grid { grid-template-columns: 1fr; } }
`;

export default About;
