import React, { useEffect, useMemo, useState, useRef, useCallback } from "react";
import Rating from "@mui/material/Rating";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, postData } from "../../utils/api";
import { Link, useNavigate } from "react-router-dom";
import { MdOutlineShoppingCart } from "react-icons/md";
import { FaRegHeart, FaCheckDouble, FaWhatsapp, FaFacebookF, FaTelegramPlane, FaStar } from "react-icons/fa";
import { IoMdHeart } from "react-icons/io";
import { IoGitCompareOutline, IoShareSocialOutline } from "react-icons/io5";
import { BsTwitterX } from "react-icons/bs";
import {
  FiCheck,
  FiCopy,
  FiLayers,
  FiMapPin,
  FiMinus,
  FiPlus,
  FiRefreshCw,
  FiShield,
  FiTruck,
  FiX,
  FiZap,
  FiAlertCircle,
  FiClock,
  FiAward,
} from "react-icons/fi";
import toast from "react-hot-toast";

const PINCODE_KEY = "zd_last_pincode";
const COMPARE_KEY = "zd_compare_products_v1";
const MAX_COMPARE = 4;

const readCompareList = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x) => x && x._id).slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
};

const writeCompareList = (list) => {
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(list.slice(0, MAX_COMPARE)));
  } catch {
    // ignore storage errors
  }
};

const formatDateIST = (offsetDays) =>
  new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Kolkata",
  });

const getPrimaryImg = (product, variantImgs = []) => {
  if (Array.isArray(variantImgs) && variantImgs[0]) return variantImgs[0];
  if (typeof product?.coverImage === "string" && product.coverImage.trim()) return product.coverImage.trim();
  if (Array.isArray(product?.images) && product.images[0]) return product.images[0];
  return "";
};

