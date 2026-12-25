import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import { BsFillBagCheckFill } from "react-icons/bs";
import {
  IoPricetagOutline,
  IoCloseCircle,
  IoCheckmarkCircle,
  IoAlertCircle,
  IoLockClosedOutline,
  IoTrashOutline,
  IoSparkles,
  IoFlashOutline,
  IoHeartOutline,
  IoAdd,
  IoShieldCheckmarkOutline,
  IoRefreshOutline,
  IoArrowForward,
  IoBagHandleOutline,
  IoLogInOutline,
  IoGiftOutline,
} from "react-icons/io5";
import CartItems from "./cartItems";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, fetchDataFromApi, postData } from "../../utils/api";

const formatInr = (n) => Number(n || 0).toLocaleString("en-IN");

const computeCouponEstimate = (coupon, orderAmount) => {
  if (!coupon || orderAmount <= 0) return 0;
  const minAmt = Number(coupon.minOrderAmount || 0);
  if (orderAmount < minAmt) return 0;
  let disc =
    coupon.type === "percentage"
      ? Math.round((orderAmount * Number(coupon.value || 0)) / 100)
      : Number(coupon.value || 0);
  if (coupon.maxDiscountAmount && Number(coupon.maxDiscountAmount) > 0) {
    disc = Math.min(disc, Number(coupon.maxDiscountAmount));
  }
  return Math.max(0, Math.min(disc, orderAmount));
};

