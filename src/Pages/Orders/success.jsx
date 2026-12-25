import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  IoCheckmarkCircle,
  IoCopyOutline,
  IoCheckmark,
  IoDownloadOutline,
  IoShareSocialOutline,
  IoCubeOutline,
  IoLocationOutline,
  IoCardOutline,
  IoSparkles,
  IoStar,
  IoStarOutline,
  IoBagCheckOutline,
  IoFlashOutline,
  IoGiftOutline,
  IoArrowForward,
  IoHomeOutline,
  IoReceiptOutline,
  IoTimeOutline,
  IoRefreshOutline,
  IoChevronDown,
  IoChevronUp,
} from "react-icons/io5";
import { useAppContext } from "../../hooks/useAppContext";
import { fetchDataFromApi } from "../../utils/api";
import {
  readLastOrderSnapshot,
  triggerArrivalHaptics,
  triggerSuccessHaptics,
} from "../../utils/orderFeedback";

const PHONE_EMAIL_RE = /^phone_\d+@zeedaddy\.in$/i;

const formatInr = (n) => Number(n || 0).toLocaleString("en-IN");

const formatIndianPhone = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  if (ten.length === 10) return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
  return ten ? `+91 ${ten}` : "";
};

const formatDateShort = (dateObj) =>
  dateObj.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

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

const formatAddress = (addr) => {
  if (!addr) return "";
  if (typeof addr === "string") return addr;
  return [
    addr.address_line1,
    addr.landmark,
    addr.city,
    addr.state,
    addr.pincode,
    addr.country,
  ]
    .filter((v) => v && String(v).trim())
    .join(", ");
};

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, i) => {
  const colors = ["#10b981", "#ec4899", "#6366f1", "#f59e0b", "#06b6d4", "#f97316", "#a855f7"];
  return {
    id: i,
    left: 4 + ((i * 37) % 92),
    color: colors[i % colors.length],
    delay: (i % 8) * 0.08,
    duration: 2.2 + (i % 5) * 0.32,
    drift: i % 2 === 0 ? 40 : -40,
    size: 7 + (i % 3) * 3,
    rot: 180 + (i % 6) * 60,
  };
});

const mapApiOrderToSnapshot = (order) => {
  if (!order) return null;
  const products = Array.isArray(order.products) ? order.products : [];
  const subTotal = products.reduce(
    (sum, p) => sum + Number(p?.subTotal ?? Number(p?.price || 0) * Number(p?.quantity || 1)),
    0,
  );
  const totalAmount = Number(order.totalAmt ?? subTotal);
  const discountAmount = Number(order.discountAmount || 0);
  const totalFee = Math.max(0, totalAmount - Math.max(0, subTotal - discountAmount));
  const isCod = String(order.payment_status || "").toUpperCase().includes("CASH");
  const hasGoMarket = products.some(
    (p) => String(p?.source || "").toLowerCase() === "gomarket" || Boolean(p?.shopId),
  );

  return {
    orderId: String(order._id || order.orderId || ""),
    order,
    products,
    totalAmount,
    subTotal,
    totalShipping: totalFee,
    totalDelivery: 0,
    discountAmount,
    couponCode: order.couponCode || "",
    totalSavings: discountAmount,
    paymentMethod: isCod
      ? "Cash on Delivery"
      : order.paymentId
        ? "Online Payment"
        : "Prepaid",
    paymentId: order.paymentId || "",
    paymentStatus: order.payment_status || "COMPLETED",
    deliveryAddress: order.delivery_address || null,
    deliveryNote: order.deliveryNote || "",
    hasGoMarketItems: hasGoMarket,
    distanceKm: Number(order.distanceKm || 0),
    placedAt: order.createdAt || new Date().toISOString(),
  };
};

