import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MdOutlineDeleteOutline, MdOutlineShoppingCart } from "react-icons/md";
import { FiMinus, FiPlus, FiTruck, FiCheckCircle, FiShoppingBag } from "react-icons/fi";
import CircularProgress from "@mui/material/CircularProgress";
import { useAppContext } from "../../hooks/useAppContext";
import { deleteData, editData } from "../../utils/api";

const FREE_DELIVERY_THRESHOLD = 200;

const inr = (n) =>
  Number(n || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const CartPanel = (props) => {
  const context = useAppContext();
  const [busyMap, setBusyMap] = useState({});
  const items = Array.isArray(props?.data) ? props.data : Array.isArray(context?.cartData) ? context.cartData : [];

  const { totalPrice, totalOldPrice, totalUnits } = useMemo(() => {
    let price = 0;
    let oldPrice = 0;
    let units = 0;
    items.forEach((it) => {
      const qty = Math.max(1, Number(it?.quantity || 1));
      const p = Number(it?.price || 0);
      const op = Number(it?.oldPrice || p);
      price += p * qty;
      oldPrice += Math.max(op, p) * qty;
      units += qty;
    });
    return { totalPrice: price, totalOldPrice: oldPrice, totalUnits: units };
  }, [items]);

  const totalSavings = Math.max(0, totalOldPrice - totalPrice);
  const freeLeft = Math.max(0, FREE_DELIVERY_THRESHOLD - totalPrice);
  const progressPct = Math.min(100, Math.round((totalPrice / FREE_DELIVERY_THRESHOLD) * 100));

  const setItemBusy = (id, mode) =>
    setBusyMap((prev) => {
      const next = { ...prev };
      if (!mode) delete next[id];
      else next[id] = mode;
      return next;
    });

  const removeItem = async (id) => {
    if (!id) return;
    setItemBusy(id, "del");
    try {
      await deleteData(`/api/cart/delete-cart-item/${id}`);
      context?.alertBox?.("success", "Item removed from cart");
      await context?.getCartItems?.();
    } catch {
      context?.alertBox?.("error", "Could not remove item");
    } finally {
      setItemBusy(id, null);
    }
  };

  const updateQty = async (item, nextQty) => {
    const id = item?._id;
    const maxStock = Math.max(1, Math.min(Number(item?.countInStock || 99), 50));
    const safeQty = Math.min(Math.max(1, nextQty), maxStock);
    if (!id || safeQty === Number(item?.quantity || 1)) return;

    const unitPrice = Number(item?.price || 0);
    setItemBusy(id, "qty");
    try {
      const res = await editData("/api/cart/update-qty", {
        _id: id,
        qty: safeQty,
        subTotal: unitPrice * safeQty,
        size: item?.size ?? "",
        weight: item?.weight ?? "",
        ram: item?.ram ?? "",
        color: item?.color ?? "",
        colorCode: item?.colorCode ?? "",
      });
      if (res?.data?.error === false) {
        await context?.getCartItems?.();
      } else {
        context?.alertBox?.("error", res?.data?.message || "Could not update quantity");
      }
    } catch {
      context?.alertBox?.("error", "Could not update quantity");
    } finally {
      setItemBusy(id, null);
    }
  };

  const closePanel = () => {
    if (typeof context?.toggleCartPanel === "function") {
      context.toggleCartPanel(false)();
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center h-[calc(100vh-72px)]">
        <div
          className="w-16 h-16 rounded-[6px] flex items-center justify-center mb-4 text-white shadow-md"
          style={{ background: "linear-gradient(135deg, #4f46e5, #ec4899)" }}
        >
          <MdOutlineShoppingCart size={28} />
        </div>
        <h3 className="text-[16px] font-[800] text-slate-900 mb-1">Your cart is empty</h3>
        <p className="text-[12.5px] text-slate-500 mb-5 max-w-[230px]">
          Add products you love to see them here with instant savings!
        </p>
        <Link
          to="/products"
          onClick={closePanel}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[5px] text-[12.5px] font-[800] text-white no-underline shadow-sm"
          style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)" }}
        >
          <FiShoppingBag size={14} /> Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-slate-50/60 overflow-hidden">
      {/* Rainbow top bar + Free Delivery Progress */}
      <div style={{ height: 3, background: "linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981, #0ea5e9)", flexShrink: 0 }} />
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex-shrink-0">
        <div className="flex items-center gap-2 text-[11.5px] font-[700] mb-1.5" style={{ color: freeLeft <= 0 ? "#047857" : "#3730a3" }}>
          {freeLeft <= 0 ? <FiCheckCircle size={13} /> : <FiTruck size={13} />}
          {freeLeft <= 0
            ? "Congrats! You unlocked Free Delivery 🎉"
            : `Add ${inr(freeLeft)} more for Free Delivery`}
        </div>
        <div className="w-full h-1.5 bg-slate-200 rounded-[3px] overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              background: freeLeft <= 0
                ? "linear-gradient(90deg, #10b981, #059669)"
                : "linear-gradient(90deg, #4f46e5, #ec4899)",
            }}
          />
        </div>
      </div>

      {/* Scrollable Cart Items */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-3 space-y-2.5">
        {items.map((item, index) => {
          const id = item?._id || `cart-${index}`;
          const qty = Math.max(1, Number(item?.quantity || 1));
          const maxStock = Math.max(1, Math.min(Number(item?.countInStock || 99), 50));
          const busy = busyMap[id];
          const hasDisc = Number(item?.oldPrice) > Number(item?.price);
          const variants = [item?.size, item?.color, item?.weight, item?.ram].filter(Boolean);

          return (
            <div
              key={id}
              className="flex gap-3 p-2.5 bg-white border border-slate-200 rounded-[6px] shadow-[0_4px_12px_-10px_rgba(15,23,42,0.18)]"
            >
              <Link
                to={`/product/${item?.productId}`}
                onClick={closePanel}
                className="w-[74px] h-[74px] flex-shrink-0 rounded-[5px] overflow-hidden bg-slate-100 border border-slate-200 block"
              >
                <img
                  src={item?.image}
                  alt={item?.productTitle || "Product"}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/product/${item?.productId}`}
                    onClick={closePanel}
                    className="text-[12.5px] font-[700] text-slate-900 hover:text-indigo-600 line-clamp-2 no-underline leading-snug"
                  >
                    {item?.productTitle || "Product"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeItem(item?._id)}
                    disabled={Boolean(busy)}
                    aria-label="Remove item"
                    className="w-7 h-7 flex-shrink-0 rounded-[4px] border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    {busy === "del" ? (
                      <CircularProgress size={13} color="inherit" />
                    ) : (
                      <MdOutlineDeleteOutline size={16} />
                    )}
                  </button>
                </div>

                {variants.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {variants.map((v, i) => (
                      <span
                        key={`${id}-v-${i}`}
                        className="text-[10px] font-[700] px-1.5 py-0.5 rounded-[3px] bg-indigo-50 text-indigo-700 border border-indigo-100"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 mt-2">
                  <div className="flex items-center border border-slate-300 rounded-[4px] overflow-hidden bg-white">
                    <button
                      type="button"
                      disabled={qty <= 1 || Boolean(busy)}
                      onClick={() => updateQty(item, qty - 1)}
                      aria-label="Decrease quantity"
                      className="w-6 h-6 flex items-center justify-center bg-slate-50 hover:bg-indigo-50 text-slate-700 disabled:opacity-35 border-0 cursor-pointer"
                    >
                      <FiMinus size={11} />
                    </button>
                    <span className="min-w-[26px] text-center text-[11.5px] font-[800] text-slate-900 flex items-center justify-center">
                      {busy === "qty" ? <CircularProgress size={10} /> : qty}
                    </span>
                    <button
                      type="button"
                      disabled={qty >= maxStock || Boolean(busy)}
                      onClick={() => updateQty(item, qty + 1)}
                      aria-label="Increase quantity"
                      className="w-6 h-6 flex items-center justify-center bg-slate-50 hover:bg-indigo-50 text-slate-700 disabled:opacity-35 border-0 cursor-pointer"
                    >
                      <FiPlus size={11} />
                    </button>
                  </div>

                  <div className="text-right">
                    <div className="text-[13px] font-[800] text-slate-900 leading-none">
                      {inr(Number(item?.price || 0) * qty)}
                    </div>
                    {hasDisc && (
                      <div className="flex items-center justify-end gap-1 mt-0.5">
                        <del className="text-[10px] text-slate-400">
                          {inr(Number(item?.oldPrice) * qty)}
                        </del>
                        {Number(item?.discount) > 0 && (
                          <span className="text-[9.5px] font-[800] text-emerald-700 bg-emerald-50 px-1 rounded-[3px]">
                            {item.discount}%
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pinned Footer Summary */}
      <div className="flex-shrink-0 bg-white border-t border-slate-200 px-4 pt-3 pb-[calc(14px+env(safe-area-inset-bottom,0px))] shadow-[0_-6px_20px_-14px_rgba(15,23,42,0.25)]">
        {totalSavings > 0 && (
          <div className="mb-2 px-2.5 py-1.5 rounded-[4px] bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11.5px] font-[800] flex items-center justify-between">
            <span>🎉 Total Savings</span>
            <span>{inr(totalSavings)}</span>
          </div>
        )}

        <div className="flex items-center justify-between text-[12px] text-slate-600 mb-1">
          <span>
            Subtotal ({items.length} item{items.length === 1 ? "" : "s"}, {totalUnits} qty)
          </span>
          <span className="font-[800] text-slate-900">{inr(totalPrice)}</span>
        </div>

        <div className="flex items-center justify-between text-[14px] font-[800] text-slate-900 pt-2 mb-3 border-t border-dashed border-slate-200">
          <span>Total</span>
          <span style={{ color: "#4f46e5" }}>{inr(totalPrice)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Link
            to="/cart"
            onClick={closePanel}
            className="h-10 rounded-[5px] border-[1.5px] border-indigo-600 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-[800] text-[12.5px] flex items-center justify-center no-underline transition-colors"
          >
            View Cart
          </Link>
          <Link
            to="/checkout"
            onClick={closePanel}
            className="h-10 rounded-[5px] text-white font-[800] text-[12.5px] flex items-center justify-center no-underline shadow-sm hover:opacity-95 transition-opacity"
            style={{ background: "linear-gradient(135deg, #f97316, #ec4899)" }}
          >
            Checkout →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CartPanel;
