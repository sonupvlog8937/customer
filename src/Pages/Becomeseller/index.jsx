import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoRocketOutline,
  IoStorefrontOutline,
  IoShieldCheckmarkOutline,
  IoFlashOutline,
  IoCheckmarkCircle,
  IoArrowForward,
  IoTrendingUp,
  IoWalletOutline,
  IoHeadsetOutline,
  IoCalculatorOutline,
  IoSparkles,
} from "react-icons/io5";
import {
  fetchPublicStats,
  resetSellerRegisterState,
  submitSellerRegistration,
} from "../../store/contentSlice";
import { setGlobalLoading } from "../../store/appSlice";
import { useAppContext } from "../../hooks/useAppContext";

const ROLE_OPTIONS = [
  { value: "SELLER", label: "Marketplace Seller (All India)" },
  { value: "FASHION_SELLER", label: "Fashion & Apparel Store" },
  { value: "ELECTRONICS_SELLER", label: "Electronics & Gadgets" },
  { value: "GROCERY_SELLER", label: "Grocery & Daily Essentials (Go Market)" },
  { value: "RESTAURANT_SELLER", label: "Restaurant / Food Outlet" },
  { value: "BEAUTY_SELLER", label: "Beauty & Personal Care" },
  { value: "HOME_KITCHEN_SELLER", label: "Home & Kitchen" },
  { value: "JEWELLERY_SELLER", label: "Jewellery & Accessories" },
  { value: "BOOKS_STATIONERY_SELLER", label: "Books & Stationery" },
  { value: "HARDWARE_SELLER", label: "Hardware & Tools" },
  { value: "AUTOMOBILE_SELLER", label: "Automobile Parts" },
  { value: "GIFTS_TOYS_SELLER", label: "Gifts & Toys" },
  { value: "MEDICAL_SELLER", label: "Pharmacy & Health" },
];

const formatInr = (n) => Number(n || 0).toLocaleString("en-IN");