export const OrderSuccess = () => {
  const context = useAppContext();
  const location = useLocation();

  const [snapshot, setSnapshot] = useState(() => {
    if (location?.state?.orderId || location?.state?.products?.length) {
      return location.state;
    }
    return readLastOrderSnapshot();
  });
  const [loadingFallback, setLoadingFallback] = useState(false);

  const [confettiKey, setConfettiKey] = useState(1);
  const [copiedId, setCopiedId] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);
  const [showAllItems, setShowAllItems] = useState(false);
  const [expRating, setExpRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);

  // Subtle arrival vibration if not redirected straight from Checkout's celebration
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!location?.state?.fromCheckout) {
      triggerArrivalHaptics();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fallback: fetch latest order from DB if no snapshot exists in state/sessionStorage
  useEffect(() => {
    if (snapshot || !context?.isLogin) return undefined;
    let cancelled = false;
    setLoadingFallback(true);
    fetchDataFromApi("/api/order/order-list/orders?page=1&limit=1")
      .then((res) => {
        if (cancelled) return;
        const latest = Array.isArray(res?.data) ? res.data[0] : null;
        if (latest) {
          setSnapshot(mapApiOrderToSnapshot(latest));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingFallback(false);
      });
    return () => {
      cancelled = true;
    };
  }, [snapshot, context?.isLogin]);

  const products = useMemo(
    () => (Array.isArray(snapshot?.products) ? snapshot.products : []),
    [snapshot?.products],
  );
  const visibleProducts = showAllItems ? products : products.slice(0, 3);

  const rawEmail = String(context?.userData?.email || "").trim();
  const isPlaceholderEmail = PHONE_EMAIL_RE.test(rawEmail);
  const realEmail = isPlaceholderEmail ? "" : rawEmail;
  const formattedMobile = formatIndianPhone(
    snapshot?.deliveryAddress?.mobile || context?.userData?.mobile || "",
  );

  const displayOrderId = snapshot?.orderId
    ? `ZD-${String(snapshot.orderId).slice(-8).toUpperCase()}`
    : "";

  const etaText = useMemo(() => {
    if (snapshot?.hasGoMarketItems) {
      return "15–30 mins Express Delivery";
    }
    const base = snapshot?.placedAt ? new Date(snapshot.placedAt) : new Date();
    const minD = new Date(base);
    minD.setDate(minD.getDate() + 3);
    const maxD = new Date(base);
    maxD.setDate(maxD.getDate() + 5);
    return `${formatDateShort(minD)} – ${formatDateShort(maxD)}`;
  }, [snapshot?.hasGoMarketItems, snapshot?.placedAt]);

  const handleReplay = () => {
    triggerSuccessHaptics();
    setConfettiKey((k) => k + 1);
  };

  const handleCopyOrderId = async () => {
    const idToCopy = snapshot?.orderId || displayOrderId;
    if (!idToCopy) return;
    try {
      await navigator.clipboard?.writeText(idToCopy);
      setCopiedId(true);
      context?.alertBox?.("success", "Order ID copied!");
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      context?.alertBox?.("error", "Could not copy Order ID");
    }
  };

  const handleShareOrder = async () => {
    const text = displayOrderId
      ? `My ZeeDaddy order ${displayOrderId} (₹${formatInr(snapshot?.totalAmount)}) is confirmed! 🎉`
      : "I just placed an order on ZeeDaddy! 🎉";
    try {
      if (navigator.share) {
        await navigator.share({
          title: "ZeeDaddy Order Confirmed",
          text,
          url: window.location.origin,
        });
      } else {
        await navigator.clipboard?.writeText(`${text} ${window.location.origin}`);
      }
      setSharedOk(true);
      context?.alertBox?.("success", "Order details shared!");
      setTimeout(() => setSharedOk(false), 2000);
    } catch {
      // User cancelled share sheet
    }
  };

  const handleDownloadReceipt = () => {
    const rowsHtml = products
      .map((p) => {
        const title = p?.productTitle || p?.name || "Product";
        const qty = Number(p?.quantity || 1);
        const unit = Number(p?.price || 0);
        const line = Number(p?.subTotal ?? unit * qty);
        return `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">${title}</td>
          <td style="padding:8px 8px;text-align:center;border-bottom:1px solid #e2e8f0;">${qty}</td>
          <td style="padding:8px 0;text-align:right;border-bottom:1px solid #e2e8f0;">₹${formatInr(line)}</td>
        </tr>`;
      })
      .join("");

    const addrStr = formatAddress(snapshot?.deliveryAddress);
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>ZeeDaddy Receipt ${displayOrderId || ""}</title>
</head>
<body style="font-family:Arial,sans-serif;max-width:680px;margin:24px auto;padding:24px;color:#0f172a;border:1px solid #e2e8f0;border-radius:6px;">
  <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:16px;">
    <div>
      <h1 style="margin:0;font-size:22px;background:#000;color:#fff;display:inline-block;padding:4px 10px;border-radius:4px;">ZeeDaddy</h1>
      <p style="margin:6px 0 0;font-size:12px;color:#64748b;">Order Confirmation Receipt</p>
    </div>
    <div style="text-align:right;font-size:12px;">
      <div><strong>Order ID:</strong> ${displayOrderId || "Confirmed"}</div>
      <div><strong>Date:</strong> ${formatDateTime(snapshot?.placedAt)}</div>
      <div><strong>Payment:</strong> ${snapshot?.paymentMethod || "Completed"}</div>
    </div>
  </div>
  ${addrStr ? `<div style="background:#f8fafc;padding:10px 12px;border-radius:5px;margin-bottom:16px;font-size:12.5px;"><strong>Delivery Address:</strong><br/>${snapshot?.deliveryAddress?.name ? `${snapshot.deliveryAddress.name} — ` : ""}${addrStr}${formattedMobile ? ` • ${formattedMobile}` : ""}</div>` : ""}
  <table style="width:100%;border-collapse:collapse;font-size:13px;">
    <thead>
      <tr style="background:#f1f5f9;">
        <th style="padding:8px;text-align:left;">Item</th>
        <th style="padding:8px;text-align:center;">Qty</th>
        <th style="padding:8px;text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div style="margin-top:16px;text-align:right;font-size:13px;line-height:1.8;">
    ${snapshot?.discountAmount > 0 ? `<div style="color:#059669;">Coupon Discount (${snapshot.couponCode}): -₹${formatInr(snapshot.discountAmount)}</div>` : ""}
    <div>Shipping & Delivery: ${Number(snapshot?.totalShipping || 0) + Number(snapshot?.totalDelivery || 0) === 0 ? "FREE" : `₹${formatInr(Number(snapshot?.totalShipping || 0) + Number(snapshot?.totalDelivery || 0))}`}</div>
    <div style="font-size:17px;font-weight:bold;margin-top:4px;">Total: ₹${formatInr(snapshot?.totalAmount)}</div>
  </div>
  <p style="margin-top:24px;font-size:11px;color:#64748b;text-align:center;">Thank you for shopping with ZeeDaddy!</p>
</body>
</html>`;

    const win = window.open("", "_blank", "width=760,height=680");
    if (win) {
      win.document.write(html);
      win.document.close();
      setTimeout(() => win.print(), 250);
    } else {
      context?.alertBox?.("info", "Please allow popups to download/print receipt.");
    }
  };

  const totalFees =
    Number(snapshot?.totalShipping || 0) + Number(snapshot?.totalDelivery || 0);
  const addressString = formatAddress(snapshot?.deliveryAddress);

  return (
    <section className="zos-page">
      <style>{SUCCESS_STYLES}</style>

      {/* Celebratory Confetti Rain */}
      <div className="zos-confetti-layer" key={confettiKey} aria-hidden="true">
        {CONFETTI_PIECES.map((p) => (
          <span
            key={p.id}
            className="zos-confetti"
            style={{
              left: `${p.left}%`,
              background: p.color,
              width: `${p.size}px`,
              height: `${Math.round(p.size * 1.45)}px`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              "--drift": `${p.drift}px`,
              "--rot": `${p.rot}deg`,
            }}
          />
        ))}
      </div>

      <div className="zos-container">
        {/* ─── HERO CELEBRATION CARD ─── */}
        <div className="zos-hero-card">
          <div className="zos-rainbow-bar" />
          <div className="zos-hero-body">
            <div className="zos-emblem-stage">
              <span className="zos-pulse-ring r1" />
              <span className="zos-pulse-ring r2" />
              <div className="zos-emblem">
                <svg viewBox="0 0 64 64" className="zos-check-svg" aria-hidden="true">
                  <path d="M16 33 L27 44 L48 21" className="zos-check-path" />
                </svg>
              </div>
            </div>

            <div className="zos-top-pills">
              <span className="zos-badge-ok">
                <IoCheckmarkCircle size={13} />
                Order Confirmed
              </span>
              {snapshot?.hasGoMarketItems && (
                <span className="zos-badge-gm">
                  <IoFlashOutline size={12} />
                  Express Go Market
                </span>
              )}
              <button
                type="button"
                className="zos-replay-btn"
                onClick={handleReplay}
                title="Replay celebration & vibration"
              >
                <IoSparkles size={12} />
                <span>Celebrate</span>
              </button>
            </div>

            <h1 className="zos-title">Thank you! Your order is placed</h1>

            <p className="zos-subtitle">
              {realEmail ? (
                <>
                  Order invoice & updates sent to <strong>{realEmail}</strong>
                </>
              ) : formattedMobile ? (
                <>
                  Confirmation & live updates sent to verified mobile{" "}
                  <strong>{formattedMobile}</strong>
                </>
              ) : (
                <>Your order is confirmed and being prepared with care.</>
              )}
            </p>

            {/* Order ID + Timestamp */}
            {(displayOrderId || snapshot?.placedAt) && (
              <div className="zos-id-bar">
                {displayOrderId && (
                  <button
                    type="button"
                    className={`zos-id-pill ${copiedId ? "is-copied" : ""}`}
                    onClick={handleCopyOrderId}
                    title="Copy full Order ID"
                  >
                    <span className="zos-id-lbl">ORDER</span>
                    <strong>{displayOrderId}</strong>
                    {copiedId ? <IoCheckmark size={14} /> : <IoCopyOutline size={13} />}
                  </button>
                )}
                {snapshot?.placedAt && (
                  <span className="zos-time-pill">
                    <IoTimeOutline size={13} />
                    {formatDateTime(snapshot.placedAt)}
                  </span>
                )}
              </div>
            )}

            {/* Savings Celebration Strip */}
            {Number(snapshot?.totalSavings || 0) > 0 && (
              <div className="zos-save-banner">
                <IoGiftOutline size={16} />
                <span>
                  Awesome! You saved <strong>₹{formatInr(snapshot.totalSavings)}</strong> on this
                  order!
                </span>
              </div>
            )}

            {/* Primary Action Buttons */}
            <div className="zos-actions">
              <Link to="/my-orders" className="zos-btn-primary">
                <IoCubeOutline size={17} />
                <span>Track My Order</span>
                <IoArrowForward size={15} />
              </Link>
              {snapshot && (
                <button
                  type="button"
                  className="zos-btn-sec zos-sec-indigo"
                  onClick={handleDownloadReceipt}
                >
                  <IoDownloadOutline size={16} />
                  <span>Receipt</span>
                </button>
              )}
              <button
                type="button"
                className="zos-btn-sec zos-sec-pink"
                onClick={handleShareOrder}
              >
                {sharedOk ? <IoCheckmark size={16} /> : <IoShareSocialOutline size={16} />}
                <span>{sharedOk ? "Shared!" : "Share"}</span>
              </button>
              <Link to="/" className="zos-btn-sec zos-sec-slate">
                <IoHomeOutline size={16} />
                <span>Shop More</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ─── 4-STEP LIVE ORDER JOURNEY ─── */}
        <div className="zos-card zos-timeline-card">
          <div className="zos-timeline-head">
            <div>
              <h2 className="zos-card-title">Order Journey</h2>
              <p className="zos-card-sub">Estimated delivery: <strong>{etaText}</strong></p>
            </div>
            <span className="zos-eta-chip">
              <IoFlashOutline size={13} />
              {snapshot?.hasGoMarketItems ? "15–30 mins" : "3–5 days"}
            </span>
          </div>

          <div className="zos-steps">
            <div className="zos-step is-done">
              <span className="zos-step-dot">
                <IoCheckmark size={14} />
              </span>
              <strong>Order Placed</strong>
              <span>Confirmed just now</span>
            </div>
            <div className="zos-step is-active">
              <span className="zos-step-dot">2</span>
              <strong>Packing</strong>
              <span>Seller preparing item</span>
            </div>
            <div className="zos-step">
              <span className="zos-step-dot">3</span>
              <strong>On the Way</strong>
              <span>Courier dispatch</span>
            </div>
            <div className="zos-step">
              <span className="zos-step-dot">4</span>
              <strong>Delivered</strong>
              <span>At your doorstep</span>
            </div>
          </div>
        </div>

        {/* ─── DETAILS GRID ─── */}
        {loadingFallback ? (
          <div className="zos-card zos-loading-note">Loading your latest order summary...</div>
        ) : (
          snapshot && (
            <div className="zos-grid">
              {/* Ordered Items */}
              <div className="zos-card">
                <div className="zos-card-head">
                  <span className="zos-head-ico zos-hi-violet">
                    <IoBagCheckOutline size={18} />
                  </span>
                  <div>
                    <h3 className="zos-card-title">
                      Ordered Items ({products.length})
                    </h3>
                    <p className="zos-card-sub">Saved safely to your orders</p>
                  </div>
                </div>

                <div className="zos-items">
                  {visibleProducts.map((p, idx) => {
                    const qty = Math.max(1, Number(p?.quantity || 1));
                    const unit = Number(p?.price || 0);
                    const line = Number(p?.subTotal ?? unit * qty);
                    const title = p?.productTitle || p?.name || "Product";
                    const variants = [p?.size, p?.color, p?.weight, p?.ram].filter(Boolean);

                    return (
                      <div key={p?._id || p?.productId || idx} className="zos-item">
                        <img
                          src={p?.image || "/placeholder.png"}
                          alt={title}
                          className="zos-item-img"
                        />
                        <div className="zos-item-meta">
                          <span className="zos-item-title">{title}</span>
                          <div className="zos-item-tags">
                            <span className="zos-tag-qty">Qty: {qty}</span>
                            {variants.map((v, i) => (
                              <span key={i} className="zos-tag-var">
                                {v}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="zos-item-price">₹{formatInr(line)}</div>
                      </div>
                    );
                  })}
                </div>

                {products.length > 3 && (
                  <button
                    type="button"
                    className="zos-toggle-more"
                    onClick={() => setShowAllItems((v) => !v)}
                  >
                    {showAllItems ? (
                      <>
                        <span>Show Less</span>
                        <IoChevronUp size={15} />
                      </>
                    ) : (
                      <>
                        <span>Show all {products.length} items</span>
                        <IoChevronDown size={15} />
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Right Column: Payment + Address */}
              <div className="zos-side-stack">
                <div className="zos-card">
                  <div className="zos-card-head">
                    <span className="zos-head-ico zos-hi-emerald">
                      <IoCardOutline size={18} />
                    </span>
                    <div>
                      <h3 className="zos-card-title">Payment Summary</h3>
                      <p className="zos-card-sub">{snapshot.paymentMethod}</p>
                    </div>
                  </div>

                  {snapshot.paymentId && (
                    <div className="zos-pay-id">
                      <IoReceiptOutline size={13} />
                      <span>Txn ID: {snapshot.paymentId}</span>
                    </div>
                  )}

                  <div className="zos-price-rows">
                    <div className="zos-pr">
                      <span>Subtotal</span>
                      <span>₹{formatInr(snapshot.subTotal)}</span>
                    </div>
                    {Number(snapshot.discountAmount || 0) > 0 && (
                      <div className="zos-pr is-green">
                        <span>
                          Coupon {snapshot.couponCode ? `(${snapshot.couponCode})` : ""}
                        </span>
                        <span>-₹{formatInr(snapshot.discountAmount)}</span>
                      </div>
                    )}
                    <div className="zos-pr">
                      <span>Shipping & Delivery</span>
                      <span className={totalFees === 0 ? "zos-free-pill" : ""}>
                        {totalFees === 0 ? "FREE" : `₹${formatInr(totalFees)}`}
                      </span>
                    </div>
                    <div className="zos-divider" />
                    <div className="zos-pr is-total">
                      <span>Total Amount</span>
                      <span className="zos-total-val">
                        ₹{formatInr(snapshot.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                {addressString && (
                  <div className="zos-card">
                    <div className="zos-card-head">
                      <span className="zos-head-ico zos-hi-cyan">
                        <IoLocationOutline size={18} />
                      </span>
                      <div>
                        <h3 className="zos-card-title">Delivery Address</h3>
                        <p className="zos-card-sub">
                          {snapshot.deliveryAddress?.addressType || "Saved Address"}
                        </p>
                      </div>
                    </div>
                    {snapshot.deliveryAddress?.name && (
                      <div className="zos-addr-name">{snapshot.deliveryAddress.name}</div>
                    )}
                    <p className="zos-addr-text">{addressString}</p>
                    {formattedMobile && (
                      <span className="zos-addr-phone">{formattedMobile}</span>
                    )}
                    {snapshot.deliveryNote && (
                      <div className="zos-note-pill">
                        Note: {snapshot.deliveryNote}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {/* ─── INTERACTIVE CHECKOUT EXPERIENCE RATING ─── */}
        <div className="zos-card zos-rate-card">
          <div className="zos-rate-left">
            <h3 className="zos-card-title">How was your checkout experience?</h3>
            <p className="zos-card-sub">
              {expRating > 0
                ? expRating >= 4
                  ? "Thank you! We love making shopping smooth for you 🎉"
                  : "Thanks for the feedback! We'll keep improving."
                : "Tap a star to rate us in 1 second"}
            </p>
          </div>
          <div className="zos-stars" role="group" aria-label="Rate checkout experience">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= (hoverRating || expRating);
              return (
                <button
                  key={star}
                  type="button"
                  className={`zos-star-btn ${active ? "is-on" : ""}`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => {
                    setExpRating(star);
                    triggerArrivalHaptics();
                  }}
                  aria-label={`Rate ${star} star`}
                >
                  {active ? <IoStar size={24} /> : <IoStarOutline size={24} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom quick link */}
        <div className="zos-foot-links">
          <Link to="/offers" className="zos-foot-link">
            <IoGiftOutline size={15} /> Explore More Offers
          </Link>
          <Link to="/my-list" className="zos-foot-link">
            <IoRefreshOutline size={15} /> Check Your Wishlist
          </Link>
        </div>
      </div>
    </section>
  );
};

const SUCCESS_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  .zos-page {
    position: relative;
    min-height: calc(100vh - 80px);
    padding: 28px 0 60px;
    overflow: hidden;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    background:
      radial-gradient(circle at 12% 10%, rgba(16, 185, 129, 0.12), transparent 36%),
      radial-gradient(circle at 88% 12%, rgba(236, 72, 153, 0.10), transparent 36%),
      radial-gradient(circle at 50% 90%, rgba(99, 102, 241, 0.09), transparent 40%),
      #f8fafc;
  }
  .zos-page * { box-sizing: border-box; font-family: inherit; }

  .zos-confetti-layer {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 40;
    overflow: hidden;
  }
  .zos-confetti {
    position: absolute;
    top: -20px;
    border-radius: 3px;
    opacity: 0;
    animation: zosFall 2.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
  }
  @keyframes zosFall {
    0% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg); }
    80% { opacity: 1; }
    100% { opacity: 0; transform: translate3d(var(--drift), 102vh, 0) rotate(var(--rot)); }
  }

  .zos-container {
    position: relative;
    z-index: 1;
    max-width: 1020px;
    margin: 0 auto;
    padding: 0 16px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  /* Hero */
  .zos-hero-card {
    background: #fff;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 16px 42px rgba(16, 185, 129, 0.12), 0 4px 12px rgba(15, 23, 42, 0.04);
  }
  .zos-rainbow-bar {
    height: 5px;
    background: linear-gradient(90deg, #10b981, #06b6d4, #6366f1, #ec4899, #f97316, #10b981);
    background-size: 200% 100%;
    animation: zosBarSlide 6s linear infinite;
  }
  @keyframes zosBarSlide {
    0% { background-position: 0% 50%; }
    100% { background-position: 200% 50%; }
  }
  .zos-hero-body {
    padding: 36px 24px 30px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .zos-emblem-stage {
    position: relative;
    width: 108px;
    height: 108px;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .zos-pulse-ring {
    position: absolute;
    inset: 10px;
    border-radius: 50%;
    border: 3px solid transparent;
    animation: zosRing 2.2s ease-out infinite;
  }
  .zos-pulse-ring.r1 { border-color: rgba(16, 185, 129, 0.65); }
  .zos-pulse-ring.r2 { border-color: rgba(99, 102, 241, 0.5); animation-delay: 0.7s; }
  @keyframes zosRing {
    0% { transform: scale(0.8); opacity: 0.9; }
    100% { transform: scale(1.75); opacity: 0; }
  }
  .zos-emblem {
    position: relative;
    z-index: 2;
    width: 84px;
    height: 84px;
    border-radius: 50%;
    background: linear-gradient(135deg, #10b981 0%, #059669 50%, #0d9488 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 12px 28px rgba(16, 185, 129, 0.36);
    animation: zosPop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  }
  @keyframes zosPop {
    0% { transform: scale(0.4); opacity: 0; }
    100% { transform: scale(1); opacity: 1; }
  }
  .zos-check-svg { width: 48px; height: 48px; fill: none; }
  .zos-check-path {
    stroke: #fff;
    stroke-width: 5.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 54;
    stroke-dashoffset: 54;
    animation: zosDraw 0.5s ease-out 0.2s forwards;
  }
  @keyframes zosDraw { to { stroke-dashoffset: 0; } }

  .zos-top-pills {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 10px;
  }
  .zos-badge-ok, .zos-badge-gm, .zos-replay-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 800;
  }
  .zos-badge-ok { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .zos-badge-gm { background: #f5f3ff; color: #6d28d9; border: 1px solid #ddd6fe; }
  .zos-replay-btn {
    background: linear-gradient(135deg, #fdf2f8, #fff7ed);
    color: #be185d;
    border: 1px solid #fbcfe8;
    cursor: pointer;
    transition: transform 0.16s ease;
  }
  .zos-replay-btn:hover { transform: scale(1.05); }

  .zos-title {
    margin: 0 0 8px;
    font-size: clamp(1.5rem, 3.2vw, 2.05rem);
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.025em;
  }
  .zos-subtitle {
    margin: 0 0 16px;
    font-size: 0.94rem;
    color: #475569;
    max-width: 520px;
    line-height: 1.5;
  }
  .zos-subtitle strong { color: #0f172a; }

  .zos-id-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .zos-id-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 13px;
    border-radius: 999px;
    border: 1.5px dashed #818cf8;
    background: #eef2ff;
    color: #3730a3;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .zos-id-pill.is-copied { background: #ecfdf5; border-color: #10b981; color: #047857; border-style: solid; }
  .zos-id-lbl { font-size: 9.5px; font-weight: 800; opacity: 0.72; letter-spacing: 0.06em; }
  .zos-time-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 12px;
    border-radius: 999px;
    background: #f1f5f9;
    color: #475569;
    font-size: 12px;
    font-weight: 600;
  }

  .zos-save-banner {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 8px 16px;
    border-radius: 6px;
    background: linear-gradient(90deg, #ecfdf5, #ecfeff);
    border: 1px solid #6ee7b7;
    color: #065f46;
    font-size: 12.5px;
    font-weight: 600;
    margin-bottom: 18px;
  }

  .zos-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: 4px;
  }
  .zos-btn-primary {
    height: 44px;
    padding: 0 22px;
    border-radius: 6px;
    text-decoration: none;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 50%, #7C3AED 100%);
    color: #fff;
    font-size: 13.5px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    box-shadow: 0 8px 20px rgba(236, 72, 153, 0.3);
    transition: transform 0.16s ease;
  }
  .zos-btn-primary:hover { transform: translateY(-2px); }
  .zos-btn-sec {
    height: 44px;
    padding: 0 16px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    border: 1px solid transparent;
    transition: transform 0.16s ease;
  }
  .zos-btn-sec:hover { transform: translateY(-1px); }
  .zos-sec-indigo { background: #eef2ff; color: #4338ca; border-color: #c7d2fe; }
  .zos-sec-pink { background: #fdf2f8; color: #be185d; border-color: #fbcfe8; }
  .zos-sec-slate { background: #f8fafc; color: #334155; border-color: #e2e8f0; }

  /* Generic Cards */
  .zos-card {
    background: #fff;
    border-radius: 6px;
    padding: 20px;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 6px 22px rgba(15, 23, 42, 0.05);
  }
  .zos-card-head {
    display: flex;
    align-items: center;
    gap: 11px;
    margin-bottom: 14px;
  }
  .zos-head-ico {
    width: 38px; height: 38px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; flex-shrink: 0;
  }
  .zos-hi-violet { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
  .zos-hi-emerald { background: linear-gradient(135deg, #10b981, #0d9488); }
  .zos-hi-cyan { background: linear-gradient(135deg, #06b6d4, #2563eb); }
  .zos-card-title { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; }
  .zos-card-sub { margin: 2px 0 0; font-size: 12px; color: #64748b; }

  /* Timeline */
  .zos-timeline-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 18px;
  }
  .zos-eta-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 12px;
    border-radius: 999px;
    background: linear-gradient(135deg, #eef2ff, #f5f3ff);
    color: #5b21b6;
    border: 1px solid #ddd6fe;
    font-size: 12px;
    font-weight: 800;
  }
  .zos-steps {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    position: relative;
  }
  .zos-step {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 12px 8px;
    border-radius: 6px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
  }
  .zos-step-dot {
    width: 30px; height: 30px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 800;
    background: #e2e8f0; color: #64748b;
    margin-bottom: 7px;
  }
  .zos-step strong { font-size: 12px; font-weight: 800; color: #334155; }
  .zos-step span { font-size: 10.5px; color: #94a3b8; margin-top: 2px; }
  .zos-step.is-done {
    background: #ecfdf5; border-color: #a7f3d0;
  }
  .zos-step.is-done .zos-step-dot {
    background: linear-gradient(135deg, #10b981, #059669); color: #fff;
  }
  .zos-step.is-done strong { color: #065f46; }
  .zos-step.is-active {
    background: #f5f3ff; border-color: #c4b5fd;
  }
  .zos-step.is-active .zos-step-dot {
    background: linear-gradient(135deg, #6366f1, #ec4899); color: #fff;
    box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.16);
  }
  .zos-step.is-active strong { color: #4c1d95; }

  /* Grid */
  .zos-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.9fr);
    gap: 18px;
    align-items: start;
  }
  .zos-side-stack { display: flex; flex-direction: column; gap: 18px; }

  .zos-items { display: flex; flex-direction: column; gap: 12px; }
  .zos-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    border-radius: 6px;
    background: #f8fafc;
    border: 1px solid #f1f5f9;
  }
  .zos-item-img {
    width: 58px; height: 58px; border-radius: 6px;
    object-fit: cover; object-position: top;
    border: 1px solid #e2e8f0; background: #fff; flex-shrink: 0;
  }
  .zos-item-meta { flex: 1; min-width: 0; }
  .zos-item-title {
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    font-size: 13px; font-weight: 700; color: #0f172a; line-height: 1.3;
  }
  .zos-item-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
  .zos-tag-qty {
    font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 4px;
    background: #eef2ff; color: #4338ca;
  }
  .zos-tag-var {
    font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: 4px;
    background: #fff; border: 1px solid #e2e8f0; color: #475569;
  }
  .zos-item-price { font-size: 13.5px; font-weight: 800; color: #0f172a; flex-shrink: 0; }

  .zos-toggle-more {
    margin-top: 12px; width: 100%; height: 36px;
    border-radius: 6px; border: 1px dashed #cbd5e1;
    background: #f8fafc; color: #4338ca;
    font-size: 12px; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    cursor: pointer;
  }

  .zos-pay-id {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 5px 10px; border-radius: 5px;
    background: #f8fafc; border: 1px solid #e2e8f0;
    font-size: 11.5px; font-weight: 600; color: #475569;
    margin-bottom: 12px; word-break: break-all;
  }
  .zos-price-rows { display: flex; flex-direction: column; gap: 8px; }
  .zos-pr { display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: #475569; }
  .zos-pr.is-green { color: #059669; font-weight: 700; }
  .zos-pr.is-total { font-size: 15px; font-weight: 800; color: #0f172a; }
  .zos-total-val {
    font-size: 1.3rem;
    background: linear-gradient(90deg, #059669, #6366f1);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  }
  .zos-free-pill {
    font-size: 10.5px; font-weight: 800; padding: 2px 8px; border-radius: 99px;
    background: #d1fae5; color: #047857;
  }
  .zos-divider { height: 1px; background: #f1f5f9; margin: 4px 0; }

  .zos-addr-name { font-size: 13.5px; font-weight: 800; color: #0f172a; margin-bottom: 4px; }
  .zos-addr-text { margin: 0 0 8px; font-size: 12.5px; color: #475569; line-height: 1.5; }
  .zos-addr-phone {
    display: inline-block; font-size: 11.5px; font-weight: 700;
    padding: 3px 9px; border-radius: 4px; background: #f1f5f9; color: #1e293b;
  }
  .zos-note-pill {
    margin-top: 8px; padding: 6px 10px; border-radius: 5px;
    background: #fffbeb; border: 1px solid #fde68a;
    color: #92400e; font-size: 11.5px; font-weight: 600;
  }

  /* Rating card */
  .zos-rate-card {
    display: flex; align-items: center; justify-content: space-between;
    gap: 16px; flex-wrap: wrap;
    background: linear-gradient(135deg, #faf5ff 0%, #fff7ed 100%);
    border-color: #e9d5ff;
  }
  .zos-stars { display: flex; gap: 6px; }
  .zos-star-btn {
    border: none; background: #fff; border-radius: 6px; padding: 7px;
    color: #cbd5e1; cursor: pointer;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
    transition: transform 0.16s ease, color 0.16s ease;
  }
  .zos-star-btn.is-on { color: #f59e0b; transform: scale(1.08); }
  .zos-star-btn:hover { transform: scale(1.16); }

  .zos-loading-note { text-align: center; font-size: 13px; color: #64748b; }

  .zos-foot-links {
    display: flex; align-items: center; justify-content: center; gap: 20px; flex-wrap: wrap;
    padding-top: 4px;
  }
  .zos-foot-link {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 13px; font-weight: 700; color: #4f46e5; text-decoration: none;
  }
  .zos-foot-link:hover { text-decoration: underline; }

  @media (max-width: 820px) {
    .zos-grid { grid-template-columns: 1fr; }
    .zos-steps { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: 520px) {
    .zos-hero-body { padding: 28px 16px 24px; }
    .zos-btn-primary, .zos-btn-sec { flex: 1 1 auto; justify-content: center; }
  }
  @media (prefers-reduced-motion: reduce) {
    .zos-confetti, .zos-pulse-ring, .zos-rainbow-bar, .zos-emblem { animation: none !important; }
    .zos-check-path { stroke-dashoffset: 0 !important; }
  }
`;

export default OrderSuccess;
