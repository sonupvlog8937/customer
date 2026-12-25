import React, { useEffect, useState } from "react";
import { IoMdClose } from "react-icons/io";
import { FiMinus, FiPlus, FiCheck } from "react-icons/fi";
import CircularProgress from "@mui/material/CircularProgress";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { addToCart } from "../../store/appSlice";

const normalizeProductOptions = (options = []) =>
  (Array.isArray(options) ? options : [])
    .map((opt) => {
      const key = String(opt?.name || opt?.label || "").trim();
      const values = (opt?.values || [])
        .map((v) => {
          if (v && typeof v === "object") {
            const label = String(v.label || v.value || v.name || "").trim();
            return {
              label,
              value: String(v.value || label).trim(),
              price: Math.max(0, Number(v.price) || 0),
              oldPrice: Math.max(0, Number(v.oldPrice ?? v.mrp) || 0),
              isDefault: Boolean(v.isDefault),
            };
          }
          const label = String(v || "").trim();
          return { label, value: label, price: 0, oldPrice: 0, isDefault: false };
        })
        .filter((v) => v.label);
      if (!key || values.length === 0) return null;
      return { ...opt, name: key, label: key, values };
    })
    .filter(Boolean);

const ProductOptionsModal = ({ isOpen, onClose, product, source = "normal" }) => {
  const dispatch = useDispatch();
  const isLogin = useSelector((s) => s.app.isLogin);
  const userData = useSelector((s) => s.app.userData);
  const userId = userData?._id;

  const [selectedOptions, setSelectedOptions] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);

  const productOptions = normalizeProductOptions(product?.productOptions || []);
  const stockCount = Number(product?.countInStock ?? product?.stock ?? 0);
  const maxQty = Math.max(1, Math.min(stockCount > 0 ? stockCount : 1, 20));
  const isOutOfStock = stockCount <= 0;

  // Reset stale selections when opening or switching product
  useEffect(() => {
    if (!isOpen || !product) return;
    const defaults = {};
    normalizeProductOptions(product?.productOptions || []).forEach((opt) => {
      const def = opt.values.find((v) => v.isDefault);
      if (def) defaults[opt.name] = def.label;
    });
    setSelectedOptions(defaults);
    setQuantity(1);
  }, [isOpen, product?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lock body scroll & Escape close
  useEffect(() => {
    if (!isOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const allOptionsSelected = productOptions.every((opt) =>
    Boolean(String(selectedOptions?.[opt.name || opt.label] || "").trim())
  );

  const getActivePricing = () => {
    let price = Number(product?.price || 0);
    let oldPrice = Number(product?.oldPrice || product?.mrp || product?.price || 0);

    productOptions.forEach((opt) => {
      const key = opt.name || opt.label;
      const chosen = selectedOptions[key];
      if (!chosen) return;
      const found = opt.values.find((v) => v.label === chosen || v.value === chosen);
      if (found) {
        if (Number(found.price) > 0) price = Number(found.price);
        if (Number(found.oldPrice) > 0) oldPrice = Number(found.oldPrice);
      }
    });
    return { price, oldPrice };
  };

  if (!isOpen || !product) return null;

  const { price: activePrice, oldPrice: activeOldPrice } = getActivePricing();
  const hasDiscount = activeOldPrice > activePrice;
  const savings = hasDiscount ? activeOldPrice - activePrice : 0;
  const discountPercent = hasDiscount
    ? Math.round(((activeOldPrice - activePrice) / activeOldPrice) * 100)
    : Number(product?.discount || 0);

  const handleAddToCart = async () => {
    if (!isLogin) {
      toast.error("Please login to add items to cart");
      onClose?.();
      return;
    }
    if (!allOptionsSelected && productOptions.length > 0) {
      toast.error("Please select all product options");
      return;
    }
    if (isOutOfStock) {
      toast.error("This item is out of stock");
      return;
    }

    const cartProduct = {
      _id: product._id,
      name: product.name,
      price: activePrice,
      oldPrice: activeOldPrice,
      image: product.coverImage || product.image || product.images?.[0],
      images: product.images,
      countInStock: stockCount,
      rating: product.rating,
      brand: product.brand,
      source,
      discount: discountPercent,
      selectedOptions,
    };

    setBusy(true);
    try {
      await dispatch(addToCart({ product: cartProduct, userId, quantity }));
      onClose?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select product options"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.58)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 6,
          maxWidth: 480,
          width: "100%",
          maxHeight: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 50px -15px rgba(15, 23, 42, 0.4)",
        }}
      >
        <div
          style={{
            height: 3,
            background: "linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981)",
            flexShrink: 0,
          }}
        />

        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "13px 16px",
            borderBottom: "1px solid #e2e8f0",
            flexShrink: 0,
          }}
        >
          <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
            Select Options
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 30,
              height: 30,
              borderRadius: 5,
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              color: "#0f172a",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <IoMdClose size={17} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div style={{ padding: 16, overflowY: "auto", flex: 1 }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            <img
              src={product.coverImage || product.image || product.images?.[0]}
              alt={product.name}
              style={{
                width: 78,
                height: 78,
                objectFit: "cover",
                borderRadius: 5,
                border: "1px solid #e2e8f0",
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h4 style={{ fontSize: 13.5, fontWeight: 800, color: "#0f172a", margin: "0 0 6px", lineHeight: 1.3 }}>
                {product.name}
              </h4>
              <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 7 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                  ₹{activePrice.toLocaleString("en-IN")}
                </span>
                {hasDiscount && (
                  <>
                    <del style={{ fontSize: 13, color: "#94a3b8" }}>
                      ₹{activeOldPrice.toLocaleString("en-IN")}
                    </del>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: "#fff",
                        background: "linear-gradient(135deg, #10b981, #059669)",
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      {discountPercent}% OFF
                    </span>
                  </>
                )}
              </div>
              {savings > 0 && (
                <div style={{ fontSize: 11, fontWeight: 700, color: "#047857", marginTop: 4 }}>
                  You save ₹{savings.toLocaleString("en-IN")}
                </div>
              )}
            </div>
          </div>

          {productOptions.map((opt) => {
            const key = opt.name || opt.label;
            return (
              <div key={key} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 7, color: "#475569" }}>
                  {key} <span style={{ color: "#e11d48" }}>*</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                  {opt.values.map((val) => {
                    const active = selectedOptions[key] === val.label;
                    return (
                      <button
                        key={val.value || val.label}
                        type="button"
                        onClick={() => setSelectedOptions((s) => ({ ...s, [key]: val.label }))}
                        style={{
                          padding: "7px 12px",
                          borderRadius: 5,
                          border: active ? "1.5px solid #4f46e5" : "1.5px solid #cbd5e1",
                          background: active ? "linear-gradient(135deg, #0f172a, #312e81)" : "#fff",
                          color: active ? "#fff" : "#1e293b",
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        {active && <FiCheck size={12} />}
                        <span>{val.label}</span>
                        {val.price > 0 && (
                          <span style={{ opacity: active ? 0.9 : 0.7 }}>
                            · ₹{val.price}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {!allOptionsSelected && productOptions.length > 0 && (
            <p style={{ fontSize: 12, color: "#be123c", fontWeight: 700, marginBottom: 14 }}>
              Please select all required options above.
            </p>
          )}

          {/* Quantity */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: "#334155" }}>Qty</span>
              <div style={{ display: "inline-flex", alignItems: "center", border: "1.5px solid #cbd5e1", borderRadius: 5, overflow: "hidden" }}>
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={{ width: 32, height: 32, border: "none", background: "#f8fafc", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <FiMinus size={13} />
                </button>
                <span style={{ fontWeight: 800, minWidth: 32, textAlign: "center", fontSize: 13.5 }}>{quantity}</span>
                <button
                  type="button"
                  disabled={quantity >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  style={{ width: 32, height: 32, border: "none", background: "#f8fafc", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <FiPlus size={13} />
                </button>
              </div>
            </div>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: "#4f46e5" }}>
              Total: ₹{(activePrice * quantity).toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid #e2e8f0", background: "#f8fafc", flexShrink: 0 }}>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={busy || isOutOfStock || (!allOptionsSelected && productOptions.length > 0)}
            style={{
              width: "100%",
              height: 42,
              borderRadius: 5,
              border: "none",
              background:
                busy || isOutOfStock || (!allOptionsSelected && productOptions.length > 0)
                  ? "#cbd5e1"
                  : "linear-gradient(135deg, #4f46e5, #ec4899)",
              color: "#fff",
              fontSize: 13.5,
              fontWeight: 800,
              cursor:
                busy || isOutOfStock || (!allOptionsSelected && productOptions.length > 0)
                  ? "not-allowed"
                  : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {busy ? <><CircularProgress size={15} color="inherit" /> Adding…</> : isOutOfStock ? "Out of Stock" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductOptionsModal;
