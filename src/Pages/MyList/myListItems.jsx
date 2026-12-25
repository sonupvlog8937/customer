import React, { useState } from "react";
import { Link } from "react-router-dom";
import Rating from "@mui/material/Rating";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoCloseSharp,
  IoCartOutline,
  IoCheckmarkCircle,
  IoArrowForward,
} from "react-icons/io5";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, postData } from "../../utils/api";
import "../../components/ProductItem/style.css";

const inr = (n) =>
  Number(n || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const getWishlistTag = (item) => {
  if (item?.countInStock !== undefined && Number(item.countInStock) <= 0) {
    return { label: "Out of Stock", key: "oos" };
  }
  const rawBadge = typeof item?.badge === "string" ? item.badge.trim() : "";
  if (!rawBadge) return null;
  const normalized = rawBadge.toLowerCase();
  if (normalized === "best seller") return { label: rawBadge, key: "best" };
  if (normalized === "trending") return { label: rawBadge, key: "trend" };
  if (normalized === "zeedaddy choice") return { label: rawBadge, key: "choice" };
  if (normalized === "sale") return { label: rawBadge, key: "sale" };
  return { label: rawBadge, key: "best" };
};

const MyListItems = ({ item, view = "grid", isInCart = false }) => {
  const context = useAppContext();
  const [busyAction, setBusyAction] = useState(""); // "remove" | "move"

  const unitPrice = Number(item?.price || 0);
  const unitOldPrice = Number(item?.oldPrice || 0);
  const discountPct = Number(item?.discount || 0);
  const ratingVal = Number(item?.rating || 0);
  const numReviews = Number(item?.numReviews || 0);
  const isOutOfStock = item?.countInStock !== undefined && Number(item.countInStock) <= 0;
  const tag = getWishlistTag(item);

  const removeItem = async () => {
    if (!item?._id || busyAction) return;
    setBusyAction("remove");
    try {
      const res = await deleteData(`/api/myList/${item._id}`);
      const responseData = res?.data || res;
      if (responseData?.error === false && responseData?.success === true) {
        context?.alertBox("success", responseData?.message || "Removed from Wishlist");
        await context?.getMyListData();
      } else {
        context?.alertBox("error", responseData?.message || "Failed to remove item");
      }
    } catch (error) {
      context?.alertBox("error", "Failed to remove item");
      console.error("Error removing wishlist item:", error);
    } finally {
      setBusyAction("");
    }
  };

  const handleMoveToCart = async () => {
    if (!item?._id || busyAction) return;
    setBusyAction("move");
    try {
      const addRes = await postData("/api/cart/add", {
        productTitle: item.productTitle,
        image: item.image,
        rating: ratingVal,
        price: unitPrice,
        oldPrice: unitOldPrice || unitPrice,
        discount: discountPct,
        quantity: 1,
        subTotal: unitPrice,
        productId: item.productId,
        countInStock: item?.countInStock !== undefined ? Number(item.countInStock) : 10,
        brand: item.brand || "",
        size: item.size || "",
        weight: item.weight || "",
        ram: item.ram || "",
        color: item.color || "",
        colorCode: item.colorCode || "",
        selectedOptions: item.selectedOptions || {},
      });

      const alreadyInCart = String(addRes?.message || "").toLowerCase().includes("already");
      if (addRes?.error === false || alreadyInCart) {
        await deleteData(`/api/myList/${item._id}`);
        context?.alertBox(
          "success",
          alreadyInCart ? "Item is already in your Cart" : "Moved to Cart!",
        );
        await Promise.all([context?.getCartItems(), context?.getMyListData()]);
      } else {
        context?.alertBox("error", addRes?.message || "Could not move item to Cart");
      }
    } catch {
      context?.alertBox("error", "Could not move item to Cart");
    } finally {
      setBusyAction("");
    }
  };

  const variants = [
    item?.size ? { label: item.size } : null,
    item?.color ? { label: item.color, code: item.colorCode } : null,
    item?.weight ? { label: item.weight } : null,
    item?.ram ? { label: item.ram } : null,
  ].filter(Boolean);

  const productUrl = `/product/${item?.productId}`;

  return (
    <article
      className={`pi ${view === "list" ? "pi--list" : "pi--grid"} ${isOutOfStock ? "pi--oos" : ""} zw-pi-card ${busyAction ? "is-busy" : ""}`}
    >
      {/* Media — matches Home ProductItem (top-left dynamic badge, no duplicate % OFF) */}
      <div className="pi__media">
        <Link to={productUrl} className="pi__link" aria-label={item?.productTitle}>
          <div className="pi__track">
            <div className="pi__slide">
              <img
                className="pi__img"
                src={item?.image}
                alt={item?.productTitle || "Product"}
                loading="lazy"
              />
            </div>
          </div>
        </Link>

        {tag && (
          <div className="pi__badges">
            <span className={`pi__badge pi__badge--${tag.key}`}>{tag.label}</span>
          </div>
        )}

        {item?.isSponsored && <span className="pi__sponsored">Sponsored</span>}

        <button
          type="button"
          className="pi__wishlist zw-pi-remove"
          onClick={removeItem}
          disabled={Boolean(busyAction)}
          aria-label="Remove from wishlist"
          title="Remove"
        >
          {busyAction === "remove" ? (
            <CircularProgress size={12} color="inherit" />
          ) : (
            <IoCloseSharp size={14} />
          )}
        </button>
      </div>

      {/* Body — matches Home ProductItem */}
      <div className="pi__body">
        {item?.brand && <span className="pi__brand">{item.brand}</span>}

        <Link to={productUrl} className="pi__title" title={item?.productTitle}>
          {item?.productTitle}
        </Link>

        {/* Rating row matching Home ProductItem */}
        <div className="pi__rating">
          {ratingVal > 0 ? (
            <>
              <span className="pi__rating-chip">
                {Number.isInteger(ratingVal) ? ratingVal : ratingVal.toFixed(1)} ★
              </span>
              <Rating
                value={ratingVal}
                size="small"
                precision={0.1}
                readOnly
                sx={{ fontSize: "13px" }}
              />
              {numReviews > 0 && (
                <span className="pi__rating-count">
                  ({numReviews} {numReviews === 1 ? "review" : "reviews"})
                </span>
              )}
            </>
          ) : (
            <span className="pi__rating-count">No ratings yet</span>
          )}
        </div>

        {/* Optional compact variant pills */}
        {variants.length > 0 && (
          <div className="zw-variant-row">
            {variants.map((v, idx) => (
              <span className="zw-var-pill" key={`${v.label}-${idx}`}>
                {v.code && <span className="zw-color-dot" style={{ background: v.code }} />}
                {v.label}
              </span>
            ))}
          </div>
        )}

        {/* Prices — SINGLE discount pill matching Home ProductItem */}
        <div className="pi__prices">
          <span className="pi__price">{inr(unitPrice)}</span>
          {unitOldPrice > unitPrice && <span className="pi__old">{inr(unitOldPrice)}</span>}
          {discountPct > 0 && <span className="pi__save">{discountPct}% OFF</span>}
        </div>

        {/* Compact CTA */}
        <div className="zw-card-cta-wrap">
          {isInCart ? (
            <Link to="/cart" className="zw-in-cart-btn">
              <IoCheckmarkCircle size={13} />
              <span>In Cart • View</span>
              <IoArrowForward size={12} />
            </Link>
          ) : (
            <button
              type="button"
              className="zw-move-btn"
              onClick={handleMoveToCart}
              disabled={Boolean(busyAction) || isOutOfStock}
            >
              {busyAction === "move" ? (
                <>
                  <CircularProgress size={12} color="inherit" />
                  <span>Moving...</span>
                </>
              ) : isOutOfStock ? (
                <span>Out of Stock</span>
              ) : (
                <>
                  <IoCartOutline size={14} />
                  <span>Move to Cart</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default MyListItems;
