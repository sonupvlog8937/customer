import React, { useEffect, useRef, useState } from "react";
import {
  IoShieldCheckmarkOutline,
  IoFlashOutline,
  IoGiftOutline,
  IoRefreshOutline,
  IoLockClosedOutline,
  IoCheckmarkCircle,
  IoOpenOutline,
  IoSparkles,
  IoTimeOutline,
} from "react-icons/io5";

export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.zeedaddy.app&pcampaignid=web_share";

/**
 * Strip non-digits and extract a clean 10-digit Indian mobile number.
 * Handles pasted values like "+91 98765 43210", "919876543210", or "09876543210".
 */
export const normalizeIndianPhone = (raw = "") => {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
};

export const formatIndianPhone = (digits = "") => {
  const clean = normalizeIndianPhone(digits);
  if (clean.length <= 5) return clean;
  return `${clean.slice(0, 5)} ${clean.slice(5)}`;
};

export const isValidEmail = (email = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());

export const GooglePlayLogo = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#00E676" d="M3.609 1.814L13.792 12 3.61 22.186a1.64 1.64 0 0 1-.61-1.277V3.09c0-.508.234-.966.609-1.276z" />
    <path fill="#00B0FF" d="M13.792 12l3.828-3.828-12.71-7.01c-.47-.259-.966-.272-1.301.652L13.792 12z" />
    <path fill="#FF3D00" d="M13.792 12L3.609 22.186c.335.924.831.91 1.301.652l12.71-7.01L13.792 12z" />
    <path fill="#FFC400" d="M21.02 10.676l-3.4-1.874L13.792 12l3.828 3.828 3.4-1.874c.93-.513.93-2.765 0-3.278z" />
  </svg>
);

const PERKS = [
  {
    key: "gomarket",
    title: "15-Min Go Market",
    desc: "Nearby groceries & essentials",
    icon: <IoFlashOutline />,
    cls: "za-pk-violet",
  },
  {
    key: "deals",
    title: "Exclusive Deals",
    desc: "Flash sales & member coupons",
    icon: <IoGiftOutline />,
    cls: "za-pk-pink",
  },
  {
    key: "pay",
    title: "100% Secure Pay",
    desc: "UPI, Cards, NetBanking & COD",
    icon: <IoShieldCheckmarkOutline />,
    cls: "za-pk-cyan",
  },
  {
    key: "returns",
    title: "7-Day Returns",
    desc: "Easy doorstep pickups & refunds",
    icon: <IoRefreshOutline />,
    cls: "za-pk-emerald",
  },
];