const globalStyles = `
  .pdc-wrap {
    font-family: 'DM Sans', 'Outfit', system-ui, sans-serif;
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: #0f172a;
  }
  .pdc-wrap * { box-sizing: border-box; }

  @keyframes pdc-pop {
    0%   { transform: scale(1); }
    40%  { transform: scale(1.25); }
    100% { transform: scale(1); }
  }
  @keyframes pdc-fadeUp {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* ── Top Meta Pills ── */
  .pdc-meta-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
  }
  .pdc-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3.5px 10px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    border: 1px solid transparent;
  }
  .pdc-pill.brand {
    background: linear-gradient(135deg, #0f172a, #312e81);
    color: #ffffff;
  }
  .pdc-pill.instock {
    background: #ecfdf5;
    border-color: #a7f3d0;
    color: #047857;
  }
  .pdc-pill.lowstock {
    background: #fffbeb;
    border-color: #fde68a;
    color: #b45309;
  }
  .pdc-pill.oos {
    background: #fef2f2;
    border-color: #fecaca;
    color: #b91c1c;
  }
  .pdc-pill.cat {
    background: #eef2ff;
    border-color: #c7d2fe;
    color: #3730a3;
    text-transform: none;
  }
  .pdc-title {
    margin: 0;
    font-size: clamp(19px, 2.3vw, 25px);
    font-weight: 800;
    color: #0f172a;
    line-height: 1.28;
    letter-spacing: -0.02em;
  }

  /* ── Rating & SKU Row ── */
  .pdc-rating-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  .pdc-rating-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 5px;
    background: #fffbeb;
    border: 1px solid #fde68a;
    color: #92400e;
    font-size: 12px;
    font-weight: 800;
    cursor: pointer;
    transition: transform 0.14s ease, border-color 0.14s ease;
  }
  .pdc-rating-pill:hover { border-color: #f59e0b; transform: translateY(-1px); }
  .pdc-link-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 5px;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    color: #334155;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .pdc-link-chip:hover { background: #eef2ff; border-color: #a5b4fc; color: #3730a3; }
  .pdc-sku { font-size: 11.5px; color: #64748b; font-weight: 600; margin-left: auto; }
  @media (max-width: 639px) { .pdc-sku { margin-left: 0; } }

  /* ── Gradient Price Box ── */
  .pdc-price-box {
    position: relative;
    overflow: hidden;
    border-radius: 6px;
    border: 1px solid #c7d2fe;
    background: linear-gradient(135deg, #eef2ff 0%, #fdf2f8 52%, #fffbeb 100%);
    padding: 15px 16px;
  }
  .pdc-price-main {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 10px;
  }
  .pdc-price-now {
    font-size: clamp(27px, 3vw, 33px);
    font-weight: 800;
    color: #0f172a;
    line-height: 1;
    letter-spacing: -0.03em;
  }
  .pdc-price-mrp {
    font-size: 16px;
    color: #64748b;
    text-decoration: line-through;
    font-weight: 600;
  }
  .pdc-discount-badge {
    padding: 4px 10px;
    border-radius: 4px;
    background: linear-gradient(135deg, #10b981, #059669);
    color: #ffffff;
    font-size: 12px;
    font-weight: 800;
    box-shadow: 0 4px 12px -4px rgba(16, 185, 129, 0.55);
  }
  .pdc-save-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }
  .pdc-save-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 9px;
    border-radius: 4px;
    background: #ecfdf5;
    border: 1px solid #a7f3d0;
    color: #047857;
    font-size: 11.5px;
    font-weight: 800;
  }
  .pdc-tax-note {
    font-size: 11.5px;
    color: #475569;
    font-weight: 600;
  }

  /* ── Description ── */
  .pdc-desc {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.65;
    color: #475569;
  }
  .pdc-desc-toggle {
    background: none;
    border: none;
    padding: 0;
    margin-top: 4px;
    color: #4f46e5;
    font-size: 12px;
    font-weight: 800;
    cursor: pointer;
  }

  /* ── Divider ── */
  .pdc-divider { height: 1px; background: #e2e8f0; margin: 2px 0; }

  /* ── Variants ── */
  .pdc-var-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    gap: 8px;
  }
  .pdc-label {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #475569;
  }
  .pdc-label strong { color: #0f172a; text-transform: none; letter-spacing: 0; }
  .pdc-var-row { display: flex; flex-wrap: wrap; gap: 8px; }
  .pdc-vbtn {
    min-width: 52px;
    height: 38px;
    padding: 0 13px;
    border-radius: 5px;
    border: 1.5px solid #cbd5e1;
    background: #ffffff;
    color: #1e293b;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.16s ease;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .pdc-vbtn:hover { border-color: #4f46e5; transform: translateY(-1px); }
  .pdc-vbtn.active {
    background: linear-gradient(135deg, #0f172a, #312e81);
    border-color: transparent;
    color: #ffffff;
    box-shadow: 0 6px 16px -6px rgba(49, 46, 129, 0.55);
  }
  .pdc-vbtn.error { border-color: #ef4444; background: #fef2f2; color: #b91c1c; }

  .pdc-opt-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    min-width: 102px;
    padding: 8px 12px;
    border-radius: 5px;
    border: 1.5px solid #cbd5e1;
    background: #ffffff;
    cursor: pointer;
    transition: all 0.16s ease;
    text-align: left;
  }
  .pdc-opt-card:hover { border-color: #4f46e5; transform: translateY(-1px); }
  .pdc-opt-card.active {
    background: linear-gradient(135deg, #0f172a, #312e81);
    border-color: transparent;
    color: #ffffff;
    box-shadow: 0 6px 16px -6px rgba(49, 46, 129, 0.55);
  }
  .pdc-opt-card.error { border-color: #ef4444; background: #fef2f2; }

  .pdc-color-card {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 10px 5px 5px;
    border-radius: 6px;
    border: 1.5px solid #cbd5e1;
    background: #ffffff;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .pdc-color-card:hover { border-color: #6366f1; transform: translateY(-1px); }
  .pdc-color-card.active {
    border-color: #4f46e5;
    background: #eef2ff;
    box-shadow: 0 6px 14px -8px rgba(79, 70, 229, 0.55);
  }
  .pdc-color-card img {
    width: 36px;
    height: 36px;
    border-radius: 4px;
    object-fit: cover;
    display: block;
  }

  .pdc-err-msg {
    margin: 6px 0 0;
    font-size: 12px;
    font-weight: 700;
    color: #dc2626;
    display: flex;
    align-items: center;
    gap: 5px;
    animation: pdc-fadeUp 0.2s ease;
  }

  /* ── Quantity Stepper ── */
  .pdc-qty-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
  }
  .pdc-qty-ctrl {
    display: inline-flex;
    align-items: center;
    border: 1.5px solid #cbd5e1;
    border-radius: 5px;
    background: #ffffff;
    overflow: hidden;
  }
  .pdc-qty-btn {
    width: 36px;
    height: 36px;
    border: none;
    background: #f8fafc;
    color: #0f172a;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.14s ease;
  }
  .pdc-qty-btn:hover:not(:disabled) { background: #eef2ff; color: #4f46e5; }
  .pdc-qty-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .pdc-qty-val {
    min-width: 40px;
    text-align: center;
    font-size: 14px;
    font-weight: 800;
    color: #0f172a;
  }
  .pdc-subtotal-pill {
    padding: 5px 11px;
    border-radius: 5px;
    background: #eef2ff;
    border: 1px solid #c7d2fe;
    color: #3730a3;
    font-size: 12.5px;
    font-weight: 800;
  }

  /* ── Primary CTAs ── */
  .pdc-cta-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .pdc-btn-cart,
  .pdc-btn-buy {
    height: 48px;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    cursor: pointer;
    transition: transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease;
    border: none;
    padding: 0 12px;
    white-space: nowrap;
  }
  .pdc-btn-cart {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #ffffff;
    box-shadow: 0 10px 20px -10px rgba(79, 70, 229, 0.72);
  }
  .pdc-btn-cart.added {
    background: linear-gradient(135deg, #10b981, #059669);
    box-shadow: 0 10px 20px -10px rgba(16, 185, 129, 0.72);
  }
  .pdc-btn-buy {
    background: linear-gradient(135deg, #f97316, #ec4899);
    color: #ffffff;
    box-shadow: 0 10px 20px -10px rgba(236, 72, 153, 0.72);
  }
  .pdc-btn-cart:hover:not(:disabled),
  .pdc-btn-buy:hover:not(:disabled) {
    transform: translateY(-1px);
  }
  .pdc-btn-cart:disabled,
  .pdc-btn-buy:disabled {
    background: #cbd5e1;
    color: #475569;
    box-shadow: none;
    cursor: not-allowed;
  }

  /* ── Wishlist + Compare ── */
  .pdc-sec-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .pdc-btn-sec {
    height: 42px;
    border-radius: 5px;
    border: 1.5px solid #e2e8f0;
    background: #f8fafc;
    color: #334155;
    font-size: 13px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .pdc-btn-sec:hover:not(:disabled) { border-color: #cbd5e1; background: #ffffff; transform: translateY(-1px); }
  .pdc-btn-sec.wish-on { background: #fff1f2; border-color: #fda4af; color: #e11d48; }
  .pdc-btn-sec.cmp-on { background: #eef2ff; border-color: #a5b4fc; color: #4338ca; }
  .pdc-heart-pop { animation: pdc-pop 0.35s ease; }

  /* ── Pincode Checker ── */
  .pdc-delivery-card {
    border-radius: 6px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    padding: 13px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .pdc-delivery-banner {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 11px;
    border-radius: 5px;
    background: linear-gradient(135deg, #ecfdf5, #f0f9ff);
    border: 1px solid #a7f3d0;
    font-size: 12.5px;
    color: #065f46;
  }
  .pdc-pin-row { display: flex; gap: 8px; }
  .pdc-pin-input {
    flex: 1;
    height: 38px;
    padding: 0 12px;
    border-radius: 5px;
    border: 1.5px solid #cbd5e1;
    background: #ffffff;
    font-size: 13px;
    color: #0f172a;
    outline: none;
  }
  .pdc-pin-input:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12); }
  .pdc-pin-btn {
    height: 38px;
    padding: 0 16px;
    border-radius: 5px;
    border: none;
    background: #0f172a;
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .pdc-pin-btn:disabled { opacity: 0.6; cursor: not-allowed; }
  .pdc-pin-msg {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    display: flex;
    align-items: flex-start;
    gap: 6px;
    animation: pdc-fadeUp 0.2s ease;
  }
  .pdc-pin-msg.ok { color: #047857; }
  .pdc-pin-msg.err { color: #b91c1c; }

  /* ── Trust 4-Card Grid ── */
  .pdc-trust-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  @media (min-width: 640px) {
    .pdc-trust-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
  .pdc-trust-item {
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 10px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 5px;
    background: #ffffff;
    transition: transform 0.16s ease, box-shadow 0.16s ease;
  }
  .pdc-trust-item:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 18px -12px rgba(15, 23, 42, 0.25);
  }
  .pdc-trust-ico {
    width: 32px;
    height: 32px;
    border-radius: 5px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .pdc-trust-ttl { font-size: 11px; font-weight: 800; color: #0f172a; line-height: 1.2; }
  .pdc-trust-sub { font-size: 10px; color: #64748b; }

  /* ── Share Row ── */
  .pdc-share-row { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
  .pdc-share-btn {
    height: 32px;
    padding: 0 11px;
    border-radius: 5px;
    border: 1px solid transparent;
    font-size: 11.5px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    transition: transform 0.14s ease;
  }
  .pdc-share-btn:hover { transform: translateY(-1px); }

  /* ── Mobile Sticky Bottom Buy Bar ── */
  .pdc-sticky-bar {
    position: fixed;
    left: 0;
    right: 0;
    z-index: 119;
    background: rgba(255, 255, 255, 0.97);
    backdrop-filter: blur(12px);
    border-top: 1px solid #e2e8f0;
    box-shadow: 0 -10px 28px -14px rgba(15, 23, 42, 0.3);
    padding: 8px 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    transition: bottom 0.28s cubic-bezier(0.22, 0.61, 0.36, 1), transform 0.26s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.2s ease;
  }
  .pdc-sticky-bar.at-bottom {
    padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
  }
  .pdc-sticky-bar.hidden-bar {
    transform: translateY(130%);
    opacity: 0;
    pointer-events: none;
  }
  .pdc-sticky-price {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    min-width: 72px;
  }
  .pdc-sticky-now { font-size: 16px; font-weight: 800; color: #0f172a; line-height: 1.1; }
  .pdc-sticky-off { font-size: 10.5px; font-weight: 800; color: #059669; }
  .pdc-sticky-actions { display: flex; flex: 1; gap: 7px; min-width: 0; }
  .pdc-sticky-actions button { height: 40px !important; font-size: 12.5px !important; border-radius: 5px !important; flex: 1; }
`;

