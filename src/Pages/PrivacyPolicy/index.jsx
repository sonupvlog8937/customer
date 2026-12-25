import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoShieldCheckmarkOutline,
  IoSearch,
  IoClose,
  IoPrintOutline,
  IoChevronDown,
  IoMailOutline,
  IoSettingsOutline,
  IoDocumentTextOutline,
} from "react-icons/io5";

const SECTIONS = [
  {
    id: "collect",
    title: "1. Information We Collect",
    tag: "Data",
    color: "#6366f1",
    bg: "#eef2ff",
    summary: "Only what is needed to fulfill your orders securely.",
    items: [
      "Account identity details such as your full name, email address, and verified mobile number.",
      "Authentication tokens and OTP verification timestamps (never stored in plain text).",
      "Delivery addresses, saved preferences, wishlist, and cart items.",
      "Basic device type, browser, and app usage metrics to improve speed and reliability.",
    ],
  },
  {
    id: "use",
    title: "2. How We Use Your Information",
    tag: "Usage",
    color: "#ec4899",
    bg: "#fdf2f8",
    summary: "To deliver orders, send OTPs, and improve your shopping experience.",
    items: [
      "Process orders, coordinate deliveries, and handle returns or refunds.",
      "Send secure OTP codes for login, registration, and password resets.",
      "Deliver relevant offers, coupons, and order status updates (customizable in Notification Settings).",
      "Detect fraud, abuse, and unauthorized account activity.",
    ],
  },
  {
    id: "sharing",
    title: "3. Sharing of Information",
    tag: "Privacy",
    color: "#10b981",
    bg: "#ecfdf5",
    summary: "We NEVER sell your personal data to third parties.",
    items: [
      "Shared strictly with verified sellers, delivery partners, and payment gateways (Razorpay / PayPal) to complete your orders.",
      "Shared with legal or regulatory authorities only when required by applicable law.",
    ],
  },
  {
    id: "security",
    title: "4. Data Security",
    tag: "Security",
    color: "#0ea5e9",
    bg: "#f0f9ff",
    summary: "256-bit SSL encryption and tokenized authentication.",
    items: [
      "All network traffic between your device and ZeeDaddy servers is encrypted via HTTPS/SSL.",
      "Passwords are hashed securely, and card details are never stored on ZeeDaddy servers.",
      "Access to sensitive customer information is strictly role-restricted.",
    ],
  },
  {
    id: "cookies",
    title: "5. Cookies & Local Storage",
    tag: "Storage",
    color: "#f59e0b",
    bg: "#fffbeb",
    summary: "Used for fast login sessions, preferences, and smart search.",
    items: [
      "Session tokens keep you signed in smoothly across visits.",
      "Preferences such as recently viewed products, saved blog bookmarks, and haptics settings stay on your device.",
      "You can clear local API cache anytime from Settings.",
    ],
  },
  {
    id: "third-party",
    title: "6. Third-Party Services",
    tag: "Partners",
    color: "#8b5cf6",
    bg: "#f5f3ff",
    summary: "Trusted payment, hosting, and notification partners.",
    items: [
      "Payment gateways such as Razorpay and PayPal for PCI-DSS compliant transactions.",
      "Cloud media and infrastructure providers for fast image delivery and uptime.",
      "Optional analytics to understand site performance and fix bugs faster.",
    ],
  },
  {
    id: "rights",
    title: "7. Your Rights & Controls",
    tag: "Control",
    color: "#14b8a6",
    bg: "#f0fdfa",
    summary: "Update, manage, or delete your account anytime.",
    items: [
      "Edit your profile name, contact info, password, and saved addresses anytime from My Account.",
      "Control email, push, and promo alerts individually in Notification Settings.",
      "Request permanent account deletion directly from the Danger Zone inside My Account.",
    ],
  },
  {
    id: "children",
    title: "8. Children's Privacy",
    tag: "Safety",
    color: "#f43f5e",
    bg: "#fff1f2",
    summary: "Intended for users aged 13 and above.",
    items: [
      "ZeeDaddy does not knowingly collect personal information from children under 13.",
      "If you believe a child has submitted data, please contact us so we can promptly remove it.",
    ],
  },
  {
    id: "changes",
    title: "9. Policy Updates",
    tag: "Updates",
    color: "#64748b",
    bg: "#f8fafc",
    summary: "We keep our policy transparent as features evolve.",
    items: [
      "We may update this Privacy Policy periodically to reflect new features or legal requirements.",
      "Material changes will be highlighted with an updated effective date at the top of this page.",
    ],
  },
  {
    id: "contact",
    title: "10. Contact Our Privacy Team",
    tag: "Support",
    color: "#4f46e5",
    bg: "#eef2ff",
    summary: "Questions? Reach out directly to ZeeDaddy Support.",
    items: [
      "Email: sonupvlog8937@gmail.com",
      "Phone / WhatsApp: +91 8969737537 (Mon–Sat, 9 AM – 6 PM IST)",
      "Address: Paibigha, Makhdumpur, Jehanabad, Bihar 804424, India",
    ],
  },
];

