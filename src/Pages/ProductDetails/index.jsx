import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ProductZoom } from "../../components/ProductZoom";
import { ProductDetailsComponent } from "../../components/ProductDetails";
import ProductItem from "../../components/ProductItem";
import { fetchDataFromApi } from "../../utils/api";
import CircularProgress from "@mui/material/CircularProgress";
import { Reviews } from "./reviews";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { setGlobalLoading } from "../../store/appSlice";
import {
  FiArrowUp,
  FiCheckCircle,
  FiFileText,
  FiGrid,
  FiMessageSquare,
  FiRefreshCw,
  FiSearch,
  FiShare2,
  FiShield,
  FiShoppingBag,
  FiTrash2,
  FiTruck,
  FiX,
  FiAlertTriangle,
} from "react-icons/fi";
import "./style.css";

/* ─── Module-level cache ─────────────────────────────────────────────────────── */
const _cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;
const RECENTLY_VIEWED_KEY = "zd_recently_viewed";

function cacheGet(id) {
  const e = _cache.get(id);
  if (!e || Date.now() - e.ts > CACHE_TTL) {
    _cache.delete(id);
    return null;
  }
  return e;
}
function cacheSet(id, data) {
  _cache.set(id, { ...data, ts: Date.now() });
}

const getGalleryImages = (product) => {
  const raw = [];
  if (typeof product?.coverImage === "string" && product.coverImage.trim()) {
    raw.push(product.coverImage.trim());
  }
  if (Array.isArray(product?.images)) {
    product.images.forEach((img) => {
      if (typeof img === "string" && img.trim()) raw.push(img.trim());
    });
  }
  return Array.from(new Set(raw));
};

const getInitials = (name = "S") => {
  const parts = String(name || "S").trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
};

