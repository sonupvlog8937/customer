import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Drawer from "@mui/material/Drawer";
import { IoCloseSharp } from "react-icons/io5";
import {
  FiChevronRight,
  FiChevronDown,
  FiSearch,
  FiX,
  FiGrid,
  FiPackage,
  FiShoppingCart,
  FiHeart,
  FiTag,
  FiShoppingBag,
} from "react-icons/fi";
import { useAppContext } from "../../../hooks/useAppContext";
import { clearApiCache, fetchDataFromApi } from "../../../utils/api";
import { clearAuthSession, getRefreshToken } from "../../../utils/authStorage";
import { Link, useNavigate } from "react-router-dom";

const RECENT_CATS_KEY = "zd_recent_categories_v1";

function readRecentCats() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_CATS_KEY) || "[]");
    return Array.isArray(raw) ? raw.slice(0, 4) : [];
  } catch {
    return [];
  }
}

function pushRecentCat(item, url) {
  const name = String(item?.name || "").trim();
  if (!name || !url) return;
  try {
    const next = [
      { id: item?._id || name, name, icon: item?.icon || "", url },
      ...readRecentCats().filter((c) => c.url !== url),
    ].slice(0, 4);
    localStorage.setItem(RECENT_CATS_KEY, JSON.stringify(next));
  } catch { /* ignore */ }
}

function buildProductUrl(item, level = "main", parentId = null, grandParentId = null) {
  const id = item?._id || item?.id || "";
  const params = new URLSearchParams();
  if (!id) return "/products";

  params.set("catName", item?.name || "");
  params.set("level", level);

  if (level === "main") {
    params.set("catId", id);
  } else if (level === "sub") {
    params.set("subCatId", id);
    if (parentId) params.set("catId", parentId);
  } else {
    params.set("thirdLavelCatId", id);
    if (parentId) params.set("subCatId", parentId);
    if (grandParentId) params.set("catId", grandParentId);
  }
  return `/products?${params.toString()}`;
}

const DEPT_THEMES = [
  { bg: "#eef2ff", border: "#c7d2fe", accent: "#4f46e5", bar: "linear-gradient(180deg,#6366f1,#4f46e5)" },
  { bg: "#fdf2f8", border: "#fbcfe8", accent: "#db2777", bar: "linear-gradient(180deg,#ec4899,#db2777)" },
  { bg: "#fff7ed", border: "#fed7aa", accent: "#ea580c", bar: "linear-gradient(180deg,#f97316,#ea580c)" },
  { bg: "#ecfdf5", border: "#a7f3d0", accent: "#059669", bar: "linear-gradient(180deg,#10b981,#059669)" },
  { bg: "#ecfeff", border: "#a5f3fc", accent: "#0891b2", bar: "linear-gradient(180deg,#06b6d4,#0891b2)" },
  { bg: "#f5f3ff", border: "#ddd6fe", accent: "#7c3aed", bar: "linear-gradient(180deg,#8b5cf6,#7c3aed)" },
  { bg: "#fffbeb", border: "#fde68a", accent: "#d97706", bar: "linear-gradient(180deg,#f59e0b,#d97706)" },
  { bg: "#fff1f2", border: "#fecdd3", accent: "#e11d48", bar: "linear-gradient(180deg,#fb7185,#e11d48)" },
];

