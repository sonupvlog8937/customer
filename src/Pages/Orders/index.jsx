import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoBagCheckOutline,
  IoSearch,
  IoClose,
  IoCopyOutline,
  IoCheckmark,
  IoChevronDown,
  IoChevronUp,
  IoLocationOutline,
  IoCallOutline,
  IoCardOutline,
  IoCalendarOutline,
  IoSparkles,
  IoRefreshOutline,
  IoCloseCircleOutline,
  IoCubeOutline,
  IoArrowForward,
} from "react-icons/io5";
import AccountSidebar from "../../components/AccountSidebar";
import { useAppContext } from "../../hooks/useAppContext";
import { fetchDataFromApi, postData, putData } from "../../utils/api";
import { triggerArrivalHaptics, triggerErrorHaptics } from "../../utils/orderFeedback";

const STATUS_FILTERS = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled"];

const STATUS_META = {
  pending: { label: "Pending", bg: "#fffbeb", color: "#b45309", dot: "#f59e0b" },
  confirmed: { label: "Confirmed", bg: "#eff6ff", color: "#1d4ed8", dot: "#3b82f6" },
  shipped: { label: "Shipped", bg: "#f5f3ff", color: "#6d28d9", dot: "#8b5cf6" },
  delivered: { label: "Delivered", bg: "#ecfdf5", color: "#047857", dot: "#10b981" },
  cancelled: { label: "Cancelled", bg: "#fff1f2", color: "#be123c", dot: "#f43f5e" },
  "return requested": { label: "Return Requested", bg: "#fff7ed", color: "#c2410c", dot: "#f97316" },
};

