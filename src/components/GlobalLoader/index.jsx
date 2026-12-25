import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { IoLockClosedOutline, IoShieldCheckmarkOutline } from "react-icons/io5";
import { setGlobalLoading } from "../../store/appSlice";

const PRIVATE_ROUTE_PREFIXES = [
  "/my-account",
  "/my-list",
  "/my-orders",
  "/address",
  "/checkout",
  "/cart",
  "/notifications",
  "/settings",
  "/notification-settings",
];

const WATCHDOG_MS = 12000;
const ROUTE_OVERLAY_MS = 380;
const FALLBACK_LOGO = "/logo.png";

const readStoredLogo = () => {
  try {
    const val = localStorage.getItem("logo");
    return val && val !== "undefined" && val !== "null" ? val : FALLBACK_LOGO;
  } catch {
    return FALLBACK_LOGO;
  }
};

const GlobalLoader = () => {
  const dispatch = useDispatch();
  const location = useLocation();

  const globalLoading = useSelector((state) => state.app.globalLoading);
  const loadingMode = useSelector((state) => state.app.loadingMode);
  const loadingMessage = useSelector((state) => state.app.loadingMessage);
  const authChecking = useSelector((state) => state.app.authChecking);

  const isPrivateRoute = PRIVATE_ROUTE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix),
  );
  const isAuthBlocking = Boolean(authChecking && isPrivateRoute);

  const isActive = Boolean(globalLoading || isAuthBlocking);
  const effectiveMode = isAuthBlocking
    ? "private"
    : loadingMode === "private"
      ? "private"
      : "public";

  // ── Logo state with clean fallback chain ──
  const [logoSrc, setLogoSrc] = useState(readStoredLogo);
  const [logoFailed, setLogoFailed] = useState(false);

  // ── Route-change global overlay trigger ──
  const [routeOverlayActive, setRouteOverlayActive] = useState(false);
  const firstMountRef = useRef(true);
  const routeTimerRef = useRef(null);

  useEffect(() => {
    const stored = readStoredLogo();
    setLogoSrc(stored);
    setLogoFailed(false);

    if (firstMountRef.current) {
      firstMountRef.current = false;
      return undefined;
    }

    setRouteOverlayActive(true);
    clearTimeout(routeTimerRef.current);
    routeTimerRef.current = setTimeout(() => {
      setRouteOverlayActive(false);
    }, ROUTE_OVERLAY_MS);

    return () => clearTimeout(routeTimerRef.current);
  }, [location.pathname, location.search]);

  const handleLogoError = () => {
    if (logoSrc !== FALLBACK_LOGO) {
      setLogoSrc(FALLBACK_LOGO);
    } else {
      setLogoFailed(true);
    }
  };

  const showOverlayNow = isActive || routeOverlayActive;
  const showBlockingOverlay = Boolean(isActive && effectiveMode === "private");
  const effectiveMessage = isActive
    ? isAuthBlocking
      ? "Verifying your session..."
      : loadingMessage ||
        (effectiveMode === "private" ? "Securing your request..." : "Loading...")
    : "Loading page...";

  // ── Smooth Top Progress Bar ──
  const [barPhase, setBarPhase] = useState("idle"); // "idle" | "running" | "finishing"
  const [barProgress, setBarProgress] = useState(0);
  const barTimersRef = useRef([]);

  const clearBarTimers = () => {
    barTimersRef.current.forEach((id) => clearTimeout(id));
    barTimersRef.current = [];
  };

  useEffect(() => {
    clearBarTimers();

    if (showOverlayNow) {
      setBarPhase("running");
      setBarProgress((prev) => (prev > 12 && prev < 92 ? prev : 28));
      barTimersRef.current.push(
        setTimeout(() => setBarProgress((p) => Math.max(p, 62)), 140),
        setTimeout(() => setBarProgress((p) => Math.max(p, 82)), 480),
        setTimeout(() => setBarProgress((p) => Math.max(p, 92)), 1200),
      );
    } else if (barPhase === "running") {
      setBarProgress(100);
      setBarPhase("finishing");
      barTimersRef.current.push(
        setTimeout(() => {
          setBarPhase("idle");
          setBarProgress(0);
        }, 280),
      );
    }

    return clearBarTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOverlayNow]);

  // ── Anti-stuck watchdog for Redux globalLoading ──
  useEffect(() => {
    if (!globalLoading) return undefined;
    const watchdogId = setTimeout(() => {
      dispatch(setGlobalLoading(false));
    }, WATCHDOG_MS);
    return () => clearTimeout(watchdogId);
  }, [globalLoading, dispatch]);

  // ── Unified ZeeDaddy Logo Overlay state machine (smooth fade in & out) ──
  const [overlayState, setOverlayState] = useState("hidden"); // "hidden" | "visible" | "exiting"
  const overlayTimerRef = useRef(null);

  useEffect(() => {
    clearTimeout(overlayTimerRef.current);
    if (showOverlayNow) {
      setOverlayState("visible");
    } else if (overlayState === "visible") {
      setOverlayState("exiting");
      overlayTimerRef.current = setTimeout(() => {
        setOverlayState("hidden");
      }, 200);
    }
    return () => clearTimeout(overlayTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOverlayNow]);

  const barModeClass =
    isActive && effectiveMode === "private" ? "is-private" : "is-public";

  return (
    <>
      <style>{LOADER_STYLES}</style>

      {/* Top Rainbow Progress Bar */}
      {barPhase !== "idle" && (
        <div
          className={`zd-lbar-wrap ${barPhase === "finishing" ? "is-finishing" : ""}`}
          aria-hidden="true"
        >
          <div
            className={`zd-lbar-fill ${barModeClass}`}
            style={{ width: `${barProgress}%` }}
          >
            <span className="zd-lbar-head" />
          </div>
        </div>
      )}

      {/* Unified Global Overlay with ZeeDaddy Logo */}
      {overlayState !== "hidden" && (
        <div
          className={`zd-global-overlay ${overlayState === "exiting" ? "is-exiting" : ""} ${showBlockingOverlay ? "is-blocking" : "is-passthrough"}`}
          role="status"
          aria-live="polite"
          aria-label={effectiveMessage}
        >
          <div className="zd-global-card">
            <div className="zd-global-accent" aria-hidden="true" />

            <div className="zd-global-logo-stage">
              <span className="zd-global-ring" aria-hidden="true" />
              <div className="zd-global-logo-inner">
                {logoFailed ? (
                  <span className="zd-global-wordmark">
                    Zee<span>Daddy</span>
                  </span>
                ) : (
                  <img
                    src={logoSrc}
                    alt="ZeeDaddy"
                    className="zd-global-logo-img"
                    onError={handleLogoError}
                  />
                )}
              </div>
              {showBlockingOverlay && (
                <span className="zd-global-lock" aria-hidden="true">
                  <IoLockClosedOutline size={11} />
                </span>
              )}
            </div>

            <div className="zd-global-msg-row">
              <span className="zd-global-spinner" aria-hidden="true" />
              <span className="zd-global-title">{effectiveMessage}</span>
            </div>

            {showBlockingOverlay && (
              <div className="zd-global-trust">
                <IoShieldCheckmarkOutline size={13} />
                <span>256-Bit Encrypted</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

const LOADER_STYLES = `
  /* ─── Top Progress Bar ─── */
  .zd-lbar-wrap {
    position: fixed;
    top: 0; left: 0; right: 0;
    height: 3.5px;
    z-index: 99999;
    pointer-events: none;
    background: rgba(15, 23, 42, 0.04);
    transition: opacity 0.26s ease;
    opacity: 1;
  }
  .zd-lbar-wrap.is-finishing { opacity: 0; }
  .zd-lbar-fill {
    position: relative;
    height: 100%;
    border-radius: 0 999px 999px 0;
    transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    background-size: 200% 100%;
    animation: zdBarShift 1.4s linear infinite;
  }
  .zd-lbar-fill.is-public {
    background-image: linear-gradient(90deg, #ff6b2b, #ec4899, #8b5cf6, #06b6d4, #10b981, #ff6b2b);
    box-shadow: 0 0 12px rgba(236, 72, 153, 0.5);
  }
  .zd-lbar-fill.is-private {
    background-image: linear-gradient(90deg, #4f46e5, #9333ea, #ec4899, #10b981, #4f46e5);
    box-shadow: 0 0 14px rgba(124, 58, 237, 0.6);
  }
  .zd-lbar-head {
    position: absolute;
    right: 0; top: 50%;
    transform: translateY(-50%);
    width: 10px; height: 10px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.95), 0 0 16px rgba(236, 72, 153, 0.75);
  }
  @keyframes zdBarShift {
    0% { background-position: 0% 50%; }
    100% { background-position: 200% 50%; }
  }

  /* ─── Unified Global Overlay with ZeeDaddy Logo ─── */
  .zd-global-overlay {
    position: fixed;
    inset: 0;
    z-index: 99990;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background:
      radial-gradient(circle at 20% 25%, rgba(99, 102, 241, 0.12), transparent 45%),
      radial-gradient(circle at 80% 75%, rgba(236, 72, 153, 0.10), transparent 45%),
      rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(8px) saturate(1.3);
    -webkit-backdrop-filter: blur(8px) saturate(1.3);
    animation: zdPrivIn 0.18s ease-out both;
  }
  .zd-global-overlay.is-passthrough {
    pointer-events: none;
  }
  .zd-global-overlay.is-blocking {
    pointer-events: auto;
  }
  .zd-global-overlay.is-exiting {
    animation: zdPrivOut 0.2s ease forwards;
    pointer-events: none;
  }
  @keyframes zdPrivIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes zdPrivOut {
    from { opacity: 1; }
    to { opacity: 0; }
  }

  .zd-global-card {
    position: relative;
    width: 100%;
    max-width: 280px;
    padding: 24px 22px 20px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid rgba(99, 102, 241, 0.16);
    box-shadow: 0 22px 54px rgba(76, 29, 149, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06);
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    overflow: hidden;
    animation: zdCardIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .zd-global-overlay.is-exiting .zd-global-card {
    animation: zdCardOut 0.2s ease forwards;
  }
  @keyframes zdCardIn {
    from { opacity: 0; transform: scale(0.92) translateY(8px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes zdCardOut {
    from { opacity: 1; transform: scale(1); }
    to { opacity: 0; transform: scale(0.95) translateY(5px); }
  }

  .zd-global-accent {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 3.5px;
    background: linear-gradient(90deg, #ff6b2b, #ec4899, #8b5cf6, #10b981, #ff6b2b);
    background-size: 200% 100%;
    animation: zdBarShift 2s linear infinite;
  }

  .zd-global-logo-stage {
    position: relative;
    min-width: 176px;
    padding: 12px 18px;
    margin-bottom: 14px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .zd-global-ring {
    position: absolute;
    inset: 0;
    border-radius: 6px;
    padding: 2px;
    background: conic-gradient(from 0deg, #ff6b2b, #ec4899, #6366f1, #10b981, #06b6d4, #ff6b2b);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    animation: zdBarShift 2s linear infinite;
  }
  .zd-global-logo-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
  }
  .zd-global-logo-img {
    max-width: 140px;
    max-height: 44px;
    width: auto;
    height: auto;
    object-fit: contain;
    display: block;
  }
  .zd-global-wordmark {
    font-size: 22px;
    font-weight: 900;
    letter-spacing: -0.03em;
    color: #0f172a;
    line-height: 1;
  }
  .zd-global-wordmark span {
    background: linear-gradient(135deg, #ff6b2b, #ec4899, #7c3aed);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .zd-global-lock {
    position: absolute;
    right: -6px;
    bottom: -6px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: linear-gradient(135deg, #10b981, #059669);
    color: #fff;
    border: 2px solid #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 3px 8px rgba(16, 185, 129, 0.35);
  }

  .zd-global-msg-row {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .zd-global-spinner {
    width: 15px;
    height: 15px;
    border-radius: 50%;
    border: 2.5px solid rgba(79, 70, 229, 0.22);
    border-top-color: #4f46e5;
    animation: zdGlobalSpin 0.65s linear infinite;
    flex-shrink: 0;
  }
  @keyframes zdGlobalSpin {
    to { transform: rotate(360deg); }
  }
  .zd-global-title {
    font-size: 13px;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.3;
  }

  .zd-global-trust {
    margin-top: 11px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3.5px 10px;
    border-radius: 999px;
    background: #ecfdf5;
    color: #047857;
    border: 1px solid #a7f3d0;
    font-size: 10.5px;
    font-weight: 700;
  }

  @media (prefers-reduced-motion: reduce) {
    .zd-lbar-fill, .zd-global-ring, .zd-global-accent, .zd-global-spinner {
      animation: none !important;
    }
  }
`;

export default GlobalLoader;