export const ProductDetails = () => {
  const [infoTab, setInfoTab] = useState("specs");
  const [specQuery, setSpecQuery] = useState("");
  const [productData, setProductData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [reviewsCount, setReviewsCount] = useState(0);
  const [relatedProductData, setRelatedProductData] = useState([]);
  const [activeImages, setActiveImages] = useState([]);
  const [visibleSpecifications, setVisibleSpecifications] = useState(6);
  const [relatedProductsPage, setRelatedProductsPage] = useState(1);
  const [hasMoreRelatedProducts, setHasMoreRelatedProducts] = useState(false);
  const [isRelatedProductsLoading, setIsRelatedProductsLoading] = useState(false);
  const [sellerProductsCount, setSellerProductsCount] = useState(0);
  const [sellerProductsPreview, setSellerProductsPreview] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const reviewSec = useRef(null);
  const specSec = useRef(null);
  const sellerSec = useRef(null);

  // Seed product from listing navigation state for instant first paint
  useEffect(() => {
    const seededProduct = location?.state?.product;
    if (!seededProduct || String(seededProduct?._id) !== String(id)) return;
    setProductData((prev) => (prev && String(prev._id) === String(id) ? prev : seededProduct));
    setActiveImages((prev) => (prev?.length ? prev : getGalleryImages(seededProduct)));
    if (seededProduct?.numReviews) setReviewsCount(Number(seededProduct.numReviews));
  }, [id, location?.state]);

  // Cleanup global loading on unmount
  useEffect(() => {
    return () => {
      dispatch(setGlobalLoading(false));
    };
  }, [dispatch]);

  // Scroll-to-top button visibility
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 450);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Track & hydrate Recently Viewed products
  useEffect(() => {
    if (!productData?._id) return;
    try {
      const existing = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || "[]");
      const safeExisting = Array.isArray(existing) ? existing : [];
      const entry = {
        _id: productData._id,
        name: productData.name,
        brand: productData.brand,
        coverImage: productData.coverImage,
        images: productData.images,
        price: productData.price,
        oldPrice: productData.oldPrice,
        discount: productData.discount,
        rating: productData.rating,
        numReviews: productData.numReviews,
        countInStock: productData.countInStock,
        badge: productData.badge,
        isSponsored: productData.isSponsored,
      };
      const next = [entry, ...safeExisting.filter((x) => String(x?._id) !== String(productData._id))].slice(0, 8);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      setRecentlyViewed(next.filter((x) => String(x?._id) !== String(productData._id)).slice(0, 5));
    } catch {
      // ignore storage errors
    }
  }, [productData?._id, productData?.badge, productData?.price, productData?.rating, productData?.numReviews]);

  // Load more related products
  const loadRelatedProducts = useCallback(
    async (subCatId, pageToLoad, shouldAppend = false) => {
      if (!subCatId) return;
      setIsRelatedProductsLoading(true);
      try {
        const res = await fetchDataFromApi(
          `/api/product/getAllProductsBySubCatId/${subCatId}?page=${pageToLoad}&perPage=10`
        );
        if (res?.error === false) {
          const filtered = (res?.products || []).filter((item) => String(item?._id) !== String(id));
          setRelatedProductData((prev) => {
            if (!shouldAppend) return filtered;
            const seen = new Set(prev.map((p) => String(p?._id)));
            return [...prev, ...filtered.filter((p) => !seen.has(String(p?._id)))];
          });
          setHasMoreRelatedProducts((res?.products || []).length === 10);
          setRelatedProductsPage(pageToLoad);
        }
      } finally {
        setIsRelatedProductsLoading(false);
      }
    },
    [id]
  );

  // Main product fetch
  useEffect(() => {
    if (!id) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    setLoadError(false);
    setInfoTab("specs");
    setSpecQuery("");

    const cached = reloadNonce === 0 ? cacheGet(id) : null;
    if (cached) {
      setProductData(cached.product);
      setActiveImages(getGalleryImages(cached.product));
      setReviewsCount(Number(cached.product?.numReviews || 0));
      setRelatedProductData(cached.relatedProducts || []);
      setHasMoreRelatedProducts((cached.relatedProducts || []).length >= 9);
      setSellerProductsCount(cached.sellerData?.total || 0);
      setSellerProductsPreview(cached.sellerData?.preview || []);
      setVisibleSpecifications(6);
      setRelatedProductsPage(1);
      setIsLoading(false);
      dispatch(setGlobalLoading(false));
      return;
    }

    setIsLoading(true);
    setRelatedProductData([]);
    setRelatedProductsPage(1);
    setHasMoreRelatedProducts(false);
    setSellerProductsCount(0);
    setSellerProductsPreview([]);

    let cancelled = false;
    fetchDataFromApi(`/api/product/${id}`)
      .then(async (res) => {
        if (cancelled) return;
        if (res?.error !== false || !res?.product) {
          setLoadError(true);
          setIsLoading(false);
          dispatch(setGlobalLoading(false));
          return;
        }

        const product = res.product;
        const sellerId = product?.seller?._id || product?.seller;

        setProductData(product);
        setActiveImages(getGalleryImages(product));
        setReviewsCount(Number(product?.numReviews || 0));
        setVisibleSpecifications(6);
        setIsLoading(false);
        dispatch(setGlobalLoading(false));

        const [relatedRes, sellerRes] = await Promise.all([
          product?.subCatId
            ? fetchDataFromApi(`/api/product/getAllProductsBySubCatId/${product.subCatId}?page=1&perPage=10`)
            : Promise.resolve(null),
          sellerId
            ? fetchDataFromApi(
                `/api/product/store/${sellerId}?limit=6&page=1&thirdLavelCatId=${product?.thirdsubCatId || ""}`
              )
            : Promise.resolve(null),
        ]);

        if (cancelled) return;

        const relatedProducts =
          relatedRes?.error === false
            ? (relatedRes.products || []).filter((item) => String(item?._id) !== String(id))
            : [];

        const sellerData =
          sellerRes?.error === false || sellerRes?.success === true
            ? {
                total: sellerRes?.total || 0,
                preview: (sellerRes?.products || [])
                  .filter((item) => String(item?._id) !== String(id))
                  .slice(0, 5),
              }
            : { total: 0, preview: [] };

        setRelatedProductData(relatedProducts);
        setHasMoreRelatedProducts((relatedRes?.products || []).length === 10);
        setSellerProductsCount(sellerData.total);
        setSellerProductsPreview(sellerData.preview);

        cacheSet(id, { product, relatedProducts, sellerData });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
          setIsLoading(false);
          dispatch(setGlobalLoading(false));
        }
      });

    return () => {
      cancelled = true;
      dispatch(setGlobalLoading(false));
    };
  }, [id, reloadNonce, dispatch]);

  const scrollToRef = useCallback((ref) => {
    if (!ref?.current) return;
    const top = ref.current.getBoundingClientRect().top + window.scrollY - 82;
    window.scrollTo({ top, behavior: "smooth" });
  }, []);

  const gotoReviews = useCallback(() => scrollToRef(reviewSec), [scrollToRef]);
  const gotoSpecs = useCallback(() => {
    setInfoTab("specs");
    scrollToRef(specSec);
  }, [scrollToRef]);
  const gotoSeller = useCallback(() => scrollToRef(sellerSec), [scrollToRef]);

  const handleRatingStatsChange = useCallback((avgRating, total) => {
    setReviewsCount(total);
    setProductData((prev) =>
      prev
        ? {
            ...prev,
            rating: total > 0 ? Number(avgRating || 0) : 0,
            numReviews: total,
          }
        : prev
    );
  }, []);

  const handleShareProduct = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: productData?.name || "ZeeDaddy Product", url });
        return;
      }
    } catch {
      // dismissed or unsupported — fall back to clipboard
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Product link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleClearRecentlyViewed = () => {
    try {
      localStorage.removeItem(RECENTLY_VIEWED_KEY);
    } catch {
      // ignore
    }
    setRecentlyViewed([]);
    toast.success("Recently viewed cleared");
  };

  const sellerId = useMemo(
    () => productData?.seller?._id || productData?.seller,
    [productData?.seller]
  );
  const sellerName =
    productData?.seller?.storeProfile?.storeName ||
    productData?.seller?.name ||
    "Marketplace Seller";

  const breadcrumbItems = useMemo(
    () =>
      [
        productData?.catName && productData?.catId
          ? { label: productData.catName, to: `/products?catId=${productData.catId}` }
          : null,
        productData?.subCat && productData?.subCatId
          ? { label: productData.subCat, to: `/products?subCatId=${productData.subCatId}` }
          : null,
        productData?.thirdsubCat && productData?.thirdsubCatId
          ? {
              label: productData.thirdsubCat,
              to: `/products?thirdLavelCatId=${productData.thirdsubCatId}`,
            }
          : null,
      ].filter(Boolean),
    [productData]
  );

  // Merge custom specs with dynamic product metadata fallback so table is always rich
  const allSpecifications = useMemo(() => {
    const custom = Array.isArray(productData?.specifications)
      ? productData.specifications.filter((s) => s?.key && s?.value)
      : [];
    if (custom.length > 0) return custom;
    if (!productData) return [];
    return [
      productData?.brand ? { key: "Brand", value: productData.brand } : null,
      productData?.catName ? { key: "Category", value: productData.catName } : null,
      productData?.subCat ? { key: "Sub-Category", value: productData.subCat } : null,
      productData?.countInStock !== undefined
        ? {
            key: "Availability",
            value:
              Number(productData.countInStock) > 0
                ? `In Stock (${productData.countInStock} units)`
                : "Out of Stock",
          }
        : null,
      productData?._id
        ? { key: "SKU", value: String(productData._id).slice(-8).toUpperCase() }
        : null,
    ].filter(Boolean);
  }, [productData]);

  const filteredSpecs = useMemo(() => {
    const q = specQuery.trim().toLowerCase();
    if (!q) return allSpecifications;
    return allSpecifications.filter(
      (s) =>
        String(s.key || "").toLowerCase().includes(q) ||
        String(s.value || "").toLowerCase().includes(q)
    );
  }, [allSpecifications, specQuery]);

  const shownSpecs = specQuery.trim()
    ? filteredSpecs
    : filteredSpecs.slice(0, visibleSpecifications);

  const specCount = allSpecifications.length;
  const priceSavings =
    Number(productData?.oldPrice || 0) > Number(productData?.price || 0)
      ? Number(productData.oldPrice) - Number(productData.price)
      : 0;

  return (
    <div className="pd-root">
      <div className="pd-rainbow-strip" />

      {/* ── Breadcrumb ── */}
      <div className="pd-breadcrumb-bar">
        <div className="pd-container">
          <div className="pd-breadcrumb-scroll">
            <Breadcrumbs
              aria-label="breadcrumb"
              separator={<span style={{ color: "#cbd5e1", fontSize: 12 }}>/</span>}
            >
              <Link to="/" className="pd-breadcrumb-link">
                Home
              </Link>
              {breadcrumbItems.map((b) => (
                <Link key={b.to} to={b.to} className="pd-breadcrumb-link">
                  {b.label}
                </Link>
              ))}
              {productData?.name && (
                <span className="pd-breadcrumb-current">{productData.name}</span>
              )}
            </Breadcrumbs>
          </div>
        </div>
      </div>

      {/* ── Main Content ── */}
      <main>
        {isLoading && !productData ? (
          <div className="pd-container">
            <div className="pd-skel-hero">
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="pd-skel" style={{ aspectRatio: "1 / 1", maxHeight: 540, width: "100%" }} />
                <div style={{ display: "flex", gap: 8 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="pd-skel" style={{ width: 64, height: 64 }} />
                  ))}
                </div>
              </div>
              <div className="pd-buybox-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="pd-skel" style={{ width: "38%", height: 22 }} />
                <div className="pd-skel" style={{ width: "92%", height: 32 }} />
                <div className="pd-skel" style={{ width: "64%", height: 24 }} />
                <div className="pd-skel" style={{ width: "100%", height: 84 }} />
                <div className="pd-skel" style={{ width: "100%", height: 52 }} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="pd-skel" style={{ height: 48 }} />
                  <div className="pd-skel" style={{ height: 48 }} />
                </div>
                <div className="pd-skel" style={{ width: "100%", height: 96 }} />
              </div>
            </div>
          </div>
        ) : loadError && !productData ? (
          <div className="pd-container">
            <div className="pd-error-card">
              <FiAlertTriangle size={40} color="#e11d48" style={{ margin: "0 auto 10px" }} />
              <h2 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 800, color: "#0f172a" }}>
                Product Unavailable
              </h2>
              <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "#64748b", lineHeight: 1.55 }}>
                We could not load this product right now. It may have been removed or your connection dropped.
              </p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="pd-btn-primary"
                  onClick={() => setReloadNonce((n) => n + 1)}
                >
                  <FiRefreshCw size={14} /> Try Again
                </button>
                <Link to="/products" className="pd-btn-outline" style={{ textDecoration: "none" }}>
                  Explore Products
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ── Hero: Sticky Gallery + Buy Box ── */}
            <div className="pd-container">
              <div className="pd-hero">
                <div className="pd-gallery-col">
                  <ProductZoom
                    images={activeImages?.length > 0 ? activeImages : getGalleryImages(productData)}
                    badge={productData?.badge}
                    countInStock={productData?.countInStock}
                    isSponsored={productData?.isSponsored}
                    discount={productData?.discount}
                    productName={productData?.name}
                  />

                  <div className="pd-qa-row">
                    <button type="button" className="pd-qa-btn spec" onClick={gotoSpecs}>
                      <FiGrid size={14} />
                      <span>Specs</span>
                      {specCount > 0 && <span className="pd-qa-badge">{specCount}</span>}
                    </button>
                    <button type="button" className="pd-qa-btn rev" onClick={gotoReviews}>
                      <FiMessageSquare size={14} />
                      <span>Reviews</span>
                      {reviewsCount > 0 && <span className="pd-qa-badge">{reviewsCount}</span>}
                    </button>
                    <button type="button" className="pd-qa-btn seller" onClick={gotoSeller}>
                      <FiShoppingBag size={14} />
                      <span>Seller</span>
                    </button>
                  </div>
                </div>

                <div className="pd-content-col">
                  <div className="pd-buybox-card">
                    <ProductDetailsComponent
                      item={productData}
                      reviewsCount={reviewsCount}
                      gotoReviews={gotoReviews}
                      gotoSpecs={gotoSpecs}
                      showMobileStickyBar={true}
                      onColorChange={(images) =>
                        setActiveImages(images?.length > 0 ? images : getGalleryImages(productData))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ── Seller Store Card ── */}
            <div className="pd-container pd-section" ref={sellerSec}>
              <div className="pd-seller-card">
                <div className="pd-seller-left">
                  <div className="pd-seller-avatar">{getInitials(sellerName)}</div>
                  <div style={{ minWidth: 0 }}>
                    <span className="pd-seller-kicker">
                      <FiCheckCircle size={12} /> Verified Seller Store
                    </span>
                    <h3 className="pd-seller-name">{sellerName}</h3>
                    <p className="pd-seller-meta">
                      {sellerProductsCount > 0
                        ? `${sellerProductsCount} products listed in this store`
                        : "Trusted ZeeDaddy marketplace partner"}
                    </p>
                  </div>
                </div>

                <div className="pd-seller-actions">
                  <button type="button" className="pd-btn-outline" onClick={handleShareProduct}>
                    <FiShare2 size={14} /> Share
                  </button>
                  {sellerId && (
                    <button
                      type="button"
                      className="pd-btn-primary"
                      onClick={() => navigate(`/store/${sellerId}`)}
                    >
                      Visit Store →
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ── More From This Seller ── */}
            {sellerProductsPreview.length > 0 && (
              <div className="pd-container pd-section">
                <div className="pd-card">
                  <div className="pd-section-head">
                    <div className="pd-section-title-wrap">
                      <span
                        className="pd-section-dot"
                        style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)" }}
                      >
                        <FiShoppingBag size={16} />
                      </span>
                      <div>
                        <h2 className="pd-section-title">More From This Seller</h2>
                        <p className="pd-section-sub">Curated picks from {sellerName}</p>
                      </div>
                    </div>
                    {sellerId && (
                      <button
                        type="button"
                        className="pd-see-all"
                        onClick={() => navigate(`/store/${sellerId}`)}
                      >
                        View all →
                      </button>
                    )}
                  </div>
                  <div className="pd-products-grid">
                    {sellerProductsPreview.map((p) => (
                      <ProductItem key={p?._id} item={p} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── Tabbed Product Info Panel ── */}
            <div className="pd-container pd-section" ref={specSec}>
              <div className="pd-card">
                <div className="pd-tabs-bar" role="tablist" aria-label="Product information tabs">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={infoTab === "specs"}
                    className={`pd-tab-btn${infoTab === "specs" ? " active" : ""}`}
                    onClick={() => setInfoTab("specs")}
                  >
                    <FiGrid size={14} /> Specifications ({specCount})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={infoTab === "highlights"}
                    className={`pd-tab-btn${infoTab === "highlights" ? " active" : ""}`}
                    onClick={() => setInfoTab("highlights")}
                  >
                    <FiFileText size={14} /> Highlights &amp; Description
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={infoTab === "delivery"}
                    className={`pd-tab-btn${infoTab === "delivery" ? " active" : ""}`}
                    onClick={() => setInfoTab("delivery")}
                  >
                    <FiTruck size={14} /> Delivery &amp; Returns
                  </button>
                </div>

                {infoTab === "specs" && (
                  <div>
                    {allSpecifications.length > 6 && (
                      <div className="pd-spec-search-wrap">
                        <FiSearch
                          size={14}
                          style={{
                            position: "absolute",
                            left: 10,
                            top: "50%",
                            transform: "translateY(-50%)",
                            color: "#64748b",
                            pointerEvents: "none",
                          }}
                        />
                        <input
                          type="text"
                          className="pd-spec-search"
                          value={specQuery}
                          onChange={(e) => setSpecQuery(e.target.value)}
                          placeholder="Search specifications…"
                        />
                        {specQuery && (
                          <button
                            type="button"
                            onClick={() => setSpecQuery("")}
                            aria-label="Clear specification search"
                            style={{
                              position: "absolute",
                              right: 8,
                              top: "50%",
                              transform: "translateY(-50%)",
                              border: "none",
                              background: "#e2e8f0",
                              color: "#475569",
                              borderRadius: 3,
                              width: 20,
                              height: 20,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                            }}
                          >
                            <FiX size={11} />
                          </button>
                        )}
                      </div>
                    )}

                    {shownSpecs.length > 0 ? (
                      <>
                        <div className="pd-spec-table-wrap">
                          <table className="pd-spec-tbl">
                            <tbody>
                              {shownSpecs.map((spec, i) => (
                                <tr key={`${spec?.key}-${i}`}>
                                  <td>{spec?.key}</td>
                                  <td>{spec?.value}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {!specQuery.trim() && filteredSpecs.length > 6 && (
                          <div style={{ display: "flex", justifyContent: "center" }}>
                            {filteredSpecs.length > visibleSpecifications ? (
                              <button
                                type="button"
                                className="pd-spec-toggle"
                                onClick={() => setVisibleSpecifications((p) => p + 6)}
                              >
                                Show {Math.min(6, filteredSpecs.length - visibleSpecifications)} more specs
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="pd-spec-toggle"
                                onClick={() => setVisibleSpecifications(6)}
                              >
                                Show less
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <p style={{ textAlign: "center", color: "#64748b", padding: "24px 0", fontSize: 13 }}>
                        No specifications matched &ldquo;{specQuery}&rdquo;.
                      </p>
                    )}
                  </div>
                )}

                {infoTab === "highlights" && (
                  <div>
                    <p style={{ fontSize: 14, lineHeight: 1.75, color: "#334155", whiteSpace: "pre-line", margin: 0 }}>
                      {productData?.description || "Quality product curated for ZeeDaddy shoppers."}
                    </p>
                    <div className="pd-highlight-grid">
                      {[
                        {
                          title: "Brand Assurance",
                          desc: productData?.brand || "Verified Marketplace Brand",
                          bg: "#eef2ff",
                          color: "#4f46e5",
                          Icon: FiCheckCircle,
                        },
                        {
                          title: "Category",
                          desc: [productData?.catName, productData?.subCat].filter(Boolean).join(" › ") || "General",
                          bg: "#fdf2f8",
                          color: "#db2777",
                          Icon: FiGrid,
                        },
                        {
                          title: "Instant Savings",
                          desc: priceSavings > 0 ? `Save ₹${priceSavings.toLocaleString("en-IN")} on MRP` : "Best everyday value",
                          bg: "#ecfdf5",
                          color: "#059669",
                          Icon: FiShield,
                        },
                        {
                          title: "Easy Exchange",
                          desc: "7-day hassle-free replacement policy",
                          bg: "#fffbeb",
                          color: "#d97706",
                          Icon: FiRefreshCw,
                        },
                      ].map(({ title, desc, bg, color, Icon }) => (
                        <div key={title} className="pd-highlight-card" style={{ background: bg }}>
                          <span className="pd-highlight-icon" style={{ background: "#fff", color }}>
                            <Icon size={16} />
                          </span>
                          <div>
                            <div style={{ fontSize: 12.5, fontWeight: 800, color: "#0f172a" }}>{title}</div>
                            <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>{desc}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {infoTab === "delivery" && (
                  <div className="pd-highlight-grid" style={{ marginTop: 0 }}>
                    {[
                      {
                        title: "Fast Dispatch",
                        desc: "Orders usually ship within 24 hours from our verified seller warehouse.",
                        bg: "#f0f9ff",
                        color: "#0284c7",
                        Icon: FiTruck,
                      },
                      {
                        title: "7-Day Easy Returns",
                        desc: "Return or exchange eligible items within 7 days of delivery.",
                        bg: "#fdf2f8",
                        color: "#db2777",
                        Icon: FiRefreshCw,
                      },
                      {
                        title: "100% Secure Checkout",
                        desc: "Protected payments via UPI, Cards, Net Banking, or Cash on Delivery.",
                        bg: "#ecfdf5",
                        color: "#059669",
                        Icon: FiShield,
                      },
                      {
                        title: "24/7 Customer Support",
                        desc: "Dedicated help for order tracking, replacements, and billing queries.",
                        bg: "#fffbeb",
                        color: "#d97706",
                        Icon: FiCheckCircle,
                      },
                    ].map(({ title, desc, bg, color, Icon }) => (
                      <div key={title} className="pd-highlight-card" style={{ background: bg }}>
                        <span className="pd-highlight-icon" style={{ background: "#fff", color }}>
                          <Icon size={16} />
                        </span>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{title}</div>
                          <div style={{ fontSize: 12, color: "#475569", marginTop: 3, lineHeight: 1.5 }}>{desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ── Customer Reviews Studio ── */}
            <div className="pd-container pd-section" ref={reviewSec}>
              <div className="pd-card">
                <div className="pd-section-head">
                  <div className="pd-section-title-wrap">
                    <span
                      className="pd-section-dot"
                      style={{ background: "linear-gradient(135deg, #ec4899, #f59e0b)" }}
                    >
                      <FiMessageSquare size={16} />
                    </span>
                    <div>
                      <h2 className="pd-section-title">Customer Reviews</h2>
                      <p className="pd-section-sub">Verified feedback &amp; ratings from buyers</p>
                    </div>
                  </div>
                </div>

                {productData?._id && (
                  <Reviews
                    productId={productData._id}
                    setReviewsCount={setReviewsCount}
                    onRatingStatsChange={handleRatingStatsChange}
                  />
                )}
              </div>
            </div>

            {/* ── Related Products ── */}
            <div className="pd-container pd-section">
              <div className="pd-card">
                <div className="pd-section-head">
                  <div className="pd-section-title-wrap">
                    <span
                      className="pd-section-dot"
                      style={{ background: "linear-gradient(135deg, #0ea5e9, #4f46e5)" }}
                    >
                      <FiGrid size={16} />
                    </span>
                    <div>
                      <h2 className="pd-section-title">Related Products</h2>
                      <p className="pd-section-sub">Similar styles you might also like</p>
                    </div>
                  </div>
                </div>

                {relatedProductData.length > 0 ? (
                  <>
                    <div className="pd-products-grid">
                      {relatedProductData.map((p) => (
                        <ProductItem key={p?._id} item={p} />
                      ))}
                    </div>
                    {hasMoreRelatedProducts && (
                      <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
                        <button
                          type="button"
                          className="pd-btn-primary"
                          style={{ height: 42, padding: "0 24px" }}
                          onClick={() =>
                            loadRelatedProducts(productData?.subCatId, relatedProductsPage + 1, true)
                          }
                          disabled={isRelatedProductsLoading}
                        >
                          {isRelatedProductsLoading ? (
                            <>
                              <CircularProgress size={14} color="inherit" /> Loading…
                            </>
                          ) : (
                            "Load More Related Products"
                          )}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  !isRelatedProductsLoading && (
                    <div className="pd-no-related">No related products found.</div>
                  )
                )}
              </div>
            </div>

            {/* ── Recently Viewed Products ── */}
            {recentlyViewed.length > 0 && (
              <div className="pd-container pd-section">
                <div className="pd-card">
                  <div className="pd-section-head">
                    <div className="pd-section-title-wrap">
                      <span
                        className="pd-section-dot"
                        style={{ background: "linear-gradient(135deg, #10b981, #0ea5e9)" }}
                      >
                        <FiRefreshCw size={15} />
                      </span>
                      <div>
                        <h2 className="pd-section-title">Recently Viewed</h2>
                        <p className="pd-section-sub">Pick up right where you left off</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="pd-see-all"
                      style={{ color: "#e11d48", display: "inline-flex", alignItems: "center", gap: 4 }}
                      onClick={handleClearRecentlyViewed}
                    >
                      <FiTrash2 size={13} /> Clear
                    </button>
                  </div>
                  <div className="pd-products-grid">
                    {recentlyViewed.map((p) => (
                      <ProductItem key={`rv-${p?._id}`} item={p} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {showScrollTop && (
        <button
          type="button"
          className="pd-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
        >
          <FiArrowUp size={18} />
        </button>
      )}
    </div>
  );
};
