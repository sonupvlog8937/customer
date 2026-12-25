import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoPersonOutline,
  IoLocationOutline,
  IoHeartOutline,
  IoBagCheckOutline,
  IoNotificationsOutline,
  IoPricetagOutline,
  IoSettingsOutline,
  IoOptionsOutline,
  IoShieldCheckmarkOutline,
  IoLogOutOutline,
  IoCameraOutline,
  IoCheckmarkCircle,
  IoCopyOutline,
  IoCheckmark,
  IoAddCircleOutline,
  IoCartOutline,
  IoChevronForward,
  IoChevronDown,
  IoSparkles,
} from "react-icons/io5";
import { useAppContext } from "../../hooks/useAppContext";
import { clearApiCache, fetchDataFromApi, uploadImage } from "../../utils/api";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const PHONE_EMAIL_RE = /^phone_\d+@zeedaddy\.in$/i;

const formatIndianPhone = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  if (ten.length === 10) return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
  return ten ? `+91 ${ten}` : "";
};

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "ZD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getRoleMeta = (role) => {
  const r = String(role || "USER").toUpperCase();
  if (r === "ADMIN" || r === "VICE_ADMIN") {
    return {
      label: r === "ADMIN" ? "Admin" : "Vice Admin",
      bg: "linear-gradient(135deg, #0f172a, #312e81)",
      color: "#ffffff",
      dot: "#38bdf8",
    };
  }
  if (r.includes("SELLER")) {
    return {
      label: "Seller",
      bg: "linear-gradient(135deg, #7c3aed, #db2777)",
      color: "#ffffff",
      dot: "#fde047",
    };
  }
  return {
    label: "Verified Member",
    bg: "#ecfdf5",
    color: "#047857",
    dot: "#10b981",
  };
};