export const AuthShell = ({ mode = "login", shake = false, children }) => {
  const isRegister = mode === "register";

  return (
    <>
      <style>{AUTH_STYLES}</style>
      <section className={`za-section ${isRegister ? "za-mode-reg" : "za-mode-login"}`}>
        {/* Animated luminous mesh aura blobs */}
        <div className="za-aura za-aura-1" aria-hidden="true" />
        <div className="za-aura za-aura-2" aria-hidden="true" />
        <div className="za-aura za-aura-3" aria-hidden="true" />

        <div className={`za-shell ${shake ? "za-shake" : ""}`}>
          {/* ── LEFT: Brand Showcase Panel ── */}
          <aside className={`za-brand ${isRegister ? "za-brand-reg" : "za-brand-login"}`}>
            <div className="za-brand-glow-a" aria-hidden="true" />
            <div className="za-brand-glow-b" aria-hidden="true" />

            <div className="za-brand-top">
              <div className="za-logo-row">
                <div className="za-logo-badge">Z</div>
                <div className="za-logo-text-wrap">
                  <span className="za-logo-name">ZeeDaddy</span>
                  <span className="za-logo-tag">ONLINE SHOPPING</span>
                </div>
              </div>

              <span className="za-market-pill">
                <IoSparkles />
                <span>INDIA'S SMART MARKETPLACE</span>
              </span>

              <h1 className="za-hero-title">
                {isRegister ? (
                  <>
                    Create Your
                    <br />
                    <span className="za-hero-accent">Free Account.</span>
                  </>
                ) : (
                  <>
                    Shop Smart.
                    <br />
                    <span className="za-hero-accent">Live Better.</span>
                  </>
                )}
              </h1>

              <p className="za-hero-sub">
                {isRegister
                  ? "Join thousands of shoppers enjoying 15-min Go Market delivery, verified sellers, and exclusive app-only rewards."
                  : "Sign in to track orders live, unlock member discounts, save your wishlist, and enjoy ultra-fast checkout."}
              </p>

              {/* 2x2 Frosted Colorful Perks */}
              <div className="za-perks">
                {PERKS.map((perk) => (
                  <div className="za-perk" key={perk.key}>
                    <div className={`za-perk-icon ${perk.cls}`}>{perk.icon}</div>
                    <div className="za-perk-meta">
                      <strong>{perk.title}</strong>
                      <span>{perk.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Google Play Store Promo Chip */}
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="za-app-chip"
            >
              <div className="za-app-chip-ico">
                <GooglePlayLogo size={20} />
              </div>
              <div className="za-app-chip-meta">
                <span className="za-app-chip-kicker">GET IT ON GOOGLE PLAY</span>
                <strong className="za-app-chip-title">ZeeDaddy Android App</strong>
              </div>
              <IoOpenOutline className="za-app-chip-arrow" />
            </a>
          </aside>

          {/* ── RIGHT: Interactive Form Panel ── */}
          <div className="za-form-panel">
            <div className="za-accent-bar" />
            <div className="za-form-body">
              {children}

              <div className="za-trust-strip">
                <IoLockClosedOutline size={13} />
                <span>SSL Encrypted</span>
                <span className="za-trust-dot">•</span>
                <span>Verified OTP</span>
                <span className="za-trust-dot">•</span>
                <span>Zero Spam</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export const AuthStepBar = ({ steps = [], activeIndex = 0 }) => (
  <div className="za-stepper" aria-label="Progress">
    {steps.map((label, idx) => {
      const done = idx < activeIndex;
      const current = idx === activeIndex;
      return (
        <React.Fragment key={label}>
          <div className={`za-step ${done ? "done" : ""} ${current ? "current" : ""}`}>
            <span className="za-step-num">
              {done ? <IoCheckmarkCircle size={13} /> : idx + 1}
            </span>
            <span className="za-step-lbl">{label}</span>
          </div>
          {idx < steps.length - 1 && (
            <span className={`za-step-line ${idx < activeIndex ? "filled" : ""}`} />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

export const AuthMethodTabs = ({ tabs = [], activeTab, onChange, disabled = false }) => (
  <div className="za-tabs" role="tablist">
    {tabs.map((tab) => {
      const active = tab.id === activeTab;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          disabled={disabled}
          className={`za-tab ${active ? "active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          <span className="za-tab-icon">{tab.icon}</span>
          <span>{tab.label}</span>
        </button>
      );
    })}
  </div>
);

export const AuthInput = ({
  label,
  type = "text",
  name,
  value,
  onChange,
  onPaste,
  disabled = false,
  prefix,
  icon,
  rightSlot,
  valid = false,
  helperText,
  maxLength,
  autoComplete = "off",
}) => {
  const [focused, setFocused] = useState(false);
  const active = focused || String(value || "").length > 0 || Boolean(prefix);

  return (
    <div className="za-field">
      <div
        className={`za-input-box ${focused ? "focused" : ""} ${valid && !focused ? "is-valid" : ""} ${disabled ? "disabled" : ""}`}
      >
        {icon && <span className="za-lead-icon">{icon}</span>}

        <div className="za-input-main">
          <label className={`za-float-label ${active ? "active" : ""}`}>{label}</label>
          <div className="za-input-row">
            {prefix && <span className="za-prefix-badge">{prefix}</span>}
            <input
              type={type}
              name={name}
              value={value}
              onChange={onChange}
              onPaste={onPaste}
              disabled={disabled}
              maxLength={maxLength}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className="za-input"
              autoComplete={autoComplete}
            />
          </div>
        </div>

        <div className="za-right-slot">
          {rightSlot}
          {valid && <IoCheckmarkCircle className="za-valid-icon" aria-label="Valid" />}
        </div>
      </div>

      {helperText && <span className="za-helper">{helperText}</span>}
    </div>
  );
};

export const OtpSixBoxInput = ({ otp, setOtp, disabled = false, onSubmit }) => {
  const refs = useRef([]);
  const digits = Array.isArray(otp)
    ? otp
    : String(otp || "")
        .padEnd(6, " ")
        .slice(0, 6)
        .split("")
        .map((c) => (/\d/.test(c) ? c : ""));

  useEffect(() => {
    const firstEmpty = digits.findIndex((d) => !d);
    const targetIdx = firstEmpty === -1 ? 5 : firstEmpty;
    const id = setTimeout(() => refs.current[targetIdx]?.focus(), 140);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDigits = (nextArr) => {
    setOtp(nextArr.join(""));
  };

  const handleChange = (val, idx) => {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[idx] = "";
      updateDigits(next);
      return;
    }
    if (clean.length > 1) {
      const next = [...digits];
      clean.slice(0, 6 - idx).split("").forEach((ch, offset) => {
        next[idx + offset] = ch;
      });
      updateDigits(next);
      const focusIdx = Math.min(5, idx + clean.length);
      refs.current[focusIdx]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    updateDigits(next);
    if (idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      refs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < 5) {
      e.preventDefault();
      refs.current[idx + 1]?.focus();
    } else if (e.key === "Enter" && digits.join("").length === 6 && onSubmit) {
      e.preventDefault();
      onSubmit();
    }
  };

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!paste) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => paste[i] || "");
    updateDigits(next);
    const focusIdx = Math.min(5, paste.length - 1);
    refs.current[Math.max(0, focusIdx)]?.focus();
  };

  return (
    <div className="za-otp-wrap" onPaste={handlePaste} aria-label="6-digit OTP input">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={6}
          value={digit}
          onChange={(e) => handleChange(e.target.value, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          disabled={disabled}
          className={`za-otp-box ${digit ? "filled" : ""}`}
          aria-label={`OTP digit ${i + 1}`}
        />
      ))}
    </div>
  );
};

export const ResendCountdown = ({
  seconds = 0,
  total = 60,
  isResending = false,
  disabled = false,
  onResend,
}) => {
  const pct = total > 0 ? Math.max(0, Math.min(100, ((total - seconds) / total) * 100)) : 100;

  return (
    <div className="za-resend">
      {seconds > 0 ? (
        <>
          <div className="za-resend-row">
            <IoTimeOutline size={14} className="za-resend-ico" />
            <span>
              Resend code in <strong>{seconds}s</strong>
            </span>
          </div>
          <div className="za-resend-track" aria-hidden="true">
            <div className="za-resend-bar" style={{ width: `${pct}%` }} />
          </div>
        </>
      ) : (
        <div className="za-resend-row">
          <span>Didn't receive the code?</span>
          <button
            type="button"
            className="za-resend-btn"
            onClick={onResend}
            disabled={disabled || isResending}
          >
            {isResending ? "Sending..." : "Resend OTP"}
          </button>
        </div>
      )}
    </div>
  );
};

export const AUTH_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  .za-section {
    min-height: calc(100vh - 70px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem 1rem 2.75rem;
    position: relative;
    overflow: hidden;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    background:
      radial-gradient(circle at 12% 18%, rgba(255, 107, 43, 0.11), transparent 36%),
      radial-gradient(circle at 88% 15%, rgba(124, 58, 237, 0.13), transparent 38%),
      radial-gradient(circle at 75% 88%, rgba(236, 72, 153, 0.12), transparent 40%),
      radial-gradient(circle at 18% 85%, rgba(6, 182, 212, 0.10), transparent 35%),
      #f8f6ff;
  }

  .za-section.za-mode-reg {
    background:
      radial-gradient(circle at 12% 20%, rgba(16, 185, 129, 0.11), transparent 36%),
      radial-gradient(circle at 88% 14%, rgba(6, 182, 212, 0.13), transparent 38%),
      radial-gradient(circle at 80% 88%, rgba(236, 72, 153, 0.12), transparent 40%),
      radial-gradient(circle at 20% 84%, rgba(99, 102, 241, 0.12), transparent 35%),
      #f5f9ff;
  }

  .za-section * {
    box-sizing: border-box;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  }

  /* Animated ambient blobs */
  .za-aura {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    pointer-events: none;
    z-index: 0;
  }
  .za-aura-1 {
    width: 360px; height: 360px;
    top: -110px; left: -90px;
    background: rgba(255, 107, 43, 0.18);
    animation: zaFloat 10s ease-in-out infinite alternate;
  }
  .za-aura-2 {
    width: 380px; height: 380px;
    bottom: -120px; right: -100px;
    background: rgba(124, 58, 237, 0.18);
    animation: zaFloat 12s ease-in-out infinite alternate-reverse;
  }
  .za-aura-3 {
    width: 280px; height: 280px;
    top: 40%; right: 20%;
    background: rgba(236, 72, 153, 0.12);
    animation: zaFloat 14s ease-in-out infinite alternate;
  }
  @keyframes zaFloat {
    from { transform: translate(0, 0) scale(1); }
    to   { transform: translate(26px, 20px) scale(1.08); }
  }

  /* Split Card Shell */
  .za-shell {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 960px;
    display: grid;
    grid-template-columns: 1.04fr 1fr;
    border-radius: 6px;
    overflow: hidden;
    background: #ffffff;
    box-shadow:
      0 0 0 1px rgba(15, 23, 42, 0.06),
      0 18px 46px rgba(76, 29, 149, 0.14),
      0 4px 14px rgba(15, 23, 42, 0.06);
    animation: zaCardIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  @keyframes zaCardIn {
    from { opacity: 0; transform: translateY(20px) scale(0.985); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes zaShake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-7px); }
    40% { transform: translateX(7px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }
  .za-shake { animation: zaShake 0.42s ease; }

  /* ── Left Brand Panel ── */
  .za-brand {
    position: relative;
    overflow: hidden;
    padding: 2.25rem 2rem 1.85rem;
    color: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 1.75rem;
  }
  .za-brand-login {
    background: linear-gradient(145deg, #1e1b4b 0%, #4c1d95 36%, #9d174d 74%, #ea580c 100%);
  }
  .za-brand-reg {
    background: linear-gradient(145deg, #0f172a 0%, #0f766e 34%, #3730a3 72%, #be185d 100%);
  }
  .za-brand-glow-a {
    position: absolute;
    top: -80px; right: -80px;
    width: 240px; height: 240px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.22), transparent 70%);
    pointer-events: none;
  }
  .za-brand-glow-b {
    position: absolute;
    bottom: -90px; left: -60px;
    width: 250px; height: 250px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(6, 182, 212, 0.28), transparent 70%);
    pointer-events: none;
  }
  .za-brand-top { position: relative; z-index: 1; }

  .za-logo-row {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 1.4rem;
    padding: 8px 14px 8px 10px;
    border-radius: 6px;
    background: #000000;
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32);
  }
  .za-logo-badge {
    width: 42px; height: 42px;
    border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    font-size: 22px; font-weight: 800; color: #ffffff;
    background: #000000;
    border: 1.5px solid rgba(255, 255, 255, 0.35);
  }
  .za-logo-text-wrap { display: flex; flex-direction: column; line-height: 1.1; }
  .za-logo-name { font-size: 1.25rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
  .za-logo-tag { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.16em; color: #ffffff; opacity: 0.82; margin-top: 2px; }

  .za-market-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 11px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.24);
    backdrop-filter: blur(8px);
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #fef08a;
    margin-bottom: 1rem;
  }

  .za-hero-title {
    margin: 0 0 0.75rem;
    font-size: 2.15rem;
    line-height: 1.12;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  .za-hero-accent {
    background: linear-gradient(90deg, #fde047 0%, #fdba74 52%, #f9a8d4 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .za-hero-sub {
    margin: 0 0 1.4rem;
    font-size: 0.86rem;
    line-height: 1.55;
    color: rgba(255, 255, 255, 0.84);
    max-width: 390px;
  }

  /* Perks 2x2 */
  .za-perks {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .za-perk {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 10px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.11);
    border: 1px solid rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(10px);
    transition: transform 0.18s ease, background 0.18s ease;
  }
  .za-perk:hover {
    transform: translateY(-2px);
    background: rgba(255, 255, 255, 0.17);
  }
  .za-perk-icon {
    width: 34px; height: 34px;
    border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    font-size: 17px;
    color: #fff;
    flex-shrink: 0;
  }
  .za-pk-violet  { background: linear-gradient(135deg, #6366f1, #a855f7); }
  .za-pk-pink    { background: linear-gradient(135deg, #ff6b2b, #ec4899); }
  .za-pk-cyan    { background: linear-gradient(135deg, #06b6d4, #3b82f6); }
  .za-pk-emerald { background: linear-gradient(135deg, #10b981, #14b8a6); }

  .za-perk-meta { display: flex; flex-direction: column; min-width: 0; line-height: 1.2; }
  .za-perk-meta strong { font-size: 0.78rem; font-weight: 700; color: #fff; }
  .za-perk-meta span { font-size: 0.66rem; color: rgba(255, 255, 255, 0.74); margin-top: 2px; }

  /* Play Store promo chip */
  .za-app-chip {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 10px 13px;
    border-radius: 6px;
    text-decoration: none;
    color: #fff;
    background: rgba(15, 23, 42, 0.42);
    border: 1px solid rgba(255, 255, 255, 0.24);
    backdrop-filter: blur(10px);
    transition: transform 0.18s ease, background 0.18s ease;
  }
  .za-app-chip:hover {
    transform: translateY(-2px);
    background: rgba(15, 23, 42, 0.58);
  }
  .za-app-chip-ico {
    width: 36px; height: 36px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.94);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .za-app-chip-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.15; }
  .za-app-chip-kicker { font-size: 0.58rem; letter-spacing: 0.1em; font-weight: 700; color: #67e8f9; }
  .za-app-chip-title { font-size: 0.85rem; font-weight: 800; color: #fff; margin-top: 2px; }
  .za-app-chip-arrow { font-size: 16px; opacity: 0.85; flex-shrink: 0; }

  /* ── Right Form Panel ── */
  .za-form-panel {
    display: flex;
    flex-direction: column;
    background: #ffffff;
  }
  .za-accent-bar {
    height: 4px;
    width: 100%;
    flex-shrink: 0;
    background: linear-gradient(90deg, #FF6B2B 0%, #EC4899 28%, #7C3AED 56%, #06B6D4 82%, #10B981 100%);
  }
  .za-form-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 1.85rem 2rem 1.5rem;
  }

  .za-form-head { margin-bottom: 1.15rem; }
  .za-title {
    margin: 0 0 0.25rem;
    font-size: 1.55rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    background: linear-gradient(90deg, #0f172a 0%, #4c1d95 60%, #be185d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .za-subtitle {
    margin: 0;
    font-size: 0.85rem;
    color: #64748b;
    line-height: 1.45;
  }

  /* Stepper */
  .za-stepper {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 1.1rem;
  }
  .za-step {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: #94a3b8;
    font-size: 0.72rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .za-step-num {
    width: 20px; height: 20px;
    border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 0.68rem;
    font-weight: 800;
    background: #f1f5f9;
    color: #64748b;
    border: 1px solid #e2e8f0;
    transition: all 0.2s ease;
  }
  .za-step.current { color: #5b21b6; }
  .za-step.current .za-step-num {
    background: linear-gradient(135deg, #FF6B2B, #EC4899, #7C3AED);
    color: #fff;
    border-color: transparent;
    box-shadow: 0 3px 10px rgba(124, 58, 237, 0.3);
  }
  .za-step.done { color: #059669; }
  .za-step.done .za-step-num {
    background: #dcfce7;
    color: #059669;
    border-color: #86efac;
  }
  .za-step-line {
    flex: 1;
    height: 2px;
    min-width: 14px;
    border-radius: 99px;
    background: #e2e8f0;
    transition: background 0.25s ease;
  }
  .za-step-line.filled {
    background: linear-gradient(90deg, #10b981, #7c3aed);
  }

  /* Segmented Auth Method Tabs */
  .za-tabs {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 6px;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    margin-bottom: 1.15rem;
  }
  .za-tab {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 8px 6px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: #64748b;
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.2s ease;
  }
  .za-tab:hover:not(:disabled):not(.active) {
    color: #0f172a;
    background: rgba(255, 255, 255, 0.65);
  }
  .za-tab.active {
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 52%, #7C3AED 100%);
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(236, 72, 153, 0.28);
  }
  .za-tab:disabled { opacity: 0.55; cursor: not-allowed; }
  .za-tab-icon { display: inline-flex; font-size: 14px; }

  /* Form layout */
  .za-form {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }

  /* Floating Input */
  .za-field { display: flex; flex-direction: column; gap: 4px; }
  .za-input-box {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 12px;
    border-radius: 6px;
    border: 1.5px solid #e2e8f0;
    background: #f8fafc;
    min-height: 54px;
    transition: all 0.18s ease;
  }
  .za-input-box.focused {
    border-color: #7c3aed;
    background: #ffffff;
    box-shadow: 0 0 0 3.5px rgba(124, 58, 237, 0.13);
  }
  .za-input-box.is-valid {
    border-color: #86efac;
    background: #f0fdf4;
  }
  .za-input-box.disabled { opacity: 0.6; pointer-events: none; }

  .za-lead-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    color: #7c3aed;
    flex-shrink: 0;
  }
  .za-input-main {
    position: relative;
    flex: 1;
    min-width: 0;
    padding: 18px 0 6px;
  }
  .za-float-label {
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.87rem;
    font-weight: 500;
    color: #94a3b8;
    pointer-events: none;
    transition: all 0.16s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .za-float-label.active {
    top: 6px;
    transform: translateY(0);
    font-size: 0.67rem;
    font-weight: 700;
    color: #7c3aed;
    letter-spacing: 0.02em;
  }
  .za-input-row {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .za-prefix-badge {
    font-size: 0.78rem;
    font-weight: 800;
    color: #4c1d95;
    background: #ede9fe;
    padding: 2px 7px;
    border-radius: 4px;
    flex-shrink: 0;
  }
  .za-input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    font-size: 0.92rem;
    font-weight: 600;
    color: #0f172a;
    padding: 0;
  }
  .za-right-slot {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .za-valid-icon {
    font-size: 18px;
    color: #10b981;
  }
  .za-count-pill {
    font-size: 0.68rem;
    font-weight: 700;
    color: #64748b;
    background: #e2e8f0;
    padding: 2px 6px;
    border-radius: 99px;
  }
  .za-eye-btn {
    border: none;
    background: transparent;
    color: #64748b;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 4px;
    border-radius: 5px;
    font-size: 18px;
  }
  .za-eye-btn:hover { background: #ede9fe; color: #6d28d9; }
  .za-helper { font-size: 0.72rem; color: #64748b; padding-left: 4px; }

  /* Inline Options Row (Remember / Forgot / Terms) */
  .za-options-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 0.78rem;
    color: #475569;
  }
  .za-check-label {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
    user-select: none;
    font-weight: 500;
  }
  .za-check-label input[type="checkbox"] {
    width: 15px;
    height: 15px;
    accent-color: #7c3aed;
    cursor: pointer;
  }
  .za-link {
    color: #7c3aed;
    font-weight: 700;
    text-decoration: none;
    transition: color 0.15s ease;
  }
  .za-link:hover { color: #ec4899; text-decoration: underline; }

  /* Contact Chip on OTP Step */
  .za-contact-chip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 12px;
    border-radius: 6px;
    background: linear-gradient(90deg, #f5f3ff, #fdf2f8);
    border: 1px solid #ddd6fe;
    font-size: 0.82rem;
    color: #1e1b4b;
    font-weight: 700;
  }
  .za-edit-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    border: none;
    background: #ffffff;
    color: #7c3aed;
    font-size: 0.73rem;
    font-weight: 700;
    padding: 4px 9px;
    border-radius: 5px;
    cursor: pointer;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
  }
  .za-edit-btn:hover:not(:disabled) { background: #7c3aed; color: #fff; }
  .za-edit-btn:disabled { opacity: 0.5; cursor: not-allowed; }

  /* 6-Box OTP */
  .za-otp-wrap {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 8px;
    margin: 0.4rem 0 0.15rem;
  }
  .za-otp-box {
    width: 100%;
    height: 54px;
    border-radius: 6px;
    border: 1.5px solid #cbd5e1;
    background: #f8fafc;
    text-align: center;
    font-size: 1.28rem;
    font-weight: 800;
    color: #0f172a;
    outline: none;
    caret-color: #ec4899;
    transition: all 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .za-otp-box:focus {
    border-color: #7c3aed;
    background: #ffffff;
    transform: translateY(-2px);
    box-shadow: 0 6px 14px rgba(124, 58, 237, 0.18), 0 0 0 3px rgba(124, 58, 237, 0.14);
  }
  .za-otp-box.filled {
    border-color: #ec4899;
    background: linear-gradient(180deg, #fff1f2 0%, #ffffff 100%);
    color: #4c1d95;
  }

  /* Resend Countdown */
  .za-resend {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
    margin-top: 0.2rem;
  }
  .za-resend-row {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.8rem;
    color: #64748b;
  }
  .za-resend-row strong { color: #7c3aed; font-weight: 800; }
  .za-resend-ico { color: #7c3aed; }
  .za-resend-track {
    width: 100%;
    height: 4px;
    border-radius: 99px;
    background: #e2e8f0;
    overflow: hidden;
  }
  .za-resend-bar {
    height: 100%;
    border-radius: 99px;
    background: linear-gradient(90deg, #FF6B2B, #EC4899, #7C3AED);
    transition: width 0.9s linear;
  }
  .za-resend-btn {
    border: none;
    background: none;
    color: #ec4899;
    font-size: 0.8rem;
    font-weight: 800;
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
  }
  .za-resend-btn:hover:not(:disabled) { color: #7c3aed; }
  .za-resend-btn:disabled { opacity: 0.5; cursor: not-allowed; }

  /* Back button */
  .za-back-btn {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #475569;
    font-size: 0.78rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .za-back-btn:hover:not(:disabled) {
    background: #ede9fe;
    border-color: #c4b5fd;
    color: #5b21b6;
  }
  .za-back-btn:disabled { opacity: 0.5; cursor: not-allowed; }

  /* Pending registration callout */
  .za-callout {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 6px;
    background: #fff7ed;
    border: 1px solid #fed7aa;
    font-size: 0.78rem;
    color: #9a3412;
  }
  .za-callout-btn {
    border: none;
    border-radius: 5px;
    padding: 5px 10px;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    color: #fff;
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  /* Primary CTA Button */
  .za-submit-btn {
    width: 100%;
    min-height: 48px;
    padding: 0.8rem 1.25rem;
    border: none;
    border-radius: 6px;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 52%, #7C3AED 100%);
    color: #ffffff;
    font-size: 0.92rem;
    font-weight: 800;
    letter-spacing: 0.01em;
    cursor: pointer;
    box-shadow: 0 8px 22px rgba(236, 72, 153, 0.32), 0 2px 8px rgba(124, 58, 237, 0.22);
    transition: transform 0.16s ease, box-shadow 0.16s ease, filter 0.16s ease;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 0.2rem;
  }
  .za-submit-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    filter: brightness(1.04);
    box-shadow: 0 12px 28px rgba(236, 72, 153, 0.38), 0 4px 12px rgba(124, 58, 237, 0.28);
  }
  .za-submit-btn:active:not(:disabled) { transform: translateY(0); }
  .za-submit-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    box-shadow: none;
    transform: none;
  }

  /* Switch Link */
  .za-switch {
    text-align: center;
    font-size: 0.83rem;
    color: #64748b;
    margin: 0.35rem 0 0;
  }

  /* Bottom Trust Strip */
  .za-trust-strip {
    margin-top: auto;
    padding-top: 1.25rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 0.7rem;
    font-weight: 600;
    color: #94a3b8;
  }
  .za-trust-dot { opacity: 0.5; }

  /* Responsive */
  @media (max-width: 860px) {
    .za-shell {
      grid-template-columns: 1fr;
      max-width: 460px;
      border-radius: 6px;
    }
    .za-brand {
      padding: 1.5rem 1.4rem 1.25rem;
      gap: 1rem;
    }
    .za-hero-title { font-size: 1.6rem; margin-bottom: 0.45rem; }
    .za-hero-sub { font-size: 0.8rem; margin-bottom: 0.9rem; }
    .za-perks { display: none; }
    .za-form-body { padding: 1.45rem 1.35rem 1.25rem; }
  }

  @media (max-width: 420px) {
    .za-section { padding: 1rem 0.65rem 2rem; }
    .za-tab { font-size: 0.69rem; padding: 7px 4px; gap: 3px; }
    .za-otp-box { height: 48px; font-size: 1.12rem; }
    .za-otp-wrap { gap: 6px; }
  }
`;
