import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Rating from "@mui/material/Rating";
import CircularProgress from "@mui/material/CircularProgress";
import { FaRegHeart } from "react-icons/fa";
import { IoMdHeart } from "react-icons/io";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, postData } from "../../utils/api";
import ProductOptionsDialog from "./ProductOptionsDialog";
import "./style.css";

/* ─────────────────────────────────────────────
   Tag / badge logic — Admin selected badge only (top-left)
───────────────────────────────────────────── */
const getProductTag = (product) => {
  const stock = Number(product?.countInStock || 0);
  if (stock <= 0) return { label: "Out of Stock", key: "oos" };

  const rawBadge = typeof product?.badge === "string" ? product.badge.trim() : "";
  if (rawBadge === "Best Seller") return { label: "Best Seller", key: "best" };
  if (rawBadge === "Trending") return { label: "Trending", key: "trend" };
  if (rawBadge === "Zeedaddy Choice") return { label: "Zeedaddy Choice", key: "choice" };
  if (rawBadge === "Sale") return { label: "Sale", key: "sale" };

  return null;
};

const inr = (n) =>
  Number(n || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

/* ─────────────────────────────────────────────
   Shared logic (grid + list dono use karte hain)
───────────────────────────────────────────── */
const OPTION_KEYS = ["size", "weight", "RAM", "colorOptions", "productOptions"];

const getCardImages = (item) => {
  const raw = [];
  if (typeof item?.coverImage === "string" && item.coverImage.trim()) {
    raw.push(item.coverImage.trim());
  }
  if (Array.isArray(item?.images)) {
    item.images.forEach((img) => {
      if (typeof img === "string" && img.trim()) raw.push(img.trim());
    });
  }
  if (Array.isArray(item?.colorOptions)) {
    item.colorOptions.forEach((color) => {
      if (Array.isArray(color?.images)) {
        color.images.forEach((img) => {
          if (typeof img === "string" && img.trim()) raw.push(img.trim());
        });
      }
    });
  }
  return Array.from(new Set(raw));
};

const useProductCard = (item) => {
  const context = useAppContext();
  const location = useLocation();
  const [inWishlist, setInWishlist] = useState(false);
  const [wishLoading, setWishLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const cardImages = useMemo(() => getCardImages(item), [item]);
  const primaryImage = cardImages[0] || item?.images?.[0] || "";

  useEffect(() => {
    if (!hovered || cardImages.length <= 1) {
      setActiveIdx(0);
      return undefined;
    }

    let intervalId = null;
    const startTimer = setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % cardImages.length);
      intervalId = setInterval(() => {
        setActiveIdx((prev) => (prev + 1) % cardImages.length);
      }, 1150);
    }, 500);

    return () => {
      clearTimeout(startTimer);
      if (intervalId) clearInterval(intervalId);
    };
  }, [hovered, cardImages.length]);

  const tag = useMemo(() => getProductTag(item), [item]);
  const isOutOfStock = Number(item?.countInStock || 0) <= 0;
  const hasOptions = OPTION_KEYS.some((k) => {
    if (k === "productOptions") {
      return Array.isArray(item?.productOptions) && item.productOptions.length > 0;
    }
    return Array.isArray(item?.[k]) && item[k].length > 0;
  });

  const url = `/product/${item?._id}${location.pathname === "/search" ? location.search : ""}`;

  useEffect(() => {
    const found = context?.myListData?.some((x) => String(x.productId).includes(item?._id));
    setInWishlist(!!found);
  }, [context?.myListData, item?._id]);

  const toggleWishlist = useCallback(async () => {
    if (!context?.userData) {
      context?.alertBox("error", "Please login to add items to your wishlist");
      return;
    }
    if (wishLoading) return;
    setWishLoading(true);
    try {
      const existing = context?.myListData?.find(
        (x) => String(x.productId) === String(item?._id),
      );
      if (existing?._id) {
        const res = await deleteData(`/api/myList/${existing._id}`);
        if (res?.error === false || res?.success) {
          context?.alertBox("success", res?.message || "Removed from wishlist");
          setInWishlist(false);
          context?.getMyListData();
        } else {
          context?.alertBox("error", res?.message || "Failed to remove from wishlist");
        }
        return;
      }
      const res = await postData("/api/myList/add", {
        productId: item?._id,
        userId: context?.userData?._id,
        productTitle: item?.name,
        image: primaryImage,
        rating: item?.rating,
        price: item?.price,
        oldPrice: item?.oldPrice,
        brand: item?.brand,
        discount: item?.discount,
      });
      if (res?.error === false) {
        context?.alertBox("success", res?.message);
        setInWishlist(true);
        context?.getMyListData();
      } else {
        context?.alertBox("error", res?.message);
      }
    } catch {
      context?.alertBox("error", "Wishlist action failed");
    } finally {
      setWishLoading(false);
    }
  }, [context, item, primaryImage, wishLoading]);

  const addToCart = useCallback(
    async (selected = {}) => {
      setAdding(true);

      // Calculate price based on selected product option
      let finalPrice = item?.price || 0;
      let finalOldPrice = item?.oldPrice || 0;

      if (selected.productOption && Object.keys(selected.productOption).length > 0) {
        const optionName = Object.keys(selected.productOption)[0];
        const selectedValue = selected.productOption[optionName];
        const option = item?.productOptions?.find((opt) => opt.name === optionName);
        if (option) {
          const valueObj = option.values.find((v) => v.value === selectedValue);
          if (valueObj?.price) {
            finalPrice = Number(valueObj.price);
            finalOldPrice = valueObj.mrp && Number(valueObj.mrp) > 0 ? Number(valueObj.mrp) : finalPrice;
          }
        }
      }

      try {
        // Get selected product option details
        let selectedOptionData = null;
        if (selected.productOption && Object.keys(selected.productOption).length > 0) {
          const optionName = Object.keys(selected.productOption)[0];
          const selectedValue = selected.productOption[optionName];
          selectedOptionData = {
            optionName,
            optionValue: selectedValue,
          };
        }

        const res = await postData("/api/cart/add", {
          productId: item?._id,
          productTitle: item?.name,
          image: primaryImage,
          rating: item?.rating,
          price: finalPrice,
          oldPrice: finalOldPrice,
          quantity: 1,
          subTotal: Math.round(finalPrice),
          countInStock: item?.countInStock,
          brand: item?.brand,
          discount: item?.discount,
          // backend field names apne schema ke hisab se adjust karo
          size: selected.size || "",
          weight: selected.weight || "",
          ram: selected.ram || "",
          color: selected.color || "",
          productOption: selectedOptionData || undefined,
        });
        if (res?.error === false) {
          context?.alertBox("success", "Added to cart");
          context?.getCartItems();
          setOptionsOpen(false);
        } else {
          context?.alertBox("error", res?.message || "Failed to add to cart");
        }
      } catch {
        context?.alertBox("error", "Failed to add to cart");
      } finally {
        setAdding(false);
      }
    },
    [context, item, primaryImage],
  );

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return context?.alertBox("error", "Product is out of stock");
    if (!context?.userData) return context?.alertBox("error", "Please login to add items to cart");
    if (hasOptions) return setOptionsOpen(true);
    addToCart();
  };

  return {
    context, url, tag, isOutOfStock, inWishlist, wishLoading, adding,
    optionsOpen, setOptionsOpen, toggleWishlist, addToCart, handleAdd,
    cardImages, activeIdx, setHovered,
  };
};

