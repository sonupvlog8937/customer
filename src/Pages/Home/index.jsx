import React, { useEffect, useState, useCallback, useRef, useMemo, lazy, Suspense } from "react";
import { LiaShippingFastSolid } from "react-icons/lia";
import { fetchDataFromApi } from "../../utils/api";
import { useAppContext } from "../../hooks/useAppContext";
import ProductLoading from "../../components/ProductLoading";
import HomePageSkeleton from "../../components/LoadingSkeleton/HomePageSkeleton";
import ProductItem from "../../components/ProductItem";
import { MdArrowRightAlt, MdRefresh } from "react-icons/md";
import { Link } from "react-router-dom";
import { FaBolt } from "react-icons/fa";
import { FiArrowUp, FiRotateCcw, FiShield } from "react-icons/fi";
import "./style.css";

const HomeSlider = lazy(() => import("../../components/HomeSlider"));
const HomeCatSlider = lazy(() => import("../../components/HomeCatSlider"));

const PRODUCTS_PER_PAGE = 20;

const HOME_FILTERS = [
  { key: "all", label: "✨ All" },
  { key: "sale", label: "🔥 On Sale" },
  { key: "top", label: "⭐ 4★+ Rated" },
  { key: "under499", label: "💰 Under ₹499" },
];

const PERKS = [
  {
    icon: <LiaShippingFastSolid className="text-[17px]" />,
    title: "Free Shipping",
    sub: "On orders above ₹200",
    color: "#0D9488",
    bg: "linear-gradient(135deg, #F0FDFA, #ECFEFF)",
    border: "rgba(13,148,136,0.22)",
  },
  {
    icon: <FaBolt className="text-[13px]" />,
    title: "15-Min Go Market",
    sub: "Express nearby stores",
    color: "#FF6B2B",
    bg: "linear-gradient(135deg, #FFF7ED, #FFF1F2)",
    border: "rgba(255,107,43,0.22)",
  },
  {
    icon: <FiRotateCcw className="text-[14px]" />,
    title: "7-Day Easy Returns",
    sub: "Hassle-free refunds",
    color: "#7C3AED",
    bg: "linear-gradient(135deg, #F5F3FF, #EEF2FF)",
    border: "rgba(124,58,237,0.22)",
  },
  {
    icon: <FiShield className="text-[14px]" />,
    title: "100% Secure Pay",
    sub: "UPI, Cards & COD",
    color: "#EC4899",
    bg: "linear-gradient(135deg, #FDF2F8, #FFF7ED)",
    border: "rgba(236,72,153,0.22)",
  },
];

const mergeUniqueProducts = (prev, incoming) => {
  const seen = new Set(prev.map((p) => String(p?._id || "")));
  const merged = [...prev];
  for (const item of incoming) {
    const id = String(item?._id || "");
    if (!id || !seen.has(id)) {
      if (id) seen.add(id);
      merged.push(item);
    }
  }
  return merged;
};

