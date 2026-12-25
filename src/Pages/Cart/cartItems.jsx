import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import CircularProgress from "@mui/material/CircularProgress";
import { GoTriangleDown } from "react-icons/go";
import {
  IoTrashOutline,
  IoHeartOutline,
  IoAdd,
  IoRemove,
  IoStar,
  IoFlashOutline,
} from "react-icons/io5";
import { deleteData, editData, fetchDataFromApi, postData } from "../../utils/api";
import { useAppContext } from "../../hooks/useAppContext";

const formatInr = (n) => Number(n || 0).toLocaleString("en-IN");

const CartItems = ({
  item,
  qty,
  selected,
  isGoMarket = false,
  productSizeData = [],
  productRamsData = [],
  productWeightData = [],
}) => {
  const context = useAppContext();

  const initialVariant = typeof selected === "function" ? selected() : selected || "";
  const [selectedVariant, setSelectedVariant] = useState(initialVariant);
  const [selectedQty, setSelectedQty] = useState(Number(qty ?? item?.quantity ?? 1));
  const [sizeAnchorEl, setSizeAnchorEl] = useState(null);
  const [qtyAnchorEl, setQtyAnchorEl] = useState(null);
  const [busyAction, setBusyAction] = useState(""); // "qty" | "variant" | "remove" | "save"

  // Keep local state in sync when Redux cartData updates
  useEffect(() => {
    setSelectedQty(Number(item?.quantity ?? qty ?? 1));
  }, [item?.quantity, qty]);

  useEffect(() => {
    const nextVar = item?.size || item?.weight || item?.ram || "";
    setSelectedVariant(nextVar);
  }, [item?.size, item?.weight, item?.ram]);

  const maxStock = Number(item?.countInStock || 0) > 0 ? Number(item.countInStock) : 15;
  const maxSelectableQty = Math.min(15, maxStock);
  const unitPrice = Number(item?.price || 0);
  const unitOldPrice = Number(item?.oldPrice || 0);
  const lineTotal = unitPrice * selectedQty;
  const lineSavings = unitOldPrice > unitPrice ? (unitOldPrice - unitPrice) * selectedQty : 0;
  const discountPct = Number(item?.discount || 0);
  const ratingVal = Number(item?.rating || 0);
  const isLowStock = Number(item?.countInStock || 0) > 0 && Number(item.countInStock) <= 5;
  const hasColor = Boolean(item?.color && String(item.color).trim());

  const removeItem = async () => {
    if (!item?._id || busyAction) return;
    setBusyAction("remove");
    try {
      const res = await deleteData(`/api/cart/delete-cart-item/${item._id}`);
      const responseData = res?.data || res;
      if (responseData?.error === false && responseData?.success === true) {
        context.alertBox("success", responseData?.message || "Product removed from cart");
        await context?.getCartItems();
      } else {
        context.alertBox("error", responseData?.message || "Failed to remove product from cart");
      }
    } catch (error) {
      context.alertBox("error", "Failed to remove product from cart");
      console.error("Error removing cart item:", error);
    } finally {
      setBusyAction("");
    }
  };

  const applyQtyUpdate = async (nextQty) => {
    const safeQty = Number(nextQty);
    if (!Number.isFinite(safeQty)) return;
    if (safeQty < 1) {
      await removeItem();
      return;
    }
    if (Number(item?.countInStock || 0) > 0 && safeQty > Number(item.countInStock)) {
      context.alertBox("error", `Only ${item.countInStock} left in stock`);
      return;
    }
    if (safeQty === selectedQty || busyAction) return;

    const prevQty = selectedQty;
    setSelectedQty(safeQty);
    setBusyAction("qty");
    try {
      const res = await editData("/api/cart/update-qty", {
        _id: item._id,
        qty: safeQty,
        subTotal: unitPrice * safeQty,
        size: item?.size ?? "",
        weight: item?.weight ?? "",
        ram: item?.ram ?? "",
        color: item?.color ?? "",
        colorCode: item?.colorCode ?? "",
      });
      if (res?.data?.error === false) {
        await context?.getCartItems();
      } else {
        setSelectedQty(prevQty);
        context.alertBox("error", res?.data?.message || "Could not update quantity");
      }
    } catch (err) {
      setSelectedQty(prevQty);
      context.alertBox(
        "error",
        err?.response?.data?.message || "Could not update quantity",
      );
    } finally {
      setBusyAction("");
    }
  };

  const updateVariant = async (selectedVal, field) => {
    setSizeAnchorEl(null);
    if (!selectedVal || selectedVal === selectedVariant || busyAction) return;

    setBusyAction("variant");
    try {
      const prodRes = await fetchDataFromApi(`/api/product/${item?.productId}`);
      const product = prodRes?.product;

      const availableList =
        field === "size"
          ? product?.size
          : field === "weight"
            ? product?.productWeight
            : product?.productRam;

      const matched = Array.isArray(availableList)
        ? availableList.some((v) => String(v || "").toLowerCase() === String(selectedVal).toLowerCase())
        : false;

      if (!matched) {
        context.alertBox("error", `Not available in ${field}: ${selectedVal}`);
        return;
      }

      const payload = {
        _id: item._id,
        qty: selectedQty,
        subTotal: unitPrice * selectedQty,
        size: field === "size" ? selectedVal : item?.size ?? "",
        weight: field === "weight" ? selectedVal : item?.weight ?? "",
        ram: field === "ram" ? selectedVal : item?.ram ?? "",
        color: item?.color ?? "",
        colorCode: item?.colorCode ?? "",
      };

      const res = await editData("/api/cart/update-qty", payload);
      if (res?.data?.error === false) {
        setSelectedVariant(selectedVal);
        context.alertBox("success", `Updated ${field} to ${selectedVal}`);
        await context?.getCartItems();
      } else {
        context.alertBox("error", res?.data?.message || "Could not update option");
      }
    } catch {
      context.alertBox("error", "Could not update option");
    } finally {
      setBusyAction("");
    }
  };

  const handleSaveForLater = async () => {
    if (!item?._id || busyAction) return;
    setBusyAction("save");
    try {
      const listRes = await postData("/api/myList/add", {
        productId: item.productId,
        productTitle: item.productTitle,
        image: item.image,
        rating: ratingVal,
        price: unitPrice,
        oldPrice: unitOldPrice || unitPrice,
        brand: item.brand || "",
        discount: discountPct,
        size: item.size || "",
        weight: item.weight || "",
        ram: item.ram || "",
        color: item.color || "",
        colorCode: item.colorCode || "",
        selectedOptions: item.selectedOptions || {},
      });

      const alreadySaved = String(listRes?.message || "").toLowerCase().includes("already");
      if (listRes?.error === false || alreadySaved) {
        await deleteData(`/api/cart/delete-cart-item/${item._id}`);
        context.alertBox(
          "success",
          alreadySaved ? "Already in Wishlist — removed from Cart" : "Saved to Wishlist for later",
        );
        await Promise.all([context?.getCartItems(), context?.getMyListData()]);
      } else {
        context.alertBox("error", listRes?.message || "Could not save item to Wishlist");
      }
    } catch {
      context.alertBox("error", "Could not save item to Wishlist");
    } finally {
      setBusyAction("");
    }
  };

  const variantField = item?.size ? "size" : item?.ram ? "ram" : item?.weight ? "weight" : "";
  const variantLabel = variantField === "size" ? "Size" : variantField === "ram" ? "RAM" : "Weight";
  const variantOptions =
    variantField === "size"
      ? productSizeData
      : variantField === "ram"
        ? productRamsData
        : productWeightData;

  return (
    <article className={`zc-item ${busyAction === "remove" || busyAction === "save" ? "is-busy" : ""}`}>
      {/* Thumbnail */}
      <Link to={`/product/${item?.productId}`} className="zc-thumb">
        <img src={item?.image} alt={item?.productTitle || "Product"} />
        {discountPct > 0 && <span className="zc-off-badge">{discountPct}% OFF</span>}
      </Link>

      {/* Content */}
      <div className="zc-info">
        <div className="zc-top-row">
          <div className="zc-badges">
            {item?.brand && <span className="zc-brand-pill">{item.brand}</span>}
            {isGoMarket && (
              <span className="zc-gm-pill">
                <IoFlashOutline size={11} />
                Go Market
              </span>
            )}
            {ratingVal > 0 && (
              <span className="zc-rating-pill">
                <IoStar size={11} />
                {ratingVal.toFixed(1)}
              </span>
            )}
            {isLowStock && (
              <span className="zc-stock-pill">Only {item.countInStock} left!</span>
            )}
          </div>

          <div className="zc-line-total-wrap">
            <span className="zc-line-total">₹{formatInr(lineTotal)}</span>
            {lineSavings > 0 && (
              <span className="zc-save-pill">Save ₹{formatInr(lineSavings)}</span>
            )}
          </div>
        </div>

        <h3 className="zc-item-title">
          <Link to={`/product/${item?.productId}`}>{item?.productTitle}</Link>
        </h3>

        {/* Unit Price */}
        <div className="zc-price-row">
          <span className="zc-unit-price">₹{formatInr(unitPrice)}</span>
          {unitOldPrice > unitPrice && (
            <span className="zc-old-price">₹{formatInr(unitOldPrice)}</span>
          )}
          {discountPct > 0 && <span className="zc-disc-text">{discountPct}% off</span>}
        </div>

        {/* Variant Pills + Quantity Stepper */}
        <div className="zc-controls-row">
          {hasColor && (
            <span className="zc-meta-pill">
              {item?.colorCode && (
                <span className="zc-color-dot" style={{ background: item.colorCode }} />
              )}
              <span>{item.color}</span>
            </span>
          )}

          {variantField && variantOptions?.length > 0 && (
            <>
              <button
                type="button"
                className="zc-variant-btn"
                onClick={(e) => setSizeAnchorEl(e.currentTarget)}
                disabled={Boolean(busyAction)}
              >
                <span>
                  {variantLabel}: <strong>{selectedVariant}</strong>
                </span>
                <GoTriangleDown size={13} />
              </button>
              <Menu
                anchorEl={sizeAnchorEl}
                open={Boolean(sizeAnchorEl)}
                onClose={() => setSizeAnchorEl(null)}
              >
                {variantOptions.map((opt, idx) => (
                  <MenuItem
                    key={opt?._id || idx}
                    selected={opt?.name === selectedVariant}
                    onClick={() => updateVariant(opt?.name, variantField)}
                  >
                    {opt?.name}
                  </MenuItem>
                ))}
              </Menu>
            </>
          )}

          {/* Dynamic - / + Quantity Stepper */}
          <div className="zc-stepper" role="group" aria-label="Quantity selector">
            <button
              type="button"
              className="zc-step-btn"
              onClick={() => applyQtyUpdate(selectedQty - 1)}
              disabled={Boolean(busyAction)}
              aria-label={selectedQty === 1 ? "Remove item" : "Decrease quantity"}
            >
              <IoRemove size={14} />
            </button>
            <button
              type="button"
              className="zc-step-val"
              onClick={(e) => setQtyAnchorEl(e.currentTarget)}
              disabled={Boolean(busyAction)}
              title="Pick quantity"
            >
              {busyAction === "qty" ? <CircularProgress size={13} color="inherit" /> : selectedQty}
            </button>
            <button
              type="button"
              className="zc-step-btn"
              onClick={() => applyQtyUpdate(selectedQty + 1)}
              disabled={Boolean(busyAction) || selectedQty >= maxStock}
              aria-label="Increase quantity"
            >
              <IoAdd size={14} />
            </button>
          </div>

          <Menu
            anchorEl={qtyAnchorEl}
            open={Boolean(qtyAnchorEl)}
            onClose={() => setQtyAnchorEl(null)}
          >
            {Array.from({ length: maxSelectableQty }).map((_, index) => (
              <MenuItem
                key={index + 1}
                selected={selectedQty === index + 1}
                onClick={() => {
                  setQtyAnchorEl(null);
                  applyQtyUpdate(index + 1);
                }}
              >
                {index + 1}
              </MenuItem>
            ))}
          </Menu>
        </div>

        {/* Actions */}
        <div className="zc-item-actions">
          <button
            type="button"
            className="zc-action-btn zc-save-btn"
            onClick={handleSaveForLater}
            disabled={Boolean(busyAction)}
          >
            {busyAction === "save" ? (
              <CircularProgress size={13} color="inherit" />
            ) : (
              <IoHeartOutline size={14} />
            )}
            <span>Save for Later</span>
          </button>

          <button
            type="button"
            className="zc-action-btn zc-remove-btn"
            onClick={removeItem}
            disabled={Boolean(busyAction)}
          >
            {busyAction === "remove" ? (
              <CircularProgress size={13} color="inherit" />
            ) : (
              <IoTrashOutline size={14} />
            )}
            <span>Remove</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default CartItems;