export default function BecomeSeller() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const context = useAppContext();
  const formRef = useRef(null);

  const totalProducts = useSelector((state) => state.content?.publicStats?.totalProducts || 0);
  const markets = useSelector((state) => state.content?.publicStats?.markets || []);
  const submitting = useSelector((state) => state.content?.sellerRegisterStatus === "loading");

  const [ordersPerMonth, setOrdersPerMonth] = useState(120);
  const [avgOrderVal, setAvgOrderVal] = useState(650);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const [form, setForm] = useState({
    name: "",
    storeName: "",
    email: "",
    mobile: "",
    password: "",
    role: "SELLER",
    marketId: "",
    storeLocation: "",
    storeDescription: "",
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchPublicStats({}));
    return () => {
      dispatch(resetSellerRegisterState());
      dispatch(setGlobalLoading(false));
    };
  }, [dispatch]);

  useEffect(() => {
    if (!form.marketId && markets.length > 0) {
      setForm((prev) => ({ ...prev, marketId: markets[0]._id || "" }));
    }
  }, [markets, form.marketId]);

  const estimate = useMemo(() => {
    const gross = ordersPerMonth * avgOrderVal;
    const net = Math.round(gross * 0.92); // ~8% platform/logistics estimate
    return { gross, net };
  }, [ordersPerMonth, avgOrderVal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, storeName, email, mobile, password, role, marketId, storeLocation, storeDescription } = form;
    const digits = String(mobile || "").replace(/\D/g, "").slice(-10);

    if (!name.trim() || !storeName.trim() || !email.trim() || digits.length < 10 || password.length < 6) {
      context?.alertBox?.("error", "Please fill all required fields (valid 10-digit mobile & min 6 char password).");
      return;
    }
    if (!marketId) {
      context?.alertBox?.("error", "Please select your nearest market.");
      return;
    }

    dispatch(setGlobalLoading({ active: true, mode: "private", message: "Launching your seller store..." }));
    try {
      const result = await dispatch(
        submitSellerRegistration({
          name: name.trim(),
          storeName: storeName.trim(),
          email: email.trim().toLowerCase(),
          mobile: digits,
          storeContact: digits,
          password,
          role,
          marketId,
          storeLocation: storeLocation.trim(),
          storeDescription: storeDescription.trim(),
        }),
      );

      if (submitSellerRegistration.fulfilled.match(result)) {
        const cleanEmail = email.trim().toLowerCase();
        setSubmittedEmail(cleanEmail);
        localStorage.setItem("userEmail", cleanEmail);
        localStorage.removeItem("actionType");
        context?.alertBox?.("success", result.payload?.message || "Seller account created! Check email for OTP.");
        setTimeout(() => navigate("/verify"), 1400);
      } else {
        context?.alertBox?.("error", result.payload || "Could not complete registration.");
      }
    } finally {
      dispatch(setGlobalLoading(false));
    }
  };

  return (
    <section className="zbs-page">
      <style>{SELLER_STYLES}</style>
      <div className="zbs-container">
        {/* Hero */}
        <div className="zbs-hero">
          <div className="zbs-rainbow" />
          <div className="zbs-hero-grid">
            <div>
              <span className="zbs-pill">
                <IoRocketOutline size={13} /> Zero Setup Fee • Fast Payouts
              </span>
              <h1 className="zbs-title">
                Grow Your Store with <span>ZeeDaddy Sellers</span>
              </h1>
              <p className="zbs-sub">
                Sell across India or go hyperlocal with 15-minute Go Market delivery. List products in minutes and receive direct bank payouts.
              </p>
              <div className="zbs-hero-ctas">
                <button
                  type="button"
                  className="zbs-btn-main"
                  onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth" })}
                >
                  <IoStorefrontOutline size={17} /> Start Selling Free <IoArrowForward size={15} />
                </button>
              </div>
            </div>

            <div className="zbs-stats-grid">
              <div className="zbs-stat s1">
                <IoStorefrontOutline size={22} />
                <strong>{totalProducts > 0 ? `${formatInr(totalProducts)}+` : "Live"}</strong>
                <span>Products Listed</span>
              </div>
              <div className="zbs-stat s2">
                <IoWalletOutline size={22} />
                <strong>₹0</strong>
                <span>Setup Cost</span>
              </div>
              <div className="zbs-stat s3">
                <IoFlashOutline size={22} />
                <strong>{markets.length > 0 ? `${markets.length} Markets` : "48 hrs"}</strong>
                <span>{markets.length > 0 ? "Active Hubs" : "Go Live Time"}</span>
              </div>
              <div className="zbs-stat s4">
                <IoHeadsetOutline size={22} />
                <strong>24×7</strong>
                <span>Seller Support</span>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Monthly Earnings Calculator + 3 Steps */}
        <div className="zbs-mid-grid">
          <div className="zbs-card">
            <div className="zbs-card-head">
              <span className="zbs-hico hi-violet"><IoCalculatorOutline size={19} /></span>
              <div>
                <h2>Monthly Profit Estimator</h2>
                <p>Slide to estimate your store revenue</p>
              </div>
            </div>

            <div className="zbs-slider-grp">
              <div className="zbs-slider-lbl">
                <span>Monthly Orders</span>
                <strong>{ordersPerMonth} orders</strong>
              </div>
              <input
                type="range"
                min={20}
                max={1000}
                step={10}
                value={ordersPerMonth}
                onChange={(e) => setOrdersPerMonth(Number(e.target.value))}
              />
            </div>

            <div className="zbs-slider-grp">
              <div className="zbs-slider-lbl">
                <span>Average Order Value</span>
                <strong>₹{formatInr(avgOrderVal)}</strong>
              </div>
              <input
                type="range"
                min={150}
                max={5000}
                step={50}
                value={avgOrderVal}
                onChange={(e) => setAvgOrderVal(Number(e.target.value))}
              />
            </div>

            <div className="zbs-est-box">
              <div>
                <span>Estimated Gross Sales</span>
                <strong>₹{formatInr(estimate.gross)}/mo</strong>
              </div>
              <div className="zbs-est-net">
                <span>Est. Seller Payout <IoTrendingUp size={13} /></span>
                <strong>₹{formatInr(estimate.net)}/mo</strong>
              </div>
            </div>
          </div>

          <div className="zbs-card">
            <div className="zbs-card-head">
              <span className="zbs-hico hi-emerald"><IoSparkles size={19} /></span>
              <div>
                <h2>Start in 3 Easy Steps</h2>
                <p>Simple onboarding for every business</p>
              </div>
            </div>
            <div className="zbs-steps">
              <div className="zbs-step">
                <span className="zbs-step-n n1">1</span>
                <div>
                  <strong>Register & Verify Email</strong>
                  <p>Fill your store details below and confirm via 6-digit OTP.</p>
                </div>
              </div>
              <div className="zbs-step">
                <span className="zbs-step-n n2">2</span>
                <div>
                  <strong>Upload Your Products</strong>
                  <p>Add photos, prices, variants, and Go Market stock easily.</p>
                </div>
              </div>
              <div className="zbs-step">
                <span className="zbs-step-n n3">3</span>
                <div>
                  <strong>Receive Orders & Get Paid</strong>
                  <p>Track shipments and withdraw earnings directly to your bank.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Registration Form */}
        <div className="zbs-card zbs-form-wrap" ref={formRef}>
          <div className="zbs-card-head">
            <span className="zbs-hico hi-pink"><IoStorefrontOutline size={19} /></span>
            <div>
              <h2>Seller Registration Form</h2>
              <p>Create your verified seller account now — OTP verification follows.</p>
            </div>
          </div>

          {submittedEmail ? (
            <div className="zbs-success-box">
              <IoCheckmarkCircle size={48} />
              <h3>Application Submitted!</h3>
              <p>We sent a verification OTP to <strong>{submittedEmail}</strong>. Redirecting you to verify...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="zbs-form-grid">
              <label className="zbs-field">
                <span>Full Name *</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Ravi Kumar"
                />
              </label>

              <label className="zbs-field">
                <span>Store / Business Name *</span>
                <input
                  required
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  placeholder="e.g. StyleHub Fashion"
                />
              </label>

              <label className="zbs-field">
                <span>Email Address *</span>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="store@example.com"
                />
              </label>

              <label className="zbs-field">
                <span>Mobile Number *</span>
                <input
                  required
                  type="tel"
                  maxLength={10}
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                  placeholder="10-digit mobile number"
                />
              </label>

              <label className="zbs-field">
                <span>Password (min 6 chars) *</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a strong password"
                />
              </label>

              <label className="zbs-field">
                <span>Seller Category / Type *</span>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </label>

              <label className="zbs-field">
                <span>Market / Hub *</span>
                <select
                  required
                  value={form.marketId}
                  onChange={(e) => setForm({ ...form, marketId: e.target.value })}
                >
                  {markets.length === 0 ? (
                    <option value="">Loading active markets...</option>
                  ) : (
                    markets.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name || m.title}{m.city ? ` — ${m.city}` : ""}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="zbs-field">
                <span>Store Address / Area</span>
                <input
                  value={form.storeLocation}
                  onChange={(e) => setForm({ ...form, storeLocation: e.target.value })}
                  placeholder="Market road, city, pincode"
                />
              </label>

              <label className="zbs-field zbs-full">
                <span>Short Store Description</span>
                <textarea
                  rows={3}
                  value={form.storeDescription}
                  onChange={(e) => setForm({ ...form, storeDescription: e.target.value })}
                  placeholder="Tell shoppers what makes your store awesome..."
                />
              </label>

              <div className="zbs-full zbs-form-foot">
                <span className="zbs-trust-line">
                  <IoShieldCheckmarkOutline size={15} /> Protected by ZeeDaddy Seller Verification
                </span>
                <button type="submit" className="zbs-btn-main" disabled={submitting}>
                  {submitting ? (
                    <><CircularProgress size={16} color="inherit" /><span>Submitting...</span></>
                  ) : (
                    <><span>Launch My Store</span><IoArrowForward size={15} /></>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

const SELLER_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zbs-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 10% 10%, rgba(255, 107, 43, 0.10), transparent 36%), radial-gradient(circle at 90% 14%, rgba(124, 58, 237, 0.10), transparent 38%), #f8f7fc; }
  .zbs-page * { box-sizing: border-box; font-family: inherit; }
  .zbs-container { max-width: 1180px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 20px; }
  .zbs-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 14px 36px rgba(79, 70, 229, 0.09); }
  .zbs-rainbow { height: 5px; background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed, #06b6d4, #10b981); }
  .zbs-hero-grid { padding: 34px 30px; display: grid; grid-template-columns: 1.15fr 1fr; gap: 28px; align-items: center; }
  .zbs-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; font-size: 11px; font-weight: 800; color: #ea580c; background: #fff7ed; border: 1px solid #fed7aa; margin-bottom: 12px; }
  .zbs-title { margin: 0 0 10px; font-size: clamp(1.8rem, 3.6vw, 2.75rem); font-weight: 800; color: #0f172a; line-height: 1.12; letter-spacing: -0.025em; }
  .zbs-title span { background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
  .zbs-sub { margin: 0 0 20px; font-size: 0.96rem; color: #475569; line-height: 1.6; max-width: 500px; }
  .zbs-btn-main { height: 46px; padding: 0 22px; border: none; border-radius: 6px; background: linear-gradient(135deg, #ff6b2b, #ec4899, #7c3aed); color: #fff; font-size: 13.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; box-shadow: 0 8px 20px rgba(236, 72, 153, 0.28); }
  .zbs-btn-main:disabled { opacity: 0.65; cursor: not-allowed; }
  .zbs-stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .zbs-stat { padding: 18px; border-radius: 6px; display: flex; flex-direction: column; gap: 4px; border: 1px solid transparent; }
  .zbs-stat strong { font-size: 1.45rem; font-weight: 800; line-height: 1.15; }
  .zbs-stat span { font-size: 11.5px; font-weight: 700; opacity: 0.85; }
  .zbs-stat.s1 { background: #eef2ff; color: #4338ca; border-color: #c7d2fe; }
  .zbs-stat.s2 { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }
  .zbs-stat.s3 { background: #fdf2f8; color: #be185d; border-color: #fbcfe8; }
  .zbs-stat.s4 { background: #fff7ed; color: #c2410c; border-color: #fed7aa; }
  .zbs-mid-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
  .zbs-card { background: #fff; border-radius: 6px; padding: 24px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05); }
  .zbs-card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
  .zbs-hico { width: 40px; height: 40px; border-radius: 6px; display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0; }
  .hi-violet { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
  .hi-emerald { background: linear-gradient(135deg, #10b981, #0d9488); }
  .hi-pink { background: linear-gradient(135deg, #ff6b2b, #ec4899); }
  .zbs-card-head h2 { margin: 0; font-size: 1.1rem; font-weight: 800; color: #0f172a; }
  .zbs-card-head p { margin: 2px 0 0; font-size: 12px; color: #64748b; }
  .zbs-slider-grp { margin-bottom: 14px; }
  .zbs-slider-lbl { display: flex; justify-content: space-between; font-size: 12.5px; color: #334155; font-weight: 600; margin-bottom: 6px; }
  .zbs-slider-grp input[type="range"] { width: 100%; accent-color: #7c3aed; }
  .zbs-est-box { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; padding: 14px; border-radius: 6px; background: linear-gradient(135deg, #0f172a, #312e81); color: #fff; }
  .zbs-est-box span { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; opacity: 0.78; font-weight: 600; }
  .zbs-est-box strong { display: block; font-size: 1.2rem; font-weight: 800; margin-top: 2px; }
  .zbs-est-net strong { color: #34d399; }
  .zbs-steps { display: flex; flex-direction: column; gap: 14px; }
  .zbs-step { display: flex; gap: 12px; align-items: flex-start; }
  .zbs-step-n { width: 30px; height: 30px; border-radius: 6px; color: #fff; font-weight: 800; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .zbs-step-n.n1 { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
  .zbs-step-n.n2 { background: linear-gradient(135deg, #ec4899, #f43f5e); }
  .zbs-step-n.n3 { background: linear-gradient(135deg, #10b981, #0d9488); }
  .zbs-step strong { font-size: 13.5px; color: #0f172a; display: block; }
  .zbs-step p { margin: 2px 0 0; font-size: 12px; color: #64748b; }
  .zbs-form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
  .zbs-field { display: flex; flex-direction: column; gap: 5px; }
  .zbs-field span { font-size: 12px; font-weight: 700; color: #334155; }
  .zbs-field input, .zbs-field select, .zbs-field textarea { width: 100%; padding: 10px 12px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #f8fafc; font-size: 13px; color: #0f172a; outline: none; }
  .zbs-field input:focus, .zbs-field select:focus, .zbs-field textarea:focus { border-color: #7c3aed; background: #fff; }
  .zbs-full { grid-column: 1 / -1; }
  .zbs-form-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 6px; }
  .zbs-trust-line { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: #059669; }
  .zbs-success-box { text-align: center; padding: 36px 20px; color: #047857; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .zbs-success-box h3 { margin: 0; font-size: 1.4rem; color: #0f172a; font-weight: 800; }
  .zbs-success-box p { margin: 0; color: #475569; }
  @media (max-width: 880px) { .zbs-hero-grid, .zbs-mid-grid, .zbs-form-grid { grid-template-columns: 1fr; } }
`;