const CartPage = () => {
  const context = useAppContext();

  const [productSizeData, setProductSizeData] = useState([]);
  const [productRamsData, setProductRamsData] = useState([]);
  const [productWeightData, setProductWeightData] = useState([]);

  const [couponInput, setCouponInput] = useState(() => localStorage.getItem("couponCode") || "");
  const [appliedCoupon, setAppliedCoupon] = useState(() => localStorage.getItem("couponCode") || "");
  const [couponMessage, setCouponMessage] = useState("");
  const [applyingCouponCode, setApplyingCouponCode] = useState("");
  const [couponSummary, setCouponSummary] = useState({
    discountAmount: Number(localStorage.getItem("couponDiscount") || 0),
    isValid: Boolean(localStorage.getItem("couponCode")),
    message: "",
  });

  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [commerceSettings, setCommerceSettings] = useState({
    shippingFee: 0,
    deliveryFee: 0,
    freeShippingAbove: 0,
    goMarketShippingFee: 0,
    goMarketBaseDeliveryFee: 0,
    goMarketDeliveryFeePerKm: 0,
  });
  const [goMarketDistanceKm, setGoMarketDistanceKm] = useState(0);

  const [confirmClear, setConfirmClear] = useState(false);
  const [clearingCart, setClearingCart] = useState(false);
  const [quickAddingId, setQuickAddingId] = useState("");
  const confirmTimerRef = useRef(null);

  const cartData = useMemo(() => context?.cartData || [], [context?.cartData]);
  const myListData = useMemo(() => context?.myListData || [], [context?.myListData]);

  useEffect(() => {
    window.scrollTo(0, 0);

    fetchDataFromApi("/api/product/productSize/get").then((res) => {
      if (!res?.error && Array.isArray(res?.data)) setProductSizeData(res.data);
    });
    fetchDataFromApi("/api/product/productRAMS/get").then((res) => {
      if (!res?.error && Array.isArray(res?.data)) setProductRamsData(res.data);
    });
    fetchDataFromApi("/api/product/productWeight/get").then((res) => {
      if (!res?.error && Array.isArray(res?.data)) setProductWeightData(res.data);
    });
    fetchDataFromApi("/api/settings/commerce").then((res) => {
      if (res?.data) setCommerceSettings(res.data);
    });

    if (context?.isLogin) {
      context?.getCartItems();
      context?.getMyListData();
    }

    return () => clearTimeout(confirmTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Totals & Savings
  const { cartSubTotal, totalMrp, productSavings, totalUnits } = useMemo(() => {
    let sub = 0;
    let mrp = 0;
    let units = 0;
    for (const item of cartData) {
      const qty = Math.max(1, Number(item?.quantity || 1));
      const price = Number(item?.price || 0);
      const oldPrice = Number(item?.oldPrice || 0);
      sub += price * qty;
      mrp += (oldPrice > price ? oldPrice : price) * qty;
      units += qty;
    }
    return {
      cartSubTotal: Math.round(sub),
      totalMrp: Math.round(mrp),
      productSavings: Math.max(0, Math.round(mrp - sub)),
      totalUnits: units,
    };
  }, [cartData]);

  // Go Market detection
  const goMarketItems = useMemo(
    () =>
      cartData.filter((item) => {
        const source = String(item?.source || "").toLowerCase();
        const brand = String(item?.brand || "").toLowerCase();
        const isGoMarketSeller =
          item?.sellerId?.storeProfile?.marketId != null ||
          item?.sellerId?.storeProfile?.goMarketOwnerId != null;
        return source.includes("gomarket") || brand.includes("gomarket") || isGoMarketSeller;
      }),
    [cartData],
  );
  const nonGoMarketItems = useMemo(
    () => cartData.filter((item) => !goMarketItems.includes(item)),
    [cartData, goMarketItems],
  );
  const hasGoMarketItems = goMarketItems.length > 0;
  const hasNonGoMarketItems = nonGoMarketItems.length > 0;

  // Markets touched by cart items (used for market-scoped coupons)
  const cartMarketIds = useMemo(() => {
    const ids = new Set();
    cartData.forEach((item) => {
      const mid = item?.sellerId?.storeProfile?.marketId;
      if (mid) ids.add(String(mid?._id || mid));
    });
    const preferred = context?.userData?.preferredMarketId;
    if (hasGoMarketItems && preferred) ids.add(String(preferred?._id || preferred));
    return [...ids];
  }, [cartData, hasGoMarketItems, context?.userData?.preferredMarketId]);

  const cartMarketIdsKey = cartMarketIds.join(",");

  // Fetch active coupons whenever cart markets change
  useEffect(() => {
    const marketQuery = cartMarketIdsKey ? `?marketIds=${encodeURIComponent(cartMarketIdsKey)}` : "";
    fetchDataFromApi(`/api/coupon/active${marketQuery}`).then((res) => {
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      const active = list.filter((c) => {
        const isActive = c.isActive !== false;
        const notExpired = !c.expiryDate || new Date(c.expiryDate) > new Date();
        return isActive && notExpired;
      });
      setAvailableCoupons(active);
    });
  }, [cartMarketIdsKey]);

  // Fetch Go Market road distance
  useEffect(() => {
    if (!hasGoMarketItems || !context?.userData?.goMarketLocation?.coordinates?.length) {
      setGoMarketDistanceKm(0);
      return;
    }

    let cancelled = false;
    postData("/api/order/go-market-distance", {
      userId: context?.userData?._id,
      products: goMarketItems,
      userLocation: context?.userData?.goMarketLocation,
    })
      .then((res) => {
        if (cancelled) return;
        const nextDist = Number(res?.data?.distanceKm || 0);
        setGoMarketDistanceKm(Number.isFinite(nextDist) ? nextDist : 0);
      })
      .catch(() => {
        if (!cancelled) setGoMarketDistanceKm(0);
      });

    return () => {
      cancelled = true;
    };
  }, [hasGoMarketItems, goMarketItems, context?.userData?.goMarketLocation, context?.userData?._id]);

  // Apply / Validate Coupon using shared postData (fixes VITE_API_URL dev bug!)
  const applyCoupon = useCallback(
    async (overrideCode = null, silent = false) => {
      const targetCode = String(overrideCode ?? couponInput).trim().toUpperCase();
      if (!targetCode) {
        if (!silent) setCouponMessage("Please enter a coupon code");
        return;
      }

      if (!silent) setApplyingCouponCode(targetCode);
      try {
        const data = await postData("/api/coupon/validate", {
          code: targetCode,
          orderAmount: cartSubTotal,
          marketIds: cartMarketIds,
        });

        if (data?.success) {
          const resolvedCode = String(data.code || data.coupon?.code || targetCode).toUpperCase();
          const disc = Number(data.discountAmount || 0);
          setAppliedCoupon(resolvedCode);
          setCouponInput(resolvedCode);
          setCouponSummary({
            discountAmount: disc,
            isValid: true,
            message: data.message || `${resolvedCode} applied!`,
          });
          setCouponMessage("");
          localStorage.setItem("couponCode", resolvedCode);
          localStorage.setItem("couponDiscount", String(disc));
          if (!silent) {
            context?.alertBox?.("success", `Coupon ${resolvedCode} applied — saved ₹${formatInr(disc)}!`);
          }
        } else {
          setAppliedCoupon("");
          setCouponSummary({
            discountAmount: 0,
            isValid: false,
            message: data?.message || "Invalid coupon code",
          });
          setCouponMessage(data?.message || "Invalid coupon code");
          localStorage.removeItem("couponCode");
          localStorage.removeItem("couponDiscount");
          if (!silent && data?.message) context?.alertBox?.("error", data.message);
        }
      } catch {
        if (!silent) {
          setCouponMessage("Failed to validate coupon. Please try again.");
          context?.alertBox?.("error", "Failed to validate coupon");
        }
      } finally {
        if (!silent) setApplyingCouponCode("");
      }
    },
    [couponInput, cartSubTotal, cartMarketIds, context],
  );

  // Auto re-validate applied coupon whenever cart subtotal or markets change
  useEffect(() => {
    if (!appliedCoupon) return;
    if (cartSubTotal <= 0) {
      setAppliedCoupon("");
      setCouponSummary({ discountAmount: 0, isValid: false, message: "" });
      localStorage.removeItem("couponCode");
      localStorage.removeItem("couponDiscount");
      return;
    }
    const id = setTimeout(() => {
      applyCoupon(appliedCoupon, true);
    }, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartSubTotal, cartMarketIdsKey]);

  const removeCoupon = () => {
    setAppliedCoupon("");
    setCouponInput("");
    setCouponMessage("");
    setCouponSummary({ discountAmount: 0, isValid: false, message: "" });
    localStorage.removeItem("couponCode");
    localStorage.removeItem("couponDiscount");
    context?.alertBox?.("success", "Coupon removed");
  };

  // Best-value eligible coupon highlight
  const bestCouponCode = useMemo(() => {
    let bestCode = "";
    let bestValue = 0;
    for (const c of availableCoupons) {
      const est = computeCouponEstimate(c, cartSubTotal);
      if (est > bestValue) {
        bestValue = est;
        bestCode = String(c.code || "").toUpperCase();
      }
    }
    return bestCode;
  }, [availableCoupons, cartSubTotal]);

  // Fees & Grand Total
  const couponDiscount = couponSummary?.isValid ? Number(couponSummary.discountAmount || 0) : 0;
  const baseAfterDiscount = Math.max(cartSubTotal - couponDiscount, 0);
  const freeThreshold = Number(commerceSettings.freeShippingAbove || 0);
  const freeByRule = freeThreshold > 0 && baseAfterDiscount >= freeThreshold;
  const amountForFreeShipping = freeThreshold > 0 ? Math.max(0, freeThreshold - baseAfterDiscount) : 0;
  const freeShippingPct = freeThreshold > 0 ? Math.min(100, Math.round((baseAfterDiscount / freeThreshold) * 100)) : 100;

  const goMarketShippingFee = hasGoMarketItems ? Math.round(Number(commerceSettings.goMarketShippingFee || 0)) : 0;
  const goMarketBaseDeliveryFee =
    hasGoMarketItems && !freeByRule ? Math.round(Number(commerceSettings.goMarketBaseDeliveryFee || 0)) : 0;
  const goMarketDistanceDeliveryFee =
    hasGoMarketItems && !freeByRule
      ? Math.round(Number((commerceSettings.goMarketDeliveryFeePerKm || 0) * goMarketDistanceKm))
      : 0;
  const goMarketDeliveryFee = goMarketBaseDeliveryFee + goMarketDistanceDeliveryFee;
  const standardShippingFee = hasNonGoMarketItems ? Math.round(Number(commerceSettings.shippingFee || 0)) : 0;
  const standardDeliveryFee = hasNonGoMarketItems ? Math.round(Number(commerceSettings.deliveryFee || 0)) : 0;
  const shippingFee = freeByRule ? 0 : goMarketShippingFee + standardShippingFee;
  const deliveryFee = freeByRule ? 0 : goMarketDeliveryFee + standardDeliveryFee;
  const grandTotal = baseAfterDiscount + shippingFee + deliveryFee;
  const totalSavings = productSavings + couponDiscount;

  // Wishlist items not already in cart (for quick-add cross-sell strip)
  const cartProductIdSet = useMemo(
    () => new Set(cartData.map((i) => String(i.productId))),
    [cartData],
  );
  const wishlistSuggestions = useMemo(
    () => myListData.filter((w) => !cartProductIdSet.has(String(w.productId))).slice(0, 4),
    [myListData, cartProductIdSet],
  );

  const handleQuickAddFromWishlist = async (wItem) => {
    if (!wItem?._id || quickAddingId) return;
    setQuickAddingId(wItem._id);
    try {
      const price = Number(wItem.price || 0);
      const addRes = await postData("/api/cart/add", {
        productTitle: wItem.productTitle,
        image: wItem.image,
        rating: Number(wItem.rating || 0),
        price,
        oldPrice: Number(wItem.oldPrice || price),
        discount: Number(wItem.discount || 0),
        quantity: 1,
        subTotal: price,
        productId: wItem.productId,
        countInStock: 10,
        brand: wItem.brand || "",
        size: wItem.size || "",
        weight: wItem.weight || "",
        ram: wItem.ram || "",
        color: wItem.color || "",
        colorCode: wItem.colorCode || "",
        selectedOptions: wItem.selectedOptions || {},
      });
      if (addRes?.error === false) {
        await deleteData(`/api/myList/${wItem._id}`);
        context?.alertBox?.("success", "Added from Wishlist to Cart!");
        await Promise.all([context?.getCartItems(), context?.getMyListData()]);
      } else {
        context?.alertBox?.("error", addRes?.message || "Could not add item");
      }
    } catch {
      context?.alertBox?.("error", "Could not add item");
    } finally {
      setQuickAddingId("");
    }
  };

  // Safe 2-click Clear Cart
  const handleClearCart = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setConfirmClear(false);
    setClearingCart(true);
    try {
      const userId = context?.userData?._id || "me";
      const res = await deleteData(`/api/cart/emptyCart/${userId}`);
      if (res?.data?.error === false || res?.data?.success === true) {
        setAppliedCoupon("");
        setCouponInput("");
        setCouponSummary({ discountAmount: 0, isValid: false, message: "" });
        localStorage.removeItem("couponCode");
        localStorage.removeItem("couponDiscount");
        context?.alertBox?.("success", "Cart cleared");
        await context?.getCartItems();
      } else {
        context?.alertBox?.("error", "Could not clear cart");
      }
    } catch {
      context?.alertBox?.("error", "Could not clear cart");
    } finally {
      setClearingCart(false);
    }
  };

  const isGoMarketItem = (item) => goMarketItems.includes(item);

  return (
    <>
      <style>{CART_STYLES}</style>
      <section className="zc-page">
        <div className="zc-container">
          {/* Logged Out State */}
          {!context?.isLogin && cartData.length === 0 ? (
            <div className="zc-empty-card">
              <div className="zc-accent-bar" />
              <div className="zc-empty-body">
                <div className="zc-empty-icon zc-ei-violet">
                  <IoLogInOutline />
                </div>
                <h2>Sign in to view your Cart</h2>
                <p>
                  Log in to save items across devices, apply exclusive coupons, and enjoy faster checkout.
                </p>
                <div className="zc-empty-actions">
                  <Link to="/login" className="zc-cta-primary">
                    <IoLogInOutline />
                    <span>Sign In</span>
                  </Link>
                  <Link to="/" className="zc-cta-secondary">
                    Explore Products
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="zc-grid">
              {/* ── LEFT COLUMN ── */}
              <div className="zc-left">
                {/* Hero Header Card */}
                <div className="zc-hero-card">
                  <div className="zc-accent-bar" />
                  <div className="zc-hero-inner">
                    <div className="zc-hero-left">
                      <div className="zc-hero-icon">
                        <IoBagHandleOutline />
                      </div>
                      <div>
                        <h1 className="zc-hero-title">My Shopping Cart</h1>
                        <div className="zc-hero-stats">
                          <span className="zc-stat-pill zc-sp-indigo">
                            {cartData.length} {cartData.length === 1 ? "item" : "items"}
                          </span>
                          <span className="zc-stat-pill zc-sp-pink">
                            {totalUnits} {totalUnits === 1 ? "unit" : "units"}
                          </span>
                          {totalSavings > 0 && (
                            <span className="zc-stat-pill zc-sp-emerald">
                              <IoSparkles size={11} />
                              Saving ₹{formatInr(totalSavings)}
                            </span>
                          )}
                          {hasGoMarketItems && (
                            <span className="zc-stat-pill zc-sp-violet">
                              <IoFlashOutline size={11} />
                              Go Market Express
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {cartData.length > 0 && (
                      <button
                        type="button"
                        className={`zc-clear-btn ${confirmClear ? "armed" : ""}`}
                        onClick={handleClearCart}
                        disabled={clearingCart}
                      >
                        {clearingCart ? (
                          <CircularProgress size={13} color="inherit" />
                        ) : (
                          <IoTrashOutline size={14} />
                        )}
                        <span>{confirmClear ? "Confirm Clear?" : "Clear Cart"}</span>
                      </button>
                    )}
                  </div>

                  {/* Dynamic Free Shipping Progress Bar */}
                  {cartData.length > 0 && freeThreshold > 0 && (
                    <div className="zc-ship-bar">
                      <div className="zc-ship-text">
                        {freeByRule ? (
                          <span className="zc-ship-done">
                            <IoCheckmarkCircle size={15} />
                            FREE Shipping & Delivery Unlocked!
                          </span>
                        ) : (
                          <span>
                            Add <strong>₹{formatInr(amountForFreeShipping)}</strong> more to unlock{" "}
                            <span className="zc-ship-free">FREE Shipping & Delivery</span>
                          </span>
                        )}
                        <span className="zc-ship-pct">{freeShippingPct}%</span>
                      </div>
                      <div className="zc-ship-track">
                        <div
                          className={`zc-ship-fill ${freeByRule ? "is-done" : ""}`}
                          style={{ width: `${freeShippingPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Cart Items List or Empty State */}
                {cartData.length > 0 ? (
                  <div className="zc-items-list">
                    {cartData.map((item) => (
                      <CartItems
                        key={item._id}
                        item={item}
                        qty={item.quantity}
                        selected={item.size || item.weight || item.ram || ""}
                        isGoMarket={isGoMarketItem(item)}
                        productSizeData={productSizeData}
                        productRamsData={productRamsData}
                        productWeightData={productWeightData}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="zc-empty-card">
                    <div className="zc-empty-body">
                      <div className="zc-empty-icon zc-ei-pink">
                        <IoBagHandleOutline />
                      </div>
                      <h2>Your cart is empty</h2>
                      <p>
                        Looks like you haven't added anything yet. Discover trending deals, flash sales & 15-min Go Market essentials!
                      </p>
                      <div className="zc-empty-actions">
                        <Link to="/" className="zc-cta-primary">
                          <span>Start Shopping</span>
                          <IoArrowForward />
                        </Link>
                        {myListData.length > 0 && (
                          <Link to="/my-list" className="zc-cta-secondary">
                            <IoHeartOutline />
                            <span>Wishlist ({myListData.length})</span>
                          </Link>
                        )}
                        <Link to="/offers" className="zc-cta-secondary">
                          <IoGiftOutline />
                          <span>View Offers</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {/* From Your Wishlist Quick-Add Strip */}
                {wishlistSuggestions.length > 0 && (
                  <div className="zc-wish-strip">
                    <div className="zc-wish-head">
                      <span className="zc-wish-title">
                        <IoHeartOutline className="zc-wish-heart" />
                        Add from your Wishlist
                      </span>
                      <Link to="/my-list" className="zc-wish-all">
                        View all →
                      </Link>
                    </div>
                    <div className="zc-wish-grid">
                      {wishlistSuggestions.map((w) => (
                        <div className="zc-wish-mini" key={w._id}>
                          <Link to={`/product/${w.productId}`} className="zc-wish-img">
                            <img src={w.image} alt={w.productTitle} />
                          </Link>
                          <div className="zc-wish-meta">
                            <span className="zc-wish-name">{w.productTitle}</span>
                            <div className="zc-wish-bottom">
                              <span className="zc-wish-price">₹{formatInr(w.price)}</span>
                              <button
                                type="button"
                                className="zc-wish-add"
                                disabled={quickAddingId === w._id}
                                onClick={() => handleQuickAddFromWishlist(w)}
                              >
                                {quickAddingId === w._id ? (
                                  <CircularProgress size={11} color="inherit" />
                                ) : (
                                  <>
                                    <IoAdd size={12} />
                                    Add
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ── RIGHT COLUMN (Summary & Coupons) ── */}
              {cartData.length > 0 && (
                <aside className="zc-right">
                  <div className="zc-summary-card">
                    <div className="zc-accent-bar" />
                    <div className="zc-summary-body">
                      {/* Coupons */}
                      <div className="zc-coupon-box">
                        <div className="zc-sec-head">
                          <IoPricetagOutline className="zc-sec-ico" />
                          <span>Apply Coupon</span>
                          {availableCoupons.length > 0 && (
                            <span className="zc-count-chip">{availableCoupons.length} available</span>
                          )}
                        </div>

                        <div className="zc-coupon-input-row">
                          <input
                            type="text"
                            placeholder="Enter coupon code"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                applyCoupon();
                              }
                            }}
                            className="zc-coupon-input"
                          />
                          <button
                            type="button"
                            className="zc-coupon-apply-btn"
                            onClick={() => applyCoupon()}
                            disabled={Boolean(applyingCouponCode)}
                          >
                            {applyingCouponCode &&
                            applyingCouponCode === couponInput.trim().toUpperCase() ? (
                              <CircularProgress size={14} color="inherit" />
                            ) : (
                              "Apply"
                            )}
                          </button>
                        </div>

                        {(couponSummary.message || couponMessage) && (
                          <div
                            className={`zc-coupon-msg ${couponSummary.isValid ? "ok" : "err"}`}
                          >
                            {couponSummary.isValid ? (
                              <IoCheckmarkCircle size={15} />
                            ) : (
                              <IoAlertCircle size={15} />
                            )}
                            <span>{couponSummary.message || couponMessage}</span>
                            {appliedCoupon && (
                              <button
                                type="button"
                                className="zc-coupon-rm"
                                onClick={removeCoupon}
                                aria-label="Remove coupon"
                              >
                                <IoCloseCircle size={16} />
                              </button>
                            )}
                          </div>
                        )}

                        {availableCoupons.length > 0 && (
                          <div className="zc-coupons-list">
                            {availableCoupons.map((c) => {
                              const codeUpper = String(c.code || "").toUpperCase();
                              const minAmt = Number(c.minOrderAmount || 0);
                              const locked = minAmt > cartSubTotal;
                              const isApplied = appliedCoupon === codeUpper && couponSummary.isValid;
                              const isBest = !locked && codeUpper === bestCouponCode;
                              const discText =
                                c.type === "percentage"
                                  ? `${c.value}% OFF${c.maxDiscountAmount ? ` (up to ₹${formatInr(c.maxDiscountAmount)})` : ""}`
                                  : `₹${formatInr(c.value)} OFF`;

                              return (
                                <div
                                  key={c._id || codeUpper}
                                  className={`zc-ticket ${locked ? "locked" : ""} ${isApplied ? "applied" : ""}`}
                                >
                                  <div className="zc-ticket-top">
                                    <span className="zc-ticket-code">{codeUpper}</span>
                                    <div className="zc-ticket-tags">
                                      {isBest && !isApplied && (
                                        <span className="zc-best-tag">BEST VALUE</span>
                                      )}
                                      {isApplied && (
                                        <span className="zc-applied-tag">APPLIED</span>
                                      )}
                                    </div>
                                  </div>
                                  <p className="zc-ticket-title">{c.title || `Save ${discText}`}</p>
                                  <div className="zc-ticket-foot">
                                    <span className="zc-ticket-hint">
                                      {locked
                                        ? `Add ₹${formatInr(minAmt - cartSubTotal)} more to unlock`
                                        : discText}
                                    </span>
                                    <button
                                      type="button"
                                      className={`zc-ticket-btn ${isApplied ? "is-rm" : ""}`}
                                      disabled={
                                        locked ||
                                        (Boolean(applyingCouponCode) &&
                                          applyingCouponCode === codeUpper)
                                      }
                                      onClick={() =>
                                        isApplied ? removeCoupon() : applyCoupon(codeUpper)
                                      }
                                    >
                                      {applyingCouponCode === codeUpper ? (
                                        <CircularProgress size={11} color="inherit" />
                                      ) : isApplied ? (
                                        "Remove"
                                      ) : (
                                        "Apply"
                                      )}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="zc-divider" />

                      {/* Price Breakdown */}
                      <h3 className="zc-sum-title">Order Summary</h3>
                      <div className="zc-sum-rows">
                        <div className="zc-sum-row">
                          <span>Total MRP ({totalUnits} units)</span>
                          <span>₹{formatInr(totalMrp)}</span>
                        </div>
                        {productSavings > 0 && (
                          <div className="zc-sum-row zc-row-green">
                            <span>Discount on MRP</span>
                            <span>-₹{formatInr(productSavings)}</span>
                          </div>
                        )}
                        <div className="zc-sum-row">
                          <span>Subtotal</span>
                          <span className="zc-bold">₹{formatInr(cartSubTotal)}</span>
                        </div>
                        {couponDiscount > 0 && (
                          <div className="zc-sum-row zc-row-green">
                            <span>
                              Coupon <strong className="zc-code-mini">{appliedCoupon}</strong>
                            </span>
                            <span>-₹{formatInr(couponDiscount)}</span>
                          </div>
                        )}
                        <div className="zc-sum-row">
                          <span>Shipping Fee</span>
                          <span className={shippingFee === 0 ? "zc-free-tag" : ""}>
                            {shippingFee === 0 ? "FREE" : `₹${formatInr(shippingFee)}`}
                          </span>
                        </div>
                        <div className="zc-sum-row">
                          <span>
                            Delivery Fee
                            {hasGoMarketItems && goMarketDistanceKm > 0
                              ? ` (${goMarketDistanceKm.toFixed(1)} km)`
                              : ""}
                          </span>
                          <span className={deliveryFee === 0 ? "zc-free-tag" : ""}>
                            {deliveryFee === 0 ? "FREE" : `₹${formatInr(deliveryFee)}`}
                          </span>
                        </div>
                      </div>

                      <div className="zc-divider" />

                      <div className="zc-total-row">
                        <span>Grand Total</span>
                        <span className="zc-grand-total">₹{formatInr(grandTotal)}</span>
                      </div>

                      {totalSavings > 0 && (
                        <div className="zc-savings-banner">
                          <IoSparkles size={15} />
                          <span>
                            Yay! You are saving <strong>₹{formatInr(totalSavings)}</strong> on this order
                          </span>
                        </div>
                      )}

                      <Link to="/checkout" className="zc-checkout-btn">
                        <BsFillBagCheckFill size={17} />
                        <span>Proceed to Checkout</span>
                        <IoArrowForward size={16} />
                      </Link>

                      <div className="zc-trust-row">
                        <span>
                          <IoLockClosedOutline size={12} /> Secure
                        </span>
                        <span>
                          <IoRefreshOutline size={12} /> Easy Returns
                        </span>
                        <span>
                          <IoShieldCheckmarkOutline size={12} /> Verified
                        </span>
                      </div>
                    </div>
                  </div>
                </aside>
              )}
            </div>
          )}
        </div>

        {/* Mobile Sticky Bottom Checkout Bar */}
        {cartData.length > 0 && (
          <div className="zc-mobile-bar">
            <div className="zc-mb-meta">
              <span className="zc-mb-total">₹{formatInr(grandTotal)}</span>
              {totalSavings > 0 && (
                <span className="zc-mb-save">Save ₹{formatInr(totalSavings)}</span>
              )}
            </div>
            <Link to="/checkout" className="zc-mb-btn">
              <span>Checkout</span>
              <IoArrowForward size={15} />
            </Link>
          </div>
        )}
      </section>
    </>
  );
};

const CART_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  .zc-page {
    min-height: calc(100vh - 80px);
    padding: 1.25rem 0 5.5rem;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    background:
      radial-gradient(circle at 8% 12%, rgba(255, 107, 43, 0.08), transparent 36%),
      radial-gradient(circle at 92% 16%, rgba(124, 58, 237, 0.09), transparent 38%),
      radial-gradient(circle at 60% 90%, rgba(236, 72, 153, 0.07), transparent 40%),
      #f8f7fc;
  }
  .zc-page * { box-sizing: border-box; font-family: inherit; }
  .zc-container { max-width: 1260px; margin: 0 auto; padding: 0 16px; }

  .zc-accent-bar {
    height: 4px;
    width: 100%;
    background: linear-gradient(90deg, #FF6B2B 0%, #EC4899 28%, #7C3AED 56%, #06B6D4 82%, #10B981 100%);
  }

  .zc-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 390px;
    gap: 20px;
    align-items: start;
  }
  .zc-left { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .zc-right { position: sticky; top: 82px; }

  /* Hero Card */
  .zc-hero-card {
    background: #ffffff;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 8px 26px rgba(76, 29, 149, 0.07);
  }
  .zc-hero-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 18px;
    flex-wrap: wrap;
  }
  .zc-hero-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .zc-hero-icon {
    width: 46px; height: 46px;
    border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 22px; flex-shrink: 0;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    box-shadow: 0 6px 16px rgba(236, 72, 153, 0.28);
  }
  .zc-hero-title {
    margin: 0 0 5px;
    font-size: 1.35rem;
    font-weight: 800;
    letter-spacing: -0.025em;
    background: linear-gradient(90deg, #0f172a, #4c1d95, #be185d);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .zc-hero-stats { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  .zc-stat-pill {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: 999px;
    font-size: 11px; font-weight: 700;
  }
  .zc-sp-indigo  { background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; }
  .zc-sp-pink    { background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8; }
  .zc-sp-emerald { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .zc-sp-violet  { background: #f5f3ff; color: #6d28d9; border: 1px solid #ddd6fe; }

  .zc-clear-btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 7px 13px; border-radius: 6px;
    border: 1px solid #fecdd3;
    background: #fff1f2; color: #e11d48;
    font-size: 12px; font-weight: 700;
    cursor: pointer; transition: all 0.18s ease;
  }
  .zc-clear-btn:hover:not(:disabled) { background: #ffe4e6; }
  .zc-clear-btn.armed { background: #e11d48; color: #fff; border-color: #e11d48; }

  /* Free shipping bar */
  .zc-ship-bar {
    padding: 10px 18px 14px;
    background: linear-gradient(90deg, #faf5ff, #fff7ed);
    border-top: 1px solid #f1f5f9;
  }
  .zc-ship-text {
    display: flex; align-items: center; justify-content: space-between;
    gap: 8px; font-size: 12px; color: #334155; margin-bottom: 6px;
  }
  .zc-ship-free { color: #059669; font-weight: 800; }
  .zc-ship-done { display: inline-flex; align-items: center; gap: 5px; color: #059669; font-weight: 800; }
  .zc-ship-pct { font-size: 11px; font-weight: 800; color: #7c3aed; }
  .zc-ship-track { height: 7px; border-radius: 99px; background: #e2e8f0; overflow: hidden; }
  .zc-ship-fill {
    height: 100%; border-radius: 99px;
    background: linear-gradient(90deg, #FF6B2B, #EC4899, #7C3AED);
    transition: width 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .zc-ship-fill.is-done { background: linear-gradient(90deg, #10b981, #06b6d4); }

  /* Cart Items */
  .zc-items-list { display: flex; flex-direction: column; gap: 12px; }
  .zc-item {
    display: flex; gap: 15px; padding: 14px;
    background: #ffffff; border-radius: 6px;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
    transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
  }
  .zc-item:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 24px rgba(76, 29, 149, 0.09);
  }
  .zc-item.is-busy { opacity: 0.55; pointer-events: none; }

  .zc-thumb {
    position: relative;
    width: 108px; height: 118px;
    border-radius: 6px; overflow: hidden;
    background: #f1f5f9; flex-shrink: 0;
    border: 1px solid #e2e8f0;
  }
  .zc-thumb img { width: 100%; height: 100%; object-fit: cover; object-position: top; transition: transform 0.3s ease; }
  .zc-thumb:hover img { transform: scale(1.06); }
  .zc-off-badge {
    position: absolute; top: 6px; left: 6px;
    padding: 2px 6px; border-radius: 4px;
    font-size: 9.5px; font-weight: 800; color: #fff;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    box-shadow: 0 2px 6px rgba(236, 72, 153, 0.3);
  }

  .zc-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .zc-top-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .zc-badges { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
  .zc-brand-pill {
    font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em;
    color: #4c1d95; background: #ede9fe; padding: 2px 7px; border-radius: 4px;
  }
  .zc-gm-pill {
    display: inline-flex; align-items: center; gap: 3px;
    font-size: 10px; font-weight: 700; color: #fff;
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    padding: 2px 7px; border-radius: 4px;
  }
  .zc-rating-pill {
    display: inline-flex; align-items: center; gap: 3px;
    font-size: 10.5px; font-weight: 700; color: #92400e;
    background: #fef3c7; padding: 2px 6px; border-radius: 4px;
  }
  .zc-stock-pill {
    font-size: 10px; font-weight: 700; color: #b91c1c;
    background: #fee2e2; padding: 2px 7px; border-radius: 4px;
  }
  .zc-line-total-wrap { display: flex; flex-direction: column; align-items: flex-end; flex-shrink: 0; }
  .zc-line-total { font-size: 1.05rem; font-weight: 800; color: #0f172a; line-height: 1.1; }
  .zc-save-pill {
    font-size: 10px; font-weight: 700; color: #047857;
    background: #d1fae5; padding: 1.5px 6px; border-radius: 99px; margin-top: 3px;
  }

  .zc-item-title {
    margin: 0; font-size: 0.94rem; font-weight: 700; line-height: 1.35;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .zc-item-title a { color: #0f172a; text-decoration: none; }
  .zc-item-title a:hover { color: #7c3aed; }

  .zc-price-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .zc-unit-price { font-size: 0.88rem; font-weight: 800; color: #334155; }
  .zc-old-price { font-size: 0.8rem; color: #94a3b8; text-decoration: line-through; }
  .zc-disc-text { font-size: 0.76rem; font-weight: 800; color: #059669; }

  .zc-controls-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 2px; }
  .zc-meta-pill {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 9px; border-radius: 5px;
    background: #f1f5f9; border: 1px solid #e2e8f0;
    font-size: 11.5px; font-weight: 600; color: #334155;
  }
  .zc-color-dot { width: 11px; height: 11px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, 0.2); }
  .zc-variant-btn {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 4px 9px; border-radius: 5px;
    background: #f8fafc; border: 1px solid #cbd5e1;
    font-size: 11.5px; color: #334155; cursor: pointer;
    transition: all 0.15s ease;
  }
  .zc-variant-btn:hover:not(:disabled) { border-color: #7c3aed; background: #f5f3ff; color: #5b21b6; }

  .zc-stepper {
    display: inline-flex; align-items: center;
    border: 1.5px solid #e2e8f0; border-radius: 6px;
    overflow: hidden; background: #f8fafc;
  }
  .zc-step-btn {
    width: 28px; height: 28px;
    display: inline-flex; align-items: center; justify-content: center;
    border: none; background: transparent; color: #0f172a;
    cursor: pointer; transition: background 0.15s ease;
  }
  .zc-step-btn:hover:not(:disabled) { background: #ede9fe; color: #6d28d9; }
  .zc-step-btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .zc-step-val {
    min-width: 30px; height: 28px;
    border: none; border-left: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0;
    background: #ffffff; font-size: 12.5px; font-weight: 800; color: #0f172a;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  }

  .zc-item-actions { display: flex; align-items: center; gap: 10px; margin-top: auto; padding-top: 4px; }
  .zc-action-btn {
    display: inline-flex; align-items: center; gap: 5px;
    border: none; background: transparent; padding: 4px 8px;
    border-radius: 5px; font-size: 12px; font-weight: 700;
    cursor: pointer; transition: all 0.15s ease;
  }
  .zc-save-btn { color: #7c3aed; }
  .zc-save-btn:hover:not(:disabled) { background: #f5f3ff; }
  .zc-remove-btn { color: #e11d48; }
  .zc-remove-btn:hover:not(:disabled) { background: #fff1f2; }

  /* Summary Card */
  .zc-summary-card {
    background: #ffffff; border-radius: 6px; overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 12px 32px rgba(76, 29, 149, 0.1);
  }
  .zc-summary-body { padding: 18px; }
  .zc-sec-head {
    display: flex; align-items: center; gap: 6px;
    font-size: 13px; font-weight: 800; color: #0f172a; margin-bottom: 10px;
  }
  .zc-sec-ico { color: #ec4899; font-size: 16px; }
  .zc-count-chip {
    margin-left: auto; font-size: 10px; font-weight: 700;
    padding: 2px 7px; border-radius: 99px;
    background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8;
  }

  .zc-coupon-input-row { display: flex; gap: 8px; }
  .zc-coupon-input {
    flex: 1; min-width: 0; height: 40px; padding: 0 12px;
    border-radius: 6px; border: 1.5px solid #cbd5e1;
    background: #f8fafc; font-size: 13px; font-weight: 700;
    letter-spacing: 0.04em; color: #0f172a; outline: none;
  }
  .zc-coupon-input:focus { border-color: #7c3aed; background: #fff; box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.12); }
  .zc-coupon-apply-btn {
    height: 40px; padding: 0 16px; border: none; border-radius: 6px;
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #fff; font-size: 12.5px; font-weight: 800;
    cursor: pointer; min-width: 72px; display: inline-flex; align-items: center; justify-content: center;
  }
  .zc-coupon-apply-btn:disabled { opacity: 0.6; cursor: not-allowed; }

  .zc-coupon-msg {
    display: flex; align-items: center; gap: 6px;
    margin-top: 8px; padding: 7px 10px; border-radius: 5px;
    font-size: 11.5px; font-weight: 700;
  }
  .zc-coupon-msg.ok { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .zc-coupon-msg.err { background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; }
  .zc-coupon-rm { margin-left: auto; border: none; background: transparent; color: inherit; cursor: pointer; display: flex; }

  .zc-coupons-list {
    display: flex; flex-direction: column; gap: 8px;
    margin-top: 10px; max-height: 240px; overflow-y: auto; padding-right: 2px;
  }
  .zc-ticket {
    padding: 10px 12px; border-radius: 6px;
    border: 1.5px dashed #c4b5fd;
    background: linear-gradient(135deg, #faf5ff 0%, #fff7ed 100%);
    transition: all 0.16s ease;
  }
  .zc-ticket.locked { opacity: 0.62; border-color: #cbd5e1; background: #f8fafc; }
  .zc-ticket.applied { border-style: solid; border-color: #10b981; background: #ecfdf5; }
  .zc-ticket-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 4px; }
  .zc-ticket-code {
    font-size: 11px; font-weight: 800; letter-spacing: 0.05em;
    color: #4c1d95; background: #ffffff; border: 1px solid #ddd6fe;
    padding: 2px 7px; border-radius: 4px;
  }
  .zc-ticket-tags { display: flex; gap: 4px; }
  .zc-best-tag {
    font-size: 8.5px; font-weight: 800; color: #fff;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    padding: 2px 6px; border-radius: 99px;
  }
  .zc-applied-tag { font-size: 8.5px; font-weight: 800; color: #fff; background: #10b981; padding: 2px 6px; border-radius: 99px; }
  .zc-ticket-title { margin: 0 0 6px; font-size: 12px; font-weight: 700; color: #1e293b; }
  .zc-ticket-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .zc-ticket-hint { font-size: 10.5px; font-weight: 600; color: #64748b; }
  .zc-ticket-btn {
    border: none; border-radius: 5px; padding: 4px 11px;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    color: #fff; font-size: 11px; font-weight: 800; cursor: pointer;
  }
  .zc-ticket-btn.is-rm { background: #ffffff; color: #e11d48; border: 1px solid #fecdd3; }
  .zc-ticket-btn:disabled { opacity: 0.45; cursor: not-allowed; }

  .zc-divider { height: 1px; background: #f1f5f9; margin: 14px 0; }
  .zc-sum-title { margin: 0 0 10px; font-size: 14px; font-weight: 800; color: #0f172a; }
  .zc-sum-rows { display: flex; flex-direction: column; gap: 8px; }
  .zc-sum-row { display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: #475569; }
  .zc-row-green { color: #059669; font-weight: 700; }
  .zc-bold { font-weight: 700; color: #0f172a; }
  .zc-code-mini { font-size: 10px; background: #d1fae5; color: #047857; padding: 1px 5px; border-radius: 4px; }
  .zc-free-tag { font-size: 11.5px; font-weight: 800; color: #059669; background: #d1fae5; padding: 2px 7px; border-radius: 99px; }

  .zc-total-row { display: flex; align-items: center; justify-content: space-between; font-size: 15px; font-weight: 800; color: #0f172a; }
  .zc-grand-total { font-size: 1.35rem; color: #4c1d95; }

  .zc-savings-banner {
    margin-top: 12px; padding: 9px 12px; border-radius: 6px;
    display: flex; align-items: center; gap: 7px;
    background: linear-gradient(90deg, #ecfdf5, #ecfeff);
    border: 1px solid #a7f3d0;
    color: #047857; font-size: 12px; font-weight: 600;
  }

  .zc-checkout-btn {
    margin-top: 14px; width: 100%; height: 48px;
    border-radius: 6px; text-decoration: none;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 52%, #7C3AED 100%);
    color: #fff; font-size: 14px; font-weight: 800;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    box-shadow: 0 8px 22px rgba(236, 72, 153, 0.32);
    transition: transform 0.16s ease, box-shadow 0.16s ease;
  }
  .zc-checkout-btn:hover { transform: translateY(-2px); box-shadow: 0 12px 26px rgba(236, 72, 153, 0.4); }

  .zc-trust-row {
    margin-top: 12px; display: flex; align-items: center; justify-content: space-around;
    font-size: 11px; font-weight: 600; color: #64748b;
  }
  .zc-trust-row span { display: inline-flex; align-items: center; gap: 4px; }

  /* Wishlist Quick-Add Strip */
  .zc-wish-strip {
    background: #ffffff; border-radius: 6px; padding: 14px 16px;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
  }
  .zc-wish-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .zc-wish-title { display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 800; color: #0f172a; }
  .zc-wish-heart { color: #ec4899; font-size: 16px; }
  .zc-wish-all { font-size: 12px; font-weight: 700; color: #7c3aed; text-decoration: none; }
  .zc-wish-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .zc-wish-mini {
    border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; background: #f8fafc;
    display: flex; flex-direction: column;
  }
  .zc-wish-img { aspect-ratio: 1; background: #fff; overflow: hidden; display: block; }
  .zc-wish-img img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
  .zc-wish-meta { padding: 8px; display: flex; flex-direction: column; gap: 5px; flex: 1; }
  .zc-wish-name {
    font-size: 11px; font-weight: 700; color: #1e293b; line-height: 1.25;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .zc-wish-bottom { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin-top: auto; }
  .zc-wish-price { font-size: 12px; font-weight: 800; color: #0f172a; }
  .zc-wish-add {
    display: inline-flex; align-items: center; gap: 2px;
    border: none; border-radius: 4px; padding: 3px 7px;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    color: #fff; font-size: 10.5px; font-weight: 800; cursor: pointer;
  }

  /* Empty / Login States */
  .zc-empty-card {
    background: #ffffff; border-radius: 6px; overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 10px 30px rgba(76, 29, 149, 0.08);
  }
  .zc-empty-body {
    padding: 48px 24px; text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .zc-empty-icon {
    width: 72px; height: 72px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 32px; margin-bottom: 4px;
  }
  .zc-ei-pink { background: linear-gradient(135deg, #FF6B2B, #EC4899); box-shadow: 0 10px 24px rgba(236, 72, 153, 0.3); }
  .zc-ei-violet { background: linear-gradient(135deg, #4f46e5, #7c3aed); box-shadow: 0 10px 24px rgba(124, 58, 237, 0.3); }
  .zc-empty-body h2 { margin: 0; font-size: 1.4rem; font-weight: 800; color: #0f172a; }
  .zc-empty-body p { margin: 0; font-size: 0.9rem; color: #64748b; max-width: 380px; line-height: 1.55; }
  .zc-empty-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 8px; }
  .zc-cta-primary {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 11px 22px; border-radius: 6px; text-decoration: none;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    color: #fff; font-size: 13.5px; font-weight: 800;
    box-shadow: 0 6px 18px rgba(236, 72, 153, 0.28);
  }
  .zc-cta-secondary {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 11px 18px; border-radius: 6px; text-decoration: none;
    background: #f5f3ff; color: #5b21b6; border: 1px solid #ddd6fe;
    font-size: 13px; font-weight: 700;
  }

  /* Mobile Sticky Bottom Bar */
  .zc-mobile-bar { display: none; }

  @media (max-width: 1024px) {
    .zc-grid { grid-template-columns: 1fr; }
    .zc-right { position: static; }
    .zc-wish-grid { grid-template-columns: repeat(2, 1fr); }
    .zc-mobile-bar {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 110;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(14px);
      border-top: 1px solid #e2e8f0;
      box-shadow: 0 -6px 24px rgba(15, 23, 42, 0.1);
    }
    .zc-mb-meta { display: flex; flex-direction: column; line-height: 1.15; }
    .zc-mb-total { font-size: 1.15rem; font-weight: 800; color: #0f172a; }
    .zc-mb-save { font-size: 11px; font-weight: 700; color: #059669; }
    .zc-mb-btn {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 11px 22px; border-radius: 6px; text-decoration: none;
      background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
      color: #fff; font-size: 13.5px; font-weight: 800;
      box-shadow: 0 6px 16px rgba(236, 72, 153, 0.3);
    }
  }

  @media (max-width: 560px) {
    .zc-thumb { width: 88px; height: 98px; }
    .zc-top-row { flex-direction: column; gap: 6px; }
    .zc-line-total-wrap { align-items: flex-start; flex-direction: row; gap: 8px; }
    .zc-hero-title { font-size: 1.15rem; }
  }
`;

export default CartPage;