/* ─────────────────────────────────────────────
   Small building blocks
───────────────────────────────────────────── */
const Media = ({ item, url, tag, isOutOfStock, inWishlist, wishLoading, onWishlist, onQuickView, cardImages, activeIdx }) => (
  <div className="pi__media">
    <Link to={url} state={{ product: item }} className="pi__link" aria-label={item?.name}>
      <div
        className="pi__track"
        style={{ transform: `translateX(-${activeIdx * 100}%)` }}
      >
        {(cardImages?.length ? cardImages : [""]).map((src, idx) => (
          <div className="pi__slide" key={`${idx}-${src}`}>
            <img
              className="pi__img"
              src={src}
              alt={idx === 0 ? (item?.name || "Product") : ""}
              loading={idx === 0 ? "lazy" : "eager"}
            />
          </div>
        ))}
      </div>
    </Link>

    <button
      type="button"
      className={`pi__wishlist ${inWishlist ? "pi__wishlist--on" : ""}`}
      title={inWishlist ? "In Wishlist" : "Add to Wishlist"}
      aria-label={inWishlist ? "In wishlist" : "Add to wishlist"}
      aria-pressed={inWishlist}
      aria-busy={wishLoading}
      disabled={wishLoading}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onWishlist?.();
      }}
    >
      {wishLoading ? (
        <CircularProgress size={13} color="inherit" />
      ) : inWishlist ? (
        <IoMdHeart size={13} />
      ) : (
        <FaRegHeart size={12} />
      )}
    </button>

    {/* Badge: image top-left (admin-assigned only) */}
    {tag && (
      <div className="pi__badges">
        <span className={`pi__badge pi__badge--${tag.key}`}>{tag.label}</span>
      </div>
    )}

    {cardImages?.length > 1 && (
      <div className="pi__dots" aria-hidden="true">
        {cardImages.slice(0, 6).map((_, idx) => (
          <span
            key={idx}
            className={`pi__dot ${idx === activeIdx % Math.min(cardImages.length, 6) ? "pi__dot--active" : ""}`}
          />
        ))}
      </div>
    )}

    {item?.isSponsored && <span className="pi__sponsored">Sponsored</span>}
  </div>
);

