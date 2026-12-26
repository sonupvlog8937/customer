import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { deleteData, fetchDataFromApi, postData } from "../../utils/api";
import { addToCart, fetchMyListData } from "../../store/appSlice";
import { Breadcrumb, STYLES, StarRating, img } from "./shared";
import { getOutletBaseMinutes, getOutletDistanceEta } from "../../utils/geoCoords";
import ProductReviewsSection from "./ProductReviewsSection";
import InfiniteScrollFooter from "./InfiniteScrollFooter";
import GoMarketProductOptions, {
  allOptionsSelected,
  normalizeProductOptions,
} from "./GoMarketProductOptions";
import "./style.css";
import "./outlet-enhanced.css";

const CACHE_TTL_MS = 30 * 1000;
const productDetailCache = new Map();

const getFoodTypeLabel = (product = {}) =>
  String(product.foodType || product.food_type || product.foodtype || "").trim();

const getFoodTypeClass = (label = "") => {
  const n = label.toLowerCase();
  if (n.includes("non")) return "non-veg";
  if (n.includes("egg")) return "egg";
  if (n.includes("veg")) return "veg";
  return "";
};

const pickDefaultOptions = (rawOptions = []) => {
  const normalized = normalizeProductOptions(rawOptions);
  const selected = {};
  normalized.forEach((opt) => {
    const key = opt.name || opt.label;
    const def = (opt.values || []).find((v) => v.isDefault) || opt.values?.[0];
    if (def) selected[key] = def.label || def.value;
  });
  return selected;
};