const GLOBAL_CSS = `
  .cpanel-scroll::-webkit-scrollbar { width: 4px; }
  .cpanel-scroll::-webkit-scrollbar-track { background: #f8fafc; }
  .cpanel-scroll::-webkit-scrollbar-thumb { background: linear-gradient(180deg,#818cf8,#f472b6); border-radius: 99px; }

  @keyframes cpSlideIn { from { opacity:0; transform:translateX(-14px); } to { opacity:1; transform:translateX(0); } }
  @keyframes cpFadeUp  { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
  @keyframes cpPulse   { 0%,100%{transform:scale(1);opacity:.75;} 50%{transform:scale(1.4);opacity:1;} }
  @keyframes cpShimmer { 0%{background-position:-360px 0;} 100%{background-position:360px 0;} }
  @keyframes cpSpin    { to { transform: rotate(360deg); } }

  .cp-rainbow { height: 4px; background: linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981, #0ea5e9); flex-shrink: 0; }
  .cp-skel { background: linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%); background-size: 360px 100%; animation: cpShimmer 1.3s infinite linear; border-radius: 5px; }
  .cp-spin { width: 12px; height: 12px; border-radius: 50%; border: 2px solid rgba(220,38,38,0.22); border-top-color: #dc2626; display: inline-block; animation: cpSpin 0.65s linear infinite; }

  .cp-gomarket-card {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 10px 12px; border-radius: 6px; text-decoration: none;
    background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #ec4899 100%);
    color: #ffffff;
    box-shadow: 0 8px 20px -10px rgba(79, 70, 229, 0.72);
    transition: transform 0.16s ease, box-shadow 0.16s ease;
  }
  .cp-gomarket-card:hover { transform: translateY(-1px); box-shadow: 0 12px 24px -12px rgba(236, 72, 153, 0.75); }

  .cp-quick-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 9px; }
  .cp-qt {
    position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px;
    padding: 8px 4px; border-radius: 5px; text-decoration: none;
    font-size: 10.5px; font-weight: 700; border: 1px solid transparent;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .cp-qt:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(15,23,42,0.08); }
  .cp-qt-badge {
    position: absolute; top: 4px; right: 5px;
    min-width: 15px; height: 15px; padding: 0 4px; border-radius: 5px;
    font-size: 9px; font-weight: 800; color: #fff;
    display: inline-flex; align-items: center; justify-content: center;
  }

  .cp-recent-chip {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 4px 9px; border-radius: 4px; text-decoration: none;
    background: #f8fafc; border: 1px solid #e2e8f0;
    color: #334155; font-size: 11px; font-weight: 600;
    transition: all 0.14s ease;
  }
  .cp-recent-chip:hover { background: #eef2ff; border-color: #c7d2fe; color: #4338ca; }

  .cp-cat-inner { border-radius: 5px; margin: 0 10px; transition: background 0.16s ease; }
  .cp-cat-inner:hover { background: #f8fafc; }
  .cp-sub-row { border-radius: 4px; margin: 1px 10px; transition: background 0.14s ease; }
  .cp-sub-row:hover { background: #f1f5f9; }
  .cp-subsub-row { border-radius: 4px; margin: 1px 10px; transition: background 0.14s ease; }
  .cp-subsub-row:hover { background: #eef2ff; }
  .cp-result-row { border-radius: 5px; margin: 2px 10px; transition: background 0.15s ease; }
  .cp-result-row:hover { background: #eef2ff; }

  .cp-search:focus {
    border-color: #6366f1 !important;
    background: #ffffff !important;
    box-shadow: 0 0 0 3px rgba(99,102,241,0.12) !important;
  }

  .cp-close:hover { background: #fef2f2 !important; border-color: #fecaca !important; color: #dc2626 !important; }

  .cp-explore-chip {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 5px 8px; border-radius: 4px; text-decoration: none;
    background: #f8fafc; border: 1px solid #e2e8f0;
    color: #475569; font-size: 11px; font-weight: 700;
    transition: all 0.14s ease;
  }
  .cp-explore-chip:hover { background: #0f172a; color: #ffffff; border-color: #0f172a; }

  .cp-seller-btn {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 5px 9px; border-radius: 5px;
    background: linear-gradient(135deg, #f97316, #ec4899);
    color: #fff; font-size: 11px; font-weight: 800;
    text-decoration: none; white-space: nowrap;
    box-shadow: 0 4px 12px rgba(249,115,22,0.3);
    transition: transform 0.15s ease;
  }
  .cp-seller-btn:hover { transform: translateY(-1px); }
`;

function injectStyles(id, css) {
  if (typeof document !== "undefined" && !document.getElementById(id)) {
    const el = document.createElement("style");
    el.id = id;
    el.textContent = css;
    document.head.appendChild(el);
  }
}