const RatingRow = ({ item }) => {
  const reviews = Number(item?.numReviews || 0);
  const value = Number(item?.rating || 0);
  if (reviews <= 0 || value <= 0) {
    return <div className="pi__rating"><span className="pi__rating-count">No ratings yet</span></div>;
  }
  return (
    <div className="pi__rating">
      <span className="pi__rating-chip">{Number.isInteger(value) ? value : value.toFixed(1)} ★</span>
      <Rating value={value} size="small" precision={0.1} readOnly sx={{ fontSize: "13px" }} />
      <span className="pi__rating-count">({reviews} {reviews === 1 ? "review" : "reviews"})</span>
    </div>
  );
};

/* Selling price + MRP + discount */
const Prices = ({ item }) => (
  <div className="pi__prices">
    <span className="pi__price">{inr(item?.price)}</span>
    {item?.oldPrice > item?.price && <span className="pi__old">{inr(item.oldPrice)}</span>}
    {item?.discount > 0 && <span className="pi__save">{item.discount}% OFF</span>}
  </div>
);

/* ─────────────────────────────────────────────
   GRID CARD — default export
───────────────────────────────────────────── */
const ProductItem = ({ item, showRating = true }) => {
  const p = useProductCard(item);

  return (
    <>
      <article
        className={`pi pi--grid ${p.isOutOfStock ? "pi--oos" : ""}`}
        onMouseEnter={() => p.setHovered(true)}
        onMouseLeave={() => p.setHovered(false)}
      >
        <Media
          item={item}
          url={p.url}
          tag={p.tag}
          isOutOfStock={p.isOutOfStock}
          inWishlist={p.inWishlist}
          wishLoading={p.wishLoading}
          onWishlist={p.toggleWishlist}
          onQuickView={() => p.context?.handleOpenProductDetailsModal(true, item)}
          cardImages={p.cardImages}
          activeIdx={p.activeIdx}
        />

        <div className="pi__body">
          {item?.brand && <span className="pi__brand">{item.brand}</span>}

          <Link to={p.url} state={{ product: item }} className="pi__title" title={item?.name}>
            {item?.name}
          </Link>

          {showRating && <RatingRow item={item} />}
          <Prices item={item} />
        </div>
      </article>

      <ProductOptionsDialog
        open={p.optionsOpen}
        onClose={() => p.setOptionsOpen(false)}
        product={item}
        loading={p.adding}
        onConfirm={(selected) => p.addToCart(selected)}
      />
    </>
  );
};

export default ProductItem;

/* ─────────────────────────────────────────────
   LIST VIEW — ProductItemList
───────────────────────────────────────────── */
export const ProductItemList = ({ item }) => {
  const p = useProductCard(item);

  return (
    <>
      <article
        className={`pi pi--list ${p.isOutOfStock ? "pi--oos" : ""}`}
        onMouseEnter={() => p.setHovered(true)}
        onMouseLeave={() => p.setHovered(false)}
      >
        <Media
          item={item}
          url={p.url}
          tag={p.tag}
          isOutOfStock={p.isOutOfStock}
          inWishlist={p.inWishlist}
          wishLoading={p.wishLoading}
          onWishlist={p.toggleWishlist}
          onQuickView={() => p.context?.handleOpenProductDetailsModal(true, item)}
          cardImages={p.cardImages}
          activeIdx={p.activeIdx}
        />

        <div className="pi__body">
          <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
            {item?.brand && <span className="pi__brand">{item.brand}</span>}
            <Link to={p.url} state={{ product: item }} className="pi__title" title={item?.name}>
              {item?.name}
            </Link>
            {item?.description && <p className="pi__desc">{item.description}</p>}
            <RatingRow item={item} />
          </div>

          <div className="pi__foot">
            <Prices item={item} />
          </div>
        </div>
      </article>

      <ProductOptionsDialog
        open={p.optionsOpen}
        onClose={() => p.setOptionsOpen(false)}
        product={item}
        loading={p.adding}
        onConfirm={(selected) => p.addToCart(selected)}
      />
    </>
  );
};