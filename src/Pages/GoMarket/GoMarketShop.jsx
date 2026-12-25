import React, { useEffect, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { followGoMarketShop, unfollowGoMarketShop } from "../../store/goMarketSlice";
import toast from "react-hot-toast";
import { Breadcrumb, STYLES, img } from "./shared";
import GoMarketShopCatalog from "./GoMarketShopCatalog";
import { setOutletCombinedStatsOverride } from "./reviewHelpers";
import { getOutletBaseMinutes, getOutletDistanceEta } from "../../utils/geoCoords";
import "./outlet-enhanced.css";

const GoMarketShop = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isLogin = useSelector((s) => s.app.isLogin);
  const authChecking = useSelector((s) => s.app.authChecking);
  const userData = useSelector((s) => s.app.userData);
  const [shop, setShop] = useState(null);
  const [followBusy, setFollowBusy] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    if (!shop?._id) return;
    setOutletCombinedStatsOverride(shop._id, {
      rating: shop.rating ?? 0,
      reviewCount: shop.reviewCount ?? shop.totalReviews ?? 0,
      outletAverageRating: shop.outletAverageRating ?? 0,
      outletReviewCount: shop.outletReviewCount ?? 0,
      productAverageRating: shop.productAverageRating ?? 0,
      productReviewCount: shop.productReviewCount ?? 0,
    });
  }, [shop?._id, shop?.rating, shop?.reviewCount, shop?.totalReviews, shop?.outletAverageRating, shop?.outletReviewCount, shop?.productAverageRating, shop?.productReviewCount]);

  useEffect(() => {
    if (!authChecking && !isLogin) {
      navigate("/login", {
        replace: true,
        state: { from: `${location.pathname}${location.search}` },
      });
    }
  }, [authChecking, isLogin, navigate, location.pathname, location.search]);

  // Reset shop details cleanly when navigating between shops
  useEffect(() => {
    setShop(null);
    setDescExpanded(false);
  }, [id]);

  const handleFollowToggle = async () => {
    if (!isLogin) {
      toast.error("Please login to follow");
      navigate("/login");
      return;
    }
    if (!shop?._id) return;
    setFollowBusy(true);
    try {
      const action = shop.isFollowing ? unfollowGoMarketShop : followGoMarketShop;
      const res = await dispatch(action(shop._id)).unwrap();
      const data = res?.data || res;
      setShop((s) => ({
        ...s,
        isFollowing: data?.isFollowing ?? !s.isFollowing,
        followerCount: data?.followerCount ?? s.followerCount,
      }));
      toast.success(shop.isFollowing ? "Unfollowed" : `Following ${shop.shopName}`);
    } catch {
      toast.error("Could not update follow");
    } finally {
      setFollowBusy(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: shop?.shopName || "Go Market Shop",
          text: `Shop from ${shop?.shopName || "this store"} on ZeeDaddy Go Market!`,
          url,
        });
        return;
      }
    } catch { /* fallback to clipboard */ }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Shop link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const marketId = shop?.marketId?._id || shop?.marketId;
  const followerCount = shop?.followerCount ?? 0;
  const combinedRating = Number(shop?.rating ?? 0);
  const combinedReviewCount = Number(shop?.reviewCount ?? shop?.totalReviews ?? 0);
  const productReviewCount = Number(shop?.productReviewCount ?? 0);
  const reviewTooltip =
    productReviewCount > 0
      ? `${productReviewCount} product review${productReviewCount === 1 ? "" : "s"}`
      : "Based on product reviews";
  const userCoords = userData?.goMarketLocation?.coordinates;
  const isClosed = shop && shop.isOpen === false;

  const { distanceDisplay, estimatedTime } = getOutletDistanceEta({
    userLat: userCoords?.[1] ?? null,
    userLng: userCoords?.[0] ?? null,
    shopLat: shop?.latitude,
    shopLng: shop?.longitude,
    marketLat: shop?.marketId?.latitude,
    marketLng: shop?.marketId?.longitude,
    baseMinutes: getOutletBaseMinutes("grocery"),
  });

  const shopLat = Number(shop?.latitude || shop?.marketId?.latitude);
  const shopLng = Number(shop?.longitude || shop?.marketId?.longitude);
  const mapsUrl = Number.isFinite(shopLat) && Number.isFinite(shopLng) && shopLat !== 0 && shopLng !== 0
    ? `https://www.google.com/maps/dir/?api=1&destination=${shopLat},${shopLng}`
    : null;

  return (
    <div className="gmp-root gmo-page">
      <style>{STYLES}</style>

      {/* ── Hero Header (Hydrated from single primary catalog request!) ── */}
      {!shop ? (
        <div className="gmo-hero">
          <div className="gmo-hero__rainbow" />
          <div className="gmo-skel" style={{ height: 220, borderRadius: 0 }} />
          <div className="gmo-hero__content" style={{ paddingTop: 14 }}>
            <div className="gmo-hero__logo-wrap">
              <div className="gmo-skel" style={{ width: 96, height: 96, borderRadius: 12, border: "4px solid #fff" }} />
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, paddingTop: 6 }}>
              <div className="gmo-skel" style={{ height: 28, width: "45%" }} />
              <div className="gmo-skel" style={{ height: 20, width: "70%" }} />
              <div className="gmo-skel" style={{ height: 34, width: 260 }} />
            </div>
          </div>
        </div>
      ) : (
        <section className="gmo-hero">
          <div className="gmo-hero__rainbow" />
          <div className="gmo-hero__banner-wrap">
            <img
              src={img(shop.shopBanner)}
              className={`gmo-hero__banner${isClosed ? " is-closed" : ""}`}
              alt={shop.shopName}
            />
            <div className="gmo-hero__scrim" />
            <div className="gmo-hero__top-badges">
              <div>
                {shop.isSponsored && (
                  <span className="gmo-badge gmo-badge--sponsored">⭐ Sponsored</span>
                )}
              </div>
              <span className={`gmo-badge ${isClosed ? "gmo-badge--closed" : "gmo-badge--open"}`}>
                {isClosed ? "Closed" : "● Open Now"}
              </span>
            </div>
          </div>

          <div className="gmo-hero__content">
            <div className="gmo-hero__logo-wrap">
              <img src={img(shop.shopLogo)} className="gmo-hero__logo" alt={shop.shopName} />
            </div>

            <div className="gmo-hero__body">
              <Breadcrumb
                items={[
                  { to: "/go-market", label: "Go Market" },
                  ...(marketId
                    ? [{ to: `/go-market/market/${marketId}`, label: shop.marketId?.name || "Market" }]
                    : []),
                  { label: shop.shopName },
                ]}
              />
              <h1 className="gmo-hero__title">{shop.shopName}</h1>

              <div className="gmo-hero__stats">
                {shop.address && (
                  <span className="gmo-stat-chip gmo-stat-chip--addr">📍 {shop.address}</span>
                )}
                {distanceDisplay && (
                  <span className="gmo-stat-chip gmo-stat-chip--eta">
                    📍 {distanceDisplay}{estimatedTime ? ` · 🕐 ${estimatedTime} min` : ""}
                  </span>
                )}
                <span className="gmo-stat-chip gmo-stat-chip--star" title={reviewTooltip}>
                  ⭐ {combinedRating.toFixed(1)} rating
                </span>
                <span className="gmo-stat-chip gmo-stat-chip--pink">
                  ❤️ {followerCount} followers
                </span>
                <span className="gmo-stat-chip gmo-stat-chip--blue" title={reviewTooltip}>
                  💬 {combinedReviewCount} reviews
                </span>
                <span className="gmo-stat-chip gmo-stat-chip--teal">
                  📦 {shop.totalProducts || 0} products
                </span>
              </div>

              {shop.description && (
                <div>
                  <p className={`gmo-hero__desc${descExpanded ? "" : " is-clamped"}`}>
                    {shop.description}
                  </p>
                  {shop.description.length > 120 && (
                    <button
                      type="button"
                      className="gmo-readmore"
                      onClick={() => setDescExpanded((p) => !p)}
                    >
                      {descExpanded ? "Show less" : "Read more"}
                    </button>
                  )}
                </div>
              )}

              <div className="gmo-hero__actions">
                <button
                  type="button"
                  className={`gmo-action-btn ${shop.isFollowing ? "gmo-action-btn--following" : "gmo-action-btn--primary"}`}
                  disabled={followBusy}
                  aria-busy={followBusy}
                  onClick={handleFollowToggle}
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 128 }}
                >
                  {followBusy ? (
                    <span className="gmo-spin--current" aria-hidden="true" />
                  ) : shop.isFollowing ? (
                    "✓ Following"
                  ) : (
                    "❤️ Follow Shop"
                  )}
                </button>
                <button type="button" className="gmo-action-btn" onClick={handleShare}>
                  🔗 Share
                </button>
                {shop.ownerId?.mobile && (
                  <a className="gmo-action-btn" href={`tel:${shop.ownerId.mobile}`}>
                    📞 Call
                  </a>
                )}
                {mapsUrl && (
                  <a className="gmo-action-btn" href={mapsUrl} target="_blank" rel="noreferrer">
                    🗺️ Directions
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {isClosed && (
        <div className="gmp-container">
          <div className="gmo-closed-alert">
            ⚠️ This shop is currently closed. You can browse products and save them to your wishlist, or follow to check back later.
          </div>
        </div>
      )}

      <div className="gmp-container">
        <GoMarketShopCatalog shopId={id} onShop={setShop} />
      </div>
    </div>
  );
};

export default GoMarketShop;
