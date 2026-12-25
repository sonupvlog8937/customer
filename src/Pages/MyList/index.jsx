import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoHeart,
  IoSearch,
  IoClose,
  IoCartOutline,
  IoShareSocialOutline,
  IoTrashOutline,
  IoCheckmarkCircle,
  IoSparkles,
  IoGridOutline,
  IoListOutline,
  IoLogInOutline,
  IoArrowForward,
} from "react-icons/io5";
import MyListItems from "./myListItems";
import AccountSidebar from "../../components/AccountSidebar";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, fetchDataFromApi, postData } from "../../utils/api";

const formatInr = (n) => Number(n || 0).toLocaleString("en-IN");

const SORT_OPTIONS = [
  { value: "recent", label: "Recently Added" },
  { value: "priceAsc", label: "Price: Low → High" },
  { value: "priceDesc", label: "Price: High → Low" },
  { value: "discount", label: "Biggest Discount" },
  { value: "rating", label: "Highest Rated" },
];

const MyList = () => {
  const context = useAppContext();

  const [view, setView] = useState("grid"); // "grid" | "list"
  const [search, setSearch] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("ALL");
  const [sortBy, setSortBy] = useState("recent");

  const [movingAll, setMovingAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const confirmTimerRef = useRef(null);
  const copyTimerRef = useRef(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [liveMetaMap, setLiveMetaMap] = useState({});

  const rawItems = useMemo(() => context?.myListData || [], [context?.myListData]);
  const cartData = useMemo(() => context?.cartData || [], [context?.cartData]);

  // Stable key of product IDs that need client-side fallback live DB hydration
  const missingIdsKey = useMemo(() => {
    const ids = Array.from(
      new Set(
        rawItems
          .filter((item) => item?.badge === undefined && item?.productId)
          .map((item) => String(item.productId).trim())
          .filter(Boolean),
      ),
    ).sort();
    return ids.join(",");
  }, [rawItems]);

  // Fallback live hydration when backend hasn't restarted to attach `badge` on /api/myList
  useEffect(() => {
    if (!missingIdsKey) return undefined;

    const idsToFetch = missingIdsKey.split(",");
    let cancelled = false;

    Promise.allSettled(
      idsToFetch.map((pid) =>
        fetchDataFromApi(`/api/product/${encodeURIComponent(pid)}?_t=${Date.now()}`).then((res) => ({
          pid,
          product: res?.product,
        })),
      ),
    ).then((results) => {
      if (cancelled) return;
      const updates = {};
      for (const result of results) {
        if (result.status === "fulfilled" && result.value?.product) {
          const p = result.value.product;
          updates[result.value.pid] = {
            badge: typeof p.badge === "string" ? p.badge.trim() : "",
            countInStock: p.countInStock,
            numReviews: Number(p.numReviews || 0),
            isSponsored: Boolean(p.isSponsored),
            rating: Number(p.rating || 0),
          };
        }
      }
      if (Object.keys(updates).length > 0) {
        setLiveMetaMap((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [missingIdsKey, refreshTick]);

  // Refresh live wishlist badges when returning to this tab (e.g. after editing badges in Admin)
  useEffect(() => {
    if (!context?.isLogin) return undefined;
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        context?.getMyListData();
        setRefreshTick((t) => t + 1);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context?.isLogin]);

  const items = useMemo(
    () =>
      rawItems.map((rawItem) => {
        if (rawItem?.badge !== undefined) return rawItem;
        const live = liveMetaMap[String(rawItem?.productId || "").trim()];
        if (!live) return rawItem;
        return {
          ...rawItem,
          badge: live.badge,
          countInStock: live.countInStock,
          numReviews: live.numReviews,
          isSponsored: live.isSponsored,
          rating: live.rating > 0 ? live.rating : Number(rawItem?.rating || 0),
        };
      }),
    [rawItems, liveMetaMap],
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      clearTimeout(confirmTimerRef.current);
      clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (context?.isLogin) {
      context?.getMyListData();
      context?.getCartItems();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context?.isLogin]);

  // Live in-cart product IDs
  const cartProductIdSet = useMemo(
    () => new Set(cartData.map((c) => String(c.productId))),
    [cartData],
  );

  // Live stats
  const { totalValue, totalSavings, brands } = useMemo(() => {
    let val = 0;
    let save = 0;
    const brandSet = new Set();
    for (const item of items) {
      const p = Number(item?.price || 0);
      const old = Number(item?.oldPrice || 0);
      val += p;
      if (old > p) save += old - p;
      if (item?.brand && String(item.brand).trim()) brandSet.add(String(item.brand).trim());
    }
    return {
      totalValue: Math.round(val),
      totalSavings: Math.round(save),
      brands: Array.from(brandSet),
    };
  }, [items]);

  // Filtered + Sorted items
  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = items.filter((item) => {
      if (selectedBrand !== "ALL" && String(item?.brand || "").trim() !== selectedBrand) {
        return false;
      }
      if (q) {
        const hay = `${item?.productTitle || ""} ${item?.brand || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list];
    switch (sortBy) {
      case "priceAsc":
        list.sort((a, b) => Number(a?.price || 0) - Number(b?.price || 0));
        break;
      case "priceDesc":
        list.sort((a, b) => Number(b?.price || 0) - Number(a?.price || 0));
        break;
      case "discount":
        list.sort((a, b) => Number(b?.discount || 0) - Number(a?.discount || 0));
        break;
      case "rating":
        list.sort((a, b) => Number(b?.rating || 0) - Number(a?.rating || 0));
        break;
      default:
        list.sort(
          (a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime(),
        );
        break;
    }
    return list;
  }, [items, search, selectedBrand, sortBy]);

  const uncartedItems = useMemo(
    () => items.filter((item) => !cartProductIdSet.has(String(item.productId))),
    [items, cartProductIdSet],
  );

  const handleMoveAllToCart = async () => {
    if (!uncartedItems.length || movingAll) return;
    setMovingAll(true);
    let moved = 0;
    try {
      for (const item of uncartedItems) {
        const unitPrice = Number(item?.price || 0);
        const addRes = await postData("/api/cart/add", {
          productTitle: item.productTitle,
          image: item.image,
          rating: Number(item.rating || 0),
          price: unitPrice,
          oldPrice: Number(item.oldPrice || unitPrice),
          discount: Number(item.discount || 0),
          quantity: 1,
          subTotal: unitPrice,
          productId: item.productId,
          countInStock: 10,
          brand: item.brand || "",
          size: item.size || "",
          weight: item.weight || "",
          ram: item.ram || "",
          color: item.color || "",
          colorCode: item.colorCode || "",
          selectedOptions: item.selectedOptions || {},
        });
        const already = String(addRes?.message || "").toLowerCase().includes("already");
        if (addRes?.error === false || already) {
          await deleteData(`/api/myList/${item._id}`);
          moved += 1;
        }
      }
      await Promise.all([context?.getCartItems(), context?.getMyListData()]);
      if (moved > 0) {
        context?.alertBox?.("success", `Moved ${moved} item${moved === 1 ? "" : "s"} to Cart!`);
      } else {
        context?.alertBox?.("error", "Could not move items to Cart");
      }
    } catch {
      context?.alertBox?.("error", "Could not move items to Cart");
    } finally {
      setMovingAll(false);
    }
  };

  const handleShareWishlist = async () => {
    if (!items.length) return;
    const summaryLines = items
      .slice(0, 6)
      .map((i, idx) => `${idx + 1}. ${i.productTitle} — ₹${formatInr(i.price)}`);
    const shareText = `My ZeeDaddy Wishlist (${items.length} items):\n${summaryLines.join("\n")}\n${window.location.origin}`;

    try {
      if (navigator?.share) {
        await navigator.share({
          title: "My ZeeDaddy Wishlist",
          text: shareText,
          url: window.location.origin,
        });
        return;
      }
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopiedShare(true);
      context?.alertBox?.("success", "Wishlist copied to clipboard!");
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedShare(false), 2400);
    } catch {
      // User dismissed share
    }
  };

  const handleClearAll = async () => {
    if (!items.length || clearingAll) return;
    if (!confirmClear) {
      setConfirmClear(true);
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setConfirmClear(false);
    setClearingAll(true);
    try {
      await Promise.all(items.map((item) => deleteData(`/api/myList/${item._id}`)));
      await context?.getMyListData();
      context?.alertBox?.("success", "Wishlist cleared");
    } catch {
      context?.alertBox?.("error", "Could not clear Wishlist");
    } finally {
      setClearingAll(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedBrand("ALL");
    setSortBy("recent");
  };

  return (
    <>
      <style>{WISHLIST_STYLES}</style>
      <section className="zw-page">
        <div className="container zw-layout">
          <div className="hidden lg:block zw-sidebar-col">
            <AccountSidebar />
          </div>

          <div className="zw-main">
            {/* Hero Header */}
            <div className="zw-hero-card">
              <div className="zw-accent-bar" />
              <div className="zw-hero-inner">
                <div className="zw-hero-left">
                  <div className="zw-hero-icon">
                    <IoHeart />
                  </div>
                  <div>
                    <h1 className="zw-hero-title">My Wishlist</h1>
                    <div className="zw-stats">
                      <span className="zw-stat zw-st-pink">{items.length} Saved</span>
                      {totalValue > 0 && (
                        <span className="zw-stat zw-st-indigo">
                          Value ₹{formatInr(totalValue)}
                        </span>
                      )}
                      {totalSavings > 0 && (
                        <span className="zw-stat zw-st-emerald">
                          <IoSparkles size={11} />
                          Save ₹{formatInr(totalSavings)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {context?.isLogin && items.length > 0 && (
                  <div className="zw-bulk-actions">
                    {uncartedItems.length > 0 && (
                      <button
                        type="button"
                        className="zw-bulk-btn zw-bulk-move"
                        onClick={handleMoveAllToCart}
                        disabled={movingAll || clearingAll}
                      >
                        {movingAll ? (
                          <CircularProgress size={13} color="inherit" />
                        ) : (
                          <IoCartOutline size={15} />
                        )}
                        <span>Move All ({uncartedItems.length})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className={`zw-bulk-btn zw-bulk-share ${copiedShare ? "copied" : ""}`}
                      onClick={handleShareWishlist}
                    >
                      {copiedShare ? (
                        <IoCheckmarkCircle size={15} />
                      ) : (
                        <IoShareSocialOutline size={15} />
                      )}
                      <span>{copiedShare ? "Copied!" : "Share"}</span>
                    </button>

                    <button
                      type="button"
                      className={`zw-bulk-btn zw-bulk-clear ${confirmClear ? "armed" : ""}`}
                      onClick={handleClearAll}
                      disabled={clearingAll || movingAll}
                    >
                      {clearingAll ? (
                        <CircularProgress size={13} color="inherit" />
                      ) : (
                        <IoTrashOutline size={14} />
                      )}
                      <span>{confirmClear ? "Confirm?" : "Clear All"}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Filter & Sort Toolbar */}
              {context?.isLogin && items.length > 0 && (
                <div className="zw-toolbar">
                  <div className="zw-search-wrap">
                    <IoSearch className="zw-search-ico" />
                    <input
                      type="text"
                      placeholder="Search saved items..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="zw-search-input"
                    />
                    {search && (
                      <button
                        type="button"
                        className="zw-search-clear"
                        onClick={() => setSearch("")}
                        aria-label="Clear search"
                      >
                        <IoClose size={14} />
                      </button>
                    )}
                  </div>

                  <div className="zw-toolbar-right">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="zw-sort-select"
                      aria-label="Sort wishlist"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <div className="zw-view-toggle">
                      <button
                        type="button"
                        className={`zw-vbtn ${view === "grid" ? "active" : ""}`}
                        onClick={() => setView("grid")}
                        aria-label="Grid view"
                      >
                        <IoGridOutline size={15} />
                      </button>
                      <button
                        type="button"
                        className={`zw-vbtn ${view === "list" ? "active" : ""}`}
                        onClick={() => setView("list")}
                        aria-label="List view"
                      >
                        <IoListOutline size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Brand Filter Pills */}
              {context?.isLogin && brands.length > 1 && (
                <div className="zw-brand-bar">
                  <button
                    type="button"
                    className={`zw-brand-chip ${selectedBrand === "ALL" ? "active" : ""}`}
                    onClick={() => setSelectedBrand("ALL")}
                  >
                    All ({items.length})
                  </button>
                  {brands.map((b) => (
                    <button
                      type="button"
                      key={b}
                      className={`zw-brand-chip ${selectedBrand === b ? "active" : ""}`}
                      onClick={() => setSelectedBrand(b)}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Body States */}
            {!context?.isLogin ? (
              <div className="zw-empty-card">
                <div className="zw-empty-icon zw-ei-violet">
                  <IoLogInOutline />
                </div>
                <h2>Sign in to view your Wishlist</h2>
                <p>Save your favourite products and move them to your cart anytime.</p>
                <Link to="/login" className="zw-cta-btn">
                  <IoLogInOutline />
                  <span>Sign In</span>
                </Link>
              </div>
            ) : items.length === 0 ? (
              <div className="zw-empty-card">
                <div className="zw-empty-icon zw-ei-pink">
                  <IoHeart />
                </div>
                <h2>Your Wishlist is empty</h2>
                <p>Tap the heart icon on any product you love to save it right here for later.</p>
                <div className="zw-empty-actions">
                  <Link to="/" className="zw-cta-btn">
                    <span>Explore Products</span>
                    <IoArrowForward />
                  </Link>
                  <Link to="/offers" className="zw-cta-sec">
                    View Offers
                  </Link>
                </div>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="zw-empty-card">
                <div className="zw-empty-icon zw-ei-indigo">
                  <IoSearch />
                </div>
                <h2>No matching items</h2>
                <p>Try clearing your search or brand filter to see all saved products.</p>
                <button type="button" className="zw-cta-btn" onClick={resetFilters}>
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className={`zw-items ${view === "list" ? "is-list" : "is-grid"}`}>
                {visibleItems.map((item) => (
                  <MyListItems
                    key={item._id}
                    item={item}
                    view={view}
                    isInCart={cartProductIdSet.has(String(item.productId))}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

const WISHLIST_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  .zw-page {
    min-height: calc(100vh - 80px);
    padding: 1.25rem 0 4.5rem;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    background:
      radial-gradient(circle at 10% 15%, rgba(236, 72, 153, 0.08), transparent 36%),
      radial-gradient(circle at 90% 18%, rgba(124, 58, 237, 0.09), transparent 38%),
      radial-gradient(circle at 50% 90%, rgba(6, 182, 212, 0.07), transparent 40%),
      #f9f7fc;
  }
  .zw-page * { box-sizing: border-box; font-family: inherit; }

  .zw-layout { display: flex; gap: 20px; align-items: flex-start; }
  .zw-sidebar-col { width: 22%; min-width: 220px; flex-shrink: 0; }
  .zw-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px; }

  .zw-accent-bar {
    height: 4px; width: 100%;
    background: linear-gradient(90deg, #EC4899 0%, #FF6B2B 30%, #7C3AED 62%, #06B6D4 100%);
  }

  /* Hero Card */
  .zw-hero-card {
    background: #ffffff; border-radius: 6px; overflow: hidden;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 8px 26px rgba(190, 24, 93, 0.07);
  }
  .zw-hero-inner {
    display: flex; align-items: center; justify-content: space-between;
    gap: 12px; padding: 16px 18px; flex-wrap: wrap;
  }
  .zw-hero-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .zw-hero-icon {
    width: 46px; height: 46px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 22px; flex-shrink: 0;
    background: linear-gradient(135deg, #EC4899 0%, #F43F5E 55%, #FF6B2B 100%);
    box-shadow: 0 6px 16px rgba(244, 63, 94, 0.28);
  }
  .zw-hero-title {
    margin: 0 0 5px; font-size: 1.35rem; font-weight: 800; letter-spacing: -0.025em;
    background: linear-gradient(90deg, #0f172a, #be185d, #6d28d9);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  }
  .zw-stats { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  .zw-stat {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700;
  }
  .zw-st-pink    { background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8; }
  .zw-st-indigo  { background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; }
  .zw-st-emerald { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }

  .zw-bulk-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  .zw-bulk-btn {
    display: inline-flex; align-items: center; gap: 6px;
    height: 36px; padding: 0 13px; border-radius: 6px;
    font-size: 12px; font-weight: 700; cursor: pointer;
    transition: all 0.16s ease; white-space: nowrap;
  }
  .zw-bulk-move {
    border: none; color: #fff;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    box-shadow: 0 4px 12px rgba(236, 72, 153, 0.25);
  }
  .zw-bulk-move:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }
  .zw-bulk-share { border: 1px solid #c7d2fe; background: #eef2ff; color: #4338ca; }
  .zw-bulk-share.copied { background: #dcfce7; color: #15803d; border-color: #86efac; }
  .zw-bulk-clear { border: 1px solid #fecdd3; background: #fff1f2; color: #e11d48; }
  .zw-bulk-clear.armed { background: #e11d48; color: #fff; border-color: #e11d48; }
  .zw-bulk-btn:disabled { opacity: 0.55; cursor: not-allowed; }

  /* Toolbar */
  .zw-toolbar {
    display: flex; align-items: center; justify-content: space-between;
    gap: 10px; padding: 12px 18px; border-top: 1px solid #f1f5f9;
    background: #faf9fd; flex-wrap: wrap;
  }
  .zw-search-wrap { position: relative; flex: 1; min-width: 190px; max-width: 340px; }
  .zw-search-ico { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: #7c3aed; font-size: 15px; }
  .zw-search-input {
    width: 100%; height: 36px; padding: 0 30px 0 34px;
    border-radius: 6px; border: 1.5px solid #e2e8f0; background: #fff;
    font-size: 12.5px; font-weight: 500; color: #0f172a; outline: none;
  }
  .zw-search-input:focus { border-color: #7c3aed; box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.12); }
  .zw-search-clear {
    position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
    border: none; background: #f1f5f9; color: #475569; border-radius: 50%;
    width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer;
  }

  .zw-toolbar-right { display: flex; align-items: center; gap: 8px; }
  .zw-sort-select {
    height: 36px; padding: 0 10px; border-radius: 6px;
    border: 1.5px solid #e2e8f0; background: #fff;
    font-size: 12px; font-weight: 700; color: #1e293b; outline: none; cursor: pointer;
  }
  .zw-view-toggle { display: inline-flex; padding: 3px; border-radius: 6px; background: #f1f5f9; border: 1px solid #e2e8f0; gap: 2px; }
  .zw-vbtn {
    width: 30px; height: 28px; border: none; border-radius: 4px;
    background: transparent; color: #64748b;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .zw-vbtn.active { background: #0f172a; color: #fff; }

  /* Brand Pills */
  .zw-brand-bar {
    display: flex; align-items: center; gap: 7px;
    padding: 0 18px 12px; background: #faf9fd;
    overflow-x: auto; scrollbar-width: none;
  }
  .zw-brand-bar::-webkit-scrollbar { display: none; }
  .zw-brand-chip {
    padding: 4px 12px; border-radius: 999px;
    border: 1px solid #e2e8f0; background: #fff;
    font-size: 11.5px; font-weight: 700; color: #475569;
    cursor: pointer; white-space: nowrap; transition: all 0.15s ease;
  }
  .zw-brand-chip.active {
    background: linear-gradient(135deg, #EC4899, #7C3AED);
    color: #fff; border-color: transparent;
  }

  /* Items Grid / List — compact Home-matched sizing */
  .zw-items.is-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
  .zw-items.is-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  /* Home ProductItem overrides for Wishlist */
  .zw-pi-card.is-busy { opacity: 0.55; pointer-events: none; }
  .zw-pi-card:hover .pi__img { transform: scale(1.04); }
  .zw-pi-card.pi--list .pi__media { width: 150px; min-width: 150px; aspect-ratio: 1 / 1; }
  .zw-pi-remove:hover:not(:disabled) {
    background: #e11d48 !important;
    border-color: #e11d48 !important;
    color: #ffffff !important;
  }

  .zw-variant-row { display: flex; flex-wrap: wrap; gap: 4px; }
  .zw-var-pill {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 10px; font-weight: 600; color: #475569;
    background: #f1f5f9; padding: 1.5px 6px; border-radius: 5px;
  }
  .zw-color-dot { width: 8px; height: 8px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, 0.2); }

  .zw-card-cta-wrap { margin-top: auto; padding-top: 6px; }
  .zw-move-btn {
    width: 100%; height: 32px; border: none; border-radius: 4px;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    color: #fff; font-size: 11.5px; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    cursor: pointer; box-shadow: 0 3px 10px rgba(236, 72, 153, 0.22);
    transition: transform 0.16s ease, filter 0.16s ease;
  }
  .zw-move-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }
  .zw-pi-card.pi--list .zw-move-btn,
  .zw-pi-card.pi--list .zw-in-cart-btn { width: auto; padding: 0 16px; }
  .zw-in-cart-btn {
    width: 100%; height: 32px; border-radius: 4px; text-decoration: none;
    background: #ecfdf5; color: #047857; border: 1px solid #86efac;
    font-size: 11.5px; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  }

  /* Empty States */
  .zw-empty-card {
    background: #ffffff; border-radius: 6px; padding: 52px 24px;
    text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px;
    border: 1px solid rgba(15, 23, 42, 0.06);
    box-shadow: 0 10px 28px rgba(124, 58, 237, 0.08);
  }
  .zw-empty-icon {
    width: 72px; height: 72px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 32px; margin-bottom: 4px;
  }
  .zw-ei-pink   { background: linear-gradient(135deg, #EC4899, #FF6B2B); box-shadow: 0 10px 22px rgba(236, 72, 153, 0.3); }
  .zw-ei-violet { background: linear-gradient(135deg, #4f46e5, #7c3aed); box-shadow: 0 10px 22px rgba(124, 58, 237, 0.3); }
  .zw-ei-indigo { background: linear-gradient(135deg, #06b6d4, #6366f1); box-shadow: 0 10px 22px rgba(99, 102, 241, 0.3); }
  .zw-empty-card h2 { margin: 0; font-size: 1.35rem; font-weight: 800; color: #0f172a; }
  .zw-empty-card p { margin: 0; font-size: 0.9rem; color: #64748b; max-width: 360px; line-height: 1.5; }
  .zw-empty-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 6px; }
  .zw-cta-btn {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 10px 22px; border: none; border-radius: 6px; text-decoration: none;
    background: linear-gradient(135deg, #FF6B2B 0%, #EC4899 55%, #7C3AED 100%);
    color: #fff; font-size: 13px; font-weight: 800; cursor: pointer;
    box-shadow: 0 6px 18px rgba(236, 72, 153, 0.28);
  }
  .zw-cta-sec {
    display: inline-flex; align-items: center; padding: 10px 18px; border-radius: 6px;
    text-decoration: none; background: #f5f3ff; color: #5b21b6; border: 1px solid #ddd6fe;
    font-size: 13px; font-weight: 700;
  }

  @media (max-width: 1279px) {
    .zw-items.is-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @media (max-width: 991px) {
    .zw-items.is-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  }
  @media (max-width: 560px) {
    .zw-pi-card.pi--list .pi__media { width: 112px; min-width: 112px; }
    .zw-hero-title { font-size: 1.15rem; }
  }
`;

export default MyList;
