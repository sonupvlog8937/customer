import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  IoSearch,
  IoClose,
  IoBookmark,
  IoBookmarkOutline,
  IoTimeOutline,
  IoArrowForward,
  IoNewspaperOutline,
  IoSparkles,
  IoShareSocialOutline,
  IoCheckmark,
} from "react-icons/io5";
import { fetchBlogs } from "../../store/contentSlice";
import { setGlobalLoading } from "../../store/appSlice";
import { useAppContext } from "../../hooks/useAppContext";

const BOOKMARK_KEY = "zd_saved_blogs";

const readBookmarks = () => {
  try {
    const raw = localStorage.getItem(BOOKMARK_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const stripHtml = (html = "") => String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const calcReadTime = (html = "") => {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
};

const formatDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso).split("T")[0];
  }
};

const Blog = () => {
  const dispatch = useDispatch();
  const context = useAppContext();

  const blogs = useSelector((state) => state.content?.blogs || []);
  const blogsStatus = useSelector((state) => state.content?.blogsStatus || "idle");
  const isLoading = blogsStatus === "loading" && blogs.length === 0;

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("latest");
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState(() => readBookmarks());
  const [copiedId, setCopiedId] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchBlogs({}));
  }, [dispatch]);

  useEffect(() => {
    dispatch(
      setGlobalLoading(
        isLoading ? { active: true, mode: "public", message: "Loading articles..." } : false,
      ),
    );
    return () => dispatch(setGlobalLoading(false));
  }, [isLoading, dispatch]);

  const toggleSave = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      context?.alertBox?.(
        "success",
        next.includes(id) ? "Article saved to bookmarks" : "Removed from bookmarks",
      );
      return next;
    });
  };

  const shareArticle = async (e, blog) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/blog/${blog._id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: blog.title, url });
      } else {
        await navigator.clipboard?.writeText(url);
      }
      setCopiedId(blog._id);
      context?.alertBox?.("success", "Article link copied!");
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      // dismissed
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = [...blogs].filter((b) => {
      if (savedOnly && !savedIds.includes(b._id)) return false;
      if (q) {
        const hay = `${b?.title || ""} ${stripHtml(b?.description)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "latest") {
      list.sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0));
    } else if (sortBy === "oldest") {
      list.sort((a, b) => new Date(a?.createdAt || 0) - new Date(b?.createdAt || 0));
    } else if (sortBy === "title") {
      list.sort((a, b) => String(a?.title || "").localeCompare(String(b?.title || "")));
    }

    return list;
  }, [blogs, search, sortBy, savedOnly, savedIds]);

  const featured = !search.trim() && !savedOnly && filtered.length > 0 ? filtered[0] : null;
  const gridItems = featured ? filtered.slice(1) : filtered;

  return (
    <section className="zbl-page">
      <style>{BLOG_STYLES}</style>
      <div className="zbl-container">
        {/* Hero Card */}
        <div className="zbl-hero">
          <div className="zbl-rainbow" />
          <div className="zbl-hero-body">
            <div>
              <span className="zbl-eyebrow">
                <IoSparkles size={12} /> ZeeDaddy Journal
              </span>
              <h1 className="zbl-title">
                Shopping Guides, Trends & <span>Latest Stories</span>
              </h1>
              <p className="zbl-sub">
                Discover style tips, product comparisons, flash deal secrets, and smart buying guides.
              </p>
            </div>
            <div className="zbl-stats">
              <div className="zbl-stat s1">
                <strong>{blogs.length}</strong>
                <span>Articles</span>
              </div>
              <div className="zbl-stat s2">
                <strong>{savedIds.length}</strong>
                <span>Saved</span>
              </div>
            </div>
          </div>

          {/* Search & Controls Toolbar */}
          <div className="zbl-toolbar">
            <div className="zbl-search-wrap">
              <IoSearch className="zbl-s-ico" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles, topics or tips..."
                className="zbl-search-input"
              />
              {search && (
                <button
                  type="button"
                  className="zbl-s-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <IoClose size={14} />
                </button>
              )}
            </div>

            <div className="zbl-toolbar-right">
              <button
                type="button"
                className={`zbl-chip-btn ${savedOnly ? "active" : ""}`}
                onClick={() => setSavedOnly((v) => !v)}
              >
                {savedOnly ? <IoBookmark size={14} /> : <IoBookmarkOutline size={14} />}
                <span>Saved ({savedIds.length})</span>
              </button>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="zbl-sort"
                aria-label="Sort articles"
              >
                <option value="latest">Latest First</option>
                <option value="oldest">Oldest First</option>
                <option value="title">Title A → Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading Skeletons */}
        {isLoading ? (
          <div className="zbl-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="zbl-skel-card">
                <div className="zbl-skel-img" />
                <div className="zbl-skel-body">
                  <div className="zbl-skel-line w-30" />
                  <div className="zbl-skel-line w-90" />
                  <div className="zbl-skel-line w-70" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="zbl-empty">
            <div className="zbl-empty-ico">
              <IoNewspaperOutline size={32} />
            </div>
            <h3>No articles found</h3>
            <p>
              {savedOnly
                ? "You haven't bookmarked any articles yet."
                : "Try another search keyword or check back soon!"}
            </p>
            {(search || savedOnly) && (
              <button
                type="button"
                className="zbl-reset-btn"
                onClick={() => {
                  setSearch("");
                  setSavedOnly(false);
                }}
              >
                Show All Articles
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Featured Top Article */}
            {featured && (
              <Link to={`/blog/${featured._id}`} className="zbl-featured">
                <div className="zbl-feat-media">
                  {featured?.images?.[0] ? (
                    <img src={featured.images[0]} alt={featured.title} />
                  ) : (
                    <div className="zbl-img-fallback">
                      <IoNewspaperOutline size={40} />
                    </div>
                  )}
                  <span className="zbl-feat-badge">
                    <IoSparkles size={11} /> Featured Story
                  </span>
                </div>
                <div className="zbl-feat-body">
                  <div className="zbl-meta-row">
                    <span className="zbl-meta-pill">
                      <IoTimeOutline size={12} /> {calcReadTime(featured.description)} min read
                    </span>
                    <span className="zbl-meta-date">{formatDate(featured.createdAt)}</span>
                  </div>
                  <h2>{featured.title}</h2>
                  <p>{stripHtml(featured.description).slice(0, 210)}...</p>
                  <div className="zbl-feat-foot">
                    <span className="zbl-read-more">
                      Read Full Article <IoArrowForward size={15} />
                    </span>
                    <div className="zbl-icon-actions">
                      <button
                        type="button"
                        className={`zbl-ico-btn ${savedIds.includes(featured._id) ? "saved" : ""}`}
                        onClick={(e) => toggleSave(e, featured._id)}
                        aria-label="Bookmark article"
                      >
                        {savedIds.includes(featured._id) ? (
                          <IoBookmark size={16} />
                        ) : (
                          <IoBookmarkOutline size={16} />
                        )}
                      </button>
                      <button
                        type="button"
                        className="zbl-ico-btn"
                        onClick={(e) => shareArticle(e, featured)}
                        aria-label="Share article"
                      >
                        {copiedId === featured._id ? (
                          <IoCheckmark size={16} />
                        ) : (
                          <IoShareSocialOutline size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </Link>
            )}

            {/* Articles Grid */}
            {gridItems.length > 0 && (
              <div className="zbl-grid">
                {gridItems.map((item) => {
                  const isSaved = savedIds.includes(item._id);
                  return (
                    <Link to={`/blog/${item._id}`} key={item._id} className="zbl-card">
                      <div className="zbl-card-media">
                        {item?.images?.[0] ? (
                          <img src={item.images[0]} alt={item.title} loading="lazy" />
                        ) : (
                          <div className="zbl-img-fallback">
                            <IoNewspaperOutline size={28} />
                          </div>
                        )}
                        <span className="zbl-time-badge">
                          <IoTimeOutline size={11} /> {calcReadTime(item.description)} min
                        </span>
                        <button
                          type="button"
                          className={`zbl-card-bm ${isSaved ? "saved" : ""}`}
                          onClick={(e) => toggleSave(e, item._id)}
                          aria-label="Bookmark"
                        >
                          {isSaved ? <IoBookmark size={14} /> : <IoBookmarkOutline size={14} />}
                        </button>
                      </div>
                      <div className="zbl-card-body">
                        <span className="zbl-card-date">{formatDate(item.createdAt)}</span>
                        <h3 className="zbl-card-title">{item.title}</h3>
                        <p className="zbl-card-desc">{stripHtml(item.description)}</p>
                        <div className="zbl-card-foot">
                          <span className="zbl-card-link">
                            Read Article <IoArrowForward size={13} />
                          </span>
                          <button
                            type="button"
                            className="zbl-mini-share"
                            onClick={(e) => shareArticle(e, item)}
                            aria-label="Share"
                          >
                            {copiedId === item._id ? (
                              <IoCheckmark size={14} />
                            ) : (
                              <IoShareSocialOutline size={14} />
                            )}
                          </button>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

const BLOG_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zbl-page {
    min-height: calc(100vh - 80px); padding: 24px 0 60px;
    font-family: 'Plus Jakarta Sans', sans-serif;
    background:
      radial-gradient(circle at 10% 10%, rgba(249, 115, 22, 0.09), transparent 36%),
      radial-gradient(circle at 90% 14%, rgba(124, 58, 237, 0.09), transparent 36%),
      radial-gradient(circle at 50% 90%, rgba(236, 72, 153, 0.07), transparent 40%),
      #f8f7fc;
  }
  .zbl-page * { box-sizing: border-box; font-family: inherit; }
  .zbl-container { max-width: 1200px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 22px; }

  .zbl-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 30px rgba(79, 70, 229, 0.08); }
  .zbl-rainbow { height: 4px; background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed, #06b6d4, #10b981); }
  .zbl-hero-body { padding: 24px 26px 18px; display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
  .zbl-eyebrow { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #ea580c; background: #fff7ed; border: 1px solid #fed7aa; padding: 4px 10px; border-radius: 999px; margin-bottom: 10px; }
  .zbl-title { margin: 0 0 6px; font-size: clamp(1.5rem, 3vw, 2.2rem); font-weight: 800; color: #0f172a; line-height: 1.15; }
  .zbl-title span { background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
  .zbl-sub { margin: 0; font-size: 0.92rem; color: #64748b; max-width: 560px; }
  .zbl-stats { display: flex; gap: 10px; }
  .zbl-stat { min-width: 82px; padding: 11px 14px; border-radius: 6px; text-align: center; display: flex; flex-direction: column; }
  .zbl-stat strong { font-size: 1.35rem; font-weight: 800; line-height: 1.1; }
  .zbl-stat span { font-size: 10.5px; font-weight: 700; opacity: 0.8; margin-top: 2px; }
  .zbl-stat.s1 { background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; }
  .zbl-stat.s2 { background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8; }

  .zbl-toolbar { padding: 13px 26px 18px; border-top: 1px solid #f1f5f9; background: #fafafe; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .zbl-search-wrap { position: relative; flex: 1; min-width: 220px; max-width: 420px; }
  .zbl-s-ico { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .zbl-search-input { width: 100%; height: 40px; padding: 0 36px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; font-size: 13px; color: #0f172a; outline: none; }
  .zbl-search-input:focus { border-color: #7c3aed; }
  .zbl-s-clear { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); border: none; background: #f1f5f9; border-radius: 50%; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #475569; }
  .zbl-toolbar-right { display: flex; align-items: center; gap: 8px; }
  .zbl-chip-btn { height: 38px; padding: 0 13px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; color: #334155; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
  .zbl-chip-btn.active { background: linear-gradient(135deg, #ec4899, #9333ea); border-color: transparent; color: #fff; }
  .zbl-sort { height: 38px; padding: 0 12px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; font-size: 12px; font-weight: 700; color: #334155; outline: none; cursor: pointer; }

  .zbl-featured { display: grid; grid-template-columns: 1.15fr 1fr; background: #fff; border-radius: 6px; overflow: hidden; text-decoration: none; color: inherit; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 12px 32px rgba(15, 23, 42, 0.06); transition: transform 0.22s ease, box-shadow 0.22s ease; }
  .zbl-featured:hover { transform: translateY(-3px); box-shadow: 0 18px 42px rgba(124, 58, 237, 0.14); }
  .zbl-feat-media { position: relative; min-height: 290px; background: #f1f5f9; overflow: hidden; }
  .zbl-feat-media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.45s ease; }
  .zbl-featured:hover .zbl-feat-media img { transform: scale(1.05); }
  .zbl-feat-badge { position: absolute; top: 14px; left: 14px; display: inline-flex; align-items: center; gap: 5px; padding: 5px 11px; border-radius: 999px; font-size: 11px; font-weight: 800; color: #fff; background: linear-gradient(135deg, #ff6b2b, #ec4899); box-shadow: 0 6px 16px rgba(236, 72, 153, 0.35); }
  .zbl-feat-body { padding: 26px; display: flex; flex-direction: column; justify-content: center; gap: 10px; }
  .zbl-meta-row { display: flex; align-items: center; gap: 10px; }
  .zbl-meta-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: #f5f3ff; color: #6d28d9; }
  .zbl-meta-date { font-size: 12px; font-weight: 600; color: #94a3b8; }
  .zbl-feat-body h2 { margin: 0; font-size: 1.45rem; font-weight: 800; color: #0f172a; line-height: 1.25; }
  .zbl-feat-body p { margin: 0; font-size: 0.9rem; color: #475569; line-height: 1.6; }
  .zbl-feat-foot { margin-top: 8px; display: flex; align-items: center; justify-content: space-between; }
  .zbl-read-more { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 800; color: #7c3aed; }
  .zbl-icon-actions { display: flex; gap: 7px; }
  .zbl-ico-btn { width: 34px; height: 34px; border-radius: 6px; border: 1px solid #e2e8f0; background: #f8fafc; color: #475569; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zbl-ico-btn.saved { background: #fdf2f8; border-color: #fbcfe8; color: #db2777; }

  .zbl-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
  .zbl-card { background: #fff; border-radius: 6px; overflow: hidden; text-decoration: none; color: inherit; border: 1px solid rgba(15, 23, 42, 0.06); display: flex; flex-direction: column; box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05); transition: transform 0.22s ease, box-shadow 0.22s ease; }
  .zbl-card:hover { transform: translateY(-4px); box-shadow: 0 14px 32px rgba(124, 58, 237, 0.13); }
  .zbl-card-media { position: relative; aspect-ratio: 16/10; background: #f1f5f9; overflow: hidden; }
  .zbl-card-media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.45s ease; }
  .zbl-card:hover .zbl-card-media img { transform: scale(1.06); }
  .zbl-img-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #94a3b8; background: linear-gradient(135deg, #f5f3ff, #fff7ed); }
  .zbl-time-badge { position: absolute; bottom: 10px; left: 10px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700; color: #fff; background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(6px); }
  .zbl-card-bm { position: absolute; top: 10px; right: 10px; width: 32px; height: 32px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.7); background: rgba(255,255,255,0.92); color: #334155; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zbl-card-bm.saved { background: #ec4899; border-color: #ec4899; color: #fff; }
  .zbl-card-body { padding: 16px; display: flex; flex-direction: column; flex: 1; gap: 6px; }
  .zbl-card-date { font-size: 11px; font-weight: 700; color: #94a3b8; }
  .zbl-card-title { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .zbl-card-desc { margin: 0; font-size: 0.82rem; color: #64748b; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; flex: 1; }
  .zbl-card-foot { margin-top: 8px; padding-top: 10px; border-top: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between; }
  .zbl-card-link { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 800; color: #ea580c; }
  .zbl-mini-share { width: 28px; height: 28px; border-radius: 5px; border: 1px solid #e2e8f0; background: #f8fafc; color: #64748b; display: flex; align-items: center; justify-content: center; cursor: pointer; }

  .zbl-empty { background: #fff; border-radius: 6px; padding: 52px 24px; text-align: center; border: 1px solid #e2e8f0; display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .zbl-empty-ico { width: 64px; height: 64px; border-radius: 6px; background: linear-gradient(135deg, #f97316, #ec4899); color: #fff; display: flex; align-items: center; justify-content: center; }
  .zbl-empty h3 { margin: 0; font-size: 1.2rem; font-weight: 800; color: #0f172a; }
  .zbl-empty p { margin: 0; font-size: 0.88rem; color: #64748b; }
  .zbl-reset-btn { margin-top: 6px; padding: 9px 18px; border: none; border-radius: 6px; background: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; font-size: 12.5px; font-weight: 700; cursor: pointer; }

  .zbl-skel-card { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid #f1f5f9; }
  .zbl-skel-img { height: 180px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; animation: zblShine 1.4s infinite; }
  .zbl-skel-body { padding: 16px; display: flex; flex-direction: column; gap: 10px; }
  .zbl-skel-line { height: 12px; border-radius: 4px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; animation: zblShine 1.4s infinite; }
  .zbl-skel-line.w-30 { width: 30%; } .zbl-skel-line.w-70 { width: 70%; } .zbl-skel-line.w-90 { width: 90%; }
  @keyframes zblShine { to { background-position: -200% 0; } }

  @media (max-width: 960px) {
    .zbl-featured { grid-template-columns: 1fr; }
    .zbl-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 600px) {
    .zbl-grid { grid-template-columns: 1fr; }
    .zbl-hero-body, .zbl-toolbar { padding-left: 16px; padding-right: 16px; }
  }
`;

export default Blog;