const STEPS = [
  { key: "pending", label: "Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

const getStepState = (orderStatus, stepKey) => {
  const s = String(orderStatus || "pending").toLowerCase();
  if (s === "cancelled") return stepKey === "pending" ? "cancelled" : "idle";
  const order = ["pending", "confirmed", "shipped", "delivered"];
  const curIdx = order.indexOf(s === "confirm" ? "confirmed" : s);
  const stepIdx = order.indexOf(stepKey);
  if (curIdx === -1) return stepKey === "pending" ? "active" : "idle";
  if (stepIdx < curIdx) return "done";
  if (stepIdx === curIdx) return "active";
  return "idle";
};

const fmtInr = (n) =>
  Number(n || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const Orders = () => {
  const context = useAppContext();

  const [orders, setOrders] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [openOrderId, setOpenOrderId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState("");

  // Inline cancel confirmation (no window.confirm!)
  const [confirmCancelId, setConfirmCancelId] = useState("");
  const [cancellingId, setCancellingId] = useState("");
  const cancelTimerRef = useRef(null);

  // Inline return reason drawer (no window.prompt!)
  const [returnTargetId, setReturnTargetId] = useState("");
  const [returnReason, setReturnReason] = useState("");
  const [returningId, setReturningId] = useState("");

  const loadOrders = async (nextPage = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const res = await fetchDataFromApi(`/api/order/order-list/orders?page=${nextPage}&limit=10`, {
        forceRefresh: true,
      });
      if (res?.success) {
        const list = Array.isArray(res.data) ? res.data : [];
        setOrders((prev) => (append ? [...prev, ...list] : list));
        setTotalOrders(Number(res.total ?? list.length));
        setPage(nextPage);
        setHasMore(nextPage < Number(res.totalPages || 1));
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    loadOrders(1, false);
    return () => clearTimeout(cancelTimerRef.current);
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { all: orders.length };
    for (const o of orders) {
      const s = String(o?.order_status || "pending").toLowerCase();
      const norm = s === "confirm" ? "confirmed" : s;
      counts[norm] = (counts[norm] || 0) + 1;
    }
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const s = String(o?.order_status || "pending").toLowerCase();
      const norm = s === "confirm" ? "confirmed" : s;
      if (statusFilter !== "all" && norm !== statusFilter) return false;
      if (q) {
        const idMatch = String(o?._id || "").toLowerCase().includes(q);
        const titleMatch = (o?.products || []).some((p) =>
          String(p?.productTitle || "").toLowerCase().includes(q),
        );
        if (!idMatch && !titleMatch) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  const handleCopyId = async (e, id) => {
    e.stopPropagation();
    try {
      await navigator.clipboard?.writeText(id);
      setCopiedId(id);
      context?.alertBox?.("success", "Order ID copied!");
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      context?.alertBox?.("error", "Could not copy Order ID");
    }
  };

  const handleCancelClick = async (orderId) => {
    if (cancellingId) return;
    if (confirmCancelId !== orderId) {
      setConfirmCancelId(orderId);
      clearTimeout(cancelTimerRef.current);
      cancelTimerRef.current = setTimeout(() => setConfirmCancelId(""), 4000);
      return;
    }

    clearTimeout(cancelTimerRef.current);
    setConfirmCancelId("");
    setCancellingId(orderId);
    try {
      const res = await putData(`/api/order/user/cancel/${orderId}`, {});
      if (res?.success || res?.data?.success) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, order_status: "cancelled" } : o)),
        );
        triggerErrorHaptics();
        context?.alertBox?.("success", "Order cancelled successfully");
      } else {
        context?.alertBox?.("error", res?.message || res?.data?.message || "Failed to cancel order");
      }
    } catch {
      context?.alertBox?.("error", "Network error while cancelling order");
    } finally {
      setCancellingId("");
    }
  };

  const submitReturnRequest = async (orderId) => {
    if (returningId) return;
    setReturningId(orderId);
    try {
      const res = await postData(`/api/order/return-request/${orderId}`, {
        reason: returnReason.trim() || "Product issue / size issue",
      });
      if (res?.success) {
        setOrders((prev) =>
          prev.map((o) =>
            o._id === orderId
              ? {
                  ...o,
                  returnRequest: res.data?.returnRequest || { requested: true, status: "requested" },
                  refund: res.data?.refund || o.refund,
                  order_status: res.data?.order_status || o.order_status,
                }
              : o,
          ),
        );
        setReturnTargetId("");
        setReturnReason("");
        triggerArrivalHaptics();
        context?.alertBox?.("success", "Return request submitted!");
      } else {
        context?.alertBox?.("error", res?.message || "Return request failed");
      }
    } catch {
      context?.alertBox?.("error", "Network error while requesting return");
    } finally {
      setReturningId("");
    }
  };

  return (
    <section className="zor-page">
      <style>{ORDERS_STYLES}</style>
      <div className="container zor-layout">
        <div className="hidden lg:block">
          <AccountSidebar />
        </div>

        <div className="zor-main">
          {/* Hero */}
          <div className="zor-hero">
            <div className="zor-rainbow" />
            <div className="zor-hero-body">
              <div>
                <span className="zor-eyebrow"><IoSparkles size={12} /> Order Hub</span>
                <h1>My Orders</h1>
                <p>Track deliveries, view invoices, cancel pending orders or request easy returns.</p>
              </div>
              <div className="zor-stats">
                <div className="zor-stat s1"><strong>{totalOrders}</strong><span>Total</span></div>
                <div className="zor-stat s2"><strong>{statusCounts.delivered || 0}</strong><span>Delivered</span></div>
                <div className="zor-stat s3"><strong>{statusCounts.pending || 0}</strong><span>Pending</span></div>
              </div>
            </div>

            <div className="zor-toolbar">
              <div className="zor-sw">
                <IoSearch className="zor-si" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by Order ID or product name..."
                />
                {search && (
                  <button type="button" onClick={() => setSearch("")} aria-label="Clear">
                    <IoClose size={13} />
                  </button>
                )}
              </div>
              <button type="button" className="zor-refresh" onClick={() => loadOrders(1, false)}>
                <IoRefreshOutline size={15} /> Refresh
              </button>
            </div>

            <div className="zor-pills">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`zor-pill ${statusFilter === f ? "active" : ""}`}
                  onClick={() => setStatusFilter(f)}
                >
                  {f === "all" ? "All Orders" : STATUS_META[f]?.label || f}
                  {statusCounts[f] > 0 && <span className="zor-pc">{statusCounts[f]}</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Orders Body */}
          {loading ? (
            <div className="zor-state"><CircularProgress size={30} /><span>Loading your orders...</span></div>
          ) : filtered.length === 0 ? (
            <div className="zor-state">
              <div className="zor-empty-ico"><IoCubeOutline size={30} /></div>
              <h3>{orders.length === 0 ? "No orders placed yet" : "No orders match this filter"}</h3>
              <p>{orders.length === 0 ? "Explore thousands of products and enjoy fast delivery!" : "Try resetting your search or status filter."}</p>
              {orders.length === 0 ? (
                <Link to="/products" className="zor-cta">Start Shopping <IoArrowForward size={14} /></Link>
              ) : (
                <button type="button" className="zor-cta" onClick={() => { setSearch(""); setStatusFilter("all"); }}>
                  Show All Orders
                </button>
              )}
            </div>
          ) : (
            <div className="zor-list">
              {filtered.map((order) => {
                const isOpen = openOrderId === order._id;
                const rawStatus = String(order?.order_status || "pending").toLowerCase();
                const status = rawStatus === "confirm" ? "confirmed" : rawStatus;
                const sMeta = STATUS_META[status] || STATUS_META.pending;
                const addr = order?.delivery_address || {};
                const isCod = !order?.paymentId || String(order?.payment_status || "").toUpperCase().includes("CASH");
                const items = Array.isArray(order?.products) ? order.products : [];
                const shortId = `ZD-${String(order._id || "").slice(-8).toUpperCase()}`;

                return (
                  <div key={order._id} className={`zor-card ${isOpen ? "is-open" : ""}`}>
                    <div className="zor-card-top" onClick={() => setOpenOrderId(isOpen ? null : order._id)}>
                      <div className="zor-top-left">
                        <div className="zor-thumbs">
                          {items.slice(0, 2).map((it, i) => (
                            <img key={i} src={it?.image || "/placeholder.png"} alt="" />
                          ))}
                          {items.length > 2 && <span className="zor-more-t">+{items.length - 2}</span>}
                        </div>
                        <div className="zor-id-meta">
                          <div className="zor-id-row">
                            <span className="zor-id">{shortId}</span>
                            <button
                              type="button"
                              className="zor-copy-btn"
                              onClick={(e) => handleCopyId(e, order._id)}
                              title="Copy Order ID"
                            >
                              {copiedId === order._id ? <IoCheckmark size={12} /> : <IoCopyOutline size={12} />}
                            </button>
                          </div>
                          <span className="zor-date"><IoCalendarOutline size={11} /> {fmtDate(order?.createdAt)} • {items.length} item{items.length === 1 ? "" : "s"}</span>
                        </div>
                      </div>

                      <div className="zor-top-right">
                        <span className="zor-amt">{fmtInr(order?.totalAmt)}</span>
                        <span className="zor-status" style={{ background: sMeta.bg, color: sMeta.color }}>
                          <span className="zor-sdot" style={{ background: sMeta.dot }} />
                          {sMeta.label}
                        </span>
                        <span className="zor-chev">
                          {isOpen ? <IoChevronUp size={17} /> : <IoChevronDown size={17} />}
                        </span>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="zor-body">
                        {/* Timeline */}
                        <div className="zor-steps">
                          {STEPS.map((st, idx) => {
                            const state = getStepState(status, st.key);
                            return (
                              <div key={st.key} className={`zor-step ${state}`}>
                                <span className="zor-step-dot">{state === "done" ? <IoCheckmark size={12} /> : idx + 1}</span>
                                <strong>{st.label}</strong>
                              </div>
                            );
                          })}
                        </div>

                        {/* Info grid */}
                        <div className="zor-info-grid">
                          <div className="zor-info-box">
                            <span className="zor-ib-lbl"><IoLocationOutline size={13} /> Delivery Address</span>
                            <strong>{addr?.name || order?.userId?.name}</strong>
                            <p>{[addr?.address_line1, addr?.landmark, addr?.city, addr?.state, addr?.pincode].filter(Boolean).join(", ")}</p>
                            {addr?.mobile && <span className="zor-phone"><IoCallOutline size={11} /> {addr.mobile}</span>}
                          </div>
                          <div className="zor-info-box">
                            <span className="zor-ib-lbl"><IoCardOutline size={13} /> Payment</span>
                            <span className={`zor-pay-pill ${isCod ? "cod" : "paid"}`}>
                              {isCod ? "Cash on Delivery" : "Paid Online"}
                            </span>
                            {order?.paymentId && <p className="zor-txn">Txn: {order.paymentId}</p>}
                            {Number(order?.discountAmount || 0) > 0 && (
                              <p className="zor-disc">Coupon Saved: {fmtInr(order.discountAmount)}</p>
                            )}
                          </div>
                        </div>

                        {/* Items */}
                        <div className="zor-items">
                          {items.map((item, i) => (
                            <div key={i} className="zor-item">
                              <img src={item?.image || "/placeholder.png"} alt={item?.productTitle} />
                              <div className="zor-item-meta">
                                <span className="zor-item-t">{item?.productTitle}</span>
                                <div className="zor-item-tags">
                                  <span>Qty: {item?.quantity}</span>
                                  {item?.size && <span>{item.size}</span>}
                                  {item?.color && <span>{item.color}</span>}
                                  {item?.weight && <span>{item.weight}</span>}
                                  {item?.ram && <span>{item.ram}</span>}
                                </div>
                              </div>
                              <strong className="zor-item-p">{fmtInr(Number(item?.price || 0) * Number(item?.quantity || 1))}</strong>
                            </div>
                          ))}
                        </div>

                        {/* Actions */}
                        <div className="zor-actions">
                          {status === "pending" && (
                            <button
                              type="button"
                              className={`zor-btn-cancel ${confirmCancelId === order._id ? "is-armed" : ""}`}
                              onClick={() => handleCancelClick(order._id)}
                              disabled={cancellingId === order._id}
                            >
                              {cancellingId === order._id ? (
                                <><CircularProgress size={13} color="inherit" /> Cancelling...</>
                              ) : confirmCancelId === order._id ? (
                                <><IoCloseCircleOutline size={15} /> Click again to confirm cancel</>
                              ) : (
                                <><IoCloseCircleOutline size={15} /> Cancel Order</>
                              )}
                            </button>
                          )}

                          {status === "delivered" && !order?.returnRequest?.requested && (
                            <button
                              type="button"
                              className="zor-btn-return"
                              onClick={() => {
                                setReturnTargetId(returnTargetId === order._id ? "" : order._id);
                                setReturnReason("");
                              }}
                            >
                              <IoRefreshOutline size={15} /> Request Return & Refund
                            </button>
                          )}

                          {order?.returnRequest?.requested && (
                            <span className="zor-ret-pill">
                              Return: {order.returnRequest.status || "requested"} • Refund: {order?.refund?.status || "pending"}
                            </span>
                          )}
                        </div>

                        {/* Inline Return Reason Drawer */}
                        {returnTargetId === order._id && (
                          <div className="zor-return-drawer">
                            <input
                              type="text"
                              value={returnReason}
                              onChange={(e) => setReturnReason(e.target.value)}
                              placeholder="Reason for return (e.g. size issue, damaged item)"
                            />
                            <button
                              type="button"
                              disabled={returningId === order._id}
                              onClick={() => submitReturnRequest(order._id)}
                            >
                              {returningId === order._id ? "Submitting..." : "Submit Return"}
                            </button>
                            <button type="button" className="ghost" onClick={() => setReturnTargetId("")}>
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {hasMore && (
                <div style={{ textAlign: "center", marginTop: 6 }}>
                  <button
                    type="button"
                    className="zor-load-more"
                    onClick={() => loadOrders(page + 1, true)}
                    disabled={loadingMore}
                  >
                    {loadingMore ? "Loading..." : "Load More Orders"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const ORDERS_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zor-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(124, 58, 237, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(236, 72, 153, 0.08), transparent 36%), #f8f7fc; }
  .zor-page * { box-sizing: border-box; font-family: inherit; }
  .zor-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
  .zor-main { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .zor-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 28px rgba(79, 70, 229, 0.08); }
  .zor-rainbow { height: 4px; background: linear-gradient(90deg, #7c3aed, #ec4899, #ff6b2b, #10b981, #06b6d4); }
  .zor-hero-body { padding: 22px 24px 14px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .zor-eyebrow { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #6d28d9; background: #f5f3ff; padding: 3px 9px; border-radius: 999px; margin-bottom: 6px; }
  .zor-hero-body h1 { margin: 0 0 3px; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
  .zor-hero-body p { margin: 0; font-size: 0.85rem; color: #64748b; }
  .zor-stats { display: flex; gap: 8px; }
  .zor-stat { min-width: 68px; padding: 8px 12px; border-radius: 6px; text-align: center; }
  .zor-stat strong { display: block; font-size: 1.15rem; font-weight: 800; }
  .zor-stat span { font-size: 10px; font-weight: 700; }
  .zor-stat.s1 { background: #eef2ff; color: #4338ca; }
  .zor-stat.s2 { background: #ecfdf5; color: #047857; }
  .zor-stat.s3 { background: #fffbeb; color: #b45309; }
  .zor-toolbar { padding: 10px 24px; border-top: 1px solid #f1f5f9; background: #fafafe; display: flex; gap: 10px; flex-wrap: wrap; }
  .zor-sw { position: relative; flex: 1; min-width: 210px; }
  .zor-si { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .zor-sw input { width: 100%; height: 38px; padding: 0 32px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff; font-size: 12.5px; outline: none; }
  .zor-sw button { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); border: none; background: #f1f5f9; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zor-refresh { height: 38px; padding: 0 13px; border-radius: 6px; border: 1px solid #c7d2fe; background: #eef2ff; color: #4338ca; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
  .zor-pills { padding: 0 24px 12px; background: #fafafe; display: flex; gap: 6px; overflow-x: auto; }
  .zor-pill { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 999px; border: 1px solid #e2e8f0; background: #fff; color: #475569; font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; }
  .zor-pill.active { background: linear-gradient(135deg, #6366f1, #ec4899); border-color: transparent; color: #fff; }
  .zor-pc { font-size: 10px; font-weight: 800; background: rgba(15,23,42,0.12); padding: 1px 6px; border-radius: 999px; }
  .zor-list { display: flex; flex-direction: column; gap: 12px; }
  .zor-card { background: #fff; border-radius: 6px; border: 1px solid rgba(15, 23, 42, 0.06); overflow: hidden; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04); }
  .zor-card.is-open { border-color: #c4b5fd; box-shadow: 0 10px 26px rgba(124, 58, 237, 0.10); }
  .zor-card-top { padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; cursor: pointer; }
  .zor-top-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .zor-thumbs { display: flex; align-items: center; }
  .zor-thumbs img { width: 42px; height: 42px; border-radius: 6px; object-fit: cover; border: 2px solid #fff; margin-left: -10px; background: #f1f5f9; }
  .zor-thumbs img:first-child { margin-left: 0; }
  .zor-more-t { width: 30px; height: 30px; border-radius: 5px; margin-left: -8px; background: #0f172a; color: #fff; font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; border: 2px solid #fff; }
  .zor-id-row { display: flex; align-items: center; gap: 6px; }
  .zor-id { font-size: 13px; font-weight: 800; color: #4f46e5; }
  .zor-copy-btn { border: none; background: #eef2ff; color: #4338ca; width: 22px; height: 22px; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .zor-date { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: #64748b; }
  .zor-top-right { display: flex; align-items: center; gap: 10px; }
  .zor-amt { font-size: 14.5px; font-weight: 800; color: #0f172a; }
  .zor-status { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; }
  .zor-sdot { width: 6px; height: 6px; border-radius: 50%; }
  .zor-chev { width: 28px; height: 28px; border-radius: 5px; background: #f1f5f9; display: flex; align-items: center; justify-content: center; color: #475569; }
  .zor-body { padding: 14px 18px 18px; border-top: 1px solid #f1f5f9; background: #fafafe; display: flex; flex-direction: column; gap: 14px; }
  .zor-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .zor-step { padding: 8px; border-radius: 6px; background: #fff; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: #94a3b8; }
  .zor-step-dot { width: 22px; height: 22px; border-radius: 50%; background: #e2e8f0; color: #64748b; font-size: 10.5px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .zor-step.done { border-color: #a7f3d0; color: #047857; background: #ecfdf5; }
  .zor-step.done .zor-step-dot { background: #10b981; color: #fff; }
  .zor-step.active { border-color: #c4b5fd; color: #5b21b6; background: #f5f3ff; }
  .zor-step.active .zor-step-dot { background: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; }
  .zor-step.cancelled { border-color: #fecdd3; color: #be123c; background: #fff1f2; }
  .zor-step.cancelled .zor-step-dot { background: #f43f5e; color: #fff; }
  .zor-info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .zor-info-box { background: #fff; border-radius: 6px; padding: 12px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #334155; }
  .zor-ib-lbl { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #94a3b8; }
  .zor-info-box p { margin: 0; color: #64748b; line-height: 1.45; }
  .zor-phone { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; color: #0f172a; }
  .zor-pay-pill { width: fit-content; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 800; }
  .zor-pay-pill.cod { background: #fffbeb; color: #b45309; }
  .zor-pay-pill.paid { background: #ecfdf5; color: #047857; }
  .zor-txn { font-size: 11px !important; word-break: break-all; }
  .zor-disc { font-weight: 700; color: #059669 !important; }
  .zor-items { display: flex; flex-direction: column; gap: 8px; }
  .zor-item { display: flex; align-items: center; gap: 10px; background: #fff; padding: 9px 11px; border-radius: 6px; border: 1px solid #e2e8f0; }
  .zor-item img { width: 48px; height: 48px; border-radius: 5px; object-fit: cover; flex-shrink: 0; }
  .zor-item-meta { flex: 1; min-width: 0; }
  .zor-item-t { display: block; font-size: 12.5px; font-weight: 700; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .zor-item-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
  .zor-item-tags span { font-size: 10px; font-weight: 600; background: #f1f5f9; color: #475569; padding: 1px 6px; border-radius: 5px; }
  .zor-item-p { font-size: 13px; color: #0f172a; }
  .zor-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .zor-btn-cancel, .zor-btn-return { height: 34px; padding: 0 13px; border-radius: 5px; border: none; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
  .zor-btn-cancel { background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; }
  .zor-btn-cancel.is-armed { background: linear-gradient(135deg, #e11d48, #be123c); color: #fff; border-color: transparent; }
  .zor-btn-return { background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; }
  .zor-ret-pill { font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 5px; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
  .zor-return-drawer { display: flex; flex-wrap: wrap; gap: 8px; background: #fff; padding: 10px; border-radius: 6px; border: 1px solid #c7d2fe; }
  .zor-return-drawer input { flex: 1; min-width: 180px; height: 34px; padding: 0 10px; border-radius: 5px; border: 1px solid #cbd5e1; font-size: 12px; }
  .zor-return-drawer button { height: 34px; padding: 0 13px; border-radius: 5px; border: none; background: #4f46e5; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }
  .zor-return-drawer button.ghost { background: #f1f5f9; color: #475569; }
  .zor-state { background: #fff; border-radius: 6px; padding: 48px 20px; text-align: center; color: #64748b; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .zor-empty-ico { width: 60px; height: 60px; border-radius: 6px; background: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; display: flex; align-items: center; justify-content: center; }
  .zor-cta { margin-top: 6px; padding: 9px 18px; border: none; border-radius: 6px; background: linear-gradient(135deg, #ff6b2b, #ec4899, #7c3aed); color: #fff; font-size: 12.5px; font-weight: 800; text-decoration: none; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
  .zor-load-more { padding: 9px 22px; border-radius: 6px; border: 1px solid #c7d2fe; background: #fff; color: #4338ca; font-size: 12.5px; font-weight: 800; cursor: pointer; }
  @media (max-width: 1023px) { .zor-layout { grid-template-columns: 1fr; } }
  @media (max-width: 680px) { .zor-steps { grid-template-columns: repeat(2, 1fr); } .zor-info-grid { grid-template-columns: 1fr; } }
`;

export default Orders;