const PrivacyPolicy = () => {
  const [search, setSearch] = useState("");
  const [openIds, setOpenIds] = useState(() => new Set(SECTIONS.map((s) => s.id)));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.items.some((i) => i.toLowerCase().includes(q)),
    );
  }, [search]);

  const toggleSection = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const jumpTo = (id) => {
    setOpenIds((prev) => new Set(prev).add(id));
    document.getElementById(`pp-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="zpp-page">
      <style>{PRIVACY_STYLES}</style>
      <div className="zpp-container">
        {/* Hero */}
        <div className="zpp-hero">
          <div className="zpp-rainbow" />
          <div className="zpp-hero-body">
            <div>
              <span className="zpp-eyebrow">
                <IoShieldCheckmarkOutline size={13} /> Trust & Transparency
              </span>
              <h1>Privacy Policy</h1>
              <p>
                Effective Date: <strong>17 March 2026</strong> • How ZeeDaddy protects, uses, and respects your personal data.
              </p>
            </div>
            <button type="button" className="zpp-print-btn" onClick={() => window.print()}>
              <IoPrintOutline size={16} /> Print / Save PDF
            </button>
          </div>
          <div className="zpp-search-bar">
            <div className="zpp-sw">
              <IoSearch className="zpp-si" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search privacy topics (e.g. OTP, refund, cookies, delete)..."
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear">
                  <IoClose size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="zpp-layout">
          {/* Sticky Table of Contents */}
          <aside className="zpp-toc">
            <div className="zpp-toc-head">
              <IoDocumentTextOutline size={15} /> Contents
            </div>
            {SECTIONS.map((s) => (
              <button key={s.id} type="button" className="zpp-toc-link" onClick={() => jumpTo(s.id)}>
                <span className="zpp-toc-dot" style={{ background: s.color }} />
                <span>{s.title}</span>
              </button>
            ))}
            <div className="zpp-toc-actions">
              <Link to="/settings" className="zpp-ql">
                <IoSettingsOutline size={14} /> Manage Preferences
              </Link>
              <Link to="/contact" className="zpp-ql">
                <IoMailOutline size={14} /> Contact Support
              </Link>
            </div>
          </aside>

          {/* Sections */}
          <div className="zpp-sections">
            {filtered.length === 0 ? (
              <div className="zpp-empty">
                <p>No policy sections matched "{search}".</p>
                <button type="button" onClick={() => setSearch("")}>Reset Search</button>
              </div>
            ) : (
              filtered.map((s) => {
                const isOpen = openIds.has(s.id);
                return (
                  <div
                    key={s.id}
                    id={`pp-${s.id}`}
                    className={`zpp-card ${isOpen ? "is-open" : ""}`}
                    style={{ "--pp-color": s.color, "--pp-bg": s.bg }}
                  >
                    <button type="button" className="zpp-card-head" onClick={() => toggleSection(s.id)}>
                      <div className="zpp-ch-left">
                        <span className="zpp-tag">{s.tag}</span>
                        <div>
                          <h2>{s.title}</h2>
                          <p>{s.summary}</p>
                        </div>
                      </div>
                      <IoChevronDown className="zpp-chev" size={18} />
                    </button>
                    {isOpen && (
                      <div className="zpp-card-body">
                        <ul>
                          {s.items.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

const PRIVACY_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zpp-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(16, 185, 129, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(99, 102, 241, 0.09), transparent 36%), #f8f7fc; }
  .zpp-page * { box-sizing: border-box; font-family: inherit; }
  .zpp-container { max-width: 1180px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 20px; }
  .zpp-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 30px rgba(79, 70, 229, 0.08); }
  .zpp-rainbow { height: 4px; background: linear-gradient(90deg, #10b981, #06b6d4, #6366f1, #ec4899, #f97316); }
  .zpp-hero-body { padding: 26px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .zpp-eyebrow { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 999px; margin-bottom: 10px; }
  .zpp-hero-body h1 { margin: 0 0 6px; font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; color: #0f172a; }
  .zpp-hero-body p { margin: 0; font-size: 0.9rem; color: #64748b; }
  .zpp-print-btn { height: 40px; padding: 0 16px; border-radius: 6px; border: 1px solid #c7d2fe; background: #eef2ff; color: #4338ca; font-size: 12.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .zpp-print-btn:hover { background: #4f46e5; color: #fff; }
  .zpp-search-bar { padding: 12px 26px 18px; border-top: 1px solid #f1f5f9; background: #fafafe; }
  .zpp-sw { position: relative; max-width: 520px; }
  .zpp-si { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .zpp-sw input { width: 100%; height: 40px; padding: 0 36px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; font-size: 13px; outline: none; }
  .zpp-sw input:focus { border-color: #10b981; }
  .zpp-sw button { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); border: none; background: #f1f5f9; border-radius: 50%; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zpp-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
  .zpp-toc { position: sticky; top: 92px; background: #fff; border-radius: 6px; padding: 16px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05); display: flex; flex-direction: column; gap: 4px; }
  .zpp-toc-head { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; padding: 2px 8px 8px; }
  .zpp-toc-link { display: flex; align-items: center; gap: 8px; text-align: left; padding: 7px 9px; border-radius: 5px; border: none; background: transparent; font-size: 12px; font-weight: 600; color: #334155; cursor: pointer; }
  .zpp-toc-link:hover { background: #f5f3ff; color: #4f46e5; }
  .zpp-toc-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .zpp-toc-actions { margin-top: 10px; padding-top: 10px; border-top: 1px solid #f1f5f9; display: flex; flex-direction: column; gap: 6px; }
  .zpp-ql { display: inline-flex; align-items: center; gap: 6px; padding: 7px 10px; border-radius: 5px; background: #f8fafc; color: #4338ca; font-size: 12px; font-weight: 700; text-decoration: none; }
  .zpp-sections { display: flex; flex-direction: column; gap: 12px; }
  .zpp-card { background: #fff; border-radius: 6px; border: 1px solid rgba(15, 23, 42, 0.06); border-left: 4px solid var(--pp-color); overflow: hidden; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04); scroll-margin-top: 100px; }
  .zpp-card-head { width: 100%; padding: 16px 20px; border: none; background: transparent; display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer; text-align: left; }
  .zpp-ch-left { display: flex; align-items: center; gap: 12px; }
  .zpp-tag { padding: 4px 9px; border-radius: 5px; background: var(--pp-bg); color: var(--pp-color); font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; flex-shrink: 0; }
  .zpp-card-head h2 { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; }
  .zpp-card-head p { margin: 2px 0 0; font-size: 12px; color: #64748b; }
  .zpp-chev { color: #94a3b8; transition: transform 0.2s ease; flex-shrink: 0; }
  .zpp-card.is-open .zpp-chev { transform: rotate(180deg); color: var(--pp-color); }
  .zpp-card-body { padding: 0 20px 18px 20px; border-top: 1px solid #f1f5f9; }
  .zpp-card-body ul { margin: 12px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 8px; font-size: 0.88rem; color: #334155; line-height: 1.55; }
  .zpp-empty { background: #fff; border-radius: 6px; padding: 36px; text-align: center; color: #64748b; }
  .zpp-empty button { margin-top: 10px; padding: 8px 16px; border: none; border-radius: 5px; background: #4f46e5; color: #fff; font-weight: 700; cursor: pointer; }
  @media (max-width: 900px) { .zpp-layout { grid-template-columns: 1fr; } .zpp-toc { position: static; } }
  @media print { .zpp-toc, .zpp-print-btn, .zpp-search-bar { display: none !important; } .zpp-layout { grid-template-columns: 1fr; } }
`;

export default PrivacyPolicy;
