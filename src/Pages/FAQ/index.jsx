import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  IoSearch,
  IoClose,
  IoChevronDown,
  IoHelpCircleOutline,
  IoThumbsUpOutline,
  IoThumbsDownOutline,
  IoHeadsetOutline,
  IoSparkles,
} from "react-icons/io5";
import { fetchCommerceSettings } from "../../store/contentSlice";

const VOTE_KEY = "zd_faq_votes";

const FAQ = () => {
  const dispatch = useDispatch();
  const commerce = useSelector((state) => state.content?.commerceSettings || {});
  const freeAbove = Number(commerce?.freeShippingAbove || 499);
  const shipFee = Number(commerce?.shippingFee || 40);

  const faqGroups = useMemo(
    () => [
      {
        category: "General",
        color: "#6366f1",
        bg: "#eef2ff",
        items: [
          { q: "What is ZeeDaddy?", a: "ZeeDaddy connects buyers with verified sellers across India — combining marketplace shopping (fashion, electronics, home) with 15-minute hyperlocal Go Market delivery." },
          { q: "How do I create an account?", a: "Click Login / Register, enter your mobile number or email, verify the 6-digit OTP, and start shopping immediately." },
          { q: "Is my personal data safe?", a: "Yes! All traffic uses 256-bit SSL encryption and tokenized authentication. We never sell personal data to third parties." },
        ],
      },
      {
        category: "Orders & Shipping",
        color: "#0ea5e9",
        bg: "#f0f9ff",
        items: [
          { q: "What are the delivery charges?", a: freeAbove > 0 ? `Orders above ₹${freeAbove} qualify for FREE delivery! Below that, standard shipping is approximately ₹${shipFee} depending on your order and zone.` : "Delivery charges are calculated transparently at checkout and may be FREE for eligible orders." },
          { q: "How do I track my order?", a: "Go to My Orders in your account menu to see live status steps — Order Placed, Packing, Shipped, and Delivered." },
          { q: "How fast is Go Market delivery?", a: "Go Market orders from nearby partner shops and restaurants arrive in approximately 15–30 minutes depending on distance." },
        ],
      },
      {
        category: "Payments & Coupons",
        color: "#ec4899",
        bg: "#fdf2f8",
        items: [
          { q: "Which payment methods are supported?", a: "We support UPI, Credit/Debit Cards, NetBanking (Razorpay), Cash on Delivery (COD), and PayPal where available." },
          { q: "How do I apply a coupon code?", a: "Visit the Offers page to copy active codes or click Apply straight inside your Cart or Checkout summary." },
          { q: "What if money is deducted on a failed order?", a: "Failed online payments are automatically refunded to your original payment method within 3–5 business days." },
        ],
      },
      {
        category: "Returns & Refunds",
        color: "#10b981",
        bg: "#ecfdf5",
        items: [
          { q: "What is your return policy?", a: "Most non-perishable items come with a 7-day hassle-free return window if unused and in original packaging with tags." },
          { q: "How do I request a return?", a: "Open My Orders, select your delivered order, and submit a return request. Our team arranges pickup and refund." },
        ],
      },
      {
        category: "Selling on ZeeDaddy",
        color: "#f97316",
        bg: "#fff7ed",
        items: [
          { q: "How much does it cost to become a seller?", a: "₹0 setup fee! Register on the Become a Seller page, verify your email OTP, list products, and start selling." },
          { q: "How do sellers get paid?", a: "Earnings settle directly to your verified bank account through the seller wallet payout system." },
        ],
      },
    ],
    [freeAbove, shipFee],
  );

  const [activeCat, setActiveCat] = useState("All");
  const [search, setSearch] = useState("");
  const [openKey, setOpenKey] = useState("0-0");
  const [expandAll, setExpandAll] = useState(false);
  const [votes, setVotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(VOTE_KEY) || "{}");
    } catch {
      return {};
    }
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchCommerceSettings({}));
  }, [dispatch]);

  const handleVote = (q, val) => {
    setVotes((prev) => {
      const next = { ...prev, [q]: val };
      try {
        localStorage.setItem(VOTE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqGroups
      .filter((g) => activeCat === "All" || g.category === activeCat)
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (item) =>
            !q ||
            item.q.toLowerCase().includes(q) ||
            item.a.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [faqGroups, activeCat, search]);

  const totalCount = filteredGroups.reduce((s, g) => s + g.items.length, 0);

  return (
    <section className="zfq-page">
      <style>{FAQ_STYLES}</style>
      <div className="zfq-container">
        <div className="zfq-hero">
          <div className="zfq-rainbow" />
          <div className="zfq-hero-body">
            <span className="zfq-eyebrow"><IoSparkles size={12} /> Help Center</span>
            <h1>Frequently Asked Questions</h1>
            <p>Instant answers for orders, delivery fees, payments, returns & selling.</p>
            <div className="zfq-sw">
              <IoSearch className="zfq-si" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any question (e.g. refund, COD, shipping, OTP)..."
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear">
                  <IoClose size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="zfq-toolbar">
          <div className="zfq-cats">
            <button
              type="button"
              className={`zfq-cat ${activeCat === "All" ? "active" : ""}`}
              onClick={() => setActiveCat("All")}
            >
              All ({faqGroups.reduce((s, g) => s + g.items.length, 0)})
            </button>
            {faqGroups.map((g) => (
              <button
                key={g.category}
                type="button"
                className={`zfq-cat ${activeCat === g.category ? "active" : ""}`}
                onClick={() => setActiveCat(g.category)}
              >
                {g.category} ({g.items.length})
              </button>
            ))}
          </div>
          <button
            type="button"
            className="zfq-expand-btn"
            onClick={() => setExpandAll((v) => !v)}
          >
            {expandAll ? "Collapse All" : "Expand All"}
          </button>
        </div>

        {totalCount === 0 ? (
          <div className="zfq-empty">
            <IoHelpCircleOutline size={36} />
            <h3>No matching questions found</h3>
            <p>Try a shorter keyword or chat with our support team.</p>
            <button type="button" onClick={() => { setSearch(""); setActiveCat("All"); }}>
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="zfq-groups">
            {filteredGroups.map((group, gIdx) => (
              <div key={group.category} className="zfq-group">
                <div className="zfq-g-head" style={{ "--gc": group.color, "--gb": group.bg }}>
                  <span className="zfq-g-badge">{group.category}</span>
                  <span>{group.items.length} question{group.items.length === 1 ? "" : "s"}</span>
                </div>
                {group.items.map((item, iIdx) => {
                  const key = `${gIdx}-${iIdx}`;
                  const isOpen = expandAll || openKey === key;
                  const vote = votes[item.q];
                  return (
                    <div key={item.q} className={`zfq-item ${isOpen ? "is-open" : ""}`} style={{ "--gc": group.color }}>
                      <button
                        type="button"
                        className="zfq-q"
                        onClick={() => setOpenKey(openKey === key ? "" : key)}
                      >
                        <span>{item.q}</span>
                        <IoChevronDown className="zfq-chev" size={18} />
                      </button>
                      {isOpen && (
                        <div className="zfq-a">
                          <p>{item.a}</p>
                          <div className="zfq-vote-row">
                            <span>Was this helpful?</span>
                            <button
                              type="button"
                              className={vote === "yes" ? "yes" : ""}
                              onClick={() => handleVote(item.q, "yes")}
                            >
                              <IoThumbsUpOutline size={13} /> Yes
                            </button>
                            <button
                              type="button"
                              className={vote === "no" ? "no" : ""}
                              onClick={() => handleVote(item.q, "no")}
                            >
                              <IoThumbsDownOutline size={13} /> No
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        <div className="zfq-cta-card">
          <div>
            <h3>Still have a question?</h3>
            <p>Our friendly support team is ready to help via WhatsApp, Call, or Email.</p>
          </div>
          <Link to="/contact" className="zfq-cta-btn">
            <IoHeadsetOutline size={17} /> Contact Support
          </Link>
        </div>
      </div>
    </section>
  );
};

const FAQ_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zfq-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(99, 102, 241, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(236, 72, 153, 0.08), transparent 36%), #f8f7fc; }
  .zfq-page * { box-sizing: border-box; font-family: inherit; }
  .zfq-container { max-width: 1020px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 18px; }
  .zfq-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 30px rgba(79, 70, 229, 0.08); }
  .zfq-rainbow { height: 4px; background: linear-gradient(90deg, #6366f1, #ec4899, #f97316, #10b981, #06b6d4); }
  .zfq-hero-body { padding: 30px 24px; text-align: center; display: flex; flex-direction: column; align-items: center; }
  .zfq-eyebrow { display: inline-flex; align-items: center; gap: 5px; padding: 4px 11px; border-radius: 999px; font-size: 11px; font-weight: 800; color: #6d28d9; background: #f5f3ff; border: 1px solid #ddd6fe; margin-bottom: 10px; }
  .zfq-hero-body h1 { margin: 0 0 6px; font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; color: #0f172a; }
  .zfq-hero-body p { margin: 0 0 18px; font-size: 0.92rem; color: #64748b; }
  .zfq-sw { position: relative; width: 100%; max-width: 520px; }
  .zfq-si { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .zfq-sw input { width: 100%; height: 44px; padding: 0 38px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #f8fafc; font-size: 13.5px; outline: none; }
  .zfq-sw input:focus { border-color: #6366f1; background: #fff; }
  .zfq-sw button { position: absolute; right: 11px; top: 50%; transform: translateY(-50%); border: none; background: #e2e8f0; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zfq-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .zfq-cats { display: flex; flex-wrap: wrap; gap: 7px; }
  .zfq-cat { padding: 6px 13px; border-radius: 999px; border: 1.5px solid #e2e8f0; background: #fff; color: #334155; font-size: 12px; font-weight: 700; cursor: pointer; }
  .zfq-cat.active { background: linear-gradient(135deg, #6366f1, #ec4899); border-color: transparent; color: #fff; }
  .zfq-expand-btn { padding: 6px 13px; border-radius: 5px; border: 1px solid #c7d2fe; background: #eef2ff; color: #4338ca; font-size: 12px; font-weight: 800; cursor: pointer; }
  .zfq-groups { display: flex; flex-direction: column; gap: 16px; }
  .zfq-group { background: #fff; border-radius: 6px; padding: 16px 18px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04); display: flex; flex-direction: column; gap: 8px; }
  .zfq-g-head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 8px; border-bottom: 1px solid #f1f5f9; font-size: 11.5px; color: #94a3b8; font-weight: 700; }
  .zfq-g-badge { padding: 4px 10px; border-radius: 5px; background: var(--gb); color: var(--gc); font-size: 11.5px; font-weight: 800; }
  .zfq-item { border: 1px solid #f1f5f9; border-radius: 6px; overflow: hidden; }
  .zfq-item.is-open { border-color: color-mix(in srgb, var(--gc) 35%, #e2e8f0); }
  .zfq-q { width: 100%; padding: 13px 15px; border: none; background: transparent; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 0.92rem; font-weight: 700; color: #0f172a; text-align: left; cursor: pointer; }
  .zfq-chev { color: #94a3b8; transition: transform 0.2s ease; flex-shrink: 0; }
  .zfq-item.is-open .zfq-chev { transform: rotate(180deg); color: var(--gc); }
  .zfq-a { padding: 0 15px 14px; font-size: 0.87rem; color: #475569; line-height: 1.6; }
  .zfq-a p { margin: 0 0 10px; }
  .zfq-vote-row { display: flex; align-items: center; gap: 8px; font-size: 11.5px; font-weight: 700; color: #94a3b8; }
  .zfq-vote-row button { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 999px; border: 1px solid #e2e8f0; background: #f8fafc; color: #475569; font-size: 11px; font-weight: 700; cursor: pointer; }
  .zfq-vote-row button.yes { background: #ecfdf5; border-color: #6ee7b7; color: #047857; }
  .zfq-vote-row button.no { background: #fff1f2; border-color: #fda4af; color: #be123c; }
  .zfq-empty { background: #fff; border-radius: 6px; padding: 48px 20px; text-align: center; color: #64748b; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .zfq-empty button { margin-top: 6px; padding: 8px 16px; border: none; border-radius: 5px; background: #6366f1; color: #fff; font-weight: 700; cursor: pointer; }
  .zfq-cta-card { border-radius: 6px; padding: 22px 26px; background: linear-gradient(135deg, #4f46e5, #ec4899); color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .zfq-cta-card h3 { margin: 0 0 4px; font-size: 1.2rem; font-weight: 800; }
  .zfq-cta-card p { margin: 0; font-size: 0.88rem; opacity: 0.9; }
  .zfq-cta-btn { height: 42px; padding: 0 20px; border-radius: 6px; background: #fff; color: #4f46e5; text-decoration: none; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; }
`;

export default FAQ;