function flattenCategories(cats, result = [], depth = 0, parent = null, parentId = null, grandParentId = null) {
  if (!Array.isArray(cats)) return result;
  cats.forEach((cat) => {
    const id = cat?._id || cat?.id || "";
    result.push({
      ...cat,
      _depth: depth,
      _parent: parent,
      _parentId: parentId,
      _grandParentId: grandParentId,
    });
    if (cat.children?.length) {
      flattenCategories(cat.children, result, depth + 1, cat.name, id, parentId);
    }
  });
  return result;
}

function highlight(text, query) {
  if (!query || !text) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark style={{ background: "#eef2ff", color: "#4338ca", fontWeight: 700, borderRadius: 3, padding: "0 2px" }}>
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

const SubSubRow = ({ item, parentId, grandParentId, onNavigate }) => {
  const url = buildProductUrl(item, "subsub", parentId, grandParentId);
  return (
    <Link
      to={url}
      onClick={() => onNavigate(item, url)}
      className="cp-subsub-row"
      style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 12px 6px 52px", textDecoration: "none" }}
    >
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#cbd5e1", flexShrink: 0 }} />
      <span style={{ fontSize: 12, color: "#64748b", fontWeight: 500, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {item?.name}
      </span>
      <FiChevronRight size={10} style={{ color: "#cbd5e1", flexShrink: 0 }} />
    </Link>
  );
};

const SubRow = ({ item, parentId, onNavigate, accent }) => {
  const [open, setOpen] = useState(false);
  const hasSubs = item?.children?.length > 0;
  const url = buildProductUrl(item, "sub", parentId);

  return (
    <div>
      <div
        className="cp-sub-row"
        style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 12px 7px 44px" }}
      >
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: open ? accent : "#cbd5e1", flexShrink: 0 }} />
        <Link
          to={url}
          onClick={() => onNavigate(item, url)}
          style={{
            flex: 1, fontSize: 12.5, color: "#334155", fontWeight: 600,
            textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}
        >
          {item?.name}
        </Link>
        {hasSubs ? (
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            aria-label="Toggle sub-categories"
            style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", padding: 2, display: "flex" }}
          >
            <FiChevronDown size={13} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
          </button>
        ) : (
          <FiChevronRight size={11} style={{ color: "#cbd5e1", flexShrink: 0 }} />
        )}
      </div>
      {hasSubs && open && (
        <div style={{ borderLeft: `1.5px solid ${accent}33`, marginLeft: 48 }}>
          {item.children.map((ssub, i) => (
            <SubSubRow
              key={ssub?._id || i}
              item={ssub}
              parentId={item?._id || item?.id}
              grandParentId={parentId}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const CategoryRow = ({ item, index, expanded, onToggle, onNavigate }) => {
  const theme = DEPT_THEMES[index % DEPT_THEMES.length];
  const hasSubs = item?.children?.length > 0;
  const url = buildProductUrl(item, "main");
  const thumb = Array.isArray(item?.images) && item.images[0] ? item.images[0] : "";

  return (
    <div style={{ marginBottom: 2, animation: `cpFadeUp 0.22s ease ${Math.min(index, 8) * 24}ms both` }}>
      <div
        className="cp-cat-inner"
        style={{
          display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
          position: "relative", background: expanded ? theme.bg : "transparent",
        }}
      >
        {expanded && (
          <span
            style={{
              position: "absolute", left: 0, top: "18%", bottom: "18%",
              width: 3, borderRadius: "0 3px 3px 0", background: theme.bar,
            }}
          />
        )}

        <div
          style={{
            width: 34, height: 34, borderRadius: 5,
            background: theme.bg, border: `1px solid ${theme.border}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, flexShrink: 0, overflow: "hidden",
          }}
        >
          {thumb ? (
            <img src={thumb} alt={item?.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
          ) : item?.icon ? (
            <span>{item.icon}</span>
          ) : (
            <FiGrid size={14} style={{ color: theme.accent }} />
          )}
        </div>

        <Link
          to={url}
          onClick={() => onNavigate(item, url)}
          style={{
            flex: 1, fontSize: 13.5, fontWeight: expanded ? 700 : 600,
            color: expanded ? theme.accent : "#0f172a",
            textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}
        >
          {item?.name}
        </Link>

        {hasSubs ? (
          <button
            type="button"
            onClick={onToggle}
            style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              background: "none", border: "none", cursor: "pointer", padding: "2px 0", flexShrink: 0,
            }}
          >
            <span
              style={{
                fontSize: 10, fontWeight: 800, color: theme.accent,
                background: theme.bg, border: `1px solid ${theme.border}`,
                borderRadius: 4, padding: "2px 6px",
              }}
            >
              {item.children.length}
            </span>
            <FiChevronDown
              size={14}
              style={{
                color: expanded ? theme.accent : "#94a3b8",
                transform: expanded ? "rotate(180deg)" : "none",
                transition: "transform 0.2s",
              }}
            />
          </button>
        ) : (
          <FiChevronRight size={13} style={{ color: "#cbd5e1", flexShrink: 0 }} />
        )}
      </div>

      {hasSubs && expanded && (
        <div style={{ borderLeft: `2px solid ${theme.border}`, marginLeft: 32, padding: "3px 0 4px" }}>
          {item.children.map((sub, i) => (
            <SubRow key={sub?._id || i} item={sub} parentId={item?._id || item?.id} onNavigate={onNavigate} accent={theme.accent} />
          ))}
        </div>
      )}
    </div>
  );
};

const SearchResults = ({ results, query, onNavigate }) => {
  if (!results.length) {
    return (
      <div style={{ padding: "32px 20px", textAlign: "center" }}>
        <FiPackage size={28} style={{ color: "#cbd5e1", marginBottom: 8 }} />
        <div style={{ fontSize: 13, color: "#64748b", lineHeight: 1.6 }}>
          No categories found for <strong style={{ color: "#4f46e5" }}>&ldquo;{query}&rdquo;</strong>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "6px 0" }}>
      {results.map((item, i) => {
        const level = item._depth === 0 ? "main" : item._depth === 1 ? "sub" : "subsub";
        const url = buildProductUrl(item, level, item._parentId, item._grandParentId);
        return (
          <Link
            key={`${item?._id || i}-${level}`}
            to={url}
            onClick={() => onNavigate(item, url)}
            className="cp-result-row"
            style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", textDecoration: "none" }}
          >
            <span
              style={{
                width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
                background: item._depth === 0 ? "#4f46e5" : item._depth === 1 ? "#ec4899" : "#f59e0b",
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {highlight(item?.name, query)}
              </div>
              {item._parent && (
                <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 1 }}>in {item._parent}</div>
              )}
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color: "#4338ca", background: "#eef2ff", border: "1px solid #c7d2fe", borderRadius: 4, padding: "2px 6px", flexShrink: 0 }}>
              View
            </span>
          </Link>
        );
      })}
    </div>
  );
};

const SkeletonLoader = () => (
  <div style={{ padding: "10px 14px" }}>
    {[88, 66, 78, 58, 74, 62].map((w, i) => (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <div className="cp-skel" style={{ width: 34, height: 34, borderRadius: 5, flexShrink: 0 }} />
        <div className="cp-skel" style={{ width: `${w * 0.72}%`, height: 13 }} />
      </div>
    ))}
  </div>
);

const CategoryPanel = (props) => {
  injectStyles("cpanel-styles-v4", GLOBAL_CSS);

  const context = useAppContext();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [allFlat, setAllFlat] = useState([]);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [recentCats, setRecentCats] = useState(() => readRecentCats());
  const [loggingOut, setLoggingOut] = useState(false);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  const cats = Array.isArray(props?.data) ? props.data : [];

  useEffect(() => {
    if (cats.length > 0) setAllFlat(flattenCategories(cats));
  }, [cats]);

  useEffect(() => {
    if (props.isOpenCatPanel) {
      setSearchQuery("");
      setSearchResults([]);
      setSearching(false);
      setRecentCats(readRecentCats());
      setTimeout(() => inputRef.current?.focus(), 280);
    }
  }, [props.isOpenCatPanel]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!searchQuery.trim()) {
      setSearching(false);
      setSearchResults([]);
      return undefined;
    }
    setSearching(true);
    debounceRef.current = setTimeout(() => {
      const q = searchQuery.toLowerCase();
      setSearchResults(
        allFlat.filter(
          (c) =>
            String(c?.name || "").toLowerCase().includes(q) ||
            String(c?._parent || "").toLowerCase().includes(q),
        ),
      );
      setSearching(false);
    }, 180);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery, allFlat]);

  const closePanel = useCallback(() => {
    props.setIsOpenCatPanel(false);
    props.propsSetIsOpenCatPanel(false);
  }, [props]);

  const handleNavigate = useCallback(
    (item, url) => {
      if (item && url) pushRecentCat(item, url);
      closePanel();
    },
    [closePanel],
  );

  const handleLogout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    const refreshToken = getRefreshToken();
    try {
      const qs = refreshToken ? `?refreshToken=${encodeURIComponent(refreshToken)}` : "";
      await fetchDataFromApi(`/api/user/logout${qs}`, {
        forceRefresh: true,
      });
    } catch {
      // Continue local logout even if server token is already expired
    } finally {
      clearAuthSession();
      clearApiCache?.();
      context.setIsLogin(false);
      context.setUserData(null);
      context.setCartData([]);
      context.setMyListData([]);
      setLoggingOut(false);
      closePanel();
      navigate("/login");
    }
  }, [loggingOut, context, navigate, closePanel]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allExpanded = cats.length > 0 && cats.filter((c) => c?.children?.length).every((c) => expandedIds.has(c._id));
  const toggleExpandAll = () => {
    if (allExpanded) setExpandedIds(new Set());
    else setExpandedIds(new Set(cats.filter((c) => c?.children?.length).map((c) => c._id)));
  };

  const cartCount = useMemo(
    () => (context?.cartData || []).reduce((sum, it) => sum + Math.max(1, Number(it?.quantity || 1)), 0),
    [context?.cartData],
  );
  const wishlistCount = Array.isArray(context?.myListData) ? context.myListData.length : 0;

  const isLoading = cats.length === 0;
  const hasSearch = searchQuery.trim().length > 0;
  const logoSrc = typeof window !== "undefined" ? localStorage.getItem("logo") : "";

  return (
    <Drawer
      open={props.isOpenCatPanel}
      onClose={closePanel}
      PaperProps={{ style: { width: 320, maxWidth: "90vw", background: "transparent", boxShadow: "none", border: "none" } }}
    >
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          background: "#ffffff", animation: "cpSlideIn 0.25s cubic-bezier(0.22,1,0.36,1) both",
          overflow: "hidden", fontFamily: "'DM Sans','Outfit',system-ui,sans-serif",
        }}
      >
        <div className="cp-rainbow" />

        {/* ── Header ── */}
        <div
          style={{
            padding: "12px 13px", display: "flex", alignItems: "center", justifyContent: "space-between",
            borderBottom: "1px solid #f1f5f9", flexShrink: 0, gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            {logoSrc ? (
              <img src={logoSrc} alt="ZeeDaddy" style={{ maxHeight: 28, maxWidth: 105, objectFit: "contain" }} />
            ) : (
              <div
                style={{
                  background: "#000000", color: "#ffffff",
                  padding: "5px 10px", borderRadius: 5,
                  fontSize: 13.5, fontWeight: 900, letterSpacing: "0.02em",
                  display: "inline-flex", alignItems: "center", gap: 5,
                }}
              >
                <span>ZeeDaddy</span>
              </div>
            )}
            {!isLoading && (
              <span
                style={{
                  fontSize: 10, fontWeight: 800, color: "#4338ca",
                  background: "#eef2ff", border: "1px solid #c7d2fe",
                  borderRadius: 4, padding: "2.5px 6px", flexShrink: 0,
                }}
              >
                {cats.length} depts
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <a
              href="https://decemberadmin-2grx.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="cp-seller-btn"
              title="Become a Seller"
            >
              Sell →
            </a>
            <button
              type="button"
              className="cp-close"
              onClick={closePanel}
              aria-label="Close menu"
              style={{
                width: 30, height: 30, borderRadius: 5,
                background: "#f8fafc", border: "1px solid #e2e8f0",
                color: "#475569", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17,
              }}
            >
              <IoCloseSharp />
            </button>
          </div>
        </div>

        {/* ── Go Market Spotlight + 4-Tile Quick Grid ── */}
        <div style={{ padding: "11px 12px 9px", borderBottom: "1px solid #f1f5f9", flexShrink: 0 }}>
          <Link to="/go-market" onClick={closePanel} className="cp-gomarket-card">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 5 }}>
                <span>⚡</span> Go Market Quick Delivery
              </div>
              <div style={{ fontSize: 10.5, opacity: 0.9, marginTop: 1 }}>
                10–30 min local shops &amp; restaurants
              </div>
            </div>
            <span style={{ fontSize: 16, fontWeight: 800 }}>→</span>
          </Link>

          <div className="cp-quick-grid">
            <Link
              to="/cart"
              onClick={closePanel}
              className="cp-qt"
              style={{ background: "#eef2ff", borderColor: "#c7d2fe", color: "#3730a3" }}
            >
              {cartCount > 0 && <span className="cp-qt-badge" style={{ background: "#4f46e5" }}>{cartCount}</span>}
              <FiShoppingCart size={15} />
              <span>Cart</span>
            </Link>
            <Link
              to="/my-list"
              onClick={closePanel}
              className="cp-qt"
              style={{ background: "#fff1f2", borderColor: "#fecdd3", color: "#be123c" }}
            >
              {wishlistCount > 0 && <span className="cp-qt-badge" style={{ background: "#e11d48" }}>{wishlistCount}</span>}
              <FiHeart size={15} />
              <span>Wishlist</span>
            </Link>
            <Link
              to="/offers"
              onClick={closePanel}
              className="cp-qt"
              style={{ background: "#fff7ed", borderColor: "#fed7aa", color: "#c2410c" }}
            >
              <FiTag size={15} />
              <span>Offers</span>
            </Link>
            <Link
              to="/my-orders"
              onClick={closePanel}
              className="cp-qt"
              style={{ background: "#ecfdf5", borderColor: "#a7f3d0", color: "#047857" }}
            >
              <FiShoppingBag size={15} />
              <span>Orders</span>
            </Link>
          </div>
        </div>

        {/* ── Search ── */}
        <div style={{ padding: "10px 12px 6px", flexShrink: 0 }}>
          <div style={{ position: "relative" }}>
            <FiSearch style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", pointerEvents: "none" }} size={13} />
            <input
              ref={inputRef}
              type="text"
              className="cp-search"
              placeholder="Search categories…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%", boxSizing: "border-box", padding: "8px 30px",
                borderRadius: 5, border: "1.5px solid #e2e8f0",
                background: "#f8fafc", color: "#0f172a", fontSize: 12.5, outline: "none",
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                style={{
                  position: "absolute", right: 7, top: "50%", transform: "translateY(-50%)",
                  background: "#e2e8f0", border: "none", borderRadius: 5,
                  color: "#475569", cursor: "pointer", width: 20, height: 20,
                  display: "flex", alignItems: "center", justifyContent: "center", padding: 0,
                }}
              >
                <FiX size={11} />
              </button>
            )}
          </div>

          {hasSearch && !searching && (
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 6, fontWeight: 600 }}>
              {searchResults.length > 0 ? (
                <><span style={{ color: "#4f46e5", fontWeight: 800 }}>{searchResults.length}</span> match{searchResults.length === 1 ? "" : "es"}</>
              ) : (
                "No matches found"
              )}
            </div>
          )}

          {!hasSearch && recentCats.length > 0 && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "#94a3b8", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 5 }}>
                Recently Viewed
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                {recentCats.map((rc) => (
                  <Link key={rc.url} to={rc.url} onClick={closePanel} className="cp-recent-chip">
                    {rc.icon && <span>{rc.icon}</span>}
                    <span>{rc.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Departments Header ── */}
        {!hasSearch && !isLoading && (
          <div
            style={{
              padding: "6px 14px 5px", display: "flex", alignItems: "center", justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#64748b" }}>
              All Departments
            </span>
            <button
              type="button"
              onClick={toggleExpandAll}
              style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: 10.5, fontWeight: 700, color: "#4f46e5", padding: 0,
              }}
            >
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
          </div>
        )}

        {/* ── Scrollable Tree ── */}
        <div className="cpanel-scroll" style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "2px 0 12px" }}>
          {isLoading ? (
            <SkeletonLoader />
          ) : hasSearch ? (
            searching ? <SkeletonLoader /> : <SearchResults results={searchResults} query={searchQuery} onNavigate={handleNavigate} />
          ) : (
            cats.map((cat, i) => (
              <CategoryRow
                key={cat?._id || i}
                item={cat}
                index={i}
                expanded={expandedIds.has(cat?._id)}
                onToggle={() => toggleExpand(cat?._id)}
                onNavigate={handleNavigate}
              />
            ))
          )}
        </div>

        {/* ── Explore Quick Links ── */}
        <div style={{ padding: "8px 12px", borderTop: "1px solid #f1f5f9", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 5, flexShrink: 0 }}>
          <Link to="/blog" onClick={closePanel} className="cp-explore-chip">Blog</Link>
          <Link to="/faq" onClick={closePanel} className="cp-explore-chip">FAQ</Link>
          <Link to="/contact" onClick={closePanel} className="cp-explore-chip">Contact</Link>
          <Link to="/categories" onClick={closePanel} className="cp-explore-chip">All</Link>
        </div>

        {/* ── Profile / Auth Card ── */}
        <div style={{ padding: "8px 12px 10px", flexShrink: 0 }}>
          {context?.isLogin ? (
            <div
              style={{
                background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6,
                padding: "9px 10px", display: "flex", alignItems: "center", gap: 9,
              }}
            >
              <Link
                to="/my-account"
                onClick={closePanel}
                style={{ display: "flex", alignItems: "center", gap: 9, flex: 1, minWidth: 0, textDecoration: "none" }}
              >
                <div
                  style={{
                    width: 34, height: 34, borderRadius: 5, flexShrink: 0,
                    background: "linear-gradient(135deg,#4f46e5,#ec4899)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13.5, fontWeight: 800, color: "#fff",
                  }}
                >
                  {context?.userData?.name?.charAt(0)?.toUpperCase() || "U"}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {context?.userData?.name || "My Account"}
                  </div>
                  <div style={{ fontSize: 10.5, color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    View profile &amp; orders
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                style={{
                  flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 5,
                  padding: "6px 10px", borderRadius: 5,
                  border: "1px solid #fecaca", background: "#fef2f2",
                  color: "#dc2626", fontSize: 11.5, fontWeight: 700, cursor: "pointer",
                }}
              >
                {loggingOut ? <span className="cp-spin" /> : "Logout"}
              </button>
            </div>
          ) : (
            <div
              style={{
                background: "linear-gradient(135deg,#eef2ff,#fdf2f8)",
                border: "1px solid #c7d2fe", borderRadius: 6, padding: "10px 11px",
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 800, color: "#1e1b4b" }}>Sign in to ZeeDaddy</div>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 2, marginBottom: 8 }}>
                Track orders, unlock coupons &amp; Go Market
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  onClick={() => { closePanel(); navigate("/login"); }}
                  style={{
                    flex: 1, padding: "8px", borderRadius: 5, border: "none",
                    background: "linear-gradient(135deg,#4f46e5,#ec4899)",
                    color: "#fff", fontSize: 12.5, fontWeight: 800, cursor: "pointer",
                  }}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => { closePanel(); navigate("/register"); }}
                  style={{
                    flex: 1, padding: "8px", borderRadius: 5,
                    border: "1.5px solid #c7d2fe", background: "#ffffff",
                    color: "#3730a3", fontSize: 12.5, fontWeight: 800, cursor: "pointer",
                  }}
                >
                  Register
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            borderTop: "1px solid #f1f5f9", padding: "9px 14px",
            display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", animation: "cpPulse 2s ease infinite" }} />
            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>All categories live</span>
          </div>
          <Link
            to="/products"
            onClick={closePanel}
            style={{ fontSize: 11.5, color: "#4f46e5", fontWeight: 800, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 2 }}
          >
            All Products <FiChevronRight size={12} />
          </Link>
        </div>
      </div>
    </Drawer>
  );
};

export default CategoryPanel;
