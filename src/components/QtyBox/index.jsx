import React, { useEffect, useState } from "react";
import { FiMinus, FiPlus } from "react-icons/fi";

export const QtyBox = ({
  value,
  min = 1,
  max = 99,
  disabled = false,
  handleSelecteQty,
}) => {
  const [qtyVal, setQtyVal] = useState(() =>
    Number.isFinite(Number(value)) ? Number(value) : min
  );

  useEffect(() => {
    if (value !== undefined && Number.isFinite(Number(value))) {
      setQtyVal(Math.min(Math.max(Number(value), min), max));
    }
  }, [value, min, max]);

  const commit = (next) => {
    const clamped = Math.min(Math.max(next, min), max);
    setQtyVal(clamped);
    handleSelecteQty?.(clamped);
  };

  const handleInputChange = (e) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (!digits) {
      setQtyVal(min);
      return;
    }
    commit(parseInt(digits, 10));
  };

  return (
    <div className="qtyBox inline-flex items-center border-[1.5px] border-slate-300 rounded-[5px] bg-white overflow-hidden h-[38px]">
      <button
        type="button"
        onClick={() => commit(qtyVal - 1)}
        disabled={disabled || qtyVal <= min}
        aria-label="Decrease quantity"
        className="w-[32px] h-full flex items-center justify-center bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 disabled:opacity-35 border-0 border-r border-slate-200 cursor-pointer transition-colors"
      >
        <FiMinus size={13} />
      </button>

      <input
        type="number"
        min={min}
        max={max}
        disabled={disabled}
        value={qtyVal}
        onChange={handleInputChange}
        onBlur={() => commit(qtyVal)}
        aria-label="Quantity"
        className="w-[38px] h-full text-center text-[13.5px] font-[800] text-slate-900 bg-white border-0 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />

      <button
        type="button"
        onClick={() => commit(qtyVal + 1)}
        disabled={disabled || qtyVal >= max}
        aria-label="Increase quantity"
        className="w-[32px] h-full flex items-center justify-center bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 disabled:opacity-35 border-0 border-l border-slate-200 cursor-pointer transition-colors"
      >
        <FiPlus size={13} />
      </button>
    </div>
  );
};
