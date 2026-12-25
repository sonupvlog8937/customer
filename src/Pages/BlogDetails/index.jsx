import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  IoArrowBack,
  IoTimeOutline,
  IoCalendarOutline,
  IoBookmark,
  IoBookmarkOutline,
  IoShareSocialOutline,
  IoCheckmark,
  IoArrowForward,
  IoNewspaperOutline,
} from "react-icons/io5";
import { fetchBlogById, fetchBlogs } from "../../store/contentSlice";
import { useAppContext } from "../../hooks/useAppContext";

const BOOKMARK_KEY = "zd_saved_blogs";

const stripHtml = (html = "") => String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const calcReadTime = (html = "") => Math.max(1, Math.ceil(stripHtml(html).split(/\s+/).filter(Boolean).length / 180));
const formatDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return String(iso).split("T")[0];
  }
};

const BlogDetails = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const context = useAppContext();

  const blogFromMap = useSelector((state) => state.content?.blogById?.[String(id)]);
  const allBlogs = useSelector((state) => state.content?.blogs || []);
  const detailStatus = useSelector((state) => state.content?.blogDetailStatus || "idle");
  const blog = blogFromMap || allBlogs.find((b) => String(b._id) === String(id)) || null;

  const [readProgress, setReadProgress] = useState(0);
  const [fontScale, setFontScale] = useState(1); // 0.9 | 1 | 1.12 | 1.24
  const [activeImg, setActiveImg] = useState(0);
  const [copied, setCopied] = useState(false);
  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    setActiveImg(0);
    if (id) dispatch(fetchBlogById(id));
    dispatch(fetchBlogs({}));
  }, [id, dispatch]);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [blog]);

  const related = useMemo(
    () => allBlogs.filter((b) => String(b._id) !== String(id)).slice(0, 3),
    [allBlogs, id],
  );

  const isSaved = blog?._id ? savedIds.includes(blog._id) : false;

  const toggleSave = () => {
    if (!blog?._id) return;
    setSavedIds((prev) => {
      const next = prev.includes(blog._id) ? prev.filter((x) => x !== blog._id) : [...prev, blog._id];
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      context?.alertBox?.("success", next.includes(blog._id) ? "Saved to bookmarks!" : "Removed bookmark");
      return next;
    });
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: blog?.title || "ZeeDaddy Blog", url });
      else await navigator.clipboard?.writeText(url);
      setCopied(true);
      context?.alertBox?.("success", "Link copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // cancelled
    }
  };

  const loading = !blog && detailStatus === "loading";

  return (
    <section className="zbd-page">
      <style>{BLOG_DETAIL_STYLES}</style>

      {/* Live reading progress bar */}
      <div className="zbd-progress" aria-hidden="true">
        <span style={{ width: `${readProgress}%` }} />
      </div>

      <div className="zbd-container">
        <Link to="/blog" className="zbd-back">
          <IoArrowBack size={15} /> Back to All Articles
        </Link>

        {loading ? (
          <div className="zbd-article">
            <div className="zbd-skel w-60" />
            <div className="zbd-skel w-90" />
            <div className="zbd-skel-img" />
            <div className="zbd-skel w-100" />
            <div className="zbd-skel w-85" />
          </div>
        ) : !blog ? (
          <div className="zbd-empty">
            <IoNewspaperOutline size={40} />
            <h2>Article not found</h2>
            <p>This story may have been moved or removed.</p>
            <Link to="/blog" className="zbd-cta">Browse All Blogs</Link>
          </div>
        ) : (
          <article className="zbd-article">
            <div className="zbd-rainbow" />
            <div className="zbd-inner">
              <div className="zbd-meta-top">
                <span className="zbd-pill-time">
                  <IoTimeOutline size={13} /> {calcReadTime(blog.description)} min read
                </span>
                {blog.createdAt && (
                  <span className="zbd-pill-date">
                    <IoCalendarOutline size={13} /> {formatDate(blog.createdAt)}
                  </span>
                )}
              </div>

              <h1 className="zbd-title">{blog.title}</h1>

              {/* Reader Controls Bar */}
              <div className="zbd-controls">
                <div className="zbd-font-ctrl">
                  <span>Text Size:</span>
                  <button
                    type="button"
                    onClick={() => setFontScale((s) => Math.max(0.88, Number((s - 0.1).toFixed(2))))}
                    aria-label="Decrease font size"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontScale(1)}
                    className={fontScale === 1 ? "active" : ""}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontScale((s) => Math.min(1.3, Number((s + 0.1).toFixed(2))))}
                    aria-label="Increase font size"
                  >
                    A+
                  </button>
                </div>

                <div className="zbd-action-btns">
                  <button type="button" className={`zbd-act-btn ${isSaved ? "saved" : ""}`} onClick={toggleSave}>
                    {isSaved ? <IoBookmark size={15} /> : <IoBookmarkOutline size={15} />}
                    <span>{isSaved ? "Saved" : "Save"}</span>
                  </button>
                  <button type="button" className="zbd-act-btn share" onClick={handleShare}>
                    {copied ? <IoCheckmark size={15} /> : <IoShareSocialOutline size={15} />}
                    <span>{copied ? "Copied!" : "Share"}</span>
                  </button>
                </div>
              </div>

              {/* Hero Image + Gallery */}
              {Array.isArray(blog.images) && blog.images.length > 0 && (
                <div className="zbd-gallery">
                  <img
                    src={blog.images[activeImg] || blog.images[0]}
                    alt={blog.title}
                    className="zbd-hero-img"
                  />
                  {blog.images.length > 1 && (
                    <div className="zbd-thumbs">
                      {blog.images.map((src, i) => (
                        <button
                          key={i}
                          type="button"
                          className={`zbd-thumb ${activeImg === i ? "active" : ""}`}
                          onClick={() => setActiveImg(i)}
                        >
                          <img src={src} alt={`${blog.title} ${i + 1}`} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Article Body */}
              <div
                className="zbd-content"
                style={{ fontSize: `${fontScale}rem` }}
                dangerouslySetInnerHTML={{ __html: blog.description || "" }}
              />
            </div>
          </article>
        )}

        {/* Related Articles */}
        {related.length > 0 && (
          <div className="zbd-related">
            <h2>More Stories You'll Love</h2>
            <div className="zbd-rel-grid">
              {related.map((item) => (
                <Link key={item._id} to={`/blog/${item._id}`} className="zbd-rel-card">
                  <div className="zbd-rel-img">
                    {item?.images?.[0] ? (
                      <img src={item.images[0]} alt={item.title} loading="lazy" />
                    ) : (
                      <div className="zbd-rel-ph"><IoNewspaperOutline size={24} /></div>
                    )}
                  </div>
                  <div className="zbd-rel-body">
                    <span>{formatDate(item.createdAt)}</span>
                    <h3>{item.title}</h3>
                    <span className="zbd-rel-go">Read <IoArrowForward size={12} /></span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

const BLOG_DETAIL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zbd-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 8%, rgba(99, 102, 241, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(236, 72, 153, 0.08), transparent 36%), #f8f7fc; }
  .zbd-page * { box-sizing: border-box; font-family: inherit; }
  .zbd-progress { position: fixed; top: 0; left: 0; right: 0; height: 3.5px; z-index: 9999; pointer-events: none; background: transparent; }
  .zbd-progress span { display: block; height: 100%; background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed, #06b6d4); transition: width 0.08s linear; }
  .zbd-container { max-width: 920px; margin: 0 auto; padding: 0 16px; display: flex; flex-direction: column; gap: 18px; }
  .zbd-back { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: #4f46e5; text-decoration: none; width: fit-content; }
  .zbd-back:hover { text-decoration: underline; }
  .zbd-article { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 12px 34px rgba(15, 23, 42, 0.06); }
  .zbd-rainbow { height: 5px; background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed, #06b6d4, #10b981); }
  .zbd-inner { padding: 30px 32px 34px; }
  .zbd-meta-top { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .zbd-pill-time, .zbd-pill-date { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 700; }
  .zbd-pill-time { background: #f5f3ff; color: #6d28d9; border: 1px solid #ddd6fe; }
  .zbd-pill-date { background: #f1f5f9; color: #475569; }
  .zbd-title { margin: 0 0 16px; font-size: clamp(1.55rem, 3.2vw, 2.25rem); font-weight: 800; color: #0f172a; line-height: 1.2; letter-spacing: -0.02em; }
  .zbd-controls { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 11px 14px; border-radius: 6px; background: #f8fafc; border: 1px solid #e2e8f0; margin-bottom: 22px; }
  .zbd-font-ctrl { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: #64748b; }
  .zbd-font-ctrl button { width: 30px; height: 28px; border-radius: 5px; border: 1px solid #e2e8f0; background: #fff; color: #334155; font-size: 11.5px; font-weight: 800; cursor: pointer; }
  .zbd-font-ctrl button.active { background: #4f46e5; border-color: #4f46e5; color: #fff; }
  .zbd-action-btns { display: flex; gap: 8px; }
  .zbd-act-btn { height: 32px; padding: 0 12px; border-radius: 5px; border: 1px solid #e2e8f0; background: #fff; color: #334155; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
  .zbd-act-btn.saved { background: #fdf2f8; border-color: #fbcfe8; color: #db2777; }
  .zbd-act-btn.share { background: #eef2ff; border-color: #c7d2fe; color: #4338ca; }
  .zbd-gallery { margin-bottom: 24px; }
  .zbd-hero-img { width: 100%; max-height: 460px; object-fit: cover; border-radius: 6px; display: block; }
  .zbd-thumbs { display: flex; gap: 8px; margin-top: 10px; overflow-x: auto; }
  .zbd-thumb { width: 72px; height: 54px; padding: 0; border: 2px solid transparent; border-radius: 5px; overflow: hidden; cursor: pointer; flex-shrink: 0; }
  .zbd-thumb.active { border-color: #7c3aed; }
  .zbd-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .zbd-content { color: #1e293b; line-height: 1.85; word-break: break-word; }
  .zbd-content h1, .zbd-content h2, .zbd-content h3 { color: #0f172a; margin: 1.4em 0 0.5em; font-weight: 800; }
  .zbd-content img { max-width: 100%; border-radius: 6px; margin: 12px 0; }
  .zbd-content a { color: #6366f1; }
  .zbd-related h2 { margin: 8px 0 14px; font-size: 1.25rem; font-weight: 800; color: #0f172a; }
  .zbd-rel-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .zbd-rel-card { background: #fff; border-radius: 6px; overflow: hidden; text-decoration: none; color: inherit; border: 1px solid #e2e8f0; transition: transform 0.2s ease, box-shadow 0.2s ease; display: flex; flex-direction: column; }
  .zbd-rel-card:hover { transform: translateY(-3px); box-shadow: 0 12px 26px rgba(124, 58, 237, 0.12); }
  .zbd-rel-img { aspect-ratio: 16/10; background: #f1f5f9; overflow: hidden; }
  .zbd-rel-img img { width: 100%; height: 100%; object-fit: cover; }
  .zbd-rel-ph { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #94a3b8; }
  .zbd-rel-body { padding: 12px 14px; display: flex; flex-direction: column; gap: 5px; flex: 1; }
  .zbd-rel-body > span { font-size: 10.5px; font-weight: 700; color: #94a3b8; }
  .zbd-rel-body h3 { margin: 0; font-size: 0.9rem; font-weight: 800; color: #0f172a; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; flex: 1; }
  .zbd-rel-go { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 800; color: #7c3aed !important; margin-top: 4px; }
  .zbd-empty { background: #fff; border-radius: 6px; padding: 52px 24px; text-align: center; color: #64748b; display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .zbd-cta { padding: 10px 18px; border-radius: 6px; text-decoration: none; background: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; font-weight: 700; font-size: 13px; }
  .zbd-skel { height: 16px; margin: 16px 24px; border-radius: 5px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; animation: zbdShine 1.4s infinite; }
  .zbd-skel-img { height: 280px; margin: 18px 24px; border-radius: 6px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; animation: zbdShine 1.4s infinite; }
  .zbd-skel.w-60 { width: 60%; } .zbd-skel.w-85 { width: 85%; } .zbd-skel.w-90 { width: 90%; } .zbd-skel.w-100 { width: calc(100% - 48px); }
  @keyframes zbdShine { to { background-position: -200% 0; } }
  @media (max-width: 720px) { .zbd-inner { padding: 20px 16px 24px; } .zbd-rel-grid { grid-template-columns: 1fr; } }
`;

export default BlogDetails;