const Home = () => {
  const [homeSlidesData, setHomeSlidesData] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [quickFilter, setQuickFilter] = useState("all");
  const [showScrollTop, setShowScrollTop] = useState(false);

  const pageRef = useRef(1);
  const loadingMoreRef = useRef(false);
  const sentinelRef = useRef(null);
  const isMountedRef = useRef(true);

  const context = useAppContext();

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 450);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    window.scrollTo(0, 0);

    Promise.all([
      fetchDataFromApi("/api/homeSlides"),
      fetchDataFromApi(`/api/product/getAllProducts?page=1&limit=${PRODUCTS_PER_PAGE}`),
    ])
      .then(([slides, productsRes]) => {
        if (!isMountedRef.current) return;
        const firstBatch = productsRes?.products || [];
        const total = Number(productsRes?.totalProducts ?? productsRes?.total ?? firstBatch.length);

        setHomeSlidesData(slides?.data || []);
        setAllProducts(firstBatch);
        setTotalProducts(total);
        setPage(1);
        pageRef.current = 1;
        setHasMore(firstBatch.length > 0 && firstBatch.length < total);
        setInitialLoading(false);
      })
      .catch(() => {
        if (isMountedRef.current) setInitialLoading(false);
      });

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadMoreProducts = useCallback(() => {
    if (loadingMoreRef.current || !hasMore) return;

    const nextPage = pageRef.current + 1;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(false);

    fetchDataFromApi(`/api/product/getAllProducts?page=${nextPage}&limit=${PRODUCTS_PER_PAGE}`)
      .then((res) => {
        if (!isMountedRef.current) return;
        if (res?.error === true) {
          setLoadMoreError(true);
          return;
        }
        const newProducts = res?.products || [];
        const nextTotal = Number(res?.totalProducts ?? res?.total ?? totalProducts);

        setAllProducts((prev) => {
          const merged = mergeUniqueProducts(prev, newProducts);
          setHasMore(newProducts.length > 0 && merged.length < nextTotal);
          return merged;
        });
        setTotalProducts(nextTotal);
        setPage(nextPage);
        pageRef.current = nextPage;
      })
      .catch(() => {
        if (isMountedRef.current) setLoadMoreError(true);
      })
      .finally(() => {
        loadingMoreRef.current = false;
        if (isMountedRef.current) setLoadingMore(false);
      });
  }, [hasMore, totalProducts]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (initialLoading || !hasMore || loadMoreError || !node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMoreRef.current) {
          loadMoreProducts();
        }
      },
      { rootMargin: "550px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [initialLoading, hasMore, loadMoreError, loadMoreProducts, page]);

  const filterCounts = useMemo(
    () => ({
      all: allProducts.length,
      sale: allProducts.filter((p) => Number(p?.discount || 0) > 0 || Number(p?.oldPrice || 0) > Number(p?.price || 0)).length,
      top: allProducts.filter((p) => Number(p?.rating || 0) >= 4).length,
      under499: allProducts.filter((p) => Number(p?.price || 0) > 0 && Number(p?.price || 0) <= 499).length,
    }),
    [allProducts]
  );

  const displayedProducts = useMemo(() => {
    if (quickFilter === "sale") {
      return allProducts.filter((p) => Number(p?.discount || 0) > 0 || Number(p?.oldPrice || 0) > Number(p?.price || 0));
    }
    if (quickFilter === "top") {
      return allProducts.filter((p) => Number(p?.rating || 0) >= 4);
    }
    if (quickFilter === "under499") {
      return allProducts.filter((p) => Number(p?.price || 0) > 0 && Number(p?.price || 0) <= 499);
    }
    return allProducts;
  }, [allProducts, quickFilter]);

  return (
    <div className="home-root" style={{ background: "#ffffff" }}>
      {initialLoading && <HomePageSkeleton />}

      {!initialLoading && (
        <>
          {/* ─── HERO BANNER ─────────────────────────────────────────────── */}
          <section className="hero-bg relative overflow-hidden anim-hero">
            <span className="aurora-blob aurora-1" aria-hidden="true" />
            <span className="aurora-blob aurora-2" aria-hidden="true" />
            <span className="aurora-blob aurora-3" aria-hidden="true" />
            {homeSlidesData?.length > 0 && (
              <Suspense
                fallback={
                  <div className="container py-2.5 lg:py-3">
                    <div
                      className="w-full h-[165px] sm:h-[240px] lg:h-[320px] xl:h-[350px] rounded-[6px] bg-slate-100 animate-pulse"
                      aria-hidden="true"
                    />
                  </div>
                }
              >
                <HomeSlider data={homeSlidesData} />
              </Suspense>
            )}
          </section>

          {/* ─── Category Slider ─────────────────────────────────────────── */}
          {context?.catData?.length !== 0 && (
            <div className="cat-strip">
              <Suspense fallback={null}>
                <HomeCatSlider data={context?.catData} />
              </Suspense>
            </div>
          )}

          {/* ─── Quick Trust / Perks Ribbon ──────────────────────────────── */}
          <section className="py-2.5 bg-white border-b border-slate-100">
            <div className="container">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {PERKS.map((perk) => (
                  <div
                    key={perk.title}
                    className="perk-pill flex items-center gap-2.5 py-2 px-3 rounded-[5px]"
                    style={{ "--perk-bg": perk.bg, "--perk-border": perk.border }}
                  >
                    <span
                      className="w-8 h-8 rounded-[4px] flex items-center justify-center flex-shrink-0 bg-white shadow-sm"
                      style={{ color: perk.color, border: `1px solid ${perk.border}` }}
                    >
                      {perk.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-[700] text-gray-900 leading-tight truncate">{perk.title}</div>
                      <div className="text-[10px] text-gray-500 leading-tight truncate">{perk.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ─── All Products (Quick Filters + Smooth Infinite Scroll) ────── */}
          <section
            className="py-4 pb-10 theme-orange"
            style={{ background: "linear-gradient(180deg, #FFFBF7 0%, #FFFFFF 35%)" }}
          >
            <div className="container">
              <div className="flex items-center justify-between gap-3 mb-2.5 flex-wrap">
                <div>
                  <h2
                    className="section-heading text-[15px] font-[800] text-gray-900 mb-0"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    All Products
                  </h2>
                  <p className="text-[11px] text-gray-400 mt-0.5 mb-0">
                    Showing {displayedProducts.length} of {totalProducts} products
                  </p>
                </div>
                <Link to="/products">
                  <button className="cta-orange group flex items-center gap-1.5 px-3.5 py-1.5 rounded-[5px] text-[11px] font-[700] text-white">
                    View All
                    <span
                      className="inline-flex items-center justify-center w-4 h-4 rounded-[3px]"
                      style={{ background: "rgba(255,255,255,0.22)" }}
                    >
                      <MdArrowRightAlt size={13} />
                    </span>
                  </button>
                </Link>
              </div>

              {/* Quick Filter Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 mb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {HOME_FILTERS.map((f) => {
                  const active = quickFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setQuickFilter(f.key)}
                      className={`inline-flex items-center gap-1.5 h-[30px] px-3 rounded-[4px] text-[11.5px] font-[700] whitespace-nowrap flex-shrink-0 border cursor-pointer transition-all ${
                        active
                          ? "text-white border-transparent shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                      }`}
                      style={
                        active
                          ? { background: "linear-gradient(135deg, #0f172a, #312e81)" }
                          : undefined
                      }
                    >
                      <span>{f.label}</span>
                      <span
                        className={`text-[10px] font-[800] px-1.5 py-[1px] rounded-[3px] ${
                          active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {filterCounts[f.key]}
                      </span>
                    </button>
                  );
                })}
                <Link
                  to="/go-market"
                  className="inline-flex items-center gap-1 h-[30px] px-3 rounded-[4px] text-[11.5px] font-[800] whitespace-nowrap flex-shrink-0 text-white no-underline shadow-sm"
                  style={{ background: "linear-gradient(135deg, #f97316, #ec4899)" }}
                >
                  <FaBolt size={10} /> Go Market →
                </Link>
              </div>

              {allProducts.length === 0 ? (
                <ProductLoading count={PRODUCTS_PER_PAGE} />
              ) : displayedProducts.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-[6px] py-10 px-4 text-center">
                  <p className="text-[13.5px] font-[700] text-slate-700 mb-2">
                    Abhi load hue products me ye filter match nahi hua.
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuickFilter("all")}
                    className="h-8 px-4 rounded-[5px] border-0 text-white text-[12px] font-[700] cursor-pointer"
                    style={{ background: "linear-gradient(135deg, #4f46e5, #ec4899)" }}
                  >
                    Show All Products
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 lg:gap-3">
                    {displayedProducts.map((item, index) => (
                      <ProductItem key={item?._id || index} item={item} />
                    ))}
                  </div>

                  {hasMore && (
                    <div ref={sentinelRef} className="flex justify-center items-center py-6">
                      {loadingMore ? (
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block w-4 h-4 border-[2.5px] rounded-full animate-spin"
                            style={{ borderColor: "var(--soft2)", borderTopColor: "var(--a)" }}
                          />
                          <span className="text-[11.5px] font-[600]" style={{ color: "var(--a)" }}>
                            Loading more products...
                          </span>
                        </div>
                      ) : loadMoreError ? (
                        <button
                          type="button"
                          onClick={loadMoreProducts}
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[5px] border border-rose-200 bg-rose-50 text-rose-700 text-[12px] font-[700] cursor-pointer"
                        >
                          <MdRefresh size={15} /> Failed to load — Retry
                        </button>
                      ) : (
                        <span className="h-4" aria-hidden="true" />
                      )}
                    </div>
                  )}

                  {!hasMore && totalProducts > 0 && (
                    <p className="text-center text-[11.5px] text-gray-400 mt-6 mb-0">
                      Saare {totalProducts} products dekh liye!{" "}
                      <Link to="/products" style={{ color: "var(--a)", fontWeight: 700 }}>
                        Browse categories
                      </Link>
                    </p>
                  )}
                </>
              )}
            </div>
          </section>
        </>
      )}

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
          className="fixed right-4 bottom-[74px] lg:bottom-6 z-[90] w-9 h-9 rounded-[5px] border-0 text-white flex items-center justify-center cursor-pointer shadow-lg"
          style={{ background: "linear-gradient(135deg, #4f46e5, #ec4899)" }}
        >
          <FiArrowUp size={17} />
        </button>
      )}
    </div>
  );
};

export default Home;
