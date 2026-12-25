import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import { BsFillBagCheckFill } from "react-icons/bs";
import {
  IoLocationOutline,
  IoAdd,
  IoPencilOutline,
  IoCheckmarkCircle,
  IoFlashOutline,
  IoCubeOutline,
  IoPricetagOutline,
  IoAlertCircle,
  IoCloseCircle,
  IoCardOutline,
  IoCashOutline,
  IoGlobeOutline,
  IoShieldCheckmarkOutline,
  IoLockClosedOutline,
  IoRefreshOutline,
  IoArrowForward,
  IoSparkles,
  IoBagHandleOutline,
  IoChatbubbleEllipsesOutline,
  IoGiftOutline,
} from "react-icons/io5";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, fetchDataFromApi, postData } from "../../utils/api";
import {
  triggerSuccessHaptics,
  triggerErrorHaptics,
  saveLastOrderSnapshot,
  saveLastOrderFailure,
} from "../../utils/orderFeedback";

const CELEBRATION_CONFETTI = [
  { angle: 0, dist: 145, color: "#10b981", delay: 0.02, rot: 45 },
  { angle: 22, dist: 165, color: "#f59e0b", delay: 0.05, rot: 120 },
  { angle: 44, dist: 138, color: "#ec4899", delay: 0.03, rot: -60 },
  { angle: 66, dist: 170, color: "#6366f1", delay: 0.07, rot: 95 },
  { angle: 88, dist: 150, color: "#06b6d4", delay: 0.04, rot: 160 },
  { angle: 112, dist: 162, color: "#f97316", delay: 0.06, rot: -110 },
  { angle: 134, dist: 140, color: "#8b5cf6", delay: 0.01, rot: 75 },
  { angle: 156, dist: 168, color: "#22c55e", delay: 0.08, rot: -45 },
  { angle: 178, dist: 146, color: "#eab308", delay: 0.03, rot: 140 },
  { angle: 202, dist: 160, color: "#f43f5e", delay: 0.05, rot: -90 },
  { angle: 224, dist: 142, color: "#3b82f6", delay: 0.02, rot: 55 },
  { angle: 246, dist: 172, color: "#a855f7", delay: 0.07, rot: -135 },
  { angle: 268, dist: 148, color: "#14b8a6", delay: 0.04, rot: 85 },
  { angle: 290, dist: 166, color: "#fb7185", delay: 0.06, rot: -70 },
  { angle: 312, dist: 136, color: "#10b981", delay: 0.02, rot: 115 },
  { angle: 334, dist: 164, color: "#f59e0b", delay: 0.05, rot: -155 },
  { angle: 348, dist: 152, color: "#ec4899", delay: 0.08, rot: 35 },
  { angle: 12, dist: 156, color: "#7c3aed", delay: 0.04, rot: -30 },
];

const VITE_APP_RAZORPAY_KEY_ID = import.meta.env.VITE_APP_RAZORPAY_KEY_ID;
const VITE_APP_PAYPAL_CLIENT_ID = import.meta.env.VITE_APP_PAYPAL_CLIENT_ID;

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

const formatCleanAddress = (address = {}) => {
  const parts = [
    address?.address_line1,
    address?.landmark,
    address?.city,
    address?.state,
    address?.pincode,
    address?.country,
  ]
    .map((s) => String(s || "").trim())
    .filter(Boolean);
  return parts.join(", ");
};

