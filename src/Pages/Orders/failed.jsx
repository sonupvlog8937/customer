import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  IoCloseCircle,
  IoAlertCircle,
  IoRefreshOutline,
  IoCashOutline,
  IoCartOutline,
  IoBagCheckOutline,
  IoHomeOutline,
  IoShieldCheckmarkOutline,
  IoCopyOutline,
  IoCheckmark,
  IoCardOutline,
  IoWifiOutline,
  IoTimeOutline,
  IoArrowForward,
} from "react-icons/io5";
import { useAppContext } from "../../hooks/useAppContext";
import { readLastOrderFailure, triggerErrorHaptics } from "../../utils/orderFeedback";

const formatInr = (n) => Number(n || 0).toLocaleString("en-IN");

const formatDateTime = (iso) => {
  try {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

export const OrderFailed = () => {
  const context = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();

  const failureInfo =
    location?.state && Object.keys(location.state).length > 0
      ? location.state
      : readLastOrderFailure();

  const isCancelled =
    location.pathname.includes("/cancel") || failureInfo?.mode === "cancelled";

  const [copiedDetails, setCopiedDetails] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!location?.state?.occurredAt) {
      triggerErrorHaptics();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cartCount = Array.isArray(context?.cartData)
    ? context.cartData.reduce((sum, i) => sum + Math.max(1, Number(i?.quantity || 1)), 0)
    : Number(failureInfo?.itemCount || 0);

  const reasonText =
    failureInfo?.reason ||
    (isCancelled
      ? "You cancelled the payment before completing your order."
      : "Your payment could not be processed or the order failed due to a temporary issue.");

  const handleCopyDetails = async () => {
    const summary = [
      `Status: ${isCancelled ? "Order Cancelled" : "Order Failed"}`,
      failureInfo?.paymentMethod ? `Method: ${failureInfo.paymentMethod}` : "",
      failureInfo?.totalAmount ? `Amount: ₹${formatInr(failureInfo.totalAmount)}` : "",
      `Reason: ${reasonText}`,
      failureInfo?.occurredAt ? `Time: ${formatDateTime(failureInfo.occurredAt)}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      await navigator.clipboard?.writeText(summary);
      setCopiedDetails(true);
      context?.alertBox?.("success", "Details copied for support!");
      setTimeout(() => setCopiedDetails(false), 2000);
    } catch {
      context?.alertBox?.("error", "Could not copy details");
    }
  };

  return (
    <section className={`zof-page ${isCancelled ? "is-cancel" : "is-failed"}`}>
      <style>{FAILED_STYLES}</style>

      <div className="zof-container">
        {/* ─── MAIN HERO CARD ─── */}
        <div className="zof-hero-card">
          <div className="zof-top-bar" />
          <div className="zof-hero-body">
            <div className="zof-emblem-stage">
              <span className="zof-ring r1" />
              <span className="zof-ring r2" />
              <div className="zof-emblem">
                {isCancelled ? (
                  <IoAlertCircle size={46} />
                ) : (
                  <IoCloseCircle size={46} />
                )}
              </div>
            </div>

            <span className="zof-status-pill">
              {isCancelled ? "Order Cancelled" : "Payment / Order Failed"}
            </span>

            <h1 className="zof-title">
              {isCancelled
                ? "Your order was cancelled"
                : "Oops! Your order could not be placed"}
            </h1>

            <p className="zof-reason">{reasonText}</p>

            {/* Attempt Metadata Chips */}
            {(failureInfo?.paymentMethod ||
              Number(failureInfo?.totalAmount || 0) > 0 ||
              failureInfo?.occurredAt) && (
              <div className="zof-meta-row">
                {failureInfo?.paymentMethod && (
                  <span className="zof-meta-chip">
                    <IoCardOutline size={13} />
                    {failureInfo.paymentMethod}
                  </span>
                )}
                {Number(failureInfo?.totalAmount || 0) > 0 && (
                  <span className="zof-meta-chip">
                    Amount: <strong>₹{formatInr(failureInfo.totalAmount)}</strong>
                  </span>
                )}
                {failureInfo?.occurredAt && (
                  <span className="zof-meta-chip">
                    <IoTimeOutline size={13} />
                    {formatDateTime(failureInfo.occurredAt)}
                  </span>
                )}
              </div>
            )}

            {/* One-Click Recovery CTAs */}
            <div className="zof-actions">
              <Link to="/checkout" className="zof-btn-primary">
                <IoRefreshOutline size={17} />
                <span>Retry Checkout</span>
                <IoArrowForward size={15} />
              </Link>

              <button
                type="button"
                className="zof-btn-cod"
                onClick={() =>
                  navigate("/checkout", { state: { preferredPayment: "cod" } })
                }
              >
                <IoCashOutline size={17} />
                <span>Switch to Cash on Delivery</span>
              </button>

              <Link to="/cart" className="zof-btn-sec">
                <IoCartOutline size={16} />
                <span>Review Cart{cartCount > 0 ? ` (${cartCount})` : ""}</span>
              </Link>
            </div>

            <div className="zof-sub-links">
              <Link to="/my-orders" className="zof-sub-link">
                <IoBagCheckOutline size={14} /> Check My Orders
              </Link>
              <Link to="/" className="zof-sub-link">
                <IoHomeOutline size={14} /> Back to Home
              </Link>
              <button
                type="button"
                className="zof-sub-link zof-copy-link"
                onClick={handleCopyDetails}
              >
                {copiedDetails ? <IoCheckmark size={14} /> : <IoCopyOutline size={14} />}
                <span>{copiedDetails ? "Details Copied!" : "Copy Details"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ─── REASSURANCE CARDS ─── */}
        <div className="zof-info-grid">
          <div className="zof-info-card zof-ic-emerald">
            <span className="zof-info-ico">
              <IoShieldCheckmarkOutline size={20} />
            </span>
            <div>
              <h3>Your Money is 100% Safe</h3>
              <p>
                If any amount was debited from your bank/UPI, it will be automatically
                refunded within 3–5 business days.
              </p>
            </div>
          </div>

          <div className="zof-info-card zof-ic-violet">
            <span className="zof-info-ico">
              <IoCartOutline size={20} />
            </span>
            <div>
              <h3>
                {cartCount > 0
                  ? `${cartCount} Item${cartCount === 1 ? "" : "s"} Saved in Cart`
                  : "Your Items Are Safe"}
              </h3>
              <p>
                Nothing was lost! You can retry checkout instantly or choose Cash on
                Delivery without re-adding products.
              </p>
            </div>
          </div>
        </div>

        {/* ─── QUICK TROUBLESHOOTING TIPS ─── */}
        <div className="zof-tips-card">
          <h2 className="zof-tips-head">Quick Fixes to Try</h2>
          <div className="zof-tips-grid">
            <div className="zof-tip zof-tip-1">
              <span className="zof-tip-ico">
                <IoCardOutline size={18} />
              </span>
              <strong>Check Card / UPI Limit</strong>
              <span>Verify OTP, balance, or daily UPI limit and retry once.</span>
            </div>
            <div className="zof-tip zof-tip-2">
              <span className="zof-tip-ico">
                <IoCashOutline size={18} />
              </span>
              <strong>Use Cash on Delivery</strong>
              <span>Complete your order now and pay comfortably at your doorstep.</span>
            </div>
            <div className="zof-tip zof-tip-3">
              <span className="zof-tip-ico">
                <IoWifiOutline size={18} />
              </span>
              <strong>Check Connection</strong>
              <span>Ensure a stable internet connection before launching payment.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const FAILED_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  .zof-page {
    min-height: calc(100vh - 80px);
    padding: 30px 0 60px;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    background:
      radial-gradient(circle at 14% 12%, rgba(244, 63, 94, 0.11), transparent 36%),
      radial-gradient(circle at 86% 18%, rgba(245, 158, 11, 0.10), transparent 38%),
      radial-gradient(circle at 50% 90%, rgba(99, 102, 241, 0.08), transparent 40%),
      #f8fafc;
  }
  .zof-page.is-cancel {
    background:
      radial-gradient(circle at 14% 12%, rgba(245, 158, 11, 0.14), transparent 36%),
      radial-gradient(circle at 86% 18%, rgba(236, 72, 153, 0.10), transparent 38%),
      #f8fafc;
  }
  .zof-page * { box-sizing: border-box; font-family: inherit; }

  .zof-container {
    max-width: 960px;
    margin: 0 auto;
    padding: 0 16px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .zof-hero-card {
    background: #fff;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 16px 42px rgba(225, 29, 72, 0.10), 0 4px 12px rgba(15, 23, 42, 0.04);
  }
  .zof-page.is-cancel .zof-hero-card {
    box-shadow: 0 16px 42px rgba(245, 158, 11, 0.14), 0 4px 12px rgba(15, 23, 42, 0.04);
  }
  .zof-top-bar {
    height: 5px;
    background: linear-gradient(90deg, #e11d48, #f97316, #ec4899, #7c3aed);
  }
  .zof-page.is-cancel .zof-top-bar {
    background: linear-gradient(90deg, #f59e0b, #f97316, #ec4899, #6366f1);
  }
  .zof-hero-body {
    padding: 36px 24px 30px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .zof-emblem-stage {
    position: relative;
    width: 106px; height: 106px;
    margin-bottom: 14px;
    display: flex; align-items: center; justify-content: center;
  }
  .zof-ring {
    position: absolute; inset: 12px; border-radius: 50%;
    border: 3px solid rgba(225, 29, 72, 0.45);
    animation: zofPulse 2.2s ease-out infinite;
  }
  .zof-page.is-cancel .zof-ring { border-color: rgba(245, 158, 11, 0.5); }
  .zof-ring.r2 { animation-delay: 0.75s; opacity: 0.6; }
  @keyframes zofPulse {
    0% { transform: scale(0.85); opacity: 0.85; }
    100% { transform: scale(1.75); opacity: 0; }
  }
  .zof-emblem {
    position: relative; z-index: 2;
    width: 82px; height: 82px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    color: #fff;
    background: linear-gradient(135deg, #f43f5e, #e11d48);
    box-shadow: 0 12px 26px rgba(225, 29, 72, 0.35);
    animation: zofShake 0.6s ease-out both;
  }
  .zof-page.is-cancel .zof-emblem {
    background: linear-gradient(135deg, #f59e0b, #ea580c);
    box-shadow: 0 12px 26px rgba(234, 88, 12, 0.35);
  }
  @keyframes zofShake {
    0% { transform: scale(0.6); opacity: 0; }
    35% { transform: scale(1.06) translateX(-5px); opacity: 1; }
    55% { transform: scale(1) translateX(5px); }
    75% { transform: translateX(-3px); }
    90% { transform: translateX(2px); }
    100% { transform: translateX(0); }
  }

  .zof-status-pill {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 800;
    background: #fff1f2;
    color: #be123c;
    border: 1px solid #fecdd3;
    margin-bottom: 10px;
  }
  .zof-page.is-cancel .zof-status-pill {
    background: #fffbeb;
    color: #b45309;
    border-color: #fde68a;
  }

  .zof-title {
    margin: 0 0 8px;
    font-size: clamp(1.4rem, 3vw, 1.95rem);
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.02em;
  }
  .zof-reason {
    margin: 0 0 16px;
    max-width: 520px;
    font-size: 0.92rem;
    color: #475569;
    line-height: 1.5;
  }

  .zof-meta-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-bottom: 18px;
  }
  .zof-meta-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 11px;
    border-radius: 999px;
    background: #f1f5f9;
    color: #334155;
    font-size: 12px;
    font-weight: 600;
  }

  .zof-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-bottom: 14px;
  }
  .zof-btn-primary {
    height: 44px; padding: 0 22px; border-radius: 6px; text-decoration: none;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 52%, #7C3AED 100%);
    color: #fff; font-size: 13.5px; font-weight: 800;
    display: inline-flex; align-items: center; gap: 7px;
    box-shadow: 0 8px 20px rgba(236, 72, 153, 0.28);
    transition: transform 0.16s ease;
  }
  .zof-btn-primary:hover { transform: translateY(-2px); }
  .zof-btn-cod {
    height: 44px; padding: 0 18px; border-radius: 6px; border: none;
    background: linear-gradient(135deg, #10b981, #0d9488);
    color: #fff; font-size: 13px; font-weight: 800;
    display: inline-flex; align-items: center; gap: 7px; cursor: pointer;
    box-shadow: 0 6px 16px rgba(16, 185, 129, 0.26);
    transition: transform 0.16s ease;
  }
  .zof-btn-cod:hover { transform: translateY(-2px); }
  .zof-btn-sec {
    height: 44px; padding: 0 16px; border-radius: 6px; text-decoration: none;
    background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe;
    font-size: 13px; font-weight: 700;
    display: inline-flex; align-items: center; gap: 6px;
  }

  .zof-sub-links {
    display: flex; flex-wrap: wrap; justify-content: center; gap: 18px;
    margin-top: 4px;
  }
  .zof-sub-link {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 12.5px; font-weight: 700; color: #475569;
    text-decoration: none; background: transparent; border: none; cursor: pointer; padding: 0;
  }
  .zof-sub-link:hover { color: #4f46e5; text-decoration: underline; }

  /* Info Cards */
  .zof-info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }
  .zof-info-card {
    display: flex; align-items: flex-start; gap: 13px;
    padding: 18px; border-radius: 6px;
    border: 1px solid transparent;
  }
  .zof-info-card h3 { margin: 0 0 4px; font-size: 0.95rem; font-weight: 800; color: #0f172a; }
  .zof-info-card p { margin: 0; font-size: 0.82rem; color: #475569; line-height: 1.5; }
  .zof-info-ico {
    width: 40px; height: 40px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; flex-shrink: 0;
  }
  .zof-ic-emerald { background: linear-gradient(135deg, #ecfdf5, #f0fdfa); border-color: #a7f3d0; }
  .zof-ic-emerald .zof-info-ico { background: linear-gradient(135deg, #10b981, #059669); }
  .zof-ic-violet { background: linear-gradient(135deg, #f5f3ff, #fdf2f8); border-color: #ddd6fe; }
  .zof-ic-violet .zof-info-ico { background: linear-gradient(135deg, #7c3aed, #ec4899); }

  /* Tips Card */
  .zof-tips-card {
    background: #fff; border-radius: 6px; padding: 20px;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 6px 22px rgba(15, 23, 42, 0.05);
  }
  .zof-tips-head { margin: 0 0 14px; font-size: 1rem; font-weight: 800; color: #0f172a; }
  .zof-tips-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .zof-tip {
    padding: 14px; border-radius: 6px; display: flex; flex-direction: column; gap: 5px;
    border: 1px solid #e2e8f0; background: #f8fafc;
  }
  .zof-tip strong { font-size: 12.5px; font-weight: 800; color: #0f172a; }
  .zof-tip span { font-size: 11.5px; color: #475569; line-height: 1.45; }
  .zof-tip-ico {
    width: 34px; height: 34px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 4px;
  }
  .zof-tip-1 { background: #eef2ff; border-color: #c7d2fe; }
  .zof-tip-1 .zof-tip-ico { background: #6366f1; color: #fff; }
  .zof-tip-2 { background: #ecfdf5; border-color: #a7f3d0; }
  .zof-tip-2 .zof-tip-ico { background: #10b981; color: #fff; }
  .zof-tip-3 { background: #fff7ed; border-color: #fed7aa; }
  .zof-tip-3 .zof-tip-ico { background: #f97316; color: #fff; }

  @media (max-width: 720px) {
    .zof-info-grid, .zof-tips-grid { grid-template-columns: 1fr; }
    .zof-btn-primary, .zof-btn-cod, .zof-btn-sec { flex: 1 1 auto; justify-content: center; }
  }
  @media (prefers-reduced-motion: reduce) {
    .zof-emblem, .zof-ring { animation: none !important; }
  }
`;

export default OrderFailed;
