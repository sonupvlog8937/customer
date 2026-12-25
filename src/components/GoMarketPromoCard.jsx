import React from "react";
import { useNavigate } from "react-router-dom";
import { MdArrowRightAlt, MdLocationOn } from "react-icons/md";

const CHIPS = [
  { icon: "⚡", label: "15–30 Min", bg: "rgba(255,107,43,0.10)", border: "rgba(255,107,43,0.22)", color: "#c2410c" },
  { icon: "🏪", label: "Local Shops", bg: "rgba(124,58,237,0.10)", border: "rgba(124,58,237,0.22)", color: "#6d28d9" },
  { icon: "⭐", label: "Trusted Sellers", bg: "rgba(13,148,136,0.10)", border: "rgba(13,148,136,0.22)", color: "#0f766e" },
  { icon: "📍", label: "Nearby Markets", bg: "rgba(236,72,153,0.10)", border: "rgba(236,72,153,0.22)", color: "#be185d" },
];

const HIGHLIGHTS = [
  {
    icon: "⚡",
    title: "15–30 Min Express",
    desc: "Fast doorstep delivery from nearby stores",
    accent: "#FF6B2B",
    tint: "linear-gradient(135deg, rgba(255,107,43,0.16), rgba(244,63,94,0.10))",
  },
  {
    icon: "🏪",
    title: "Verified Local Shops",
    desc: "Grocery, fashion, electronics & food",
    accent: "#7C3AED",
    tint: "linear-gradient(135deg, rgba(124,58,237,0.15), rgba(59,130,246,0.10))",
  },
  {
    icon: "⭐",
    title: "4.9★ Trusted Sellers",
    desc: "Real ratings & safe checkout guaranteed",
    accent: "#0D9488",
    tint: "linear-gradient(135deg, rgba(13,148,136,0.15), rgba(6,182,212,0.10))",
  },
];

const GoMarketPromoCard = () => {
  const navigate = useNavigate();

  return (
    <section className="py-3 scroll-reveal">
      <div className="container">
        <div
          className="relative overflow-hidden rounded-[6px] p-5 lg:p-6"
          style={{
            background: "linear-gradient(135deg, #FFF7ED 0%, #FDF2F8 45%, #EEF2FF 100%)",
            border: "1.5px solid rgba(139, 92, 246, 0.16)",
            boxShadow: "0 10px 28px rgba(124, 58, 237, 0.08)",
          }}
        >
          {/* Decorative glow blobs */}
          <div
            className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full opacity-40"
            style={{ background: "radial-gradient(circle, #c4b5fd 0%, transparent 70%)" }}
          />
          <div
            className="pointer-events-none absolute -bottom-14 -left-10 w-44 h-44 rounded-full opacity-40"
            style={{ background: "radial-gradient(circle, #fdba74 0%, transparent 70%)" }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Left content */}
            <div className="lg:col-span-7">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-[700] uppercase tracking-wider mb-2.5"
                style={{
                  background: "rgba(255,255,255,0.85)",
                  color: "#7C3AED",
                  border: "1px solid rgba(124,58,237,0.18)",
                }}
              >
                <MdLocationOn size={13} className="text-[#FF6B2B]" />
                Hyperlocal Express
              </span>

              <h2
                className="text-[18px] lg:text-[22px] font-[800] leading-tight mb-1.5"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  background: "linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                🏪 Go Market — Nearby Local Stores
              </h2>

              <p className="text-[12px] text-gray-600 leading-relaxed max-w-xl mb-3 mt-0">
                Shop directly from your neighbourhood grocery, fashion, electronics, pharmacy &amp; restaurants with quick doorstep delivery.
              </p>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {CHIPS.map((c) => (
                  <span
                    key={c.label}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-[600]"
                    style={{
                      background: c.bg,
                      border: `1px solid ${c.border}`,
                      color: c.color,
                    }}
                  >
                    <span>{c.icon}</span>
                    <span>{c.label}</span>
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => navigate("/go-market")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] text-[12px] font-[700] text-white transition-all hover:-translate-y-0.5 active:scale-95"
                style={{
                  background: "linear-gradient(135deg, #FF6B2B 0%, #EC4899 60%, #7C3AED 100%)",
                  boxShadow: "0 6px 18px rgba(236, 72, 153, 0.28)",
                  border: "none",
                }}
              >
                <span>Explore Nearby Market</span>
                <MdArrowRightAlt size={17} />
              </button>
            </div>

            {/* Right compact Bento highlights */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
              {HIGHLIGHTS.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-[6px] backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5"
                  style={{
                    background: "rgba(255,255,255,0.82)",
                    border: "1px solid rgba(255,255,255,0.9)",
                    boxShadow: "0 4px 14px rgba(15,23,42,0.05)",
                  }}
                >
                  <div
                    className="w-9 h-9 rounded-[6px] flex items-center justify-center text-[16px] flex-shrink-0"
                    style={{ background: item.tint, border: `1px solid ${item.accent}28` }}
                  >
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-[12px] font-[700] leading-tight truncate"
                      style={{ color: item.accent, fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {item.title}
                    </div>
                    <div className="text-[10.5px] text-gray-500 leading-snug truncate">
                      {item.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default GoMarketPromoCard;