const formatPhone = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+91 ${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+91 ${digits.slice(2)}`;
  return `+${digits}`;
};

const DELIVERY_INSTRUCTIONS = [
  "Leave at door",
  "Call on arrival",
  "Ring doorbell",
  "Avoid calling",
];

const Checkout = () => {
  const context = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  const [userData, setUserData] = useState(context?.userData || null);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(() => {
    const pref = location?.state?.preferredPayment;
    return pref === "online" || pref === "cod" || pref === "paypal" ? pref : "online";
  }); // "online" | "cod" | "paypal"
  const [deliveryInstructions, setDeliveryInstructions] = useState([]);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [celebrationData, setCelebrationData] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [commerceSettings, setCommerceSettings] = useState({
    shippingFee: 0,
    deliveryFee: 0,
    freeShippingAbove: 0,
    goMarketShippingFee: 0,
    goMarketBaseDeliveryFee: 0,
    goMarketDeliveryFeePerKm: 0,
    firstOrderFreeDelivery: true,
  });
  const [isFirstOrder, setIsFirstOrder] = useState(false);
  const [distanceKm, setDistanceKm] = useState(0);

  // Coupon states
  const [couponInput, setCouponInput] = useState(() => localStorage.getItem("couponCode") || "");
  const [couponCode, setCouponCode] = useState(() => localStorage.getItem("couponCode") || "");
  const [applyingCouponCode, setApplyingCouponCode] = useState("");
  const [couponSummary, setCouponSummary] = useState({
    discountAmount: Number(localStorage.getItem("couponDiscount") || 0),
    isValid: Boolean(localStorage.getItem("couponCode")),
    message: "",
  });
  const [availableCoupons, setAvailableCoupons] = useState([]);

  const paypalContainerRef = useRef(null);
  const celebrationActiveRef = useRef(false);

  const buyNowItem = location?.state?.buyNowItem;
  const isBuyNowCheckout = Boolean(buyNowItem);
  const checkoutItems = useMemo(
    () => (isBuyNowCheckout ? [buyNowItem] : context?.cartData || []),
    [isBuyNowCheckout, buyNowItem, context?.cartData],
  );

  const addressList = useMemo(
    () => (Array.isArray(userData?.address_details) ? userData.address_details : []),
    [userData?.address_details],
  );

  // Sync user data & preserve selected address safely
  useEffect(() => {
    setUserData(context?.userData || null);
    const list = Array.isArray(context?.userData?.address_details)
      ? context.userData.address_details
      : [];
    setSelectedAddress((prev) => {
      if (prev && list.some((a) => String(a?._id) === String(prev))) return prev;
      return list[0]?._id || "";
    });
  }, [context?.userData]);

  useEffect(() => {
    return () => {
      context?.setGlobalLoading?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchDataFromApi("/api/settings/commerce").then((res) => {
      if (res?.data) {
        setCommerceSettings({
          ...res.data,
          firstOrderFreeDelivery: res.data.firstOrderFreeDelivery === true,
        });
      }
    });
  }, []);

  // First-order eligibility check
  useEffect(() => {
    if (!context?.userData?._id) return;
    fetchDataFromApi("/api/order/order-list/orders")
      .then((res) => {
        setIsFirstOrder(res?.total === 0 || (Array.isArray(res?.data) && res.data.length === 0));
      })
      .catch(() => setIsFirstOrder(false));
  }, [context?.userData?._id]);

  // Item totals & MRP savings
  const { cartSubTotal, totalMrp, productSavings, totalUnits } = useMemo(() => {
    let sub = 0;
    let mrp = 0;
    let units = 0;
    for (const item of checkoutItems) {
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
  }, [checkoutItems]);

  // Separate Go Market vs Standard items
  const { goMarketItems, nonGoMarketItems } = useMemo(() => {
    const gm = [];
    const std = [];
    for (const item of checkoutItems) {
      const source = String(item?.source || "").toLowerCase();
      const brand = String(item?.brand || "").toLowerCase();
      const isGmSeller =
        item?.sellerId?.storeProfile?.marketId != null ||
        item?.sellerId?.storeProfile?.goMarketOwnerId != null;
      if (source.includes("gomarket") || brand.includes("gomarket") || isGmSeller) gm.push(item);
      else std.push(item);
    }
    return { goMarketItems: gm, nonGoMarketItems: std };
  }, [checkoutItems]);

  const hasGoMarketItems = goMarketItems.length > 0;
  const hasNonGoMarketItems = nonGoMarketItems.length > 0;
  const isMixedCart = hasGoMarketItems && hasNonGoMarketItems;

  // Markets touched by checkout items
  const cartMarketIds = useMemo(() => {
    const ids = new Set();
    checkoutItems.forEach((item) => {
      const mid = item?.sellerId?.storeProfile?.marketId;
      if (mid) ids.add(String(mid?._id || mid));
    });
    const preferred = userData?.preferredMarketId;
    if (hasGoMarketItems && preferred) ids.add(String(preferred?._id || preferred));
    return [...ids];
  }, [checkoutItems, hasGoMarketItems, userData?.preferredMarketId]);

  const cartMarketIdsKey = cartMarketIds.join(",");

  // Fetch Go Market distance
  useEffect(() => {
    if (!hasGoMarketItems || !userData?.goMarketLocation?.coordinates?.length) {
      setDistanceKm(0);
      return;
    }
    let cancelled = false;
    postData("/api/order/go-market-distance", {
      userId: userData?._id,
      products: goMarketItems,
      userLocation: userData?.goMarketLocation,
    })
      .then((res) => {
        if (cancelled) return;
        const nextDist = Number(res?.data?.distanceKm || 0);
        setDistanceKm(Number.isFinite(nextDist) ? nextDist : 0);
      })
      .catch(() => {
        if (!cancelled) setDistanceKm(0);
      });
    return () => {
      cancelled = true;
    };
  }, [hasGoMarketItems, goMarketItems, userData?.goMarketLocation, userData?._id]);

  // Fetch active coupons
  useEffect(() => {
    const marketQuery = cartMarketIdsKey ? `?marketIds=${encodeURIComponent(cartMarketIdsKey)}` : "";
    fetchDataFromApi(`/api/coupon/active${marketQuery}`).then((res) => {
      if (Array.isArray(res)) {
        const active = res.filter((c) => {
          const isActive = c.isActive !== false;
          const notExpired = !c.expiryDate || new Date(c.expiryDate) > new Date();
          return isActive && notExpired;
        });
        setAvailableCoupons(active);
      }
    });
  }, [cartMarketIdsKey]);

  // Validate / Apply Coupon (consistent orderAmount field, works on Buy Now too!)
  const applyCoupon = useCallback(
    async (overrideCode = null, silent = false) => {
      const targetCode = String(overrideCode ?? couponInput).trim().toUpperCase();
      if (!targetCode) {
        if (!silent) {
          setCouponSummary({ discountAmount: 0, isValid: false, message: "Please enter a coupon code" });
        }
        return;
      }

      if (!silent) setApplyingCouponCode(targetCode);
      try {
        const res = await postData("/api/coupon/validate", {
          code: targetCode,
          orderAmount: cartSubTotal,
          marketIds: cartMarketIds,
        });

        if (res?.success) {
          const resolvedCode = String(res.code || res.coupon?.code || targetCode).toUpperCase();
          const disc = Number(res.discountAmount || 0);
          setCouponCode(resolvedCode);
          setCouponInput(resolvedCode);
          setCouponSummary({
            discountAmount: disc,
            isValid: true,
            message: res.message || `Coupon ${resolvedCode} applied! You saved ₹${formatInr(disc)}`,
          });
          localStorage.setItem("couponCode", resolvedCode);
          localStorage.setItem("couponDiscount", String(disc));
          if (!silent) {
            context?.alertBox?.("success", `Coupon ${resolvedCode} applied — saved ₹${formatInr(disc)}!`);
          }
        } else {
          setCouponCode("");
          setCouponSummary({
            discountAmount: 0,
            isValid: false,
            message: res?.message || "Invalid coupon code",
          });
          localStorage.removeItem("couponCode");
          localStorage.removeItem("couponDiscount");
          if (!silent && res?.message) context?.alertBox?.("error", res.message);
        }
      } catch {
        if (!silent) {
          setCouponSummary({ discountAmount: 0, isValid: false, message: "Failed to validate coupon" });
        }
      } finally {
        if (!silent) setApplyingCouponCode("");
      }
    },
    [couponInput, cartSubTotal, cartMarketIds, context],
  );

  // Auto re-validate applied coupon whenever subtotal or markets change
  useEffect(() => {
    if (!couponCode) return;
    if (cartSubTotal <= 0) {
      setCouponCode("");
      setCouponSummary({ discountAmount: 0, isValid: false, message: "" });
      localStorage.removeItem("couponCode");
      localStorage.removeItem("couponDiscount");
      return;
    }
    const id = setTimeout(() => {
      applyCoupon(couponCode, true);
    }, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartSubTotal, cartMarketIdsKey]);

  const removeCoupon = () => {
    setCouponInput("");
    setCouponCode("");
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

  // Fees & Payable Total
  const discountAmount = couponSummary.isValid
    ? Math.min(Number(couponSummary.discountAmount || 0), cartSubTotal)
    : 0;
  const baseAfterDiscount = Math.max(cartSubTotal - discountAmount, 0);
  const freeByRule =
    commerceSettings.freeShippingAbove > 0 && baseAfterDiscount >= commerceSettings.freeShippingAbove;
  const applyFirstOrderDiscount = isFirstOrder && commerceSettings.firstOrderFreeDelivery === true;

  const goMarketShipping =
    hasGoMarketItems && !applyFirstOrderDiscount && !freeByRule
      ? Math.round(Number(commerceSettings.goMarketShippingFee || 0))
      : 0;
  const goMarketBaseDelivery =
    hasGoMarketItems && !applyFirstOrderDiscount && !freeByRule
      ? Math.round(Number(commerceSettings.goMarketBaseDeliveryFee || 0))
      : 0;
  const goMarketDistanceDelivery =
    hasGoMarketItems && !applyFirstOrderDiscount && !freeByRule
      ? Math.round(Number((commerceSettings.goMarketDeliveryFeePerKm || 0) * distanceKm))
      : 0;
  const goMarketDelivery = goMarketBaseDelivery + goMarketDistanceDelivery;

  const normalShipping =
    hasNonGoMarketItems && !applyFirstOrderDiscount && !freeByRule
      ? Math.round(Number(commerceSettings.shippingFee || 0))
      : 0;
  const normalDelivery =
    hasNonGoMarketItems && !applyFirstOrderDiscount && !freeByRule
      ? Math.round(Number(commerceSettings.deliveryFee || 0))
      : 0;

  const totalShipping = goMarketShipping + normalShipping;
  const totalDelivery = goMarketDelivery + normalDelivery;
  const totalAmount = Math.max(baseAfterDiscount + totalShipping + totalDelivery, 0);
  const totalSavings = productSavings + discountAmount;

  const toggleInstruction = (label) => {
    setDeliveryInstructions((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label],
    );
  };

  const combinedDeliveryNote = useMemo(() => {
    const parts = [...deliveryInstructions];
    if (deliveryNote.trim()) parts.push(deliveryNote.trim());
    return parts.join(" • ");
  }, [deliveryInstructions, deliveryNote]);

  const buildOrderPayload = useCallback(
    (paymentId = "", payment_status = "COMPLETED") => ({
      userId: context?.userData?._id,
      products: checkoutItems,
      paymentId,
      payment_status,
      delivery_address: selectedAddress,
      couponCode,
      discountAmount,
      totalAmt: totalAmount,
      distanceKm: hasGoMarketItems ? distanceKm : 0,
      userLocation: hasGoMarketItems ? userData?.goMarketLocation : null,
      ...(combinedDeliveryNote ? { deliveryNote: combinedDeliveryNote } : {}),
      date: new Date().toLocaleString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
    }),
    [
      context?.userData?._id,
      checkoutItems,
      selectedAddress,
      couponCode,
      discountAmount,
      totalAmount,
      hasGoMarketItems,
      distanceKm,
      userData?.goMarketLocation,
      combinedDeliveryNote,
    ],
  );

  const cleanupAfterOrder = useCallback(async () => {
    localStorage.removeItem("couponCode");
    localStorage.removeItem("couponDiscount");
    localStorage.removeItem("couponFinalTotal");
    if (!isBuyNowCheckout && context?.userData?._id) {
      await deleteData(`/api/cart/emptyCart/${context.userData._id}`);
      await context?.getCartItems();
    }
  }, [isBuyNowCheckout, context]);

  const completeOrderWithCelebration = useCallback(
    async (res, paymentLabel, paymentId = "") => {
      if (celebrationActiveRef.current) return;
      celebrationActiveRef.current = true;
      triggerSuccessHaptics();

      const createdOrder = res?.order || res?.data || null;
      const selectedAddrObj =
        addressList.find((a) => String(a?._id) === String(selectedAddress)) || null;

      const snapshot = {
        orderId: String(createdOrder?._id || createdOrder?.orderId || ""),
        order: createdOrder,
        products: checkoutItems,
        totalAmount,
        subTotal: cartSubTotal,
        totalShipping,
        totalDelivery,
        discountAmount,
        couponCode,
        totalSavings,
        paymentMethod: paymentLabel,
        paymentId: paymentId || createdOrder?.paymentId || "",
        paymentStatus:
          createdOrder?.payment_status ||
          (paymentLabel === "Cash on Delivery" ? "CASH ON DELIVERY" : "COMPLETED"),
        deliveryAddress: selectedAddrObj,
        deliveryNote: combinedDeliveryNote,
        hasGoMarketItems,
        distanceKm: hasGoMarketItems ? distanceKm : 0,
        placedAt: new Date().toISOString(),
        isBuyNow: isBuyNowCheckout,
      };

      saveLastOrderSnapshot(snapshot);
      // Dismiss private loader immediately so the celebration overlay appears cleanly on top
      setIsLoading(false);
      context?.setGlobalLoading?.(false);
      setCelebrationData(snapshot);

      const waitMin = new Promise((resolve) => setTimeout(resolve, 1300));
      try {
        await Promise.allSettled([cleanupAfterOrder(), waitMin]);
      } finally {
        setIsLoading(false);
        context?.setGlobalLoading?.(false);
      }

      navigate("/order/success", {
        state: { ...snapshot, fromCheckout: true },
        replace: true,
      });
    },
    [
      addressList,
      selectedAddress,
      checkoutItems,
      totalAmount,
      cartSubTotal,
      totalShipping,
      totalDelivery,
      discountAmount,
      couponCode,
      totalSavings,
      combinedDeliveryNote,
      hasGoMarketItems,
      distanceKm,
      isBuyNowCheckout,
      cleanupAfterOrder,
      context,
      navigate,
    ],
  );

  const redirectToOrderFailure = useCallback(
    (reason, mode = "failed", methodLabel = "") => {
      triggerErrorHaptics();
      const failureInfo = {
        mode,
        reason: reason || (mode === "cancelled" ? "Payment was cancelled." : "We could not complete your order."),
        paymentMethod: methodLabel,
        totalAmount,
        itemCount: checkoutItems.length,
        isBuyNow: isBuyNowCheckout,
        occurredAt: new Date().toISOString(),
      };
      saveLastOrderFailure(failureInfo);
      setIsLoading(false);
      context?.setGlobalLoading?.(false);
      navigate(mode === "cancelled" ? "/order/cancel" : "/order/failed", {
        state: failureInfo,
      });
    },
    [totalAmount, checkoutItems.length, isBuyNowCheckout, context, navigate],
  );

  const ensureAddressSelected = () => {
    if (addressList.length === 0 || !selectedAddress) {
      context?.alertBox?.("error", "Please select or add a delivery address");
      return false;
    }
    return true;
  };

  // Razorpay Online Payment
  const handleRazorpayCheckout = () => {
    if (!ensureAddressSelected() || isLoading) return;
    if (!window.Razorpay) {
      context?.alertBox?.("error", "Payment gateway failed to load. Please refresh and try again.");
      return;
    }
    if (!VITE_APP_RAZORPAY_KEY_ID) {
      context?.alertBox?.("error", "Online payment is temporarily unavailable. Please use Cash on Delivery.");
      return;
    }

    setIsLoading(true);
    context?.setGlobalLoading?.({
      active: true,
      mode: "private",
      message: "Opening secure Razorpay checkout...",
    });

    const selectedAddrObj = addressList.find((a) => String(a?._id) === String(selectedAddress));
    const options = {
      key: VITE_APP_RAZORPAY_KEY_ID,
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      name: "ZeeDaddy",
      description: "ZeeDaddy Order Payment",
      prefill: {
        name: context?.userData?.name || "",
        email: context?.userData?.email || "",
        contact: String(selectedAddrObj?.mobile || context?.userData?.mobile || ""),
      },
      handler: async (response) => {
        try {
          const res = await postData(
            "/api/order/create",
            buildOrderPayload(response.razorpay_payment_id, "COMPLETED"),
          );
          if (res?.error === false) {
            await completeOrderWithCelebration(
              res,
              "Razorpay Online",
              response.razorpay_payment_id,
            );
          } else {
            redirectToOrderFailure(
              res?.message || "Order creation failed after payment.",
              "failed",
              "Razorpay Online",
            );
          }
        } catch {
          redirectToOrderFailure(
            "Network error while confirming your order.",
            "failed",
            "Razorpay Online",
          );
        }
      },
      modal: {
        ondismiss: () => {
          setIsLoading(false);
          context?.setGlobalLoading?.(false);
        },
      },
      theme: {
        color: "#7c3aed",
      },
    };

    try {
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        redirectToOrderFailure(
          resp?.error?.description || "Payment declined or failed.",
          "failed",
          "Razorpay Online",
        );
      });
      rzp.open();
    } catch {
      setIsLoading(false);
      context?.setGlobalLoading?.(false);
      context?.alertBox?.("error", "Could not open payment window");
    }
  };

  // Cash on Delivery
  const handleCodCheckout = async () => {
    if (!ensureAddressSelected() || isLoading) return;
    setIsLoading(true);
    context?.setGlobalLoading?.({
      active: true,
      mode: "private",
      message: "Placing your COD order...",
    });
    try {
      const res = await postData(
        "/api/order/create",
        buildOrderPayload("", "CASH ON DELIVERY"),
      );
      if (res?.error === false) {
        await completeOrderWithCelebration(res, "Cash on Delivery", "");
      } else {
        redirectToOrderFailure(
          res?.message || "Could not place Cash on Delivery order.",
          "failed",
          "Cash on Delivery",
        );
      }
    } catch {
      setIsLoading(false);
      context?.setGlobalLoading?.(false);
      context?.alertBox?.("error", "Network error. Please try again.");
    }
  };

  // PayPal Capture (only via shared postData/fetchDataFromApi — no raw VITE_API_URL!)
  const onApprovePaypal = useCallback(
    async (data) => {
      setIsLoading(true);
      context?.setGlobalLoading?.({
        active: true,
        mode: "private",
        message: "Confirming PayPal payment...",
      });
      try {
        const res = await postData("/api/order/capture-order-paypal", {
          ...buildOrderPayload(data.orderID, "COMPLETE"),
          paymentId: data.orderID,
        });
        await completeOrderWithCelebration(res, "PayPal", data.orderID);
      } catch {
        redirectToOrderFailure("PayPal payment capture failed.", "failed", "PayPal");
      }
    },
    [buildOrderPayload, completeOrderWithCelebration, redirectToOrderFailure, context],
  );

  // Load PayPal SDK lazily ONLY when user selects PayPal
  useEffect(() => {
    if (paymentMethod !== "paypal" || !VITE_APP_PAYPAL_CLIENT_ID) return;
    if (!checkoutItems.length || addressList.length === 0 || !selectedAddress) return;

    const renderButtons = () => {
      if (!window.paypal || !paypalContainerRef.current) return;
      paypalContainerRef.current.innerHTML = "";
      window.paypal
        .Buttons({
          createOrder: async () => {
            let convertedAmount = (totalAmount / 84).toFixed(2);
            try {
              const rateResp = await fetch(
                "https://v6.exchangerate-api.com/v6/8f85eea95dae9336b9ea3ce9/latest/INR",
              );
              const rateData = await rateResp.json();
              if (rateData?.result === "success" && rateData?.conversion_rates?.USD) {
                convertedAmount = (totalAmount * rateData.conversion_rates.USD).toFixed(2);
              }
            } catch {
              // fallback rate already set
            }
            const res = await fetchDataFromApi(
              `/api/order/create-order-paypal?userId=${encodeURIComponent(context?.userData?._id || "")}&totalAmount=${encodeURIComponent(convertedAmount)}`,
            );
            return res?.id;
          },
          onApprove: onApprovePaypal,
          onCancel: () =>
            redirectToOrderFailure(
              "You cancelled the PayPal payment before completing checkout.",
              "cancelled",
              "PayPal",
            ),
          onError: () =>
            redirectToOrderFailure("PayPal encountered an error.", "failed", "PayPal"),
        })
        .render(paypalContainerRef.current);
    };

    const existingScript = document.getElementById("zd-paypal-sdk");
    if (existingScript) {
      if (window.paypal) renderButtons();
      else existingScript.addEventListener("load", renderButtons, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = "zd-paypal-sdk";
    script.src = `https://www.paypal.com/sdk/js?client-id=${VITE_APP_PAYPAL_CLIENT_ID}&disable-funding=card`;
    script.async = true;
    script.onload = renderButtons;
    document.body.appendChild(script);
  }, [
    paymentMethod,
    checkoutItems.length,
    addressList.length,
    selectedAddress,
    totalAmount,
    context?.userData?._id,
    onApprovePaypal,
    redirectToOrderFailure,
    navigate,
  ]);

  const handlePrimaryAction = () => {
    if (paymentMethod === "online") handleRazorpayCheckout();
    else if (paymentMethod === "cod") handleCodCheckout();
  };

  const openAddAddress = () => {
    context?.setOpenAddressPanel(true);
    context?.setAddressMode("add");
  };

  const openEditAddress = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    context?.setOpenAddressPanel(true);
    context?.setAddressMode("edit");
    context?.setAddressId(id);
  };

  // Order Confirmed Celebration Overlay (with vibration + confetti before redirect)
  if (celebrationData) {
    return (
      <>
        <style>{CHECKOUT_STYLES}</style>
        <div className="zch-celeb-overlay" role="status" aria-live="polite">
          <div className="zch-celeb-card">
            <div className="zch-celeb-rainbow" />
            <div className="zch-celeb-stage">
              <span className="zch-celeb-ring r1" />
              <span className="zch-celeb-ring r2" />
              <span className="zch-celeb-ring r3" />

              {CELEBRATION_CONFETTI.map((c, idx) => (
                <span
                  key={idx}
                  className="zch-celeb-confetti"
                  style={{
                    "--ang": `${c.angle}deg`,
                    "--dist": `${c.dist}px`,
                    "--clr": c.color,
                    "--del": `${c.delay}s`,
                    "--rot": `${c.rot}deg`,
                  }}
                />
              ))}

              <div className="zch-celeb-circle">
                <svg viewBox="0 0 64 64" className="zch-celeb-svg" aria-hidden="true">
                  <path d="M17 33.5 L27.5 44 L47 21.5" className="zch-celeb-check" />
                </svg>
              </div>
            </div>

            <div className="zch-celeb-pill">
              <IoSparkles size={13} />
              <span>Order Confirmed!</span>
            </div>
            <h2 className="zch-celeb-title">Woohoo! Order Placed 🎉</h2>
            <p className="zch-celeb-sub">
              <strong>₹{formatInr(celebrationData.totalAmount)}</strong> •{" "}
              {celebrationData.paymentMethod}
            </p>
            <div className="zch-celeb-progress">
              <span className="zch-celeb-progress-bar" />
            </div>
            <span className="zch-celeb-redirect">Opening your order summary...</span>
          </div>
        </div>
      </>
    );
  }

  // Empty Checkout Guard
  if (checkoutItems.length === 0) {
    return (
      <>
        <style>{CHECKOUT_STYLES}</style>
        <section className="zch-page">
          <div className="zch-container">
            <div className="zch-empty-card">
              <div className="zch-accent-bar" />
              <div className="zch-empty-body">
                <div className="zch-empty-ico">
                  <IoBagHandleOutline />
                </div>
                <h2>Nothing to checkout yet</h2>
                <p>Add items to your cart first, then return here to complete your order.</p>
                <div className="zch-empty-btns">
                  <Link to="/cart" className="zch-cta-grad">
                    Go to Cart
                  </Link>
                  <Link to="/" className="zch-cta-sec">
                    Browse Products
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <style>{CHECKOUT_STYLES}</style>
      <section className="zch-page">
        <div className="zch-container">
          {/* Top Progress Stepper Card */}
          <div className="zch-hero-card">
            <div className="zch-accent-bar" />
            <div className="zch-hero-inner">
              <div className="zch-stepper">
                <Link to="/cart" className="zch-step done">
                  <span className="zch-step-dot">
                    <IoCheckmarkCircle size={15} />
                  </span>
                  <span>Cart</span>
                </Link>
                <span className="zch-step-line filled" />
                <div className="zch-step current">
                  <span className="zch-step-dot">2</span>
                  <span>Address & Payment</span>
                </div>
                <span className="zch-step-line" />
                <div className="zch-step">
                  <span className="zch-step-dot">3</span>
                  <span>Confirmed</span>
                </div>
              </div>

              <div className="zch-status-pills">
                <span className="zch-pill zch-p-indigo">
                  {totalUnits} {totalUnits === 1 ? "unit" : "units"}
                </span>
                {isBuyNowCheckout && (
                  <span className="zch-pill zch-p-pink">
                    <IoFlashOutline size={11} /> Buy Now Express
                  </span>
                )}
                {hasGoMarketItems && (
                  <span className="zch-pill zch-p-violet">
                    <IoFlashOutline size={11} /> Go Market 15m
                  </span>
                )}
                {isMixedCart && <span className="zch-pill zch-p-amber">Mixed Cart</span>}
                {applyFirstOrderDiscount && (
                  <span className="zch-pill zch-p-emerald">
                    <IoGiftOutline size={11} /> 1st Order FREE Delivery
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="zch-grid">
            {/* ── LEFT COLUMN ── */}
            <div className="zch-left">
              {/* Card 1: Delivery Address */}
              <div className="zch-card">
                <div className="zch-card-head">
                  <div className="zch-card-title-wrap">
                    <span className="zch-head-ico zch-hi-violet">
                      <IoLocationOutline />
                    </span>
                    <div>
                      <h2 className="zch-card-title">Delivery Address</h2>
                      <p className="zch-card-sub">Choose where your order should arrive</p>
                    </div>
                  </div>

                  {addressList.length > 0 && (
                    <button type="button" className="zch-add-addr-btn" onClick={openAddAddress}>
                      <IoAdd size={15} />
                      <span>Add New</span>
                    </button>
                  )}
                </div>

                {addressList.length > 0 ? (
                  <div className="zch-addr-list">
                    {addressList.map((address) => {
                      const isSel = String(selectedAddress) === String(address?._id);
                      const cleanAddr = formatCleanAddress(address);
                      const phoneDisplay = formatPhone(address?.mobile || userData?.mobile);

                      return (
                        <div
                          key={address?._id}
                          role="radio"
                          aria-checked={isSel}
                          tabIndex={0}
                          className={`zch-addr-card ${isSel ? "selected" : ""}`}
                          onClick={() => setSelectedAddress(address?._id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedAddress(address?._id);
                            }
                          }}
                        >
                          <div className="zch-radio-dot">
                            {isSel && <span className="zch-radio-inner" />}
                          </div>

                          <div className="zch-addr-info">
                            <div className="zch-addr-badges">
                              <span className="zch-type-badge">
                                {address?.addressType || "Home"}
                              </span>
                              {isSel && (
                                <span className="zch-sel-badge">
                                  <IoCheckmarkCircle size={12} /> Delivering Here
                                </span>
                              )}
                            </div>
                            <h3 className="zch-addr-name">{userData?.name || "Recipient"}</h3>
                            <p className="zch-addr-text">{cleanAddr}</p>
                            {phoneDisplay && <span className="zch-addr-phone">{phoneDisplay}</span>}
                          </div>

                          <button
                            type="button"
                            className="zch-edit-btn"
                            onClick={(e) => openEditAddress(e, address?._id)}
                          >
                            <IoPencilOutline size={13} />
                            <span>Edit</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="zch-no-addr">
                    <div className="zch-no-addr-ico">
                      <IoLocationOutline />
                    </div>
                    <h3>No saved address found</h3>
                    <p>Add a delivery address so we can deliver your order right to your doorstep.</p>
                    <button type="button" className="zch-cta-grad" onClick={openAddAddress}>
                      <IoAdd size={16} />
                      <span>Add Delivery Address</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Card 2: Delivery Estimate & Instructions */}
              <div className="zch-card">
                <div className="zch-card-head">
                  <div className="zch-card-title-wrap">
                    <span className="zch-head-ico zch-hi-cyan">
                      <IoFlashOutline />
                    </span>
                    <div>
                      <h2 className="zch-card-title">Delivery Details</h2>
                      <p className="zch-card-sub">Estimated arrival & doorstep preferences</p>
                    </div>
                  </div>
                </div>

                <div className="zch-eta-grid">
                  {hasGoMarketItems && (
                    <div className="zch-eta-box zch-eta-gm">
                      <IoFlashOutline className="zch-eta-ico" />
                      <div>
                        <strong>Go Market Express • ~15–30 mins</strong>
                        <span>
                          {goMarketItems.length} item(s)
                          {distanceKm > 0 ? ` • ${distanceKm.toFixed(1)} km away` : ""}
                        </span>
                      </div>
                    </div>
                  )}
                  {hasNonGoMarketItems && (
                    <div className="zch-eta-box zch-eta-std">
                      <IoCubeOutline className="zch-eta-ico" />
                      <div>
                        <strong>Standard Delivery • Est. 2–4 days</strong>
                        <span>{nonGoMarketItems.length} item(s) • Tracked doorstep shipping</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="zch-instr-wrap">
                  <span className="zch-instr-label">
                    <IoChatbubbleEllipsesOutline size={13} /> Delivery instructions (optional)
                  </span>
                  <div className="zch-instr-chips">
                    {DELIVERY_INSTRUCTIONS.map((label) => {
                      const active = deliveryInstructions.includes(label);
                      return (
                        <button
                          key={label}
                          type="button"
                          className={`zch-instr-chip ${active ? "active" : ""}`}
                          onClick={() => toggleInstruction(label)}
                        >
                          {active && <IoCheckmarkCircle size={12} />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    placeholder="Add a custom note for the rider (e.g. near red gate)"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    maxLength={140}
                    className="zch-note-input"
                  />
                </div>
              </div>

              {/* Card 3: Payment Method Selector */}
              <div className="zch-card">
                <div className="zch-card-head">
                  <div className="zch-card-title-wrap">
                    <span className="zch-head-ico zch-hi-pink">
                      <IoCardOutline />
                    </span>
                    <div>
                      <h2 className="zch-card-title">Payment Method</h2>
                      <p className="zch-card-sub">Select your preferred way to pay securely</p>
                    </div>
                  </div>
                </div>

                <div className="zch-pay-list">
                  {/* Razorpay Online */}
                  <div
                    role="radio"
                    aria-checked={paymentMethod === "online"}
                    tabIndex={0}
                    className={`zch-pay-card ${paymentMethod === "online" ? "selected" : ""}`}
                    onClick={() => setPaymentMethod("online")}
                  >
                    <div className="zch-radio-dot">
                      {paymentMethod === "online" && <span className="zch-radio-inner" />}
                    </div>
                    <div className="zch-pay-ico zch-pi-online">
                      <IoCardOutline />
                    </div>
                    <div className="zch-pay-meta">
                      <div className="zch-pay-title-row">
                        <strong>Pay Online (Razorpay)</strong>
                        <span className="zch-rec-pill">RECOMMENDED</span>
                      </div>
                      <span>UPI, Debit/Credit Cards, NetBanking & Wallets</span>
                    </div>
                  </div>

                  {/* Cash on Delivery */}
                  <div
                    role="radio"
                    aria-checked={paymentMethod === "cod"}
                    tabIndex={0}
                    className={`zch-pay-card ${paymentMethod === "cod" ? "selected" : ""}`}
                    onClick={() => setPaymentMethod("cod")}
                  >
                    <div className="zch-radio-dot">
                      {paymentMethod === "cod" && <span className="zch-radio-inner" />}
                    </div>
                    <div className="zch-pay-ico zch-pi-cod">
                      <IoCashOutline />
                    </div>
                    <div className="zch-pay-meta">
                      <div className="zch-pay-title-row">
                        <strong>Cash on Delivery</strong>
                      </div>
                      <span>Pay easily with Cash or UPI when your order arrives</span>
                    </div>
                  </div>

                  {/* PayPal (only if configured) */}
                  {Boolean(VITE_APP_PAYPAL_CLIENT_ID) && (
                    <div
                      role="radio"
                      aria-checked={paymentMethod === "paypal"}
                      tabIndex={0}
                      className={`zch-pay-card ${paymentMethod === "paypal" ? "selected" : ""}`}
                      onClick={() => setPaymentMethod("paypal")}
                    >
                      <div className="zch-radio-dot">
                        {paymentMethod === "paypal" && <span className="zch-radio-inner" />}
                      </div>
                      <div className="zch-pay-ico zch-pi-paypal">
                        <IoGlobeOutline />
                      </div>
                      <div className="zch-pay-meta">
                        <div className="zch-pay-title-row">
                          <strong>PayPal</strong>
                        </div>
                        <span>Fast & secure international PayPal checkout</span>
                      </div>
                    </div>
                  )}
                </div>

                {paymentMethod === "paypal" && Boolean(VITE_APP_PAYPAL_CLIENT_ID) && (
                  <div
                    className={`zch-paypal-wrap ${addressList.length === 0 ? "is-disabled" : ""}`}
                    ref={paypalContainerRef}
                    id="paypal-button-container"
                  />
                )}
              </div>
            </div>

            {/* ── RIGHT COLUMN (Order Summary + Coupons) ── */}
            <aside className="zch-right">
              <div className="zch-summary-card">
                <div className="zch-accent-bar" />
                <div className="zch-summary-body">
                  {/* Items Review */}
                  <div className="zch-sum-head">
                    <h3>Your Order</h3>
                    {!isBuyNowCheckout && (
                      <Link to="/cart" className="zch-edit-cart-link">
                        Edit Cart
                      </Link>
                    )}
                  </div>

                  <div className="zch-order-scroll">
                    {checkoutItems.map((item, idx) => {
                      const isGm = goMarketItems.includes(item);
                      const qty = Math.max(1, Number(item?.quantity || 1));
                      const lineTotal = Number(item?.price || 0) * qty;
                      return (
                        <div className="zch-order-item" key={item?._id || item?.productId || idx}>
                          <div className="zch-oi-thumb">
                            <img src={item?.image} alt={item?.productTitle || "Product"} />
                            <span className="zch-oi-qty">×{qty}</span>
                          </div>
                          <div className="zch-oi-info">
                            <span className="zch-oi-title">{item?.productTitle}</span>
                            <div className="zch-oi-meta">
                              {isGm && (
                                <span className="zch-oi-gm">
                                  <IoFlashOutline size={10} /> Go Market
                                </span>
                              )}
                              {item?.size && <span className="zch-oi-var">{item.size}</span>}
                              {item?.color && <span className="zch-oi-var">{item.color}</span>}
                            </div>
                          </div>
                          <span className="zch-oi-price">₹{formatInr(lineTotal)}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="zch-divider" />

                  {/* Smart Coupons */}
                  <div className="zch-coupon-sec">
                    <div className="zch-sec-head">
                      <IoPricetagOutline className="zch-sec-ico" />
                      <span>Coupons & Offers</span>
                      {availableCoupons.length > 0 && (
                        <span className="zch-count-chip">{availableCoupons.length} available</span>
                      )}
                    </div>

                    <div className="zch-coupon-row">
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
                        className="zch-coupon-input"
                      />
                      <button
                        type="button"
                        className="zch-coupon-apply-btn"
                        disabled={Boolean(applyingCouponCode)}
                        onClick={() => applyCoupon()}
                      >
                        {applyingCouponCode &&
                        applyingCouponCode === couponInput.trim().toUpperCase() ? (
                          <CircularProgress size={14} color="inherit" />
                        ) : (
                          "Apply"
                        )}
                      </button>
                    </div>

                    {couponSummary.message && (
                      <div className={`zch-coupon-msg ${couponSummary.isValid ? "ok" : "err"}`}>
                        {couponSummary.isValid ? (
                          <IoCheckmarkCircle size={15} />
                        ) : (
                          <IoAlertCircle size={15} />
                        )}
                        <span>{couponSummary.message}</span>
                        {couponCode && (
                          <button
                            type="button"
                            className="zch-coupon-rm"
                            onClick={removeCoupon}
                            aria-label="Remove coupon"
                          >
                            <IoCloseCircle size={16} />
                          </button>
                        )}
                      </div>
                    )}

                    {availableCoupons.length > 0 && (
                      <div className="zch-coupons-list">
                        {availableCoupons.map((c) => {
                          const codeUpper = String(c.code || "").toUpperCase();
                          const minAmt = Number(c.minOrderAmount || 0);
                          const locked = minAmt > cartSubTotal;
                          const isApplied = couponCode === codeUpper && couponSummary.isValid;
                          const isBest = !locked && codeUpper === bestCouponCode;
                          const discText =
                            c.type === "percentage"
                              ? `${c.value || 0}% OFF${c.maxDiscountAmount ? ` (up to ₹${formatInr(c.maxDiscountAmount)})` : ""}`
                              : `₹${formatInr(c.value || 0)} OFF`;

                          return (
                            <div
                              key={c._id || codeUpper}
                              className={`zch-ticket ${locked ? "locked" : ""} ${isApplied ? "applied" : ""}`}
                            >
                              <div className="zch-ticket-top">
                                <span className="zch-ticket-code">{codeUpper}</span>
                                <div>
                                  {isBest && !isApplied && (
                                    <span className="zch-best-tag">BEST VALUE</span>
                                  )}
                                  {isApplied && <span className="zch-applied-tag">APPLIED</span>}
                                </div>
                              </div>
                              <p className="zch-ticket-title">{c.title || `Save ${discText}`}</p>
                              <div className="zch-ticket-foot">
                                <span className="zch-ticket-hint">
                                  {locked
                                    ? `Add ₹${formatInr(minAmt - cartSubTotal)} more to unlock`
                                    : discText}
                                </span>
                                <button
                                  type="button"
                                  className={`zch-ticket-btn ${isApplied ? "is-rm" : ""}`}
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

                  <div className="zch-divider" />

                  {/* Price Details */}
                  <h3 className="zch-price-head">Price Details</h3>
                  <div className="zch-price-rows">
                    {productSavings > 0 && (
                      <>
                        <div className="zch-pr">
                          <span>Total MRP</span>
                          <span>₹{formatInr(totalMrp)}</span>
                        </div>
                        <div className="zch-pr green">
                          <span>MRP Discount</span>
                          <span>-₹{formatInr(productSavings)}</span>
                        </div>
                      </>
                    )}
                    <div className="zch-pr">
                      <span>Subtotal</span>
                      <span className="zch-bold">₹{formatInr(cartSubTotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="zch-pr green">
                        <span>
                          Coupon <strong className="zch-mini-code">{couponCode}</strong>
                        </span>
                        <span>-₹{formatInr(discountAmount)}</span>
                      </div>
                    )}
                    <div className="zch-pr">
                      <span>Shipping Fee</span>
                      <span className={totalShipping === 0 ? "zch-free" : ""}>
                        {totalShipping === 0 ? "FREE" : `₹${formatInr(totalShipping)}`}
                      </span>
                    </div>
                    <div className="zch-pr">
                      <span>
                        Delivery Fee
                        {hasGoMarketItems && distanceKm > 0
                          ? ` (${distanceKm.toFixed(1)} km)`
                          : ""}
                      </span>
                      <span className={totalDelivery === 0 ? "zch-free" : ""}>
                        {totalDelivery === 0 ? "FREE" : `₹${formatInr(totalDelivery)}`}
                      </span>
                    </div>
                  </div>

                  {(applyFirstOrderDiscount || freeByRule) && (
                    <div className="zch-free-banner">
                      <IoGiftOutline size={14} />
                      <span>
                        {applyFirstOrderDiscount
                          ? "First Order Special — Shipping & Delivery FREE!"
                          : "FREE Shipping & Delivery applied!"}
                      </span>
                    </div>
                  )}

                  <div className="zch-divider" />

                  <div className="zch-total-row">
                    <span>Payable Total</span>
                    <span className="zch-total-val">₹{formatInr(totalAmount)}</span>
                  </div>

                  {totalSavings > 0 && (
                    <div className="zch-savings-box">
                      <IoSparkles size={14} />
                      <span>
                        Total savings on this order: <strong>₹{formatInr(totalSavings)}</strong>
                      </span>
                    </div>
                  )}

                  {paymentMethod !== "paypal" && (
                    <button
                      type="button"
                      className={`zch-pay-btn ${paymentMethod === "cod" ? "is-cod" : ""}`}
                      disabled={isLoading}
                      onClick={handlePrimaryAction}
                    >
                      {isLoading ? (
                        <>
                          <CircularProgress size={17} color="inherit" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <BsFillBagCheckFill size={16} />
                          <span>
                            {paymentMethod === "cod"
                              ? `Place COD Order • ₹${formatInr(totalAmount)}`
                              : `Pay ₹${formatInr(totalAmount)} Online`}
                          </span>
                          <IoArrowForward size={16} />
                        </>
                      )}
                    </button>
                  )}

                  <div className="zch-trust">
                    <span>
                      <IoLockClosedOutline size={12} /> 256-Bit SSL
                    </span>
                    <span>
                      <IoShieldCheckmarkOutline size={12} /> Verified
                    </span>
                    <span>
                      <IoRefreshOutline size={12} /> Easy Returns
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>

        {/* Mobile Sticky Bottom Checkout Bar */}
        {paymentMethod !== "paypal" && (
          <div className="zch-mobile-bar">
            <div className="zch-mb-left">
              <span className="zch-mb-total">₹{formatInr(totalAmount)}</span>
              <span className="zch-mb-sub">
                {totalSavings > 0
                  ? `Save ₹${formatInr(totalSavings)}`
                  : paymentMethod === "cod"
                    ? "Cash on Delivery"
                    : "Razorpay Online"}
              </span>
            </div>
            <button
              type="button"
              className={`zch-mb-btn ${paymentMethod === "cod" ? "is-cod" : ""}`}
              disabled={isLoading}
              onClick={handlePrimaryAction}
            >
              {isLoading ? (
                <CircularProgress size={15} color="inherit" />
              ) : (
                <>
                  <span>{paymentMethod === "cod" ? "Place Order" : "Pay Now"}</span>
                  <IoArrowForward size={14} />
                </>
              )}
            </button>
          </div>
        )}
      </section>
    </>
  );
};

const CHECKOUT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  .zch-page {
    min-height: calc(100vh - 80px);
    padding: 1.25rem 0 5.5rem;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    background:
      radial-gradient(circle at 8% 12%, rgba(124, 58, 237, 0.08), transparent 36%),
      radial-gradient(circle at 92% 16%, rgba(236, 72, 153, 0.08), transparent 38%),
      radial-gradient(circle at 50% 90%, rgba(16, 185, 129, 0.07), transparent 40%),
      #f8f7fc;
  }
  .zch-page * { box-sizing: border-box; font-family: inherit; }
  .zch-container { max-width: 1220px; margin: 0 auto; padding: 0 16px; }

  .zch-accent-bar {
    height: 4px; width: 100%;
    background: linear-gradient(90deg, #FF6B2B 0%, #EC4899 28%, #7C3AED 56%, #06B6D4 82%, #10B981 100%);
  }

  /* Hero Progress Bar */
  .zch-hero-card {
    background: #fff; border-radius: 6px; overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 6px 22px rgba(76, 29, 149, 0.06);
    margin-bottom: 18px;
  }
  .zch-hero-inner {
    padding: 13px 18px;
    display: flex; align-items: center; justify-content: space-between;
    gap: 14px; flex-wrap: wrap;
  }
  .zch-stepper { display: flex; align-items: center; gap: 8px; }
  .zch-step {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 12.5px; font-weight: 700; color: #94a3b8; text-decoration: none; white-space: nowrap;
  }
  .zch-step-dot {
    width: 24px; height: 24px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    background: #f1f5f9; border: 1px solid #e2e8f0; font-size: 11px; font-weight: 800; color: #64748b;
  }
  .zch-step.done { color: #059669; }
  .zch-step.done .zch-step-dot { background: #dcfce7; border-color: #86efac; color: #059669; }
  .zch-step.current { color: #4c1d95; }
  .zch-step.current .zch-step-dot {
    background: linear-gradient(135deg, #FF6B2B, #EC4899, #7C3AED);
    border-color: transparent; color: #fff;
    box-shadow: 0 3px 10px rgba(236, 72, 153, 0.3);
  }
  .zch-step-line { width: 32px; height: 2.5px; border-radius: 99px; background: #e2e8f0; }
  .zch-step-line.filled { background: linear-gradient(90deg, #10b981, #7c3aed); }

  .zch-status-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .zch-pill {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3.5px 9px; border-radius: 99px; font-size: 11px; font-weight: 700;
  }
  .zch-p-indigo  { background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; }
  .zch-p-pink    { background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8; }
  .zch-p-violet  { background: #f5f3ff; color: #6d28d9; border: 1px solid #ddd6fe; }
  .zch-p-amber   { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
  .zch-p-emerald { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }

  /* Grid */
  .zch-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 410px;
    gap: 20px;
    align-items: start;
  }
  .zch-left { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .zch-right { position: sticky; top: 82px; }

  /* Left Cards */
  .zch-card {
    background: #fff; border-radius: 6px; padding: 18px;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 6px 22px rgba(15, 23, 42, 0.05);
  }
  .zch-card-head {
    display: flex; align-items: center; justify-content: space-between;
    gap: 12px; margin-bottom: 14px; flex-wrap: wrap;
  }
  .zch-card-title-wrap { display: flex; align-items: center; gap: 11px; }
  .zch-head-ico {
    width: 38px; height: 38px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 19px; flex-shrink: 0;
  }
  .zch-hi-violet { background: linear-gradient(135deg, #6366f1, #8b5cf6); box-shadow: 0 4px 12px rgba(124, 58, 237, 0.25); }
  .zch-hi-cyan   { background: linear-gradient(135deg, #06b6d4, #2563eb); box-shadow: 0 4px 12px rgba(6, 182, 212, 0.25); }
  .zch-hi-pink   { background: linear-gradient(135deg, #FF6B2B, #EC4899); box-shadow: 0 4px 12px rgba(236, 72, 153, 0.25); }
  .zch-card-title { margin: 0; font-size: 1.05rem; font-weight: 800; color: #0f172a; line-height: 1.2; }
  .zch-card-sub { margin: 2px 0 0; font-size: 11.5px; color: #64748b; }

  .zch-add-addr-btn {
    display: inline-flex; align-items: center; gap: 4px;
    height: 34px; padding: 0 12px; border: none; border-radius: 6px;
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #fff; font-size: 12px; font-weight: 700; cursor: pointer;
    box-shadow: 0 4px 12px rgba(79, 70, 229, 0.24);
  }

  /* Address Cards */
  .zch-addr-list { display: flex; flex-direction: column; gap: 10px; }
  .zch-addr-card {
    display: flex; align-items: flex-start; gap: 12px; padding: 14px;
    border-radius: 6px; border: 1.5px solid #e2e8f0; background: #f8fafc;
    cursor: pointer; transition: all 0.18s ease; position: relative;
  }
  .zch-addr-card:hover { border-color: #c4b5fd; background: #faf8ff; }
  .zch-addr-card.selected {
    border-color: #7c3aed;
    background: linear-gradient(135deg, #f5f3ff 0%, #fdf2f8 100%);
    box-shadow: 0 6px 18px rgba(124, 58, 237, 0.11);
  }
  .zch-radio-dot {
    width: 19px; height: 19px; border-radius: 50%; margin-top: 2px;
    border: 2px solid #94a3b8; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .zch-addr-card.selected .zch-radio-dot,
  .zch-pay-card.selected .zch-radio-dot { border-color: #7c3aed; }
  .zch-radio-inner { width: 9px; height: 9px; border-radius: 50%; background: linear-gradient(135deg, #FF6B2B, #EC4899, #7C3AED); }

  .zch-addr-info { flex: 1; min-width: 0; }
  .zch-addr-badges { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; flex-wrap: wrap; }
  .zch-type-badge {
    font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em;
    color: #4c1d95; background: #ede9fe; padding: 2px 7px; border-radius: 4px;
  }
  .zch-sel-badge {
    display: inline-flex; align-items: center; gap: 3px;
    font-size: 10px; font-weight: 800; color: #047857;
    background: #d1fae5; padding: 2px 7px; border-radius: 99px;
  }
  .zch-addr-name { margin: 0 0 3px; font-size: 0.94rem; font-weight: 800; color: #0f172a; }
  .zch-addr-text { margin: 0 0 6px; font-size: 0.82rem; color: #475569; line-height: 1.45; }
  .zch-addr-phone {
    display: inline-block; font-size: 11.5px; font-weight: 700; color: #1e293b;
    background: #fff; border: 1px solid #e2e8f0; padding: 2px 8px; border-radius: 4px;
  }
  .zch-edit-btn {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 5px 10px; border-radius: 5px; border: 1px solid #ddd6fe;
    background: #fff; color: #6d28d9; font-size: 11.5px; font-weight: 700; cursor: pointer;
    flex-shrink: 0;
  }
  .zch-edit-btn:hover { background: #7c3aed; color: #fff; border-color: #7c3aed; }

  .zch-no-addr {
    padding: 28px 18px; text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: 8px;
    background: #faf8ff; border: 1.5px dashed #c4b5fd; border-radius: 6px;
  }
  .zch-no-addr-ico {
    width: 52px; height: 52px; border-radius: 6px;
    background: linear-gradient(135deg, #6366f1, #ec4899);
    color: #fff; font-size: 24px; display: flex; align-items: center; justify-content: center;
  }
  .zch-no-addr h3 { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; }
  .zch-no-addr p { margin: 0 0 6px; font-size: 0.82rem; color: #64748b; max-width: 300px; }

  /* ETA & Instructions */
  .zch-eta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 14px; }
  .zch-eta-box {
    display: flex; align-items: center; gap: 10px; padding: 11px 13px; border-radius: 6px;
  }
  .zch-eta-box strong { display: block; font-size: 12.5px; font-weight: 800; color: #0f172a; }
  .zch-eta-box span { display: block; font-size: 11px; color: #475569; margin-top: 2px; }
  .zch-eta-ico { font-size: 20px; flex-shrink: 0; }
  .zch-eta-gm { background: linear-gradient(135deg, #eef2ff, #f5f3ff); border: 1px solid #c7d2fe; }
  .zch-eta-gm .zch-eta-ico { color: #6d28d9; }
  .zch-eta-std { background: linear-gradient(135deg, #ecfeff, #f0fdf4); border: 1px solid #a5f3fc; }
  .zch-eta-std .zch-eta-ico { color: #0891b2; }

  .zch-instr-wrap { display: flex; flex-direction: column; gap: 8px; }
  .zch-instr-label { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 700; color: #475569; }
  .zch-instr-chips { display: flex; flex-wrap: wrap; gap: 7px; }
  .zch-instr-chip {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 5px 11px; border-radius: 99px;
    border: 1px solid #e2e8f0; background: #f8fafc;
    font-size: 11.5px; font-weight: 600; color: #334155; cursor: pointer;
    transition: all 0.15s ease;
  }
  .zch-instr-chip.active {
    background: linear-gradient(135deg, #7c3aed, #ec4899);
    border-color: transparent; color: #fff;
  }
  .zch-note-input {
    width: 100%; height: 38px; padding: 0 12px; border-radius: 6px;
    border: 1.5px solid #e2e8f0; background: #f8fafc;
    font-size: 12.5px; color: #0f172a; outline: none;
  }
  .zch-note-input:focus { border-color: #7c3aed; background: #fff; }

  /* Payment Cards */
  .zch-pay-list { display: flex; flex-direction: column; gap: 10px; }
  .zch-pay-card {
    display: flex; align-items: center; gap: 12px; padding: 13px 14px;
    border-radius: 6px; border: 1.5px solid #e2e8f0; background: #f8fafc;
    cursor: pointer; transition: all 0.18s ease;
  }
  .zch-pay-card:hover { border-color: #c4b5fd; background: #faf8ff; }
  .zch-pay-card.selected {
    border-color: #7c3aed;
    background: linear-gradient(135deg, #f5f3ff 0%, #fff7ed 100%);
    box-shadow: 0 6px 16px rgba(124, 58, 237, 0.1);
  }
  .zch-pay-ico {
    width: 40px; height: 40px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 20px; flex-shrink: 0;
  }
  .zch-pi-online { background: linear-gradient(135deg, #FF6B2B, #EC4899, #7C3AED); }
  .zch-pi-cod    { background: linear-gradient(135deg, #10b981, #0d9488); }
  .zch-pi-paypal { background: linear-gradient(135deg, #2563eb, #06b6d4); }
  .zch-pay-meta { flex: 1; min-width: 0; }
  .zch-pay-title-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
  .zch-pay-meta strong { font-size: 0.9rem; font-weight: 800; color: #0f172a; }
  .zch-pay-meta span { font-size: 11.5px; color: #64748b; display: block; margin-top: 2px; }
  .zch-rec-pill {
    font-size: 8.5px; font-weight: 800; letter-spacing: 0.05em;
    color: #fff !important; margin-top: 0 !important;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    padding: 2px 6px; border-radius: 99px;
  }
  .zch-paypal-wrap { margin-top: 12px; }
  .zch-paypal-wrap.is-disabled { opacity: 0.45; pointer-events: none; }

  /* Summary Card */
  .zch-summary-card {
    background: #fff; border-radius: 6px; overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 12px 32px rgba(76, 29, 149, 0.1);
  }
  .zch-summary-body { padding: 18px; }
  .zch-sum-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .zch-sum-head h3 { margin: 0; font-size: 1.05rem; font-weight: 800; color: #0f172a; }
  .zch-edit-cart-link { font-size: 12px; font-weight: 700; color: #7c3aed; text-decoration: none; }

  .zch-order-scroll { max-height: 230px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-right: 4px; }
  .zch-order-item { display: flex; align-items: center; gap: 10px; }
  .zch-oi-thumb {
    position: relative; width: 48px; height: 48px; border-radius: 6px;
    overflow: hidden; background: #f1f5f9; border: 1px solid #e2e8f0; flex-shrink: 0;
  }
  .zch-oi-thumb img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
  .zch-oi-qty {
    position: absolute; bottom: 1px; right: 1px;
    background: rgba(15, 23, 42, 0.85); color: #fff;
    font-size: 9px; font-weight: 800; padding: 1px 4px; border-radius: 4px;
  }
  .zch-oi-info { flex: 1; min-width: 0; }
  .zch-oi-title {
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    font-size: 12px; font-weight: 700; color: #0f172a; line-height: 1.25;
  }
  .zch-oi-meta { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
  .zch-oi-gm {
    display: inline-flex; align-items: center; gap: 2px;
    font-size: 9.5px; font-weight: 700; color: #6d28d9; background: #ede9fe; padding: 1px 5px; border-radius: 4px;
  }
  .zch-oi-var { font-size: 9.5px; font-weight: 600; color: #475569; background: #f1f5f9; padding: 1px 5px; border-radius: 4px; }
  .zch-oi-price { font-size: 12.5px; font-weight: 800; color: #0f172a; flex-shrink: 0; }

  .zch-divider { height: 1px; background: #f1f5f9; margin: 13px 0; }

  /* Coupons */
  .zch-sec-head { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 800; color: #0f172a; margin-bottom: 9px; }
  .zch-sec-ico { color: #ec4899; font-size: 15px; }
  .zch-count-chip { margin-left: auto; font-size: 10px; font-weight: 700; color: #be185d; background: #fdf2f8; border: 1px solid #fbcfe8; padding: 2px 7px; border-radius: 99px; }

  .zch-coupon-row { display: flex; gap: 8px; }
  .zch-coupon-input {
    flex: 1; min-width: 0; height: 38px; padding: 0 11px; border-radius: 6px;
    border: 1.5px solid #cbd5e1; background: #f8fafc;
    font-size: 12.5px; font-weight: 700; letter-spacing: 0.04em; outline: none;
  }
  .zch-coupon-input:focus { border-color: #7c3aed; background: #fff; }
  .zch-coupon-apply-btn {
    height: 38px; padding: 0 14px; min-width: 68px; border: none; border-radius: 6px;
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #fff; font-size: 12px; font-weight: 800; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .zch-coupon-msg {
    display: flex; align-items: center; gap: 6px; margin-top: 8px;
    padding: 7px 10px; border-radius: 5px; font-size: 11.5px; font-weight: 700;
  }
  .zch-coupon-msg.ok { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .zch-coupon-msg.err { background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; }
  .zch-coupon-rm { margin-left: auto; border: none; background: transparent; color: inherit; cursor: pointer; display: flex; }

  .zch-coupons-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; max-height: 200px; overflow-y: auto; }
  .zch-ticket {
    padding: 9px 11px; border-radius: 6px;
    border: 1.5px dashed #c4b5fd; background: linear-gradient(135deg, #faf5ff, #fff7ed);
  }
  .zch-ticket.locked { opacity: 0.6; border-color: #cbd5e1; background: #f8fafc; }
  .zch-ticket.applied { border-style: solid; border-color: #10b981; background: #ecfdf5; }
  .zch-ticket-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px; }
  .zch-ticket-code { font-size: 10.5px; font-weight: 800; color: #4c1d95; background: #fff; border: 1px solid #ddd6fe; padding: 1.5px 6px; border-radius: 5px; }
  .zch-best-tag { font-size: 8px; font-weight: 800; color: #fff; background: linear-gradient(135deg, #FF6B2B, #EC4899); padding: 2px 6px; border-radius: 99px; }
  .zch-applied-tag { font-size: 8px; font-weight: 800; color: #fff; background: #10b981; padding: 2px 6px; border-radius: 99px; }
  .zch-ticket-title { margin: 0 0 5px; font-size: 11.5px; font-weight: 700; color: #1e293b; }
  .zch-ticket-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .zch-ticket-hint { font-size: 10px; font-weight: 600; color: #64748b; }
  .zch-ticket-btn {
    border: none; border-radius: 4px; padding: 3.5px 10px;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    color: #fff; font-size: 10.5px; font-weight: 800; cursor: pointer;
  }
  .zch-ticket-btn.is-rm { background: #fff; color: #e11d48; border: 1px solid #fecdd3; }

  /* Price Details */
  .zch-price-head { margin: 0 0 9px; font-size: 13.5px; font-weight: 800; color: #0f172a; }
  .zch-price-rows { display: flex; flex-direction: column; gap: 7px; }
  .zch-pr { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; color: #475569; }
  .zch-pr.green { color: #059669; font-weight: 700; }
  .zch-bold { font-weight: 700; color: #0f172a; }
  .zch-mini-code { font-size: 9.5px; background: #d1fae5; color: #047857; padding: 1px 5px; border-radius: 4px; }
  .zch-free { font-size: 11px; font-weight: 800; color: #059669; background: #d1fae5; padding: 1.5px 7px; border-radius: 99px; }

  .zch-free-banner {
    margin-top: 9px; padding: 7px 10px; border-radius: 6px;
    display: flex; align-items: center; gap: 6px;
    background: #ecfdf5; border: 1px solid #a7f3d0;
    color: #047857; font-size: 11.5px; font-weight: 700;
  }

  .zch-total-row { display: flex; align-items: center; justify-content: space-between; font-size: 15px; font-weight: 800; color: #0f172a; }
  .zch-total-val {
    font-size: 1.4rem;
    background: linear-gradient(90deg, #4c1d95, #ec4899);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  }

  .zch-savings-box {
    margin-top: 10px; padding: 8px 11px; border-radius: 6px;
    display: flex; align-items: center; gap: 6px;
    background: linear-gradient(90deg, #ecfdf5, #ecfeff); border: 1px solid #a7f3d0;
    color: #047857; font-size: 11.5px; font-weight: 600;
  }

  .zch-pay-btn {
    margin-top: 13px; width: 100%; height: 48px; border: none; border-radius: 6px;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 52%, #7C3AED 100%);
    color: #fff; font-size: 13.5px; font-weight: 800; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    box-shadow: 0 8px 22px rgba(236, 72, 153, 0.32);
    transition: transform 0.16s ease, box-shadow 0.16s ease;
  }
  .zch-pay-btn.is-cod {
    background: linear-gradient(135deg, #059669 0%, #0d9488 100%);
    box-shadow: 0 8px 20px rgba(5, 150, 105, 0.28);
  }
  .zch-pay-btn:hover:not(:disabled) { transform: translateY(-2px); }
  .zch-pay-btn:disabled { opacity: 0.6; cursor: not-allowed; }

  .zch-trust {
    margin-top: 11px; display: flex; align-items: center; justify-content: space-around;
    font-size: 10.5px; font-weight: 600; color: #64748b;
  }
  .zch-trust span { display: inline-flex; align-items: center; gap: 4px; }

  /* Empty */
  .zch-empty-card {
    background: #fff; border-radius: 6px; overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 10px 28px rgba(124, 58, 237, 0.08);
  }
  .zch-empty-body { padding: 52px 24px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .zch-empty-ico {
    width: 72px; height: 72px; border-radius: 6px;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    color: #fff; font-size: 32px; display: flex; align-items: center; justify-content: center;
  }
  .zch-empty-btns { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 6px; }
  .zch-cta-grad {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 10px 20px; border: none; border-radius: 6px; text-decoration: none;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    color: #fff; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  .zch-cta-sec {
    display: inline-flex; align-items: center; padding: 10px 18px; border-radius: 6px;
    text-decoration: none; background: #f5f3ff; color: #5b21b6; border: 1px solid #ddd6fe;
    font-size: 13px; font-weight: 700;
  }

  /* Mobile Bar */
  .zch-mobile-bar { display: none; }

  @media (max-width: 1024px) {
    .zch-grid { grid-template-columns: 1fr; }
    .zch-right { position: static; }
    .zch-mobile-bar {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 110;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
      background: rgba(255, 255, 255, 0.96); backdrop-filter: blur(14px);
      border-top: 1px solid #e2e8f0; box-shadow: 0 -6px 24px rgba(15, 23, 42, 0.1);
    }
    .zch-mb-left { display: flex; flex-direction: column; line-height: 1.15; }
    .zch-mb-total { font-size: 1.15rem; font-weight: 800; color: #0f172a; }
    .zch-mb-sub { font-size: 11px; font-weight: 700; color: #059669; }
    .zch-mb-btn {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 11px 22px; border: none; border-radius: 6px;
      background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
      color: #fff; font-size: 13.5px; font-weight: 800; cursor: pointer;
    }
    .zch-mb-btn.is-cod { background: linear-gradient(135deg, #059669 0%, #0d9488 100%); }
  }

  @media (max-width: 560px) {
    .zch-step-line { width: 16px; }
    .zch-step { font-size: 11.5px; }
    .zch-card { padding: 14px; }
  }

  /* ─── Order Placed Celebration Overlay ─── */
  .zch-celeb-overlay {
    position: fixed;
    inset: 0;
    z-index: 100000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background:
      radial-gradient(circle at 20% 25%, rgba(16, 185, 129, 0.25), transparent 42%),
      radial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.24), transparent 42%),
      radial-gradient(circle at 50% 85%, rgba(124, 58, 237, 0.26), transparent 46%),
      rgba(15, 23, 42, 0.72);
    backdrop-filter: blur(12px);
    animation: zchCelebFadeIn 0.28s ease-out both;
  }
  @keyframes zchCelebFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  .zch-celeb-card {
    position: relative;
    width: 100%;
    max-width: 410px;
    background: #ffffff;
    border-radius: 6px;
    padding: 36px 26px 28px;
    text-align: center;
    overflow: hidden;
    box-shadow: 0 28px 70px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.7);
    animation: zchCelebPopShake 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  @keyframes zchCelebPopShake {
    0% { opacity: 0; transform: scale(0.68) translateY(20px); }
    42% { opacity: 1; transform: scale(1.04) translateY(-4px) rotate(-1deg); }
    58% { transform: scale(0.98) translateX(-4px) rotate(1deg); }
    72% { transform: scale(1.01) translateX(4px) rotate(-0.6deg); }
    86% { transform: scale(1) translateX(-2px) rotate(0.3deg); }
    100% { transform: scale(1) translateX(0) rotate(0); }
  }

  .zch-celeb-rainbow {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 5px;
    background: linear-gradient(90deg, #10b981, #06b6d4, #6366f1, #ec4899, #f97316, #10b981);
    background-size: 200% 100%;
    animation: zchGradSlide 1.8s linear infinite;
  }
  @keyframes zchGradSlide {
    0% { background-position: 0% 50%; }
    100% { background-position: 200% 50%; }
  }

  .zch-celeb-stage {
    position: relative;
    width: 120px;
    height: 120px;
    margin: 0 auto 18px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .zch-celeb-ring {
    position: absolute;
    inset: 14px;
    border-radius: 50%;
    border: 3px solid transparent;
    opacity: 0;
    animation: zchRingBurst 1.15s ease-out infinite;
  }
  .zch-celeb-ring.r1 { border-color: rgba(16, 185, 129, 0.75); animation-delay: 0s; }
  .zch-celeb-ring.r2 { border-color: rgba(124, 58, 237, 0.65); animation-delay: 0.22s; }
  .zch-celeb-ring.r3 { border-color: rgba(236, 72, 153, 0.55); animation-delay: 0.44s; }
  @keyframes zchRingBurst {
    0% { transform: scale(0.75); opacity: 0.9; }
    100% { transform: scale(1.95); opacity: 0; }
  }

  .zch-celeb-confetti {
    position: absolute;
    top: 50%; left: 50%;
    width: 8px; height: 14px;
    border-radius: 3px;
    background: var(--clr);
    opacity: 0;
    transform: translate(-50%, -50%) rotate(var(--ang)) translateY(0) scale(0.5);
    animation: zchConfettiBurst 1.05s cubic-bezier(0.16, 0.84, 0.44, 1) var(--del) both;
  }
  @keyframes zchConfettiBurst {
    0% { opacity: 1; transform: translate(-50%, -50%) rotate(var(--ang)) translateY(0) scale(0.7); }
    65% { opacity: 1; }
    100% { opacity: 0; transform: translate(-50%, -50%) rotate(calc(var(--ang) + var(--rot))) translateY(calc(var(--dist) * -1)) scale(1); }
  }

  .zch-celeb-circle {
    position: relative;
    z-index: 2;
    width: 88px;
    height: 88px;
    border-radius: 50%;
    background: linear-gradient(135deg, #10b981 0%, #059669 52%, #0d9488 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 14px 30px rgba(16, 185, 129, 0.42);
    animation: zchCirclePop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.12s both;
  }
  @keyframes zchCirclePop {
    0% { transform: scale(0.35); }
    100% { transform: scale(1); }
  }
  .zch-celeb-svg { width: 52px; height: 52px; fill: none; }
  .zch-celeb-check {
    stroke: #ffffff;
    stroke-width: 6;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 54;
    stroke-dashoffset: 54;
    animation: zchDrawCheck 0.48s ease-out 0.28s forwards;
  }
  @keyframes zchDrawCheck {
    to { stroke-dashoffset: 0; }
  }

  .zch-celeb-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 12px;
    border-radius: 999px;
    background: #ecfdf5;
    color: #047857;
    border: 1px solid #a7f3d0;
    font-size: 11px;
    font-weight: 800;
    margin-bottom: 10px;
  }
  .zch-celeb-title {
    margin: 0 0 6px;
    font-size: 1.45rem;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.02em;
  }
  .zch-celeb-sub {
    margin: 0 0 18px;
    font-size: 0.9rem;
    color: #475569;
  }
  .zch-celeb-progress {
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: #f1f5f9;
    overflow: hidden;
    margin-bottom: 8px;
  }
  .zch-celeb-progress-bar {
    display: block;
    height: 100%;
    width: 0%;
    border-radius: 999px;
    background: linear-gradient(90deg, #10b981, #06b6d4, #7c3aed, #ec4899);
    animation: zchProgressFill 1.25s ease-out forwards;
  }
  @keyframes zchProgressFill {
    to { width: 100%; }
  }
  .zch-celeb-redirect {
    font-size: 11.5px;
    font-weight: 700;
    color: #64748b;
  }

  @media (prefers-reduced-motion: reduce) {
    .zch-celeb-card, .zch-celeb-ring, .zch-celeb-confetti, .zch-celeb-rainbow {
      animation: none !important;
    }
    .zch-celeb-check { stroke-dashoffset: 0 !important; }
    .zch-celeb-progress-bar { width: 100% !important; }
  }
`;

export default Checkout;