const NAV_GROUPS = [
  {
    key: "account",
    label: "Account",
    items: [
      {
        to: "/my-account",
        label: "My Profile",
        Icon: IoPersonOutline,
        theme: {
          bg: "#eef2ff",
          ink: "#4338ca",
          grad: "linear-gradient(135deg, #6366f1, #4f46e5)",
          glow: "rgba(99, 102, 241, 0.28)",
          pillBg: "#e0e7ff",
          pillInk: "#3730a3",
        },
      },
      {
        to: "/address",
        label: "Saved Addresses",
        Icon: IoLocationOutline,
        countKey: "addresses",
        theme: {
          bg: "#ecfdf5",
          ink: "#047857",
          grad: "linear-gradient(135deg, #10b981, #059669)",
          glow: "rgba(16, 185, 129, 0.28)",
          pillBg: "#d1fae5",
          pillInk: "#065f46",
        },
      },
      {
        to: "/my-list",
        label: "My Wishlist",
        Icon: IoHeartOutline,
        countKey: "wishlist",
        theme: {
          bg: "#fff1f2",
          ink: "#e11d48",
          grad: "linear-gradient(135deg, #fb7185, #e11d48)",
          glow: "rgba(225, 29, 72, 0.28)",
          pillBg: "#ffe4e6",
          pillInk: "#be123c",
        },
      },
      {
        to: "/my-orders",
        label: "My Orders",
        Icon: IoBagCheckOutline,
        countKey: "orders",
        theme: {
          bg: "#f5f3ff",
          ink: "#6d28d9",
          grad: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
          glow: "rgba(124, 58, 237, 0.28)",
          pillBg: "#ede9fe",
          pillInk: "#5b21b6",
        },
      },
    ],
  },
  {
    key: "rewards",
    label: "Rewards & Alerts",
    items: [
      {
        to: "/notifications",
        label: "Notifications",
        Icon: IoNotificationsOutline,
        countKey: "unread",
        pulseWhenPositive: true,
        theme: {
          bg: "#fffbeb",
          ink: "#b45309",
          grad: "linear-gradient(135deg, #f59e0b, #ea580c)",
          glow: "rgba(245, 158, 11, 0.30)",
          pillBg: "#fef3c7",
          pillInk: "#92400e",
        },
      },
      {
        to: "/offers",
        label: "Offers & Coupons",
        Icon: IoPricetagOutline,
        countKey: "coupons",
        theme: {
          bg: "#fdf4ff",
          ink: "#a21caf",
          grad: "linear-gradient(135deg, #e879f9, #c026d3)",
          glow: "rgba(192, 38, 211, 0.28)",
          pillBg: "#fae8ff",
          pillInk: "#86198f",
        },
      },
    ],
  },
  {
    key: "preferences",
    label: "Preferences",
    items: [
      {
        to: "/settings",
        label: "Settings",
        Icon: IoSettingsOutline,
        theme: {
          bg: "#f0f9ff",
          ink: "#0369a1",
          grad: "linear-gradient(135deg, #38bdf8, #0284c7)",
          glow: "rgba(2, 132, 199, 0.26)",
          pillBg: "#e0f2fe",
          pillInk: "#075985",
        },
      },
      {
        to: "/notification-settings",
        label: "Notification Settings",
        Icon: IoOptionsOutline,
        theme: {
          bg: "#f0fdfa",
          ink: "#0f766e",
          grad: "linear-gradient(135deg, #2dd4bf, #0d9488)",
          glow: "rgba(13, 148, 136, 0.26)",
          pillBg: "#ccfbf1",
          pillInk: "#115e59",
        },
      },
      {
        to: "/privacy-policy",
        label: "Privacy & Policy",
        Icon: IoShieldCheckmarkOutline,
        theme: {
          bg: "#f8fafc",
          ink: "#334155",
          grad: "linear-gradient(135deg, #64748b, #334155)",
          glow: "rgba(51, 65, 85, 0.22)",
          pillBg: "#e2e8f0",
          pillInk: "#1e293b",
        },
      },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const AccountSidebar = () => {
  const context = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  const user = useMemo(() => context?.userData || {}, [context?.userData]);

  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || "");
  const [imgError, setImgError] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [liveStats, setLiveStats] = useState({
    orders: 0,
    unread: 0,
    coupons: 0,
  });

  const [copiedContact, setCopiedContact] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const objectUrlRef = useRef("");
  const copyTimerRef = useRef(null);
  const logoutTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Sync avatar from context when user updates
  useEffect(() => {
    if (!uploading) {
      const next = typeof user?.avatar === "string" ? user.avatar.trim() : "";
      setAvatarPreview(next);
      setImgError(false);
    }
  }, [user?.avatar, uploading]);

  // Clean up timers & object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = "";
      }
      clearTimeout(copyTimerRef.current);
      clearTimeout(logoutTimerRef.current);
    };
  }, []);

  // Auto-collapse mobile nav on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Fetch live dynamic counts (orders, unread notifications, active coupons)
  useEffect(() => {
    if (!context?.isLogin) {
      setLiveStats({ orders: 0, unread: 0, coupons: 0 });
      return undefined;
    }

    let cancelled = false;

    Promise.allSettled([
      fetchDataFromApi("/api/order/order-list/orders?page=1&limit=1", {
        useCache: true,
        ttl: 60000,
      }),
      fetchDataFromApi("/api/notifications", {
        useCache: true,
        ttl: 60000,
      }),
      fetchDataFromApi("/api/coupon/active", {
        useCache: true,
        ttl: 120000,
      }),
    ]).then(([ordersRes, notifRes, couponRes]) => {
      if (cancelled) return;

      const ordersVal =
        ordersRes.status === "fulfilled"
          ? Number(ordersRes.value?.total ?? ordersRes.value?.data?.length ?? 0)
          : 0;

      const unreadVal =
        notifRes.status === "fulfilled" && Array.isArray(notifRes.value?.data)
          ? notifRes.value.data.filter((n) => n?.unread).length
          : 0;

      let couponsVal = 0;
      if (couponRes.status === "fulfilled") {
        if (Array.isArray(couponRes.value?.data)) {
          couponsVal = couponRes.value.data.length;
        } else if (Array.isArray(couponRes.value?.coupons)) {
          couponsVal = couponRes.value.coupons.length;
        }
      }

      setLiveStats({
        orders: Number.isFinite(ordersVal) ? ordersVal : 0,
        unread: Number.isFinite(unreadVal) ? unreadVal : 0,
        coupons: Number.isFinite(couponsVal) ? couponsVal : 0,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [context?.isLogin, location.pathname]);

  // Dynamic context counts
  const wishlistCount = Array.isArray(context?.myListData) ? context.myListData.length : 0;
  const cartCount = useMemo(() => {
    if (!Array.isArray(context?.cartData)) return 0;
    return context.cartData.reduce(
      (sum, item) => sum + Math.max(1, Number(item?.quantity || 1)),
      0,
    );
  }, [context?.cartData]);
  const addressCount = Array.isArray(user?.address_details) ? user.address_details.length : 0;

  const counts = {
    addresses: addressCount,
    wishlist: wishlistCount,
    orders: liveStats.orders,
    unread: liveStats.unread,
    coupons: liveStats.coupons,
    cart: cartCount,
  };

  // Smart identity formatting (avoid exposing raw phone_xxxx@zeedaddy.in placeholder)
  const rawEmail = typeof user?.email === "string" ? user.email.trim() : "";
  const isPlaceholderEmail = PHONE_EMAIL_RE.test(rawEmail);
  const realEmail = isPlaceholderEmail ? "" : rawEmail;
  const formattedMobile = user?.mobile ? formatIndianPhone(user.mobile) : "";
  const displayName = (user?.name || "ZeeDaddy User").trim();
  const initials = getInitials(displayName);
  const roleMeta = getRoleMeta(user?.role);
  const memberYear = user?.createdAt ? new Date(user.createdAt).getFullYear() : null;
  const contactToCopy = formattedMobile || realEmail;

  // Dynamic Profile Completeness Score (5 checks × 20%)
  const completeness = useMemo(() => {
    const checks = [
      { key: "name", done: Boolean(user?.name && user.name.trim().length >= 2), tip: "Add your name", to: "/my-account" },
      { key: "email", done: Boolean(realEmail), tip: "Add an email", to: "/my-account" },
      { key: "mobile", done: Boolean(formattedMobile), tip: "Verify mobile", to: "/my-account" },
      { key: "avatar", done: Boolean(avatarPreview && !imgError), tip: "Upload photo", to: null },
      { key: "address", done: addressCount > 0, tip: "Save an address", to: "/address" },
    ];
    const doneCount = checks.filter((c) => c.done).length;
    const pct = Math.round((doneCount / checks.length) * 100);
    const nextMissing = checks.find((c) => !c.done) || null;
    return { pct, doneCount, total: checks.length, nextMissing };
  }, [user?.name, realEmail, formattedMobile, avatarPreview, imgError, addressCount]);

  // Active nav metadata for mobile collapsible trigger
  const activeNavItem = useMemo(
    () =>
      ALL_NAV_ITEMS.find((item) =>
        item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to),
      ) || ALL_NAV_ITEMS[0],
    [location.pathname],
  );

  // Copy contact helper
  const handleCopyContact = async () => {
    if (!contactToCopy) return;
    try {
      await navigator.clipboard?.writeText(contactToCopy);
      setCopiedContact(true);
      context?.alertBox?.("success", "Contact copied!");
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedContact(false), 2000);
    } catch {
      context?.alertBox?.("error", "Could not copy contact");
    }
  };

  // Safe avatar upload with optimistic preview & rollback on failure
  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      context?.alertBox?.("error", "Please select a valid JPG, PNG, or WEBP image.");
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      context?.alertBox?.("error", "Image size must be 5 MB or less.");
      return;
    }

    const previousAvatar = avatarPreview;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const localPreview = URL.createObjectURL(file);
    objectUrlRef.current = localPreview;

    setAvatarPreview(localPreview);
    setImgError(false);
    setUploading(true);

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const res = await uploadImage("/api/user/user-avatar", formData);
      const isSuccess = res?.error === false || res?.success === true;
      const uploadedUrl = res?.avatar || res?.data?.avatar || res?.imageUrl || "";

      if (isSuccess && uploadedUrl) {
        setAvatarPreview(uploadedUrl);
        setImgError(false);
        context?.alertBox?.("success", "Profile picture updated!");
        const userRes = await fetchDataFromApi("/api/user/user-details", {
          forceRefresh: true,
        });
        if (userRes?.data) {
          context?.setUserData?.(userRes.data);
        }
      } else {
        setAvatarPreview(previousAvatar);
        context?.alertBox?.("error", res?.message || "Failed to upload profile picture.");
      }
    } catch (error) {
      setAvatarPreview(previousAvatar);
      context?.alertBox?.(
        "error",
        error?.response?.data?.message || error?.message || "Failed to upload profile picture.",
      );
    } finally {
      setUploading(false);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = "";
      }
    }
  };

  // Quick Add Address modal trigger
  const handleQuickAddAddress = () => {
    if (context?.setAddressMode && context?.setOpenAddressPanel) {
      context.setAddressMode("add");
      context.setOpenAddressPanel(true);
    } else {
      navigate("/address");
    }
  };

  // Safe 2-click logout
  const handleLogoutClick = async () => {
    if (loggingOut) return;
    if (!confirmLogout) {
      setConfirmLogout(true);
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = setTimeout(() => setConfirmLogout(false), 4000);
      return;
    }

    clearTimeout(logoutTimerRef.current);
    setConfirmLogout(false);
    setLoggingOut(true);

    const token = localStorage.getItem("accessToken");
    try {
      await fetchDataFromApi(`/api/user/logout?token=${encodeURIComponent(token || "")}`, {
        withCredentials: true,
        forceRefresh: true,
      });
    } catch {
      // Continue local logout even if token expired
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("userEmail");
      clearApiCache();
      context?.setIsLogin?.(false);
      context?.setUserData?.(null);
      context?.setCartData?.([]);
      context?.setMyListData?.([]);
      setLoggingOut(false);
      context?.alertBox?.("success", "Logged out successfully");
      navigate("/");
    }
  };

  const hasValidAvatar = Boolean(avatarPreview && !imgError);

  return (
    <aside className="zas-root" aria-label="Account navigation">
      <style>{SIDEBAR_STYLES}</style>

      {/* Multi-color top accent strip */}
      <div className="zas-top-strip" aria-hidden="true" />

      {/* ─── PROFILE HERO ─── */}
      <div className="zas-hero">
        <div className="zas-hero-bg" aria-hidden="true" />

        <div className="zas-avatar-wrap">
          <div className={`zas-avatar-ring ${uploading ? "is-uploading" : ""}`}>
            <div className="zas-avatar-inner">
              {hasValidAvatar ? (
                <img
                  src={avatarPreview}
                  alt={displayName}
                  className="zas-avatar-img"
                  onError={() => setImgError(true)}
                />
              ) : (
                <span className="zas-avatar-monogram" aria-hidden="true">
                  {initials}
                </span>
              )}

              {uploading && (
                <div className="zas-avatar-loading">
                  <CircularProgress size={22} sx={{ color: "#fff" }} />
                </div>
              )}

              <label className="zas-avatar-overlay" title="Change profile photo">
                <IoCameraOutline size={20} />
                <span>Edit</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="zas-file-input"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  disabled={uploading}
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            className="zas-camera-fab"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            aria-label="Upload profile photo"
            title="Change photo"
          >
            <IoCameraOutline size={13} />
          </button>
        </div>

        <h3 className="zas-name" title={displayName}>
          {displayName}
        </h3>

        {/* Role / Member badge + Since year */}
        <div className="zas-badges">
          <span
            className="zas-role-pill"
            style={{ background: roleMeta.bg, color: roleMeta.color }}
          >
            <span className="zas-role-dot" style={{ background: roleMeta.dot }} />
            {roleMeta.label}
          </span>
          {memberYear && !Number.isNaN(memberYear) && (
            <span className="zas-year-pill">Since {memberYear}</span>
          )}
        </div>

        {/* Clean Contact Block */}
        <div className="zas-contact-box">
          {formattedMobile ? (
            <div className="zas-contact-line">
              <span className="zas-contact-text">{formattedMobile}</span>
              <IoCheckmarkCircle size={13} className="zas-verified-ico" title="Mobile verified" />
            </div>
          ) : null}

          {realEmail ? (
            <div className="zas-contact-line">
              <span className="zas-contact-sub" title={realEmail}>
                {realEmail}
              </span>
            </div>
          ) : formattedMobile ? (
            <div className="zas-contact-line">
              <span className="zas-contact-hint">Mobile account</span>
            </div>
          ) : null}

          {contactToCopy && (
            <button
              type="button"
              className={`zas-copy-btn ${copiedContact ? "is-copied" : ""}`}
              onClick={handleCopyContact}
              title="Copy contact"
            >
              {copiedContact ? <IoCheckmark size={12} /> : <IoCopyOutline size={12} />}
              <span>{copiedContact ? "Copied" : "Copy"}</span>
            </button>
          )}
        </div>

        {/* Dynamic Profile Completeness Meter */}
        <div className={`zas-meter ${completeness.pct === 100 ? "is-complete" : ""}`}>
          <div className="zas-meter-head">
            <span className="zas-meter-title">
              {completeness.pct === 100 ? (
                <>
                  <IoSparkles size={12} />
                  <span>Profile Complete</span>
                </>
              ) : (
                <span>Profile Strength</span>
              )}
            </span>
            <span className="zas-meter-pct">{completeness.pct}%</span>
          </div>
          <div className="zas-meter-track">
            <div
              className="zas-meter-fill"
              style={{ width: `${completeness.pct}%` }}
            />
          </div>
          {completeness.nextMissing ? (
            completeness.nextMissing.to ? (
              <Link to={completeness.nextMissing.to} className="zas-meter-tip">
                Next: {completeness.nextMissing.tip} →
              </Link>
            ) : (
              <button
                type="button"
                className="zas-meter-tip"
                onClick={() => fileInputRef.current?.click()}
              >
                Next: {completeness.nextMissing.tip} →
              </button>
            )
          ) : (
            <span className="zas-meter-done">All set! Enjoy faster checkout</span>
          )}
        </div>

        {/* 3 Live Colorful Stat Tiles */}
        <div className="zas-stats">
          <Link to="/my-orders" className="zas-stat zas-stat--violet">
            <span className="zas-stat-val">{counts.orders}</span>
            <span className="zas-stat-lbl">Orders</span>
          </Link>
          <Link to="/my-list" className="zas-stat zas-stat--rose">
            <span className="zas-stat-val">{counts.wishlist}</span>
            <span className="zas-stat-lbl">Wishlist</span>
          </Link>
          <Link to="/cart" className="zas-stat zas-stat--orange">
            <span className="zas-stat-val">
              <IoCartOutline size={11} className="zas-stat-ico" />
              {counts.cart}
            </span>
            <span className="zas-stat-lbl">Cart</span>
          </Link>
        </div>

        {/* Quick Actions Row */}
        <div className="zas-quick-actions">
          <button
            type="button"
            className="zas-qa-btn zas-qa-add"
            onClick={handleQuickAddAddress}
          >
            <IoAddCircleOutline size={14} />
            <span>Add Address</span>
          </button>
          <Link to="/offers" className="zas-qa-btn zas-qa-offers">
            <IoPricetagOutline size={13} />
            <span>Offers</span>
            {counts.coupons > 0 && <span className="zas-qa-pill">{counts.coupons}</span>}
          </Link>
        </div>

        {/* Mobile Collapsible Nav Toggle */}
        <button
          type="button"
          className={`zas-mobile-toggle ${mobileMenuOpen ? "is-open" : ""}`}
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
        >
          <span className="zas-mobile-toggle-left">
            <activeNavItem.Icon size={16} />
            <span>{activeNavItem.label}</span>
            <span className="zas-mobile-sub">Menu</span>
          </span>
          <IoChevronDown size={16} className="zas-mobile-chev" />
        </button>
      </div>

      {/* ─── GROUPED MULTI-COLORFUL NAVIGATION ─── */}
      <div className={`zas-nav-wrap ${mobileMenuOpen ? "is-open" : ""}`}>
        {NAV_GROUPS.map((group) => (
          <div key={group.key} className="zas-nav-group">
            <div className="zas-group-label">{group.label}</div>
            <ul className="zas-nav-list">
              {group.items.map(({ to, label, Icon, countKey, pulseWhenPositive, theme }) => {
                const count = countKey ? counts[countKey] : 0;
                return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={to === "/my-account"}
                      className={({ isActive }) => `zas-nav-link ${isActive ? "is-active" : ""}`}
                      style={{
                        "--t-bg": theme.bg,
                        "--t-ink": theme.ink,
                        "--t-grad": theme.grad,
                        "--t-glow": theme.glow,
                        "--t-pill-bg": theme.pillBg,
                        "--t-pill-ink": theme.pillInk,
                      }}
                    >
                      <span className="zas-nav-indicator" aria-hidden="true" />
                      <span className="zas-nav-icon">
                        <Icon size={16} />
                      </span>
                      <span className="zas-nav-label">{label}</span>

                      {countKey && count > 0 && (
                        <span
                          className={`zas-nav-badge ${pulseWhenPositive ? "is-pulse" : ""}`}
                        >
                          {count > 99 ? "99+" : count}
                        </span>
                      )}

                      <IoChevronForward size={13} className="zas-nav-arrow" />
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* Safe 2-Click Logout */}
        <div className="zas-logout-wrap">
          <button
            type="button"
            className={`zas-logout-btn ${confirmLogout ? "is-armed" : ""}`}
            onClick={handleLogoutClick}
            disabled={loggingOut}
          >
            <span className="zas-logout-icon">
              {loggingOut ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <IoLogOutOutline size={17} />
              )}
            </span>
            <span>
              {loggingOut
                ? "Signing out..."
                : confirmLogout
                ? "Click again to Logout"
                : "Logout"}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
};

const SIDEBAR_STYLES = `
  .zas-root {
    background: #ffffff;
    border-radius: 6px;
    border: 1px solid rgba(15, 23, 42, 0.07);
    box-shadow: 0 10px 30px rgba(79, 70, 229, 0.08), 0 2px 6px rgba(15, 23, 42, 0.03);
    overflow: hidden;
    position: sticky;
    top: 96px;
    transition: box-shadow 0.25s ease;
  }

  .zas-top-strip {
    height: 4px;
    width: 100%;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f97316, #10b981, #06b6d4, #6366f1);
    background-size: 200% 100%;
    animation: zasRainbow 8s linear infinite;
  }
  @keyframes zasRainbow {
    0% { background-position: 0% 50%; }
    100% { background-position: 200% 50%; }
  }

  .zas-hero {
    position: relative;
    padding: 20px 16px 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    overflow: hidden;
  }
  .zas-hero-bg {
    position: absolute;
    inset: 0 0 auto 0;
    height: 112px;
    background:
      radial-gradient(circle at 15% 20%, rgba(99, 102, 241, 0.14), transparent 55%),
      radial-gradient(circle at 85% 15%, rgba(236, 72, 153, 0.14), transparent 55%),
      radial-gradient(circle at 50% 90%, rgba(249, 115, 22, 0.10), transparent 60%),
      linear-gradient(180deg, #faf8ff 0%, rgba(255, 255, 255, 0) 100%);
    pointer-events: none;
  }

  /* Conic rainbow avatar */
  .zas-avatar-wrap {
    position: relative;
    z-index: 1;
    margin-bottom: 10px;
  }
  .zas-avatar-ring {
    width: 92px;
    height: 92px;
    border-radius: 50%;
    padding: 3px;
    background: conic-gradient(from 0deg, #6366f1, #ec4899, #f97316, #eab308, #10b981, #06b6d4, #6366f1);
    box-shadow: 0 8px 20px rgba(99, 102, 241, 0.22);
    transition: transform 0.25s ease;
  }
  .zas-avatar-ring:hover { transform: scale(1.03); }
  .zas-avatar-ring.is-uploading { animation: zasSpinSlow 2.4s linear infinite; }
  @keyframes zasSpinSlow {
    to { filter: hue-rotate(360deg); }
  }
  .zas-avatar-inner {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: #fff;
    padding: 2px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .zas-avatar-img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
    display: block;
  }
  .zas-avatar-monogram {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.55rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: #fff;
    background: linear-gradient(135deg, #4f46e5 0%, #c026d3 52%, #f97316 100%);
    user-select: none;
  }
  .zas-avatar-loading {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, 0.52);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    z-index: 3;
  }
  .zas-avatar-overlay {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: rgba(15, 23, 42, 0.62);
    color: #fff;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    opacity: 0;
    cursor: pointer;
    transition: opacity 0.2s ease;
    z-index: 2;
  }
  .zas-avatar-inner:hover .zas-avatar-overlay { opacity: 1; }
  .zas-file-input { display: none; }

  .zas-camera-fab {
    position: absolute;
    right: 0;
    bottom: 2px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid #ffffff;
    background: linear-gradient(135deg, #111827, #334155);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.28);
    transition: transform 0.2s ease, background 0.2s ease;
    z-index: 4;
  }
  .zas-camera-fab:hover:not(:disabled) {
    transform: scale(1.1);
    background: linear-gradient(135deg, #6366f1, #ec4899);
  }
  .zas-camera-fab:disabled { opacity: 0.6; cursor: not-allowed; }

  .zas-name {
    position: relative;
    z-index: 1;
    margin: 0;
    font-size: 1.02rem;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.25;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .zas-badges {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 6px;
  }
  .zas-role-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10px;
    font-weight: 700;
    padding: 2.5px 8px;
    border-radius: 999px;
    letter-spacing: 0.02em;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);
  }
  .zas-role-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .zas-year-pill {
    font-size: 10px;
    font-weight: 600;
    padding: 2.5px 7px;
    border-radius: 999px;
    background: #f1f5f9;
    color: #475569;
  }

  .zas-contact-box {
    position: relative;
    z-index: 1;
    margin-top: 9px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 100%;
  }
  .zas-contact-line {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    max-width: 100%;
  }
  .zas-contact-text {
    font-size: 12px;
    font-weight: 700;
    color: #334155;
  }
  .zas-verified-ico { color: #10b981; flex-shrink: 0; }
  .zas-contact-sub {
    font-size: 11px;
    color: #64748b;
    max-width: 195px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .zas-contact-hint {
    font-size: 10.5px;
    font-weight: 600;
    color: #94a3b8;
  }
  .zas-copy-btn {
    margin-top: 3px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 9px;
    border-radius: 999px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #475569;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .zas-copy-btn:hover { background: #eef2ff; border-color: #c7d2fe; color: #4338ca; }
  .zas-copy-btn.is-copied { background: #ecfdf5; border-color: #6ee7b7; color: #047857; }

  /* Profile completeness meter */
  .zas-meter {
    position: relative;
    z-index: 1;
    width: 100%;
    margin-top: 12px;
    padding: 9px 10px;
    border-radius: 6px;
    background: linear-gradient(135deg, #f8fafc, #f5f3ff);
    border: 1px solid rgba(99, 102, 241, 0.12);
    text-align: left;
  }
  .zas-meter.is-complete {
    background: linear-gradient(135deg, #ecfdf5, #f0fdfa);
    border-color: rgba(16, 185, 129, 0.25);
  }
  .zas-meter-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 5px;
  }
  .zas-meter-title {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10.5px;
    font-weight: 700;
    color: #334155;
  }
  .zas-meter.is-complete .zas-meter-title { color: #047857; }
  .zas-meter-pct {
    font-size: 10.5px;
    font-weight: 800;
    color: #6d28d9;
  }
  .zas-meter.is-complete .zas-meter-pct { color: #059669; }
  .zas-meter-track {
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.08);
    overflow: hidden;
  }
  .zas-meter-fill {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #6366f1, #ec4899, #f97316);
    transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .zas-meter.is-complete .zas-meter-fill {
    background: linear-gradient(90deg, #10b981, #14b8a6);
  }
  .zas-meter-tip {
    display: inline-block;
    margin-top: 5px;
    font-size: 10.5px;
    font-weight: 700;
    color: #6366f1;
    background: transparent;
    border: none;
    padding: 0;
    text-decoration: none;
    cursor: pointer;
  }
  .zas-meter-tip:hover { text-decoration: underline; color: #4338ca; }
  .zas-meter-done {
    display: block;
    margin-top: 4px;
    font-size: 10px;
    font-weight: 600;
    color: #059669;
  }

  /* 3-Tile Live Stats Strip */
  .zas-stats {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    width: 100%;
    margin-top: 10px;
  }
  .zas-stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 7px 4px;
    border-radius: 6px;
    text-decoration: none;
    border: 1px solid transparent;
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .zas-stat:hover { transform: translateY(-2px); }
  .zas-stat-val {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 14px;
    font-weight: 800;
    line-height: 1.15;
  }
  .zas-stat-ico { margin-top: -1px; }
  .zas-stat-lbl {
    font-size: 9.5px;
    font-weight: 700;
    margin-top: 2px;
    opacity: 0.85;
  }
  .zas-stat--violet {
    background: #f5f3ff; color: #6d28d9; border-color: rgba(124, 58, 237, 0.16);
  }
  .zas-stat--violet:hover { box-shadow: 0 6px 14px rgba(124, 58, 237, 0.18); }
  .zas-stat--rose {
    background: #fff1f2; color: #e11d48; border-color: rgba(225, 29, 72, 0.16);
  }
  .zas-stat--rose:hover { box-shadow: 0 6px 14px rgba(225, 29, 72, 0.18); }
  .zas-stat--orange {
    background: #fff7ed; color: #ea580c; border-color: rgba(234, 88, 12, 0.18);
  }
  .zas-stat--orange:hover { box-shadow: 0 6px 14px rgba(234, 88, 12, 0.18); }

  /* Quick Actions Row */
  .zas-quick-actions {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 6px;
    width: 100%;
    margin-top: 8px;
  }
  .zas-qa-btn {
    height: 31px;
    border-radius: 5px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
    border: none;
    transition: transform 0.18s ease, filter 0.18s ease, box-shadow 0.18s ease;
  }
  .zas-qa-btn:hover { transform: translateY(-1px); filter: brightness(1.04); }
  .zas-qa-add {
    background: linear-gradient(135deg, #10b981, #059669);
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.24);
  }
  .zas-qa-offers {
    background: linear-gradient(135deg, #fdf2f8, #faf5ff);
    color: #a21caf;
    border: 1px solid rgba(192, 38, 211, 0.22);
  }
  .zas-qa-pill {
    font-size: 9.5px;
    font-weight: 800;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 999px;
    background: #c026d3;
    color: #fff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  /* Mobile collapsible toggle (hidden on desktop) */
  .zas-mobile-toggle {
    display: none;
    width: 100%;
    margin-top: 10px;
    padding: 9px 12px;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #0f172a;
    font-size: 12.5px;
    font-weight: 700;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    position: relative;
    z-index: 1;
  }
  .zas-mobile-toggle-left {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }
  .zas-mobile-sub {
    font-size: 10px;
    font-weight: 700;
    padding: 1.5px 6px;
    border-radius: 999px;
    background: #e0e7ff;
    color: #4338ca;
  }
  .zas-mobile-chev { transition: transform 0.22s ease; }
  .zas-mobile-toggle.is-open .zas-mobile-chev { transform: rotate(180deg); }

  /* Grouped Navigation */
  .zas-nav-wrap {
    padding: 8px 10px 12px;
    background: linear-gradient(180deg, #fafafe 0%, #f5f5fa 100%);
    border-top: 1px solid rgba(15, 23, 42, 0.06);
  }
  .zas-nav-group { margin-top: 8px; }
  .zas-nav-group:first-child { margin-top: 2px; }
  .zas-group-label {
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
    padding: 4px 10px 4px;
  }
  .zas-nav-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .zas-nav-link {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 6px;
    text-decoration: none;
    color: #334155;
    font-size: 13px;
    font-weight: 600;
    transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
  }
  .zas-nav-indicator {
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%) scaleY(0);
    width: 3.5px;
    height: 62%;
    border-radius: 0 999px 999px 0;
    background: var(--t-grad);
    transition: transform 0.22s ease;
  }
  .zas-nav-icon {
    width: 30px;
    height: 30px;
    border-radius: 5px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--t-bg);
    color: var(--t-ink);
    transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
  }
  .zas-nav-label {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .zas-nav-badge {
    font-size: 10px;
    font-weight: 800;
    min-width: 20px;
    height: 19px;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--t-pill-bg);
    color: var(--t-pill-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .zas-nav-badge.is-pulse {
    animation: zasPulse 1.8s ease-in-out infinite;
  }
  @keyframes zasPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.5); }
    50% { box-shadow: 0 0 0 5px rgba(245, 158, 11, 0); }
  }
  .zas-nav-arrow {
    color: #cbd5e1;
    flex-shrink: 0;
    transition: transform 0.18s ease, color 0.18s ease;
  }

  .zas-nav-link:hover {
    background: #ffffff;
    color: #0f172a;
    transform: translateX(2px);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
  }
  .zas-nav-link:hover .zas-nav-icon {
    transform: scale(1.06);
  }
  .zas-nav-link:hover .zas-nav-arrow {
    color: var(--t-ink);
    transform: translateX(2px);
  }

  .zas-nav-link.is-active {
    background: #ffffff;
    color: #0f172a;
    font-weight: 700;
    box-shadow: 0 6px 16px var(--t-glow), 0 1px 3px rgba(15, 23, 42, 0.05);
  }
  .zas-nav-link.is-active .zas-nav-indicator {
    transform: translateY(-50%) scaleY(1);
  }
  .zas-nav-link.is-active .zas-nav-icon {
    background: var(--t-grad);
    color: #ffffff;
    box-shadow: 0 5px 12px var(--t-glow);
  }
  .zas-nav-link.is-active .zas-nav-badge {
    background: var(--t-grad);
    color: #ffffff;
  }
  .zas-nav-link.is-active .zas-nav-arrow {
    color: var(--t-ink);
    transform: translateX(2px);
  }

  /* Safe 2-click Logout */
  .zas-logout-wrap {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px dashed rgba(15, 23, 42, 0.12);
  }
  .zas-logout-btn {
    width: 100%;
    height: 38px;
    border-radius: 6px;
    border: 1px solid rgba(225, 29, 72, 0.18);
    background: #fff1f2;
    color: #be123c;
    font-size: 12.5px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .zas-logout-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .zas-logout-btn:hover:not(:disabled) {
    background: #ffe4e6;
    border-color: rgba(225, 29, 72, 0.35);
    transform: translateY(-1px);
  }
  .zas-logout-btn.is-armed {
    background: linear-gradient(135deg, #e11d48, #be123c);
    color: #ffffff;
    border-color: transparent;
    box-shadow: 0 6px 16px rgba(225, 29, 72, 0.32);
    animation: zasPulseRed 1.2s ease-in-out infinite;
  }
  @keyframes zasPulseRed {
    0%, 100% { box-shadow: 0 6px 16px rgba(225, 29, 72, 0.32); }
    50% { box-shadow: 0 8px 22px rgba(225, 29, 72, 0.48); }
  }
  .zas-logout-btn:disabled { opacity: 0.7; cursor: not-allowed; }

  /* Responsive: static + collapsible menu below 1024px */
  @media (max-width: 1023px) {
    .zas-root {
      position: static;
      border-radius: 6px;
    }
    .zas-mobile-toggle { display: flex; }
    .zas-nav-wrap {
      display: none;
    }
    .zas-nav-wrap.is-open {
      display: block;
    }
  }
`;

export default AccountSidebar;
