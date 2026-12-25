import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoNotificationsOutline,
  IoCheckmarkDoneOutline,
  IoTrashOutline,
  IoSearch,
  IoClose,
  IoSparkles,
  IoOpenOutline,
  IoStarOutline,
  IoSettingsOutline,
} from "react-icons/io5";
import AccountSidebar from "../../components/AccountSidebar";
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../store/contentSlice";
import { fetchDataFromApi } from "../../utils/api";
import { useAppContext } from "../../hooks/useAppContext";

const FILTER_TABS = ["All", "Orders", "Offers", "Shipping", "System"];

const timeAgo = (d) => {
  if (!d) return "";
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

const groupLabel = (d) => {
  if (!d) return "Earlier";
  const diff = Date.now() - new Date(d).getTime();
  if (diff < 86400000) return "Today";
  if (diff < 172800000) return "Yesterday";
  if (diff < 7 * 86400000) return "This Week";
  return "Earlier";
};

const CAT_THEME = {
  Orders: { bg: "#eef2ff", color: "#4338ca" },
  Offers: { bg: "#fdf2f8", color: "#be185d" },
  Shipping: { bg: "#ecfeff", color: "#0e7490" },
  System: { bg: "#fffbeb", color: "#b45309" },
};

const NotificationsPage = () => {
  const dispatch = useDispatch();
  const context = useAppContext();

  const notifications = useSelector((state) => state.content?.notifications || []);
  const unreadCount = useSelector((state) => state.content?.unreadCount || 0);
  const status = useSelector((state) => state.content?.notificationsStatus || "idle");
  const loading = status === "loading" && notifications.length === 0;

  const [filter, setFilter] = useState("All");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [reviewProducts, setReviewProducts] = useState([]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!context?.isLogin) return;
    dispatch(fetchNotifications({ force: true }));

    fetchDataFromApi("/api/order/order-list/orders?page=1&limit=10").then((ordersRes) => {
      if (!ordersRes?.success) return;
      const items = (ordersRes.data || [])
        .filter((o) => ["confirmed", "confirm", "shipped", "delivered"].includes(String(o?.order_status || "").toLowerCase()))
        .flatMap((o) =>
          (o?.products || []).map((p) => ({
            productId: p?.productId,
            productTitle: p?.productTitle,
            image: p?.image,
          })),
        )
        .filter((i) => i.productId);
      const seen = new Set();
      setReviewProducts(
        items.filter((i) => (seen.has(i.productId) ? false : (seen.add(i.productId), true))).slice(0, 6),
      );
    });
  }, [dispatch, context?.isLogin]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      if (unreadOnly && !n?.unread) return false;
      if (filter !== "All" && (n?.category || "System") !== filter) return false;
      if (q) {
        const hay = `${n?.title || ""} ${n?.message || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, filter, unreadOnly, search]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const n of filtered) {
      const lbl = groupLabel(n?.createdAt || n?.time);
      if (!map.has(lbl)) map.set(lbl, []);
      map.get(lbl).push(n);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <section className="znt-page">
      <style>{NOTIF_STYLES}</style>
      <div className="container znt-layout">
        <div className="hidden lg:block">
          <AccountSidebar />
        </div>

        <div className="znt-main">
          <div className="znt-hero">
            <div className="znt-rainbow" />
            <div className="znt-hero-body">
              <div>
                <span className="znt-eyebrow"><IoSparkles size={12} /> Alerts Center</span>
                <h1>Notifications</h1>
                <p>Live order updates, exclusive coupon drops & account alerts.</p>
              </div>
              <div className="znt-hero-right">
                <span className="znt-unread-pill">{unreadCount} Unread</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="znt-read-all"
                    onClick={() => dispatch(markAllNotificationsRead())}
                  >
                    <IoCheckmarkDoneOutline size={15} /> Mark All Read
                  </button>
                )}
                <Link to="/notification-settings" className="znt-pref-btn" title="Notification Settings">
                  <IoSettingsOutline size={16} />
                </Link>
              </div>
            </div>

            <div className="znt-toolbar">
              <div className="znt-sw">
                <IoSearch className="znt-si" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notifications..."
                />
                {search && (
                  <button type="button" onClick={() => setSearch("")} aria-label="Clear">
                    <IoClose size={13} />
                  </button>
                )}
              </div>
              <button
                type="button"
                className={`znt-toggle ${unreadOnly ? "active" : ""}`}
                onClick={() => setUnreadOnly((v) => !v)}
              >
                Unread Only
              </button>
            </div>

            <div className="znt-tabs">
              {FILTER_TABS.map((cat) => {
                const count =
                  cat === "All"
                    ? unreadCount
                    : notifications.filter((n) => (n?.category || "System") === cat && n?.unread).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`znt-tab ${filter === cat ? "active" : ""}`}
                    onClick={() => setFilter(cat)}
                  >
                    {cat}
                    {count > 0 && <span className="znt-tab-c">{count}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notifications List */}
          {loading ? (
            <div className="znt-state"><CircularProgress size={28} /><span>Loading alerts...</span></div>
          ) : grouped.length === 0 ? (
            <div className="znt-state">
              <div className="znt-empty-ico"><IoNotificationsOutline size={28} /></div>
              <h3>All caught up!</h3>
              <p>{search || unreadOnly || filter !== "All" ? "No notifications match your filter." : "New order updates and offers will show up right here."}</p>
            </div>
          ) : (
            <div className="znt-groups">
              {grouped.map(([lbl, items]) => (
                <div key={lbl} className="znt-group">
                  <div className="znt-g-lbl">{lbl}</div>
                  {items.map((n) => {
                    const cat = n?.category || "System";
                    const theme = CAT_THEME[cat] || CAT_THEME.System;
                    return (
                      <div key={n._id} className={`znt-item ${n?.unread ? "unread" : ""}`}>
                        <span className="znt-cat-pill" style={{ background: theme.bg, color: theme.color }}>
                          {cat}
                        </span>
                        <div className="znt-item-body">
                          <div className="znt-item-top">
                            <h3>{n?.title || "ZeeDaddy Update"}</h3>
                            <span className="znt-time">{timeAgo(n?.createdAt || n?.time)}</span>
                          </div>
                          <p>{n?.message}</p>
                          <div className="znt-item-actions">
                            {n?.link && (
                              <Link to={n.link} className="znt-link">
                                Open <IoOpenOutline size={12} />
                              </Link>
                            )}
                            {n?.unread && (
                              <button
                                type="button"
                                className="znt-act-ok"
                                onClick={() => dispatch(markNotificationRead(n._id))}
                              >
                                Mark read
                              </button>
                            )}
                            <button
                              type="button"
                              className="znt-act-del"
                              onClick={() => dispatch(deleteNotification(n._id))}
                              aria-label="Delete notification"
                            >
                              <IoTrashOutline size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {/* Rate recent purchases strip */}
          {reviewProducts.length > 0 && (
            <div className="znt-review-box">
              <h3><IoStarOutline size={16} /> Rate Your Recent Purchases</h3>
              <div className="znt-rev-scroll">
                {reviewProducts.map((p) => (
                  <Link key={p.productId} to={`/product/${p.productId}`} className="znt-rev-card">
                    <img src={p.image} alt={p.productTitle} />
                    <span>{p.productTitle}</span>
                    <strong>Write Review →</strong>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const NOTIF_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .znt-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(249, 115, 22, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(99, 102, 241, 0.08), transparent 36%), #f8f7fc; }
  .znt-page * { box-sizing: border-box; font-family: inherit; }
  .znt-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
  .znt-main { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .znt-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 28px rgba(79, 70, 229, 0.08); }
  .znt-rainbow { height: 4px; background: linear-gradient(90deg, #f59e0b, #ec4899, #7c3aed, #06b6d4); }
  .znt-hero-body { padding: 22px 24px 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .znt-eyebrow { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #b45309; background: #fffbeb; padding: 3px 9px; border-radius: 999px; margin-bottom: 6px; }
  .znt-hero-body h1 { margin: 0 0 3px; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
  .znt-hero-body p { margin: 0; font-size: 0.85rem; color: #64748b; }
  .znt-hero-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .znt-unread-pill { padding: 5px 11px; border-radius: 999px; background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8; font-size: 11.5px; font-weight: 800; }
  .znt-read-all { height: 34px; padding: 0 12px; border: none; border-radius: 6px; background: linear-gradient(135deg, #6366f1, #7c3aed); color: #fff; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
  .znt-pref-btn { width: 34px; height: 34px; border-radius: 6px; border: 1px solid #e2e8f0; background: #f8fafc; color: #334155; display: flex; align-items: center; justify-content: center; text-decoration: none; }
  .znt-toolbar { padding: 10px 24px; border-top: 1px solid #f1f5f9; background: #fafafe; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .znt-sw { position: relative; flex: 1; min-width: 200px; }
  .znt-si { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .znt-sw input { width: 100%; height: 36px; padding: 0 32px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; font-size: 12.5px; outline: none; }
  .znt-sw button { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); border: none; background: #f1f5f9; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .znt-toggle { height: 36px; padding: 0 12px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; color: #334155; font-size: 12px; font-weight: 700; cursor: pointer; }
  .znt-toggle.active { background: #ecfdf5; border-color: #6ee7b7; color: #047857; }
  .znt-tabs { padding: 0 24px 12px; background: #fafafe; display: flex; gap: 6px; overflow-x: auto; }
  .znt-tab { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 999px; border: 1px solid #e2e8f0; background: #fff; color: #475569; font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap; }
  .znt-tab.active { background: linear-gradient(135deg, #f59e0b, #ec4899); border-color: transparent; color: #fff; }
  .znt-tab-c { font-size: 10px; font-weight: 800; background: rgba(15,23,42,0.12); padding: 1px 6px; border-radius: 999px; }
  .znt-groups { display: flex; flex-direction: column; gap: 14px; }
  .znt-group { display: flex; flex-direction: column; gap: 8px; }
  .znt-g-lbl { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; padding-left: 6px; }
  .znt-item { background: #fff; border-radius: 6px; padding: 14px 16px; border: 1px solid #e2e8f0; display: flex; align-items: flex-start; gap: 12px; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04); }
  .znt-item.unread { border-left: 4px solid #ec4899; background: linear-gradient(90deg, #fff8fb 0%, #fff 40%); }
  .znt-cat-pill { font-size: 10px; font-weight: 800; padding: 3.5px 8px; border-radius: 5px; flex-shrink: 0; margin-top: 2px; }
  .znt-item-body { flex: 1; min-width: 0; }
  .znt-item-top { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
  .znt-item-top h3 { margin: 0; font-size: 0.92rem; font-weight: 800; color: #0f172a; }
  .znt-time { font-size: 11px; font-weight: 600; color: #94a3b8; white-space: nowrap; }
  .znt-item-body p { margin: 4px 0 8px; font-size: 0.83rem; color: #475569; line-height: 1.45; }
  .znt-item-actions { display: flex; align-items: center; gap: 10px; }
  .znt-link { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 800; color: #4f46e5; text-decoration: none; }
  .znt-act-ok { border: none; background: #ecfdf5; color: #047857; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 4px; cursor: pointer; }
  .znt-act-del { margin-left: auto; border: none; background: transparent; color: #94a3b8; cursor: pointer; display: flex; }
  .znt-act-del:hover { color: #e11d48; }
  .znt-state { background: #fff; border-radius: 6px; padding: 48px 20px; text-align: center; color: #64748b; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .znt-empty-ico { width: 58px; height: 58px; border-radius: 6px; background: linear-gradient(135deg, #f59e0b, #ec4899); color: #fff; display: flex; align-items: center; justify-content: center; }
  .znt-review-box { background: #fff; border-radius: 6px; padding: 18px; border: 1px solid rgba(15, 23, 42, 0.06); }
  .znt-review-box h3 { margin: 0 0 12px; font-size: 0.95rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 6px; }
  .znt-rev-scroll { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 4px; }
  .znt-rev-card { min-width: 145px; max-width: 145px; text-decoration: none; color: inherit; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px; display: flex; flex-direction: column; gap: 6px; background: #f8fafc; }
  .znt-rev-card img { width: 100%; height: 92px; object-fit: cover; border-radius: 5px; }
  .znt-rev-card span { font-size: 11px; font-weight: 700; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .znt-rev-card strong { font-size: 10.5px; font-weight: 800; color: #7c3aed; }
  @media (max-width: 1023px) { .znt-layout { grid-template-columns: 1fr; } }
`;

export default NotificationsPage;