export const ProductDetailsComponent = (props) => {
  const {
    item,
    reviewsCount = 0,
    gotoReviews,
    gotoSpecs,
    onColorChange,
    showMobileStickyBar = false,
  } = props;

  const context = useAppContext();
  const navigate = useNavigate();

  const [productActionIndex, setProductActionIndex] = useState(null);
  const [selectedTabName, setSelectedTabName] = useState(null);
  const [selectedProductOption, setSelectedProductOption] = useState({});
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [selectedStyleIndex, setSelectedStyleIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [isLoading, setIsLoading] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [tabError, setTabError] = useState(false);
  const [missingOptionName, setMissingOptionName] = useState("");
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [pinCode, setPinCode] = useState(() => {
    try {
      return localStorage.getItem(PINCODE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [deliveryState, setDeliveryState] = useState({ type: "", message: "" });
  const [isCheckingPinCode, setIsCheckingPinCode] = useState(false);

  const [compareList, setCompareList] = useState(() => readCompareList());
  const [compareOpen, setCompareOpen] = useState(false);

  const [ctaVisible, setCtaVisible] = useState(true);
  const [mobileNavVisible, setMobileNavVisible] = useState(true);

  const productOptionsRef = useRef(null);
  const ctaWrapRef = useRef(null);
  const lastScrollRef = useRef(typeof window !== "undefined" ? window.scrollY : 0);

  const productId = item?._id ? String(item._id) : "";
  const stockCount = Number(item?.countInStock ?? 0);
  const isOutOfStock = item ? stockCount <= 0 : false;
  const isLowStock = stockCount >= 1 && stockCount <= 5;
  const maxQty = Math.max(1, Math.min(stockCount > 0 ? stockCount : 1, 20));

  const selectedColor = item?.colorOptions?.[selectedColorIndex] || null;
  const selectedStyle = item?.styleOptions?.[selectedStyleIndex] || null;

  const selectedVariantImages = useMemo(() => {
    if (selectedStyle?.images?.length) return selectedStyle.images;
    if (selectedColor?.images?.length) return selectedColor.images;
    const raw = [];
    if (typeof item?.coverImage === "string" && item.coverImage.trim()) raw.push(item.coverImage.trim());
    if (Array.isArray(item?.images)) {
      item.images.forEach((img) => {
        if (typeof img === "string" && img.trim()) raw.push(img.trim());
      });
    }
    return Array.from(new Set(raw));
  }, [selectedStyle, selectedColor, item?.coverImage, item?.images]);

  // Reset all local state when switching products
  useEffect(() => {
    setProductActionIndex(null);
    setSelectedTabName(null);
    setSelectedProductOption({});
    setSelectedColorIndex(0);
    setSelectedStyleIndex(0);
    setQuantity(1);
    setTabError(false);
    setMissingOptionName("");
    setShowSizeChart(false);
    setDescExpanded(false);
    setDeliveryState({ type: "", message: "" });
  }, [productId]);

  useEffect(() => {
    if (productId) {
      onColorChange?.(selectedVariantImages);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVariantImages, productId]);

  // Track cart membership strictly by productId
  const isAdded = useMemo(
    () =>
      Boolean(
        productId &&
          context?.cartData?.some((c) => String(c?.productId || "") === productId)
      ),
    [context?.cartData, productId]
  );

  // Track wishlist membership strictly by productId
  const existingWishlistItem = useMemo(
    () =>
      productId
        ? context?.myListData?.find((w) => String(w?.productId || "") === productId) || null
        : null,
    [context?.myListData, productId]
  );
  const isAddedInMyList = Boolean(existingWishlistItem);

  const isInCompare = useMemo(
    () => Boolean(productId && compareList.some((c) => String(c?._id) === productId)),
    [compareList, productId]
  );

  // Resolve active price across multi-group productOptions -> style/color -> sizePriceMap -> priceVariants -> base
  const { activePrice, activeOldPrice } = useMemo(() => {
    let price = null;
    let oldPrice = null;

    if (Array.isArray(item?.productOptions) && item.productOptions.length > 0) {
      const selectedEntries = Object.entries(selectedProductOption);
      for (const [optName, optVal] of selectedEntries) {
        const option = item.productOptions.find((o) => o?.name === optName);
        const valObj = option?.values?.find((v) => v?.value === optVal);
        if (valObj) {
          if (valObj.price !== undefined && valObj.price !== null && Number(valObj.price) > 0) {
            price = Number(valObj.price);
          }
          if (valObj.mrp !== undefined && valObj.mrp !== null && Number(valObj.mrp) > 0) {
            oldPrice = Number(valObj.mrp);
          }
        }
      }
    }

    if (price === null) {
      const vPrice = selectedStyle?.price ?? selectedColor?.price;
      if (vPrice !== undefined && vPrice !== null && Number(vPrice) > 0) price = Number(vPrice);
    }
    if (oldPrice === null) {
      const vOld = selectedStyle?.oldPrice ?? selectedColor?.oldPrice;
      if (vOld !== undefined && vOld !== null && Number(vOld) > 0) oldPrice = Number(vOld);
    }

    if (price === null && selectedTabName && item?.sizePriceMap?.[selectedTabName]?.price) {
      price = Number(item.sizePriceMap[selectedTabName].price);
    }
    if (oldPrice === null && selectedTabName && item?.sizePriceMap?.[selectedTabName]?.oldPrice) {
      oldPrice = Number(item.sizePriceMap[selectedTabName].oldPrice);
    }

    if (price === null && selectedTabName && Array.isArray(item?.priceVariants)) {
      const m = item.priceVariants.find(
        (v) => v?.size === selectedTabName || v?.label === selectedTabName || v?.name === selectedTabName
      );
      if (m?.price) price = Number(m.price);
      if (oldPrice === null && m?.oldPrice) oldPrice = Number(m.oldPrice);
    }

    return {
      activePrice: price !== null ? price : Number(item?.price ?? 0),
      activeOldPrice: oldPrice !== null ? oldPrice : Number(item?.oldPrice ?? 0),
    };
  }, [item, selectedProductOption, selectedStyle, selectedColor, selectedTabName]);

  const activeDiscount = useMemo(() => {
    if (activeOldPrice > activePrice && activeOldPrice > 0) {
      return Math.round(((activeOldPrice - activePrice) / activeOldPrice) * 100);
    }
    return Number(item?.discount || 0);
  }, [activeOldPrice, activePrice, item?.discount]);

  const activeSavings = Math.max(0, activeOldPrice - activePrice);

  // Observe main CTAs for mobile sticky buy bar
  useEffect(() => {
    if (!showMobileStickyBar || !ctaWrapRef.current) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setCtaVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(ctaWrapRef.current);
    return () => observer.disconnect();
  }, [showMobileStickyBar, productId]);

  // Coordinate sticky buy bar position with MobileNav scroll hide/show
  useEffect(() => {
    if (!showMobileStickyBar) return undefined;
    const onScroll = () => {
      const y = window.scrollY;
      const diff = y - lastScrollRef.current;
      if (y <= 60) setMobileNavVisible(true);
      else if (diff >= 6) setMobileNavVisible(false);
      else if (diff <= -6) setMobileNavVisible(true);
      lastScrollRef.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [showMobileStickyBar]);

  const handleClickActiveTab = (index, name) => {
    setProductActionIndex(index);
    setSelectedTabName(name);
    setTabError(false);
    setMissingOptionName("");
  };

  const validateVariantSelection = useCallback(() => {
    const hasSize = item?.size?.length > 0;
    const hasWeight = item?.productWeight?.length > 0;
    const hasRam = item?.productRam?.length > 0;
    const hasAge = item?.productAge?.length > 0;

    if ((hasSize || hasWeight || hasRam || hasAge) && selectedTabName === null) {
      const label = hasSize ? "Size" : hasRam ? "RAM" : hasWeight ? "Weight" : "Age";
      setTabError(true);
      setMissingOptionName(label);
      context?.alertBox?.("error", `Please select a ${label.toLowerCase()} first`);
      productOptionsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }

    if (Array.isArray(item?.productOptions) && item.productOptions.length > 0) {
      const missingOpt = item.productOptions.find(
        (opt) => opt?.name && !selectedProductOption[opt.name]
      );
      if (missingOpt) {
        setTabError(true);
        setMissingOptionName(missingOpt.name);
        context?.alertBox?.("error", `Please select ${missingOpt.name}`);
        productOptionsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        return false;
      }
    }

    return true;
  }, [item, selectedTabName, selectedProductOption, context]);

  const createProductItem = useCallback(
    (selectedQty) => {
      const entries = Object.entries(selectedProductOption);
      const selectedOptionData =
        entries.length > 0
          ? {
              optionName: entries.map(([k]) => k).join(", "),
              optionValue: entries.map(([, v]) => v).join(" / "),
            }
          : undefined;

      return {
        _id: item?._id,
        productTitle: item?.name,
        image: getPrimaryImg(item, selectedVariantImages),
        rating: item?.rating,
        price: activePrice,
        oldPrice: activeOldPrice,
        discount: activeDiscount,
        quantity: selectedQty,
        subTotal: Math.round(activePrice * selectedQty),
        productId: item?._id,
        countInStock: item?.countInStock,
        brand: item?.brand,
        size: item?.size?.length > 0 ? selectedTabName : "",
        weight: item?.productWeight?.length > 0 ? selectedTabName : "",
        ram: item?.productRam?.length > 0 ? selectedTabName : "",
        age: item?.productAge?.length > 0 ? selectedTabName : "",
        color:
          item?.colorOptions?.length > 0 ? item?.colorOptions?.[selectedColorIndex]?.name || "" : "",
        style:
          item?.styleOptions?.length > 0 ? item?.styleOptions?.[selectedStyleIndex]?.name || "" : "",
        productOption: selectedOptionData,
      };
    },
    [
      item,
      selectedProductOption,
      selectedVariantImages,
      activePrice,
      activeOldPrice,
      activeDiscount,
      selectedTabName,
      selectedColorIndex,
      selectedStyleIndex,
    ]
  );

  const handleAddToCart = async () => {
    if (isOutOfStock) return;
    if (isAdded) {
      navigate("/cart");
      return;
    }
    if (!context?.userData?._id) {
      context?.alertBox?.("error", "Please login first to add items to cart");
      return;
    }
    if (!validateVariantSelection()) return;

    setIsLoading(true);
    try {
      const res = await postData("/api/cart/add", createProductItem(quantity));
      if (res?.error === false) {
        context?.alertBox?.("success", res?.message || "Added to cart!");
        context?.getCartItems?.();
      } else {
        context?.alertBox?.("error", res?.message || "Could not add to cart");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    if (!context?.userData?._id) {
      context?.alertBox?.("error", "Please login first to continue");
      return;
    }
    if (!validateVariantSelection()) return;

    setIsBuyingNow(true);
    navigate("/checkout", { state: { buyNowItem: createProductItem(quantity) } });
    setIsBuyingNow(false);
  };

  const handleToggleWishlist = async () => {
    if (!context?.userData?._id) {
      context?.alertBox?.("error", "Please login first to save to wishlist");
      return;
    }
    setIsWishlistLoading(true);
    try {
      if (existingWishlistItem?._id) {
        const res = await deleteData(`/api/myList/${existingWishlistItem._id}`);
        if (res?.data?.error === false || res?.data?.success === true) {
          context?.alertBox?.("success", "Removed from wishlist");
          context?.getMyListData?.();
        } else {
          context?.alertBox?.("error", res?.data?.message || "Could not update wishlist");
        }
      } else {
        const res = await postData("/api/myList/add", {
          productId: item?._id,
          userId: context.userData._id,
          productTitle: item?.name,
          image: getPrimaryImg(item, selectedVariantImages),
          rating: item?.rating,
          price: activePrice,
          oldPrice: activeOldPrice,
          brand: item?.brand,
          discount: activeDiscount,
        });
        if (res?.error === false) {
          context?.alertBox?.("success", res?.message || "Saved to wishlist!");
          context?.getMyListData?.();
        } else {
          context?.alertBox?.("error", res?.message || "Could not add to wishlist");
        }
      }
    } finally {
      setIsWishlistLoading(false);
    }
  };

  const handleToggleCompare = () => {
    if (!productId) return;
    let next;
    if (isInCompare) {
      next = compareList.filter((c) => String(c?._id) !== productId);
      toast.success("Removed from compare");
    } else {
      if (compareList.length >= MAX_COMPARE) {
        toast.error(`You can compare up to ${MAX_COMPARE} products`);
        setCompareOpen(true);
        return;
      }
      next = [
        ...compareList,
        {
          _id: item._id,
          name: item.name,
          brand: item.brand,
          image: getPrimaryImg(item, selectedVariantImages),
          price: activePrice,
          oldPrice: activeOldPrice,
          discount: activeDiscount,
          rating: Number(item?.rating || 0),
          numReviews: Number(reviewsCount || item?.numReviews || 0),
          countInStock: stockCount,
          catName: item?.catName || "",
          specs: Array.isArray(item?.specifications) ? item.specifications.slice(0, 4) : [],
        },
      ];
      toast.success("Added to compare!");
    }
    setCompareList(next);
    writeCompareList(next);
  };

  const removeCompareItem = (idToRemove) => {
    const next = compareList.filter((c) => String(c?._id) !== String(idToRemove));
    setCompareList(next);
    writeCompareList(next);
  };

  const checkPinCode = async () => {
    if (!/^\d{6}$/.test(pinCode)) {
      setDeliveryState({ type: "err", message: "Please enter a valid 6-digit pincode." });
      return;
    }

    setIsCheckingPinCode(true);
    try {
      localStorage.setItem(PINCODE_KEY, pinCode);
    } catch {
      // ignore
    }

    try {
      const response = await postData("/api/pincode/check", {
        pincode: pinCode,
        productId: item?._id,
      });

      if (response && response.serviceable === false) {
        setDeliveryState({
          type: "err",
          message: response?.message || `Sorry, delivery is currently unavailable at ${pinCode}.`,
        });
      } else {
        const msg =
          response?.message ||
          `Delivery available to ${pinCode}! Arrives between ${formatDateIST(2)} – ${formatDateIST(4)}. Cash on Delivery available.`;
        setDeliveryState({ type: "ok", message: msg });
      }
    } catch {
      setDeliveryState({
        type: "ok",
        message: `Estimated delivery to ${pinCode}: ${formatDateIST(2)} – ${formatDateIST(4)}. Cash on Delivery available.`,
      });
    } finally {
      setIsCheckingPinCode(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Product link copied!");
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleShareProduct = (platform) => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(`Check out ${item?.name || "this product"} on ZeeDaddy:`);
    const map = {
      whatsapp: `https://wa.me/?text=${text}%20${url}`,
      telegram: `https://t.me/share/url?url=${url}&text=${text}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      x: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
    };
    if (map[platform]) window.open(map[platform], "_blank", "noopener,noreferrer");
  };

  const description = String(item?.description || "").trim();
  const isLongDesc = description.length > 220;
  const shownDesc = isLongDesc && !descExpanded ? `${description.slice(0, 220)}…` : description;

  const hasVariantGroups =
    item?.productRam?.length > 0 ||
    item?.size?.length > 0 ||
    item?.productWeight?.length > 0 ||
    item?.productOptions?.length > 0 ||
    item?.styleOptions?.length > 0 ||
    item?.colorOptions?.length > 0;

  return (
    <>
      <style>{globalStyles}</style>

      <div className="pdc-wrap">
        {/* ── 1. Top Meta Row + Title + Rating ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="pdc-meta-row">
            {item?.brand && <span className="pdc-pill brand">{item.brand}</span>}
            {item?.catName && <span className="pdc-pill cat">{item.catName}</span>}
            {isOutOfStock ? (
              <span className="pdc-pill oos">● Out of Stock</span>
            ) : isLowStock ? (
              <span className="pdc-pill lowstock">⚡ Only {stockCount} left!</span>
            ) : (
              <span className="pdc-pill instock">● In Stock</span>
            )}
          </div>

          <h1 className="pdc-title">{item?.name}</h1>

          <div className="pdc-rating-row">
            <button
              type="button"
              className="pdc-rating-pill"
              onClick={() => gotoReviews?.()}
            >
              <Rating
                name="pd-rating"
                value={Number(item?.rating || 0)}
                precision={0.1}
                size="small"
                readOnly
              />
              <span>
                {Number(item?.rating || 0) > 0 ? Number(item.rating).toFixed(1) : "New"}
              </span>
              <span style={{ color: "#b45309", fontWeight: 600 }}>
                ({reviewsCount || item?.numReviews || 0})
              </span>
            </button>

            {gotoSpecs && (
              <button type="button" className="pdc-link-chip" onClick={gotoSpecs}>
                <FiLayers size={12} /> Specs
              </button>
            )}

            {item?._id && (
              <span className="pdc-sku">SKU: {String(item._id).slice(-8).toUpperCase()}</span>
            )}
          </div>
        </div>

        {/* ── 2. Vibrant Price Box ── */}
        <div className="pdc-price-box">
          <div className="pdc-price-main">
            <span className="pdc-price-now">₹{Number(activePrice || 0).toLocaleString("en-IN")}</span>
            {activeOldPrice > activePrice && (
              <span className="pdc-price-mrp">₹{Number(activeOldPrice).toLocaleString("en-IN")}</span>
            )}
            {activeDiscount > 0 && <span className="pdc-discount-badge">{activeDiscount}% OFF</span>}
          </div>

          <div className="pdc-save-row">
            {activeSavings > 0 ? (
              <span className="pdc-save-chip">
                🎉 You save ₹{activeSavings.toLocaleString("en-IN")}
              </span>
            ) : (
              <span className="pdc-tax-note">Best marketplace price</span>
            )}
            <span className="pdc-tax-note">Inclusive of all taxes</span>
          </div>
        </div>

        {/* ── 3. Collapsible Description ── */}
        {description && (
          <div>
            <p className="pdc-desc">{shownDesc}</p>
            {isLongDesc && (
              <button
                type="button"
                className="pdc-desc-toggle"
                onClick={() => setDescExpanded((p) => !p)}
              >
                {descExpanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
        )}

        {/* ── 4. Variants & Options ── */}
        {hasVariantGroups && (
          <>
            <div className="pdc-divider" />
            <div ref={productOptionsRef} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* RAM */}
              {item?.productRam?.length > 0 && (
                <div>
                  <div className="pdc-var-head">
                    <span className="pdc-label">
                      RAM {selectedTabName ? <>· <strong>{selectedTabName}</strong></> : ""}
                    </span>
                  </div>
                  <div className="pdc-var-row">
                    {item.productRam.map((ram, idx) => (
                      <button
                        key={`ram-${idx}`}
                        type="button"
                        className={`pdc-vbtn${productActionIndex === idx && selectedTabName === ram ? " active" : ""}${tabError && missingOptionName === "RAM" ? " error" : ""}`}
                        onClick={() => handleClickActiveTab(idx, ram)}
                      >
                        {ram}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size */}
              {item?.size?.length > 0 && (
                <div>
                  <div className="pdc-var-head">
                    <span className="pdc-label">
                      Size {selectedTabName ? <>· <strong>{selectedTabName}</strong></> : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSizeChart((p) => !p)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#4f46e5",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                    >
                      {showSizeChart ? "Hide Size Chart" : "Size Chart"}
                    </button>
                  </div>
                  <div className="pdc-var-row">
                    {item.size.map((sz, idx) => (
                      <button
                        key={`sz-${idx}`}
                        type="button"
                        className={`pdc-vbtn${productActionIndex === idx && selectedTabName === sz ? " active" : ""}${tabError && missingOptionName === "Size" ? " error" : ""}`}
                        onClick={() => handleClickActiveTab(idx, sz)}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                  {showSizeChart && (
                    <div
                      style={{
                        marginTop: 10,
                        border: "1px solid #e2e8f0",
                        borderRadius: 5,
                        overflow: "hidden",
                        maxWidth: 380,
                      }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 1fr",
                          background: "#eef2ff",
                          fontSize: 11,
                          fontWeight: 800,
                          color: "#3730a3",
                          padding: "8px 12px",
                        }}
                      >
                        <span>Size</span>
                        <span>India / UK</span>
                        <span>Approx (cm)</span>
                      </div>
                      {item.size.map((sz, idx) => {
                        const num = Number(String(sz).replace(/\D/g, "")) || idx + 5;
                        return (
                          <div
                            key={`sc-${idx}`}
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr 1fr",
                              fontSize: 12.5,
                              padding: "7px 12px",
                              borderTop: "1px solid #f1f5f9",
                              background: idx % 2 === 0 ? "#ffffff" : "#f8fafc",
                            }}
                          >
                            <strong>{sz}</strong>
                            <span>{sz}</span>
                            <span>{(22 + (num - 5) * 0.6).toFixed(1)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Weight */}
              {item?.productWeight?.length > 0 && (
                <div>
                  <div className="pdc-var-head">
                    <span className="pdc-label">
                      Weight {selectedTabName ? <>· <strong>{selectedTabName}</strong></> : ""}
                    </span>
                  </div>
                  <div className="pdc-var-row">
                    {item.productWeight.map((w, idx) => (
                      <button
                        key={`wt-${idx}`}
                        type="button"
                        className={`pdc-vbtn${productActionIndex === idx && selectedTabName === w ? " active" : ""}${tabError && missingOptionName === "Weight" ? " error" : ""}`}
                        onClick={() => handleClickActiveTab(idx, w)}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Multi-group Product Options with dynamic price */}
              {item?.productOptions?.length > 0 &&
                item.productOptions.map((option, optIdx) => {
                  const chosen = selectedProductOption[option.name];
                  const isMissing = tabError && !chosen;
                  return (
                    <div key={`opt-${optIdx}`}>
                      <div className="pdc-var-head">
                        <span className="pdc-label">
                          {option.name} {chosen ? <>· <strong>{chosen}</strong></> : ""}
                        </span>
                      </div>
                      <div className="pdc-var-row">
                        {(option.values || []).map((valObj, vIdx) => {
                          const isSelected = chosen === valObj.value;
                          const hasDisc = valObj.mrp && Number(valObj.mrp) > Number(valObj.price);
                          const disc = hasDisc
                            ? Math.round(((valObj.mrp - valObj.price) / valObj.mrp) * 100)
                            : 0;
                          return (
                            <button
                              key={`ov-${vIdx}`}
                              type="button"
                              className={`pdc-opt-card${isSelected ? " active" : ""}${isMissing ? " error" : ""}`}
                              onClick={() => {
                                setSelectedProductOption((prev) => ({
                                  ...prev,
                                  [option.name]: valObj.value,
                                }));
                                setTabError(false);
                                setMissingOptionName("");
                              }}
                            >
                              <span style={{ fontSize: 12.5, fontWeight: 800 }}>{valObj.value}</span>
                              {valObj.price !== undefined && valObj.price !== null && (
                                <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12 }}>
                                  <strong>₹{Number(valObj.price).toLocaleString("en-IN")}</strong>
                                  {hasDisc && (
                                    <span
                                      style={{
                                        fontSize: 10.5,
                                        textDecoration: "line-through",
                                        opacity: 0.65,
                                      }}
                                    >
                                      ₹{valObj.mrp}
                                    </span>
                                  )}
                                  {hasDisc && (
                                    <span
                                      style={{
                                        fontSize: 9.5,
                                        fontWeight: 800,
                                        padding: "1px 4px",
                                        borderRadius: 4,
                                        background: isSelected ? "rgba(255,255,255,0.22)" : "#ecfdf5",
                                        color: isSelected ? "#fff" : "#047857",
                                      }}
                                    >
                                      {disc}%
                                    </span>
                                  )}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

              {/* Style Options */}
              {item?.styleOptions?.length > 0 && (
                <div>
                  <div className="pdc-var-head">
                    <span className="pdc-label">
                      Style {selectedStyle?.name ? <>· <strong>{selectedStyle.name}</strong></> : ""}
                    </span>
                  </div>
                  <div className="pdc-var-row">
                    {item.styleOptions.map((st, idx) => (
                      <button
                        key={`st-${idx}`}
                        type="button"
                        className={`pdc-vbtn${selectedStyleIndex === idx ? " active" : ""}`}
                        onClick={() => setSelectedStyleIndex(idx)}
                      >
                        {st?.name || `Style ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Options */}
              {item?.colorOptions?.length > 0 && (
                <div>
                  <div className="pdc-var-head">
                    <span className="pdc-label">
                      Color {selectedColor?.name ? <>· <strong>{selectedColor.name}</strong></> : ""}
                    </span>
                  </div>
                  <div className="pdc-var-row">
                    {item.colorOptions.map((col, idx) => {
                      const cImg = col?.images?.[0] || getPrimaryImg(item);
                      const active = selectedColorIndex === idx;
                      return (
                        <button
                          key={`col-${idx}`}
                          type="button"
                          className={`pdc-color-card${active ? " active" : ""}`}
                          onClick={() => setSelectedColorIndex(idx)}
                          title={col?.name}
                        >
                          {cImg && <img src={cImg} alt={col?.name || `Color ${idx + 1}`} />}
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                            {col?.name || `Option ${idx + 1}`}
                          </span>
                          {active && <FiCheck size={13} color="#4f46e5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tabError && (
                <p className="pdc-err-msg">
                  <FiAlertCircle size={13} />
                  Please select {missingOptionName || "required options"} before continuing.
                </p>
              )}
            </div>
          </>
        )}

        <div className="pdc-divider" />

        {/* ── 5. Quantity Stepper + Live Subtotal ── */}
        {!isOutOfStock && (
          <div className="pdc-qty-row">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="pdc-label">Quantity</span>
              <div className="pdc-qty-ctrl">
                <button
                  type="button"
                  className="pdc-qty-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <FiMinus size={14} />
                </button>
                <span className="pdc-qty-val">{quantity}</span>
                <button
                  type="button"
                  className="pdc-qty-btn"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={quantity >= maxQty}
                  aria-label="Increase quantity"
                >
                  <FiPlus size={14} />
                </button>
              </div>
            </div>

            {quantity > 1 && (
              <span className="pdc-subtotal-pill">
                Total: ₹{Math.round(activePrice * quantity).toLocaleString("en-IN")}
              </span>
            )}
          </div>
        )}

        {/* ── 6. Primary CTAs ── */}
        <div ref={ctaWrapRef} className="pdc-cta-row">
          <button
            type="button"
            className={`pdc-btn-cart${isAdded ? " added" : ""}`}
            onClick={handleAddToCart}
            disabled={isLoading || isOutOfStock}
          >
            {isLoading ? (
              <CircularProgress size={17} color="inherit" />
            ) : isOutOfStock ? (
              "Out of Stock"
            ) : isAdded ? (
              <>
                <FaCheckDouble size={14} /> Go to Cart
              </>
            ) : (
              <>
                <MdOutlineShoppingCart size={18} /> Add to Cart
              </>
            )}
          </button>

          <button
            type="button"
            className="pdc-btn-buy"
            onClick={handleBuyNow}
            disabled={isBuyingNow || isOutOfStock}
          >
            {isBuyingNow ? (
              <CircularProgress size={17} color="inherit" />
            ) : (
              <>
                <FiZap size={16} /> Buy Now
              </>
            )}
          </button>
        </div>

        {/* ── 7. Wishlist & Compare ── */}
        <div className="pdc-sec-row">
          <button
            type="button"
            className={`pdc-btn-sec${isAddedInMyList ? " wish-on" : ""}`}
            onClick={handleToggleWishlist}
            disabled={isWishlistLoading}
          >
            {isWishlistLoading ? (
              <CircularProgress size={14} color="inherit" />
            ) : isAddedInMyList ? (
              <>
                <IoMdHeart className="pdc-heart-pop" size={17} /> Wishlisted
              </>
            ) : (
              <>
                <FaRegHeart size={14} /> Wishlist
              </>
            )}
          </button>

          <button
            type="button"
            className={`pdc-btn-sec${isInCompare ? " cmp-on" : ""}`}
            onClick={handleToggleCompare}
          >
            <IoGitCompareOutline size={16} />
            {isInCompare ? `Compared (${compareList.length})` : `Compare${compareList.length ? ` (${compareList.length})` : ""}`}
          </button>
        </div>

        {compareList.length >= 2 && (
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            style={{
              height: 34,
              borderRadius: 5,
              border: "1px solid #c7d2fe",
              background: "#eef2ff",
              color: "#3730a3",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            View Side-by-Side Comparison ({compareList.length} products) →
          </button>
        )}

        {/* ── 8. Delivery Estimate & Pincode Checker ── */}
        <div className="pdc-delivery-card">
          <div className="pdc-delivery-banner">
            <FiClock size={16} style={{ flexShrink: 0 }} />
            <span>
              <strong>Free Delivery</strong> · Est. arrival{" "}
              <strong>
                {formatDateIST(2)} – {formatDateIST(4)}
              </strong>
            </span>
          </div>

          <div className="pdc-pin-row">
            <div style={{ position: "relative", flex: 1 }}>
              <FiMapPin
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
                inputMode="numeric"
                className="pdc-pin-input"
                style={{ width: "100%", paddingLeft: 30 }}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => e.key === "Enter" && checkPinCode()}
                placeholder="Enter 6-digit pincode"
                aria-label="Enter delivery pincode"
              />
            </div>
            <button
              type="button"
              className="pdc-pin-btn"
              onClick={checkPinCode}
              disabled={isCheckingPinCode}
            >
              {isCheckingPinCode ? <CircularProgress size={13} color="inherit" /> : "Check"}
            </button>
          </div>

          {deliveryState.message && (
            <p className={`pdc-pin-msg ${deliveryState.type}`}>
              {deliveryState.type === "ok" ? (
                <FiCheck size={14} style={{ marginTop: 2, flexShrink: 0 }} />
              ) : (
                <FiAlertCircle size={14} style={{ marginTop: 2, flexShrink: 0 }} />
              )}
              <span>{deliveryState.message}</span>
            </p>
          )}
        </div>

        {/* ── 9. Colorful 4-Card Trust Grid ── */}
        <div className="pdc-trust-grid">
          {[
            { icon: FiTruck, title: "Free Delivery", sub: "Fast dispatch", bg: "#eff6ff", color: "#2563eb" },
            { icon: FiRefreshCw, title: "7-Day Return", sub: "Easy exchange", bg: "#fdf2f8", color: "#db2777" },
            { icon: FiShield, title: "Secure Pay", sub: "100% protected", bg: "#ecfdf5", color: "#059669" },
            { icon: FiAward, title: "Verified", sub: "Quality checked", bg: "#fffbeb", color: "#d97706" },
          ].map(({ icon: Icon, title, sub, bg, color }) => (
            <div key={title} className="pdc-trust-item">
              <span className="pdc-trust-ico" style={{ background: bg, color }}>
                <Icon size={16} />
              </span>
              <span className="pdc-trust-ttl">{title}</span>
              <span className="pdc-trust-sub">{sub}</span>
            </div>
          ))}
        </div>

        {/* ── 10. Quick Share Row ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <IoShareSocialOutline size={14} color="#64748b" />
            <span className="pdc-label">Share Product</span>
          </div>
          <div className="pdc-share-row">
            {[
              { key: "whatsapp", label: "WhatsApp", bg: "#ecfdf5", bd: "#a7f3d0", color: "#047857", Icon: FaWhatsapp },
              { key: "telegram", label: "Telegram", bg: "#f0f9ff", bd: "#bae6fd", color: "#0369a1", Icon: FaTelegramPlane },
              { key: "facebook", label: "Facebook", bg: "#eff6ff", bd: "#bfdbfe", color: "#1d4ed8", Icon: FaFacebookF },
              { key: "x", label: "X", bg: "#f1f5f9", bd: "#cbd5e1", color: "#0f172a", Icon: BsTwitterX },
            ].map(({ key, label, bg, bd, color, Icon }) => (
              <button
                key={key}
                type="button"
                className="pdc-share-btn"
                style={{ background: bg, borderColor: bd, color }}
                onClick={() => handleShareProduct(key)}
              >
                <Icon size={12} /> {label}
              </button>
            ))}

            <button
              type="button"
              className="pdc-share-btn"
              style={{
                background: copiedLink ? "#eef2ff" : "#ffffff",
                borderColor: copiedLink ? "#818cf8" : "#cbd5e1",
                color: copiedLink ? "#4338ca" : "#334155",
              }}
              onClick={handleCopyLink}
            >
              {copiedLink ? <FiCheck size={12} /> : <FiCopy size={12} />}
              {copiedLink ? "Copied!" : "Copy Link"}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Sticky Bottom Buy Bar (coordinated with MobileNav) ── */}
      {showMobileStickyBar && item && (
        <div
          className={`pdc-sticky-bar lg:!hidden${ctaVisible ? " hidden-bar" : ""}${mobileNavVisible ? "" : " at-bottom"}`}
          style={{ bottom: mobileNavVisible ? 58 : 0 }}
        >
          <div className="pdc-sticky-price">
            <span className="pdc-sticky-now">₹{Number(activePrice || 0).toLocaleString("en-IN")}</span>
            {activeDiscount > 0 && <span className="pdc-sticky-off">{activeDiscount}% OFF</span>}
          </div>
          <div className="pdc-sticky-actions">
            <button
              type="button"
              className={`pdc-btn-cart${isAdded ? " added" : ""}`}
              onClick={handleAddToCart}
              disabled={isLoading || isOutOfStock}
            >
              {isLoading ? (
                <CircularProgress size={14} color="inherit" />
              ) : isOutOfStock ? (
                "Sold Out"
              ) : isAdded ? (
                "Go to Cart"
              ) : (
                "Add to Cart"
              )}
            </button>
            <button
              type="button"
              className="pdc-btn-buy"
              onClick={handleBuyNow}
              disabled={isBuyingNow || isOutOfStock}
            >
              {isBuyingNow ? <CircularProgress size={14} color="inherit" /> : "Buy Now"}
            </button>
          </div>
        </div>
      )}

      {/* ── Side-by-Side Compare Dialog ── */}
      <Dialog
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ style: { borderRadius: 6, overflow: "hidden" } }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #0f172a, #312e81)",
            color: "#fff",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 15 }}>
            <IoGitCompareOutline size={18} /> Compare Products ({compareList.length}/{MAX_COMPARE})
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(false)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 5,
              border: "1px solid rgba(255,255,255,0.22)",
              background: "rgba(255,255,255,0.1)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
            aria-label="Close comparison"
          >
            <FiX size={16} />
          </button>
        </div>
        <DialogContent style={{ padding: 16, overflowX: "auto" }}>
          {compareList.length === 0 ? (
            <p style={{ textAlign: "center", color: "#64748b", padding: "24px 0" }}>
              No products saved for comparison yet.
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${compareList.length}, minmax(180px, 1fr))`,
                gap: 12,
              }}
            >
              {compareList.map((p) => (
                <div
                  key={p._id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 6,
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    background: "#ffffff",
                    position: "relative",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => removeCompareItem(p._id)}
                    aria-label="Remove from compare"
                    style={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      width: 24,
                      height: 24,
                      borderRadius: 4,
                      border: "none",
                      background: "#fee2e2",
                      color: "#dc2626",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <FiX size={12} />
                  </button>
                  <img
                    src={p.image}
                    alt={p.name}
                    style={{ width: "100%", height: 120, objectFit: "contain", borderRadius: 5, background: "#f8fafc" }}
                  />
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#4f46e5" }}>{p.brand || "ZeeDaddy"}</div>
                  <Link
                    to={`/product/${p._id}`}
                    onClick={() => setCompareOpen(false)}
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: "#0f172a",
                      textDecoration: "none",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      minHeight: 36,
                    }}
                  >
                    {p.name}
                  </Link>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                    <strong style={{ fontSize: 16 }}>₹{Number(p.price || 0).toLocaleString("en-IN")}</strong>
                    {p.discount > 0 && (
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#059669" }}>{p.discount}% OFF</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4, color: "#b45309", fontWeight: 700 }}>
                    <FaStar size={11} color="#f59e0b" /> {Number(p.rating || 0).toFixed(1)} ({p.numReviews || 0})
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: Number(p.countInStock) > 0 ? "#047857" : "#b91c1c",
                    }}
                  >
                    {Number(p.countInStock) > 0 ? "In Stock" : "Out of Stock"}
                  </div>
                  {Array.isArray(p.specs) && p.specs.length > 0 && (
                    <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
                      {p.specs.map((s, i) => (
                        <div key={i} style={{ fontSize: 11, color: "#475569" }}>
                          <strong>{s.key}:</strong> {s.value}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