const GoMarketProduct = () => {
  const { kind, id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLogin, userData, myListData, cartData } = useSelector((s) => s.app);
  const userId = userData?._id;
  const isRestaurant = kind === "restaurant";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [wishlistBusyMap, setWishlistBusyMap] = useState({});
  const [addingRelatedMap, setAddingRelatedMap] = useState({});
  const [selectedOptions, setSelectedOptions] = useState({});
  const [offers, setOffers] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [shopData, setShopData] = useState(null);
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [related, setRelated] = useState([]);
  const [relatedPage, setRelatedPage] = useState(1);
  const [relatedTotalPages, setRelatedTotalPages] = useState(1);
  const [totalRelatedCount, setTotalRelatedCount] = useState(0);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [relatedError, setRelatedError] = useState(false);

  const productOptionsRef = useRef(null);
  const cacheKey = `${kind}:${id}`;
  const activeCacheKeyRef = useRef(cacheKey);

  useEffect(() => {
    activeCacheKeyRef.current = cacheKey;
  }, [cacheKey]);

  // Scroll to top when navigating between products
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setQuantity(1);
    setActiveImg(0);
    setLightboxOpen(false);
    setShowAllSpecs(false);
  }, [kind, id]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const hydrateFromResponse = useCallback((res, isRest) => {
    setData(res);
    setShopData(isRest ? (res.restaurant || null) : (res.shop || null));
    const relatedData = res.related || res.relatedProducts || [];
    const relatedTotal = Number(
      res.relatedPagination?.total ?? res.relatedTotal ?? relatedData.length
    );
    setRelated(relatedData);
    setRelatedPage(Number(res.relatedPagination?.page || 1));
    setTotalRelatedCount(relatedTotal);
    setRelatedTotalPages(
      Number(res.relatedPagination?.totalPages || Math.ceil(relatedTotal / 8) || 1)
    );
    setRelatedError(false);
    setLoadingRelated(false);
    setSelectedOptions(pickDefaultOptions(res.product?.productOptions || []));
  }, []);

  const fetchOffers = useCallback((res, isRest) => {
    const offerParams = new URLSearchParams({
      audience: isRest ? "restaurant" : "grocery",
      ...(isRest
        ? { restaurantId: res.product?.restaurantId || "", restaurantItemId: id }
        : { shopId: res.product?.shopId || "", productId: id }),
    });
    fetchDataFromApi(`/api/coupon/active?${offerParams}`)
      .then((offerRes) => {
        if (offerRes?.success) setOffers(offerRes.data || []);
        else setOffers([]);
      })
      .catch(() => setOffers([]));
  }, [id]);

  useEffect(() => {
    let active = true;
    const hit = productDetailCache.get(cacheKey);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      hydrateFromResponse(hit.res, isRestaurant);
      setLoading(false);
      fetchOffers(hit.res, isRestaurant);
      if (Date.now() - hit.at < 10000) return undefined;
    } else {
      setLoading(true);
    }

    const endpoint = isRestaurant
      ? `/api/go-market/catalog/restaurant-item/${id}?relatedPage=1&relatedLimit=8`
      : `/api/go-market/catalog/grocery-product/${id}?relatedPage=1&relatedLimit=8`;

    fetchDataFromApi(endpoint)
      .then((res) => {
        if (!active) return;
        if (res?.success || res?.error === false) {
          productDetailCache.set(cacheKey, { at: Date.now(), res });
          hydrateFromResponse(res, isRestaurant);
          fetchOffers(res, isRestaurant);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [cacheKey, id, isRestaurant, hydrateFromResponse, fetchOffers]);

  // Lightbox keyboard controls
  const product = data?.product;
  const galleryImages = useMemo(() => {
    const list = product?.images?.length ? product.images : [product?.image].filter(Boolean);
    return list.filter(Boolean);
  }, [product?.images, product?.image]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && galleryImages.length > 1) {
        setActiveImg((i) => (i + 1) % galleryImages.length);
      }
      if (e.key === "ArrowLeft" && galleryImages.length > 1) {
        setActiveImg((i) => (i - 1 + galleryImages.length) % galleryImages.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxOpen, galleryImages.length]);

  const relatedHasMore = related.length < totalRelatedCount && relatedPage < relatedTotalPages;

  const loadMoreRelated = useCallback(async () => {
    if (!relatedHasMore || loadingRelated) return;
    const requestKey = cacheKey;
    const nextPage = relatedPage + 1;
    setRelatedError(false);
    setLoadingRelated(true);
    try {
      const endpoint = isRestaurant
        ? `/api/go-market/catalog/restaurant-item/${id}?relatedPage=${nextPage}&relatedLimit=8`
        : `/api/go-market/catalog/grocery-product/${id}?relatedPage=${nextPage}&relatedLimit=8`;
      const res = await fetchDataFromApi(endpoint);
      if (activeCacheKeyRef.current !== requestKey) return;
      if (res?.success || res?.error === false) {
        const incoming = res.related || res.relatedProducts || [];
        if (incoming.length > 0) {
          setRelated((prev) => {
            const seen = new Set(prev.map((x) => String(x._id)));
            const fresh = incoming.filter((x) => !seen.has(String(x._id)));
            return [...prev, ...fresh];
          });
          const nextTotal = Number(res.relatedPagination?.total ?? totalRelatedCount);
          setRelatedPage(nextPage);
          setTotalRelatedCount(nextTotal);
          setRelatedTotalPages(
            Number(res.relatedPagination?.totalPages || Math.ceil(nextTotal / 8) || 1)
          );
        } else {
          setTotalRelatedCount(related.length);
          setRelatedTotalPages(relatedPage);
        }
      } else {
        setRelatedError(true);
      }
    } catch {
      if (activeCacheKeyRef.current === requestKey) {
        setRelatedError(true);
      }
    } finally {
      if (activeCacheKeyRef.current === requestKey) {
        setLoadingRelated(false);
      }
    }
  }, [relatedHasMore, loadingRelated, cacheKey, relatedPage, isRestaurant, id, totalRelatedCount, related.length]);

  const foodTypeLabel = getFoodTypeLabel(product);
  const foodTypeCls = getFoodTypeClass(foodTypeLabel);
  const specs = data?.specifications || [];
  const productOptions = useMemo(
    () => normalizeProductOptions(product?.productOptions || []),
    [product?.productOptions]
  );
  const optionsComplete = allOptionsSelected(productOptions, selectedOptions);
  const visibleSpecs = showAllSpecs ? specs : specs.slice(0, 5);

  // Active price & MRP based on selected options
  const { activePrice, activeOldPrice } = useMemo(() => {
    let price = Number(product?.price || 0);
    let oldPrice = Number(product?.oldPrice || product?.mrp || product?.price || 0);
    productOptions.forEach((opt) => {
      const key = opt.name || opt.label;
      const sel = selectedOptions[key];
      const found = (opt.values || []).find((v) => v.label === sel || v.value === sel);
      if (found) {
        if (Number(found.price) > 0) price = Number(found.price);
        if (Number(found.oldPrice) > 0) oldPrice = Number(found.oldPrice);
      }
    });
    return { activePrice: price, activeOldPrice: oldPrice };
  }, [product, productOptions, selectedOptions]);

  const hasDiscount = activeOldPrice > activePrice && activePrice > 0;
  const discountPercent = hasDiscount
    ? Math.round(((activeOldPrice - activePrice) / activeOldPrice) * 100)
    : Number(product?.discount || 0);
  const saveAmount = hasDiscount ? activeOldPrice - activePrice : 0;
  const maxStock = Number(product?.countInStock ?? product?.stock ?? 0);
  const isClosed = shopData && shopData.isOpen === false;

  // Live Cart & Wishlist lookups
  const wishlistSet = useMemo(
    () => new Set((myListData || []).map((it) => String(it?.productId))),
    [myListData]
  );
  const isWished = product ? wishlistSet.has(String(product._id)) : false;
  const cartQtyMap = useMemo(() => {
    const m = new Map();
    for (const item of cartData || []) {
      const pid = String(item?.productId || item?._id || "");
      if (pid) m.set(pid, (m.get(pid) || 0) + Number(item?.quantity || 1));
    }
    return m;
  }, [cartData]);
  const currentInCartQty = product ? (cartQtyMap.get(String(product._id)) || 0) : 0;
  const totalCartItems = useMemo(
    () => (cartData || []).reduce((s, it) => s + Number(it?.quantity || 1), 0),
    [cartData]
  );
  const totalCartValue = useMemo(
    () => (cartData || []).reduce((s, it) => s + Number(it?.price || 0) * Number(it?.quantity || 1), 0),
    [cartData]
  );

  // Delivery distance & ETA
  const userCoords = userData?.goMarketLocation?.coordinates;
  const { distanceDisplay, estimatedTime } = getOutletDistanceEta({
    userLat: userCoords?.[1] ?? null,
    userLng: userCoords?.[0] ?? null,
    shopLat: shopData?.latitude,
    shopLng: shopData?.longitude,
    marketLat: shopData?.marketId?.latitude,
    marketLng: shopData?.marketId?.longitude,
    baseMinutes: getOutletBaseMinutes(isRestaurant ? "restaurant" : "grocery"),
  });

  const handleAddToCart = async () => {
    if (!isLogin) {
      toast.error("Please login to add items to cart");
      navigate("/login");
      return;
    }
    if (!optionsComplete) {
      toast.error("Please select product options");
      productOptionsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (maxStock <= 0) {
      toast.error("This item is out of stock");
      return;
    }
    if (isClosed) {
      toast.error(isRestaurant ? "Restaurant is currently closed" : "Shop is currently closed");
      return;
    }
    setBusy(true);
    try {
      await dispatch(addToCart({
        product: {
          _id: product._id,
          name: product.name,
          price: activePrice,
          oldPrice: activeOldPrice,
          image: product.image || product.images?.[0],
          images: product.images,
          countInStock: maxStock,
          rating: data?.averageRating || product.rating,
          brand: product.brand,
          source: "goMarket",
          discount: discountPercent,
          selectedOptions,
        },
        userId,
        quantity,
      }));
    } finally {
      setBusy(false);
    }
  };

  const handleBuyNow = () => {
    if (!isLogin) {
      toast.error("Please login to continue");
      navigate("/login");
      return;
    }
    if (!optionsComplete) {
      toast.error("Please select product options");
      productOptionsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (maxStock <= 0) {
      toast.error("This item is out of stock");
      return;
    }
    if (isClosed) {
      toast.error(isRestaurant ? "Restaurant is currently closed" : "Shop is currently closed");
      return;
    }
    setBuyingNow(true);
    setTimeout(() => setBuyingNow(false), 450);
    navigate("/checkout", {
      state: {
        buyNowItem: {
          productId: product._id,
          productTitle: product.name,
          image: product.image || product.images?.[0],
          price: activePrice,
          quantity,
          subTotal: activePrice * quantity,
          selectedOptions,
          sellerId: product.sellerId || null,
          source: "goMarket",
          brand: product.brand || "GoMarket",
        },
      },
    });
  };

  const handleWishlist = async (targetProd = product, e = null) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!isLogin) { toast.error("Please login first"); navigate("/login"); return; }
    if (!targetProd?._id) return;
    const tid = String(targetProd._id);
    if (wishlistBusyMap[tid]) return;
    setWishlistBusyMap((prev) => ({ ...prev, [tid]: true }));
    try {
      const existing = (myListData || []).find(
        (it) => String(it?.productId) === tid,
      );
      if (existing?._id) {
        const delRes = await deleteData(`/api/myList/${existing._id}`);
        if (delRes?.error === false || delRes?.success) {
          toast.success("Removed from wishlist");
          dispatch(fetchMyListData());
        } else {
          toast.error(delRes?.message || "Wishlist update failed");
        }
        return;
      }
      const res = await postData("/api/myList/add", {
        productTitle: targetProd.name,
        image: targetProd.image || targetProd.images?.[0],
        rating: targetProd.rating || targetProd.averageRating || 0,
        price: targetProd._id === product?._id ? activePrice : targetProd.price,
        oldPrice: targetProd._id === product?._id ? activeOldPrice : (targetProd.oldPrice || targetProd.price),
        productId: targetProd._id,
        brand: targetProd.brand || product?.brand || "GoMarket",
        discount: targetProd.discount || 0,
      });
      if (res?.error === false) {
        toast.success("Saved to wishlist");
        dispatch(fetchMyListData());
      } else {
        toast.error(res?.message || "Wishlist failed");
      }
    } catch {
      toast.error("Wishlist action failed");
    } finally {
      setWishlistBusyMap((prev) => {
        const next = { ...prev };
        delete next[tid];
        return next;
      });
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product?.name, text: `Check out ${product?.name} on ZeeDaddy Go Market!`, url });
        return;
      }
    } catch { /* fallback */ }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Product link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleCopyCoupon = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Coupon ${code} copied!`);
    } catch {
      toast.error("Could not copy coupon code");
    }
  };

  const handleRelatedQuickAdd = async (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLogin) { toast.error("Please login first"); navigate("/login"); return; }
    if (isClosed) { toast.error(isRestaurant ? "Restaurant is closed" : "Shop is closed"); return; }
    const rid = String(item._id);
    setAddingRelatedMap((m) => ({ ...m, [rid]: true }));
    try {
      await dispatch(addToCart({
        product: {
          _id: item._id,
          name: item.name,
          price: item.price,
          oldPrice: item.oldPrice || item.price,
          image: item.image,
          images: item.images || [item.image],
          countInStock: item.stock ?? 99,
          rating: item.rating || item.averageRating || 0,
          brand: item.brand || product?.brand || "GoMarket",
          source: "goMarket",
          discount: item.discount || 0,
        },
        userId,
        quantity: 1,
      }));
    } finally {
      setAddingRelatedMap((m) => {
        const next = { ...m };
        delete next[rid];
        return next;
      });
    }
  };

  if (loading && !product) {
    return (
      <div className="gmp-root gmo-page">
        <style>{STYLES}</style>
        <div className="gmp-container" style={{ paddingTop: 18 }}>
          <div className="gmo-skel" style={{ height: 18, width: 260, marginBottom: 16 }} />
          <div className="gmpd-layout">
            <div className="gmo-skel" style={{ height: 420, borderRadius: 12 }} />
            <div className="gmo-skel" style={{ height: 460, borderRadius: 12 }} />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="gmp-root gmo-page">
        <style>{STYLES}</style>
        <div className="gmp-container" style={{ paddingTop: 40 }}>
          <div className="gmp-empty" style={{ background: "#fff", borderRadius: 12, border: "1px dashed #cbd5e1" }}>
            <span className="gmp-empty-icon">😕</span>
            <p style={{ fontWeight: 800, color: "#0f172a", marginBottom: 12 }}>Product not found</p>
            <button type="button" className="gmo-search-btn" onClick={() => navigate("/go-market")}>
              ← Back to Go Market
            </button>
          </div>
        </div>
      </div>
    );
  }

  const marketId = product.marketId;
  const shopHref = isRestaurant
    ? `/go-market/restaurant/${product.restaurantId}`
    : `/go-market/shop/${product.shopId}`;
  const storeName = isRestaurant
    ? (shopData?.restaurantName || product.brand || "Restaurant")
    : (shopData?.shopName || product.brand || "Shop");
  const storeLogo = isRestaurant ? shopData?.restaurantLogo : shopData?.shopLogo;

  return (
    <div className="gmp-root gmo-page">
      <style>{STYLES}</style>
      <div className="gmp-container" style={{ paddingTop: 16 }}>
        <Breadcrumb
          items={[
            { to: "/go-market", label: "Go Market" },
            ...(marketId ? [{ to: `/go-market/market/${marketId}`, label: shopData?.marketId?.name || "Market" }] : []),
            { to: shopHref, label: storeName },
            { label: product.name },
          ]}
        />

        <div className="gmpd-layout">
          {/* ── Gallery ── */}
          <div className="gmpd-gallery">
            <div className="gmpd-stage" onClick={() => galleryImages.length && setLightboxOpen(true)}>
              {discountPercent > 0 && <span className="gmpd-stage__badge">{discountPercent}% OFF</span>}
              <div className="gmpd-stage__actions" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={`gmpd-icon-btn${isWished ? " active" : ""}`}
                  onClick={() => handleWishlist(product)}
                  disabled={Boolean(wishlistBusyMap[String(product._id)])}
                  aria-busy={Boolean(wishlistBusyMap[String(product._id)])}
                  title={isWished ? "Saved in wishlist" : "Save to wishlist"}
                >
                  {wishlistBusyMap[String(product._id)] ? (
                    <span className="gmo-spin--current" style={{ width: 14, height: 14 }} />
                  ) : isWished ? (
                    "♥"
                  ) : (
                    "♡"
                  )}
                </button>
                <button
                  type="button"
                  className="gmpd-icon-btn"
                  onClick={handleShare}
                  title="Share product"
                >
                  🔗
                </button>
              </div>
              <img src={img(galleryImages[activeImg] || galleryImages[0])} alt={product.name} />
              <span className="gmpd-zoom-hint">🔍 Tap to zoom</span>
            </div>

            {galleryImages.length > 1 && (
              <div className="gmpd-thumbs">
                {galleryImages.map((im, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`gmpd-thumb${activeImg === i ? " active" : ""}`}
                    onClick={() => setActiveImg(i)}
                  >
                    <img src={img(im)} alt={`${product.name} ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Details & Buy Panel ── */}
          <div className="gmpd-panel">
            <div className="gmpd-panel__rainbow" />
            <div className="gmpd-panel__inner">
              {/* Clickable Store Mini-Card */}
              <Link to={shopHref} className="gmpd-store-card">
                <img src={img(storeLogo)} alt={storeName} className="gmpd-store-logo" />
                <div className="gmpd-store-meta">
                  <div className="gmpd-store-name">{storeName}</div>
                  <div className="gmpd-store-sub">
                    <span style={{ color: isClosed ? "#dc2626" : "#059669", fontWeight: 800 }}>
                      {isClosed ? "● Closed" : "● Open Now"}
                    </span>
                    {distanceDisplay && <span>· 📍 {distanceDisplay}</span>}
                    {estimatedTime && <span>· 🕐 {estimatedTime} min</span>}
                  </div>
                </div>
                <span className="gmpd-store-go">Visit →</span>
              </Link>

              <div className="gmpd-title-row">
                <h1 className="gmpd-title">{product.name}</h1>
                {foodTypeLabel && (
                  <span className={`gmo-food-pill ${foodTypeCls}`}>
                    {foodTypeCls === "veg" ? "●" : foodTypeCls === "non-veg" ? "▲" : "◆"} {foodTypeLabel}
                  </span>
                )}
              </div>

              {/* Colorful Stats Row */}
              <div className="gmpd-stats-row">
                <span className="gmo-stat-chip gmo-stat-chip--star">
                  <StarRating value={data.averageRating || product.rating} size={13} />
                  {Number(data.averageRating || product.rating || 0).toFixed(1)}
                  <span style={{ opacity: 0.75 }}>({data.totalReviews || 0})</span>
                </span>
                {Number(product.soldCount || 0) > 0 && (
                  <span className="gmo-stat-chip gmo-stat-chip--pink">
                    🔥 {product.soldCount} sold
                  </span>
                )}
                <span className="gmo-stat-chip gmo-stat-chip--teal" style={maxStock <= 0 ? { background: "#fff1f2", color: "#be123c", borderColor: "#fecdd3" } : undefined}>
                  {maxStock > 0 ? `✓ ${maxStock} available` : "✕ Out of stock"}
                </span>
              </div>

              {product.description && <p className="gmpd-desc">{product.description}</p>}

              {/* Dynamic Price & Savings Card */}
              <div className="gmpd-price-card">
                <div className="gmpd-price-line">
                  <span className="gmpd-price">₹{activePrice}</span>
                  {hasDiscount && <del className="gmpd-mrp">₹{activeOldPrice}</del>}
                  {discountPercent > 0 && <span className="gmpd-off">{discountPercent}% OFF</span>}
                </div>
                <div className="gmpd-save-row">
                  <span>{saveAmount > 0 ? `🎉 You save ₹${saveAmount} per item` : "Inclusive of all store charges"}</span>
                  {quantity > 1 && <span style={{ color: "#0f172a" }}>Subtotal: ₹{(activePrice * quantity).toLocaleString("en-IN")}</span>}
                </div>
              </div>

              {/* Active Coupons (1-click copy) */}
              {offers.length > 0 && (
                <div className="gmpd-coupons">
                  {offers.slice(0, 3).map((offer) => (
                    <div key={offer._id || offer.code} className="gmpd-coupon-pill">
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexWrap: "wrap" }}>
                        <span className="gmpd-coupon-code">{offer.code}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#7c2d12" }}>{offer.title}</span>
                      </div>
                      <button type="button" className="gmpd-coupon-copy" onClick={() => handleCopyCoupon(offer.code)}>
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Product Options */}
              <div ref={productOptionsRef}>
                <GoMarketProductOptions
                  options={productOptions}
                  selected={selectedOptions}
                  isRestaurant={isRestaurant}
                  onSelect={(key, val) => setSelectedOptions((s) => ({ ...s, [key]: val }))}
                />
              </div>

              {!optionsComplete && productOptions.length > 0 && (
                <p style={{ fontSize: 12, color: "#dc2626", fontWeight: 700, marginBottom: 8 }}>
                  Please select all required options above
                </p>
              )}

              {/* Quantity + Add to Cart */}
              <div className="gmpd-cta-row">
                <div className="gmo-opt-qty">
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    disabled={maxStock > 0 && quantity >= maxStock}
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className={`gmpd-add-cta${isRestaurant ? " is-rest" : ""}${currentInCartQty > 0 ? " in-cart" : ""}`}
                  disabled={busy || !optionsComplete || isClosed || maxStock <= 0}
                  onClick={handleAddToCart}
                >
                  {busy ? (
                    <><span className="gmo-spin" /> Adding…</>
                  ) : currentInCartQty > 0 ? (
                    `✓ Add More (${currentInCartQty} in cart)`
                  ) : (
                    `🛒 Add to Cart · ₹${(activePrice * quantity).toLocaleString("en-IN")}`
                  )}
                </button>
              </div>

              <button
                type="button"
                className="gmpd-buy-cta"
                disabled={busy || buyingNow || !optionsComplete || isClosed || maxStock <= 0}
                aria-busy={buyingNow}
                onClick={handleBuyNow}
              >
                {buyingNow ? (
                  <><span className="gmo-spin" /> Redirecting…</>
                ) : (
                  "⚡ Buy Now"
                )}
              </button>

              {isClosed && (
                <div className="gmo-closed-alert" style={{ marginTop: 12 }}>
                  {isRestaurant ? "🔴 Restaurant is currently closed" : "🔴 Shop is currently closed"}
                </div>
              )}

              {/* Trust Strip */}
              <div className="gmpd-trust-grid">
                <div className="gmpd-trust-item">
                  <span>⚡</span>
                  <span>{estimatedTime ? `${estimatedTime} min` : "Fast"} Delivery</span>
                </div>
                <div className="gmpd-trust-item">
                  <span>✅</span>
                  <span>{isRestaurant ? "Freshly Made" : "Quality Checked"}</span>
                </div>
                <div className="gmpd-trust-item">
                  <span>🔒</span>
                  <span>Secure Checkout</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Specifications ── */}
        {specs.length > 0 && (
          <section className="gmpd-specs-card">
            <h3 className="gmpd-section-title" style={{ marginBottom: 12 }}>📋 Specifications</h3>
            <table className="gmp-spec-table">
              <tbody>
                {visibleSpecs.map((s, i) => (
                  <tr key={i}>
                    <td>{s.key}</td>
                    <td>{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {specs.length > 5 && (
              <button
                type="button"
                className="gmpd-loadmore"
                style={{ marginTop: 12, height: 38, fontSize: 12.5 }}
                onClick={() => setShowAllSpecs((p) => !p)}
              >
                {showAllSpecs ? "Show Less ▲" : `Show ${specs.length - 5} More Specifications ▼`}
              </button>
            )}
          </section>
        )}

        {/* ── Related Products / Dishes ── */}
        {related.length > 0 && (
          <section style={{ marginTop: 28 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
              <h2 className="gmpd-section-title">
                {isRestaurant ? "🍽️ Popular Dishes From This Restaurant" : "🛍️ More From This Shop"}
              </h2>
              <Link to={shopHref} style={{ fontSize: 12.5, fontWeight: 800, color: "#4f46e5", textDecoration: "none" }}>
                View All →
              </Link>
            </div>
            <div className="gmo-grid">
              {related.map((r) => {
                const rRating = Number(r.rating || r.averageRating || 0);
                const rReviewCount = r.reviewCount || r.totalReviews || 0;
                const rPrice = Number(r.discountPrice > 0 ? r.discountPrice : r.price);
                const rOldPrice = Number(r.oldPrice || r.price);
                const rHasDisc = rOldPrice > rPrice;
                const rDisc = rHasDisc
                  ? Math.round(((rOldPrice - rPrice) / rOldPrice) * 100)
                  : Number(r.discount || 0);
                const rWished = wishlistSet.has(String(r._id));
                const rInCart = cartQtyMap.get(String(r._id)) || 0;
                const rFt = getFoodTypeLabel(r);
                const rFtCls = getFoodTypeClass(rFt);

                return (
                  <Link
                    to={`/go-market/product/${r.goMarketKind || kind}/${r._id}`}
                    className="gmo-card"
                    key={r._id}
                  >
                    <div className="gmo-card__media">
                      <img src={img(r.image)} alt={r.name} loading="lazy" />
                      {rDisc > 0 && <span className="gmo-card__discount">{rDisc}% OFF</span>}
                      <button
                        type="button"
                        className={`gmo-card__wish${rWished ? " active" : ""}`}
                        onClick={(e) => handleWishlist(r, e)}
                        disabled={Boolean(wishlistBusyMap[String(r._id)])}
                        aria-busy={Boolean(wishlistBusyMap[String(r._id)])}
                        aria-label="Toggle wishlist"
                      >
                        {wishlistBusyMap[String(r._id)] ? (
                          <span className="gmo-spin--current" style={{ width: 14, height: 14 }} />
                        ) : rWished ? (
                          "♥"
                        ) : (
                          "♡"
                        )}
                      </button>
                    </div>
                    <div className="gmo-card__body">
                      {rFt && (
                        <span className={`gmo-food-pill ${rFtCls}`}>
                          {rFtCls === "veg" ? "●" : rFtCls === "non-veg" ? "▲" : "◆"} {rFt}
                        </span>
                      )}
                      <div className="gmo-card__title">{r.name}</div>
                      {rRating > 0 && (
                        <div className="gmo-card__rating">
                          ★ {rRating.toFixed(1)}{rReviewCount > 0 ? ` (${rReviewCount})` : ""}
                        </div>
                      )}
                      <div className="gmo-card__prices">
                        <span className="gmo-card__price">₹{rPrice}</span>
                        {rHasDisc && <del className="gmo-card__mrp">₹{rOldPrice}</del>}
                      </div>
                      <div className="gmo-card__foot">
                        <span className="gmo-card__stock" style={{ color: "#059669" }}>
                          {rHasDisc ? `Save ₹${rOldPrice - rPrice}` : ""}
                        </span>
                        <button
                          type="button"
                          className={`gmo-add-btn${isRestaurant ? " is-rest" : ""}${rInCart > 0 ? " in-cart" : ""}`}
                          disabled={isClosed || Boolean(addingRelatedMap[String(r._id)])}
                          onClick={(e) => handleRelatedQuickAdd(e, r)}
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 72 }}
                        >
                          {addingRelatedMap[String(r._id)] ? (
                            <span className="gmo-spin" />
                          ) : rInCart > 0 ? (
                            `✓ In Cart (${rInCart})`
                          ) : (
                            "+ Add"
                          )}
                        </button>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <InfiniteScrollFooter
              loadingMore={loadingRelated}
              hasMore={relatedHasMore}
              loadedCount={related.length}
              totalCount={totalRelatedCount}
              itemLabel={isRestaurant ? "dishes" : "products"}
              viewMode="grid"
              variant={isRestaurant ? "orange" : "indigo"}
              error={relatedError}
              onRetry={loadMoreRelated}
              onLoadMore={loadMoreRelated}
              skeletonCount={4}
            />
          </section>
        )}

        <ProductReviewsSection
          productId={id}
          productTitle={product.title || product.name}
          isLogin={isLogin}
          userName={userData?.name}
          initialAverage={data?.averageRating || product.rating}
          initialTotal={data?.totalReviews || 0}
          onStatsChange={(stats) =>
            setData((d) =>
              d ? { ...d, averageRating: stats.averageRating, totalReviews: stats.totalReviews } : d,
            )
          }
        />
      </div>

      {/* Fullscreen Image Lightbox (Portal to body) */}
      {lightboxOpen && galleryImages.length > 0 && createPortal(
        <div className="gmpd-lightbox" onClick={() => setLightboxOpen(false)}>
          <button type="button" className="gmpd-lb-btn close" onClick={() => setLightboxOpen(false)} aria-label="Close">×</button>
          {galleryImages.length > 1 && (
            <button
              type="button"
              className="gmpd-lb-btn prev"
              onClick={(e) => { e.stopPropagation(); setActiveImg((i) => (i - 1 + galleryImages.length) % galleryImages.length); }}
              aria-label="Previous image"
            >
              ‹
            </button>
          )}
          <img
            src={img(galleryImages[activeImg] || galleryImages[0])}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
          />
          {galleryImages.length > 1 && (
            <button
              type="button"
              className="gmpd-lb-btn next"
              onClick={(e) => { e.stopPropagation(); setActiveImg((i) => (i + 1) % galleryImages.length); }}
              aria-label="Next image"
            >
              ›
            </button>
          )}
        </div>,
        document.body
      )}

      {/* Sticky Mini-Cart Bar */}
      {totalCartItems > 0 && (
        <Link to="/cart" className="gmo-minicart">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>🛒 {totalCartItems} item{totalCartItems > 1 ? "s" : ""} in cart</div>
            <div style={{ fontSize: 11.5, opacity: 0.8 }}>Subtotal: ₹{totalCartValue.toLocaleString("en-IN")}</div>
          </div>
          <span className="gmo-minicart__cta">View Cart →</span>
        </Link>
      )}

      {showScrollTop && (
        <button type="button" className="gmo-scroll-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button>
      )}
    </div>
  );
};

export default GoMarketProduct;
