import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  IoSearch,
  IoClose,
  IoGridOutline,
  IoListOutline,
  IoArrowForward,
  IoSparkles,
  IoLayersOutline,
} from "react-icons/io5";
import ProductItem from "../../components/ProductItem";
import { useAppContext } from "../../hooks/useAppContext";
import { fetchFlashDeals } from "../../store/contentSlice";

const ACCENTS = [
  { bg: "#eef2ff", color: "#4338ca", border: "#c7d2fe" },
  { bg: "#fdf2f8", color: "#be185d", border: "#fbcfe8" },
  { bg: "#ecfdf5", color: "#047857", border: "#a7f3d0" },
  { bg: "#fff7ed", color: "#c2410c", border: "#fed7aa" },
  { bg: "#f5f3ff", color: "#6d28d9", border: "#ddd6fe" },
  { bg: "#ecfeff", color: "#0e7490", border: "#a5f3fc" },
];

const CategoriesPage = () => {
  const dispatch = useDispatch();
  const context = useAppContext();
  const categories = useMemo(() => context?.catData || [], [context?.catData]);
  const trending = useSelector((state) => state.content?.flashDeals || []);

  const [search, setSearch] = useState("");
  const [view, setView] = useState("grid"); // "grid" | "compact"

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchFlashDeals({}));
  }, [dispatch]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => {
      if (String(c?.name || "").toLowerCase().includes(q)) return true;
      const subs = Array.isArray(c?.children) ? c.children : [];
      return subs.some((s) => String(s?.name || "").toLowerCase().includes(q));
    });
  }, [categories, search]);

  return (
    <section className="zca-page">
      <style>{CATS_STYLES}</style>
      <div className="zca-container">
        <div className="zca-hero">
          <div className="zca-rainbow" />
          <div className="zca-hero-body">
            <div>
              <span className="zca-eyebrow"><IoSparkles size={12} /> Full Directory</span>
              <h1>Explore All <span>Categories</span></h1>
              <p>Jump straight into fashion, electronics, home essentials, beauty & more.</p>
            </div>
            <div className="zca-count-pill">
              <IoLayersOutline size={16} />
              <strong>{categories.length}</strong> Categories
            </div>
          </div>
          <div className="zca-toolbar">
            <div className="zca-sw">
              <IoSearch className="zca-si" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category or subcategory..."
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear">
                  <IoClose size={14} />
                </button>
              )}
            </div>
            <div className="zca-views">
              <button type="button" className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} aria-label="Grid view">
                <IoGridOutline size={16} />
              </button>
              <button type="button" className={view === "compact" ? "active" : ""} onClick={() => setView("compact")} aria-label="Directory view">
                <IoListOutline size={16} />
              </button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="zca-empty">
            <p>No categories matched "{search}".</p>
            <button type="button" onClick={() => setSearch("")}>Show All Categories</button>
          </div>
        ) : (
          <div className={`zca-grid ${view === "compact" ? "is-compact" : ""}`}>
            {filtered.map((cat, idx) => {
              const acc = ACCENTS[idx % ACCENTS.length];
              const subs = Array.isArray(cat?.children) ? cat.children : [];
              const img = cat?.images?.[0] || cat?.image || "";
              return (
                <div
                  key={cat._id || idx}
                  className="zca-card"
                  style={{ "--ca-bg": acc.bg, "--ca-ink": acc.color, "--ca-br": acc.border }}
                >
                  <Link to={`/products?catId=${cat._id}`} className="zca-card-head">
                    <div className="zca-img-wrap">
                      {img ? (
                        <img src={img} alt={cat.name} loading="lazy" />
                      ) : (
                        <span className="zca-img-ph">{String(cat.name || "C").charAt(0)}</span>
                      )}
                    </div>
                    <div className="zca-meta">
                      <h2>{cat.name}</h2>
                      <span>{subs.length > 0 ? `${subs.length} subcategories` : "Explore products"}</span>
                    </div>
                    <IoArrowForward className="zca-arr" />
                  </Link>

                  {subs.length > 0 && (
                    <div className="zca-subs">
                      {subs.slice(0, view === "compact" ? 10 : 6).map((sub) => (
                        <Link
                          key={sub._id}
                          to={`/products?subCatId=${sub._id}`}
                          className="zca-sub-pill"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Trending products using exact Home ProductItem */}
        {trending.length > 0 && (
          <div className="zca-trending">
            <div className="zca-tr-head">
              <h2>Trending Across Categories</h2>
              <Link to="/products">View All <IoArrowForward size={13} /></Link>
            </div>
            <div className="zca-prod-grid">
              {trending.slice(0, 5).map((item) => (
                <ProductItem key={item._id} item={item} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

const CATS_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zca-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(16, 185, 129, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(99, 102, 241, 0.09), transparent 36%), #f8f7fc; }
  .zca-page * { box-sizing: border-box; font-family: inherit; }
  .zca-container { max-width: 1260px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 22px; }
  .zca-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 12px 32px rgba(79, 70, 229, 0.08); }
  .zca-rainbow { height: 4px; background: linear-gradient(90deg, #10b981, #06b6d4, #6366f1, #ec4899, #ff6b2b); }
  .zca-hero-body { padding: 24px 26px 16px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .zca-eyebrow { display: inline-flex; align-items: center; gap: 4px; padding: 3.5px 10px; border-radius: 999px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #047857; background: #ecfdf5; margin-bottom: 8px; }
  .zca-hero-body h1 { margin: 0 0 4px; font-size: clamp(1.55rem, 3vw, 2.2rem); font-weight: 800; color: #0f172a; }
  .zca-hero-body h1 span { background: linear-gradient(90deg, #10b981, #6366f1, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
  .zca-hero-body p { margin: 0; font-size: 0.9rem; color: #64748b; }
  .zca-count-pill { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 6px; background: #eef2ff; color: #4338ca; font-size: 13px; font-weight: 700; }
  .zca-toolbar { padding: 12px 26px 16px; border-top: 1px solid #f1f5f9; background: #fafafe; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .zca-sw { position: relative; flex: 1; min-width: 220px; max-width: 440px; }
  .zca-si { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .zca-sw input { width: 100%; height: 40px; padding: 0 36px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; font-size: 13px; outline: none; }
  .zca-sw input:focus { border-color: #10b981; }
  .zca-sw button { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); border: none; background: #f1f5f9; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zca-views { display: flex; gap: 4px; background: #f1f5f9; padding: 3px; border-radius: 6px; }
  .zca-views button { width: 32px; height: 32px; border: none; border-radius: 5px; background: transparent; color: #64748b; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zca-views button.active { background: #fff; color: #0f172a; box-shadow: 0 2px 6px rgba(15,23,42,0.08); }
  .zca-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .zca-grid.is-compact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .zca-card { background: #fff; border-radius: 6px; padding: 16px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05); display: flex; flex-direction: column; gap: 12px; transition: transform 0.2s ease, border-color 0.2s ease; }
  .zca-card:hover { transform: translateY(-3px); border-color: var(--ca-br); }
  .zca-card-head { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; }
  .zca-img-wrap { width: 58px; height: 58px; border-radius: 6px; overflow: hidden; background: var(--ca-bg); flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
  .zca-img-wrap img { width: 100%; height: 100%; object-fit: cover; }
  .zca-img-ph { font-size: 1.4rem; font-weight: 800; color: var(--ca-ink); }
  .zca-meta { flex: 1; min-width: 0; }
  .zca-meta h2 { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; }
  .zca-meta span { font-size: 11.5px; color: #64748b; font-weight: 600; }
  .zca-arr { color: var(--ca-ink); flex-shrink: 0; }
  .zca-subs { display: flex; flex-wrap: wrap; gap: 6px; }
  .zca-sub-pill { padding: 4px 10px; border-radius: 999px; background: var(--ca-bg); color: var(--ca-ink); font-size: 11.5px; font-weight: 700; text-decoration: none; transition: filter 0.15s ease; }
  .zca-sub-pill:hover { filter: brightness(0.95); }
  .zca-trending { display: flex; flex-direction: column; gap: 12px; }
  .zca-tr-head { display: flex; align-items: center; justify-content: space-between; }
  .zca-tr-head h2 { margin: 0; font-size: 1.15rem; font-weight: 800; color: #0f172a; }
  .zca-tr-head a { display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 800; color: #4f46e5; text-decoration: none; }
  .zca-prod-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
  .zca-empty { background: #fff; border-radius: 6px; padding: 40px; text-align: center; color: #64748b; }
  .zca-empty button { margin-top: 8px; padding: 8px 16px; border: none; border-radius: 5px; background: #10b981; color: #fff; font-weight: 700; cursor: pointer; }
  @media (max-width: 1180px) { .zca-prod-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 900px) { .zca-grid, .zca-grid.is-compact { grid-template-columns: repeat(2, minmax(0, 1fr)); } .zca-prod-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 560px) { .zca-grid, .zca-grid.is-compact { grid-template-columns: 1fr; } .zca-prod-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } }
`;

export default CategoriesPage;
