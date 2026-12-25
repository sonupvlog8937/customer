import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { followGoMarketRestaurant, unfollowGoMarketRestaurant } from "../../store/goMarketSlice";
import toast from "react-hot-toast";
import { Breadcrumb, STYLES, img } from "./shared";
import { getOutletBaseMinutes, getOutletDistanceEta } from "../../utils/geoCoords";
import GoMarketRestaurantCatalog from "./GoMarketRestaurantCatalog";
import { setOutletCombinedStatsOverride } from "./reviewHelpers";
import "./outlet-enhanced.css";

const GoMarketRestaurant = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isLogin = useSelector((st) => st.app.isLogin);
  const authChecking = useSelector((st) => st.app.authChecking);
  const userData = useSelector((st) => st.app.userData);

  const queryFromUrl = (searchParams.get("q") || "").trim();
  const isSearchPage = location.pathname.endsWith("/search");

  const [restaurant, setRestaurant] = useState(null);
  const [followBusy, setFollowBusy] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    if (!restaurant?._id) return;
    setOutletCombinedStatsOverride(restaurant._id, {
      rating: restaurant.rating ?? 0,
      reviewCount: restaurant.reviewCount ?? restaurant.totalReviews ?? 0,
      outletAverageRating: restaurant.outletAverageRating ?? 0,
      outletReviewCount: restaurant.outletReviewCount ?? 0,
      productAverageRating: restaurant.productAverageRating ?? 0,
      productReviewCount: restaurant.productReviewCount ?? 0,
    });
  }, [restaurant?._id, restaurant?.rating, restaurant?.reviewCount, restaurant?.totalReviews, restaurant?.outletAverageRating, restaurant?.outletReviewCount, restaurant?.productAverageRating, restaurant?.productReviewCount]);

  useEffect(() => {
    if (!authChecking && !isLogin) {
      navigate("/login", {
        replace: true,
        state: { from: `${location.pathname}${location.search}` },
      });
    }
  }, [authChecking, isLogin, navigate, location.pathname, location.search]);

  useEffect(() => {
    setRestaurant(null);
    setDescExpanded(false);
  }, [id]);

  const handleFollowToggle = async () => {
    if (!isLogin) {
      toast.error("Please login to follow");
      navigate("/login");
      return;
    }
    if (!restaurant?._id) return;
    setFollowBusy(true);
    try {
      const action = restaurant.isFollowing ? unfollowGoMarketRestaurant : followGoMarketRestaurant;
      const res = await dispatch(action(restaurant._id)).unwrap();
      const data = res?.data || res;
      setRestaurant((r) => ({
        ...r,
        isFollowing: data?.isFollowing ?? !r.isFollowing,
        followerCount: data?.followerCount ?? r.followerCount,
      }));
      toast.success(restaurant.isFollowing ? "Unfollowed" : `Following ${restaurant.restaurantName}`);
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
          title: restaurant?.restaurantName || "Go Market Restaurant",
          text: `Order from ${restaurant?.restaurantName || "this restaurant"} on ZeeDaddy Go Market!`,
          url,
        });
        return;
      }
    } catch { /* fallback to clipboard */ }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Restaurant link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const marketId = restaurant?.marketId?._id || restaurant?.marketId;
  const combinedRating = Number(restaurant?.rating ?? 0);
  const combinedReviewCount = Number(restaurant?.reviewCount ?? restaurant?.totalReviews ?? 0);
  const productReviewCount = Number(restaurant?.productReviewCount ?? 0);
  const reviewTooltip =
    productReviewCount > 0
      ? `${productReviewCount} dish review${productReviewCount === 1 ? "" : "s"}`
      : "Based on dish reviews";
  const userCoords = userData?.goMarketLocation?.coordinates;
  const isClosed = restaurant && restaurant.isOpen === false;

  const { distanceDisplay, estimatedTime } = getOutletDistanceEta({
    userLat: userCoords?.[1] ?? null,
    userLng: userCoords?.[0] ?? null,
    shopLat: restaurant?.latitude,
    shopLng: restaurant?.longitude,
    marketLat: restaurant?.marketId?.latitude,
    marketLng: restaurant?.marketId?.longitude,
    baseMinutes: getOutletBaseMinutes("restaurant"),
  });

  const restLat = Number(restaurant?.latitude || restaurant?.marketId?.latitude);
  const restLng = Number(restaurant?.longitude || restaurant?.marketId?.longitude);
  const mapsUrl = Number.isFinite(restLat) && Number.isFinite(restLng) && restLat !== 0 && restLng !== 0
    ? `https://www.google.com/maps/dir/?api=1&destination=${restLat},${restLng}`
    : null;

  return (
    <div className="gmp-root gmo-page">
      <style>{STYLES}</style>

      {/* ── Hero Header (Hydrated from single primary catalog request!) ── */}
      {!restaurant ? (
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
              src={img(restaurant.restaurantBanner)}
              className={`gmo-hero__banner${isClosed ? " is-closed" : ""}`}
              alt={restaurant.restaurantName}
            />
            <div className="gmo-hero__scrim" />
            <div className="gmo-hero__top-badges">
              <div>
                {restaurant.isSponsored && (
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
              <img
                src={img(restaurant.restaurantLogo)}
                className="gmo-hero__logo"
                alt={restaurant.restaurantName}
              />
            </div>

            <div className="gmo-hero__body">
              <Breadcrumb
                items={[
                  { to: "/go-market", label: "Go Market" },
                  ...(marketId
                    ? [{ to: `/go-market/market/${marketId}`, label: restaurant.marketId?.name || "Market" }]
                    : []),
                  { to: `/go-market/restaurant/${id}`, label: restaurant.restaurantName },
                  ...(isSearchPage ? [{ label: queryFromUrl ? `Search: ${queryFromUrl}` : "Search" }] : []),
                ]}
              />
              <h1 className="gmo-hero__title">{restaurant.restaurantName}</h1>

              <div className="gmo-hero__stats">
                {restaurant.address && (
                  <span className="gmo-stat-chip gmo-stat-chip--addr">📍 {restaurant.address}</span>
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
                  ❤️ {restaurant.followerCount ?? 0} followers
                </span>
                <span className="gmo-stat-chip gmo-stat-chip--blue" title={reviewTooltip}>
                  💬 {combinedReviewCount} reviews
                </span>
                <span className="gmo-stat-chip gmo-stat-chip--teal">
                  🍽️ {restaurant.totalItems || 0} dishes
                </span>
              </div>

              {restaurant.description && (
                <div>
                  <p className={`gmo-hero__desc${descExpanded ? "" : " is-clamped"}`}>
                    {restaurant.description}
                  </p>
                  {restaurant.description.length > 120 && (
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
                  className={`gmo-action-btn ${restaurant.isFollowing ? "gmo-action-btn--following" : "gmo-action-btn--restaurant"}`}
                  disabled={followBusy}
                  aria-busy={followBusy}
                  onClick={handleFollowToggle}
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 156 }}
                >
                  {followBusy ? (
                    <span className="gmo-spin--current" aria-hidden="true" />
                  ) : restaurant.isFollowing ? (
                    "✓ Following"
                  ) : (
                    "❤️ Follow Restaurant"
                  )}
                </button>
                <button type="button" className="gmo-action-btn" onClick={handleShare}>
                  🔗 Share
                </button>
                {restaurant.ownerId?.mobile && (
                  <a className="gmo-action-btn" href={`tel:${restaurant.ownerId.mobile}`}>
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
            ⚠️ This restaurant is currently closed. You can browse dishes and save favorites to your wishlist.
          </div>
        </div>
      )}

      <div className="gmp-container">
        <GoMarketRestaurantCatalog
          restaurantId={id}
          searchMode={isSearchPage}
          initialQuery={queryFromUrl}
          onRestaurant={setRestaurant}
        />
      </div>
    </div>
  );
};

export default GoMarketRestaurant;
