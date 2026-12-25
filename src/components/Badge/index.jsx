import React from "react";
import {
  FiCheck,
  FiClock,
  FiPackage,
  FiTruck,
  FiXCircle,
  FiRotateCcw,
  FiAlertCircle,
} from "react-icons/fi";

const STATUS_MAP = {
  pending:          { bg: "#fff7ed", bd: "#fed7aa", fg: "#c2410c", Icon: FiClock,       label: "Pending" },
  confirm:          { bg: "#ecfdf5", bd: "#a7f3d0", fg: "#047857", Icon: FiCheck,       label: "Confirmed" },
  confirmed:        { bg: "#ecfdf5", bd: "#a7f3d0", fg: "#047857", Icon: FiCheck,       label: "Confirmed" },
  processing:       { bg: "#eef2ff", bd: "#c7d2fe", fg: "#3730a3", Icon: FiPackage,     label: "Processing" },
  packed:           { bg: "#f5f3ff", bd: "#ddd6fe", fg: "#6d28d9", Icon: FiPackage,     label: "Packed" },
  shipped:          { bg: "#ecfeff", bd: "#a5f3fc", fg: "#0e7490", Icon: FiTruck,       label: "Shipped" },
  out_for_delivery: { bg: "#e0f2fe", bd: "#bae6fd", fg: "#0369a1", Icon: FiTruck,       label: "Out for Delivery" },
  delivered:        { bg: "#10b981", bd: "#059669", fg: "#ffffff", Icon: FiCheck,       label: "Delivered" },
  paid:             { bg: "#ecfdf5", bd: "#a7f3d0", fg: "#047857", Icon: FiCheck,       label: "Paid" },
  cancelled:        { bg: "#fff1f2", bd: "#fecdd3", fg: "#be123c", Icon: FiXCircle,     label: "Cancelled" },
  canceled:         { bg: "#fff1f2", bd: "#fecdd3", fg: "#be123c", Icon: FiXCircle,     label: "Cancelled" },
  failed:           { bg: "#fef2f2", bd: "#fecaca", fg: "#b91c1c", Icon: FiAlertCircle, label: "Failed" },
  refunded:         { bg: "#fdf2f8", bd: "#fbcfe8", fg: "#9d174d", Icon: FiRotateCcw,   label: "Refunded" },
  returned:         { bg: "#fefce8", bd: "#fde68a", fg: "#a16207", Icon: FiRotateCcw,   label: "Returned" },
};

const Badge = ({ status = "", className = "" }) => {
  const key = String(status || "").trim().toLowerCase().replace(/\s+/g, "_");
  const meta = STATUS_MAP[key] || {
    bg: "#f1f5f9",
    bd: "#cbd5e1",
    fg: "#334155",
    Icon: null,
    label: status || "Status",
  };
  const Icon = meta.Icon;

  return (
    <span
      className={`inline-flex items-center justify-center gap-1 py-1 px-2.5 rounded-[4px] text-[11px] font-[800] leading-none capitalize border whitespace-nowrap ${className}`}
      style={{
        backgroundColor: meta.bg,
        borderColor: meta.bd,
        color: meta.fg,
      }}
    >
      {Icon && <Icon size={12} />}
      <span>{meta.label}</span>
    </span>
  );
};

export default Badge;
