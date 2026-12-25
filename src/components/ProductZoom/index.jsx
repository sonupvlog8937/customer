import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import {
  FiZoomIn,
  FiZoomOut,
  FiMaximize2,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiRotateCcw,
  FiImage,
} from "react-icons/fi";

/* ─────────────────────────────────────────────
   Helpers — Badge matching ProductItem
───────────────────────────────────────────── */
const BADGE_STYLES = {
  oos:    { label: "Out of Stock",    bg: "linear-gradient(135deg, #475569, #1e293b)", color: "#fff" },
  best:   { label: "Best Seller",     bg: "linear-gradient(135deg, #10b981, #059669)", color: "#fff" },
  trend:  { label: "Trending",        bg: "linear-gradient(135deg, #f43f5e, #ec4899)", color: "#fff" },
  choice: { label: "Zeedaddy Choice", bg: "linear-gradient(135deg, #4f46e5, #7c3aed)", color: "#fff" },
  sale:   { label: "Sale",            bg: "linear-gradient(135deg, #f59e0b, #ea580c)", color: "#fff" },
};

const resolveBadge = (badge, countInStock) => {
  if (countInStock !== undefined && countInStock !== null && Number(countInStock) <= 0) {
    return BADGE_STYLES.oos;
  }
  const raw = typeof badge === "string" ? badge.trim() : "";
  if (raw === "Best Seller") return BADGE_STYLES.best;
  if (raw === "Trending") return BADGE_STYLES.trend;
  if (raw === "Zeedaddy Choice") return BADGE_STYLES.choice;
  if (raw === "Sale") return BADGE_STYLES.sale;
  return null;
};

/* ─────────────────────────────────────────────
   Full-Screen Interactive Lightbox
───────────────────────────────────────────── */
const ZoomOverlay = ({ images, initialIndex = 0, productName = "", onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(
    Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1))
  );
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStart = useRef(null);
  const lastPos = useRef({ x: 0, y: 0 });
  const lastTouchDist = useRef(null);
  const lastScale = useRef(1);
  const containerRef = useRef(null);
  const lastTap = useRef(0);
  const thumbsRef = useRef(null);

  const total = images.length;
  const activeSrc = images[currentIndex] || "";

  const resetZoom = useCallback(() => {
    setScale(1);
    setPos({ x: 0, y: 0 });
    lastScale.current = 1;
    lastPos.current = { x: 0, y: 0 };
  }, []);

  const zoomTo = useCallback((nextScale) => {
    const clamped = Math.min(Math.max(nextScale, 1), 4);
    setScale(clamped);
    lastScale.current = clamped;
    if (clamped <= 1) {
      setPos({ x: 0, y: 0 });
      lastPos.current = { x: 0, y: 0 };
    }
  }, []);

  const goIndex = useCallback(
    (next) => {
      if (total <= 1) return;
      const clamped = (next + total) % total;
      setCurrentIndex(clamped);
      resetZoom();
    },
    [total, resetZoom]
  );

  const handleDoubleAction = useCallback(
    (cx, cy) => {
      if (scale > 1.05) {
        resetZoom();
      } else {
        const newScale = 2.5;
        const rect = containerRef.current?.getBoundingClientRect();
        let ox = 0;
        let oy = 0;
        if (rect) {
          ox = (rect.width / 2 - cx) * (newScale - 1);
          oy = (rect.height / 2 - cy) * (newScale - 1);
        }
        setScale(newScale);
        setPos({ x: ox, y: oy });
        lastScale.current = newScale;
        lastPos.current = { x: ox, y: oy };
      }
    },
    [scale, resetZoom]
  );

  /* Mouse pan */
  const onMouseDown = (e) => {
    if (scale <= 1) return;
    setIsDragging(true);
    dragStart.current = {
      x: e.clientX - lastPos.current.x,
      y: e.clientY - lastPos.current.y,
    };
  };
  const onMouseMove = (e) => {
    if (!isDragging || !dragStart.current) return;
    const nx = e.clientX - dragStart.current.x;
    const ny = e.clientY - dragStart.current.y;
    setPos({ x: nx, y: ny });
    lastPos.current = { x: nx, y: ny };
  };
  const onMouseUp = () => setIsDragging(false);

  const onDblClick = (e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    handleDoubleAction(e.clientX - (rect?.left || 0), e.clientY - (rect?.top || 0));
  };

  /* Touch pinch & pan */
  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastTouchDist.current = Math.hypot(dx, dy);
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTap.current < 280) {
        const rect = containerRef.current?.getBoundingClientRect();
        handleDoubleAction(
          e.touches[0].clientX - (rect?.left || 0),
          e.touches[0].clientY - (rect?.top || 0)
        );
      }
      lastTap.current = now;
      if (scale > 1) {
        dragStart.current = {
          x: e.touches[0].clientX - lastPos.current.x,
          y: e.touches[0].clientY - lastPos.current.y,
        };
        setIsDragging(true);
      }
    }
  };
  const onTouchMove = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (lastTouchDist.current) {
        const ratio = dist / lastTouchDist.current;
        const newScale = Math.min(Math.max(lastScale.current * ratio, 1), 4);
        setScale(newScale);
        lastScale.current = newScale;
        if (newScale <= 1) {
          setPos({ x: 0, y: 0 });
          lastPos.current = { x: 0, y: 0 };
        }
      }
      lastTouchDist.current = dist;
    } else if (e.touches.length === 1 && isDragging && scale > 1 && dragStart.current) {
      const nx = e.touches[0].clientX - dragStart.current.x;
      const ny = e.touches[0].clientY - dragStart.current.y;
      setPos({ x: nx, y: ny });
      lastPos.current = { x: nx, y: ny };
    }
  };
  const onTouchEnd = () => {
    lastTouchDist.current = null;
    setIsDragging(false);
  };

  /* Wheel zoom */
  const onWheel = (e) => {
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    zoomTo(scale + delta);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") goIndex(currentIndex + 1);
      else if (e.key === "ArrowLeft") goIndex(currentIndex - 1);
      else if (e.key === "+" || e.key === "=") zoomTo(scale + 0.5);
      else if (e.key === "-" || e.key === "_") zoomTo(scale - 0.5);
      else if (e.key === "0") resetZoom();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, goIndex, currentIndex, zoomTo, scale, resetZoom]);

  useEffect(() => {
    const el = thumbsRef.current?.querySelector(`[data-lb-idx="${currentIndex}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [currentIndex]);

  return (
    <div
      className="pz-lb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={productName ? `${productName} gallery` : "Product image gallery"}
    >
      {/* Top Bar */}
      <div className="pz-lb-top">
        <div className="pz-lb-counter">
          {currentIndex + 1} / {total}
        </div>

        <div className="pz-lb-tools">
          <button
            type="button"
            className="pz-lb-btn"
            onClick={() => zoomTo(scale - 0.5)}
            disabled={scale <= 1}
            aria-label="Zoom out"
          >
            <FiZoomOut size={16} />
          </button>
          <span className="pz-lb-pct">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            className="pz-lb-btn"
            onClick={() => zoomTo(scale + 0.5)}
            disabled={scale >= 4}
            aria-label="Zoom in"
          >
            <FiZoomIn size={16} />
          </button>
          {scale > 1.05 && (
            <button
              type="button"
              className="pz-lb-btn"
              onClick={resetZoom}
              aria-label="Reset zoom"
              title="Reset zoom"
            >
              <FiRotateCcw size={15} />
            </button>
          )}
          <button
            type="button"
            className="pz-lb-btn pz-lb-close"
            onClick={onClose}
            aria-label="Close gallery"
          >
            <FiX size={18} />
          </button>
        </div>
      </div>

      {/* Prev / Next */}
      {total > 1 && (
        <>
          <button
            type="button"
            className="pz-lb-nav left"
            onClick={() => goIndex(currentIndex - 1)}
            aria-label="Previous image"
          >
            <FiChevronLeft size={22} />
          </button>
          <button
            type="button"
            className="pz-lb-nav right"
            onClick={() => goIndex(currentIndex + 1)}
            aria-label="Next image"
          >
            <FiChevronRight size={22} />
          </button>
        </>
      )}

      {/* Stage */}
      <div
        ref={containerRef}
        className="pz-lb-stage"
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onDoubleClick={onDblClick}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onWheel={onWheel}
        style={{
          cursor: scale > 1 ? (isDragging ? "grabbing" : "grab") : "zoom-in",
        }}
      >
        <img
          key={activeSrc}
          src={activeSrc}
          alt={productName ? `${productName} - ${currentIndex + 1}` : `Image ${currentIndex + 1}`}
          draggable={false}
          className="pz-lb-img"
          style={{
            transform: `scale(${scale}) translate(${pos.x / scale}px, ${pos.y / scale}px)`,
            transition: isDragging ? "none" : "transform 0.25s cubic-bezier(0.22,1,0.36,1)",
          }}
        />
      </div>

      {/* Mini Thumbnail Strip */}
      {total > 1 ? (
        <div className="pz-lb-thumbs" ref={thumbsRef}>
          {images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              data-lb-idx={i}
              className={`pz-lb-thumb${i === currentIndex ? " active" : ""}`}
              onClick={() => goIndex(i)}
              aria-label={`View image ${i + 1}`}
            >
              <img src={src} alt="" draggable={false} />
            </button>
          ))}
        </div>
      ) : (
        <div className="pz-lb-hint">
          {scale > 1.05 ? "Drag to pan · Double-tap to reset" : "Double-tap, scroll or pinch to zoom"}
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   Scoped Styles
───────────────────────────────────────────── */
const styles = `
  .pz-wrapper {
    font-family: 'DM Sans', 'Outfit', system-ui, sans-serif;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .pz-wrapper * { box-sizing: border-box; }

  @keyframes pz-lbIn {
    from { opacity: 0; transform: scale(0.97); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes pz-fade {
    from { opacity: 0.4; }
    to   { opacity: 1; }
  }

  /* ── Main Stage ── */
  .pz-stage {
    position: relative;
    width: 100%;
    overflow: hidden;
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    cursor: zoom-in;
    aspect-ratio: 1 / 1;
    outline: none;
  }
  @media (max-width: 1023px) {
    .pz-stage {
      border-radius: 0;
      border-left: none;
      border-right: none;
      max-height: 78vw;
      min-height: 300px;
      aspect-ratio: 1 / 1;
    }
  }
  @media (min-width: 640px) and (max-width: 1023px) {
    .pz-stage {
      max-height: 500px;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
    }
  }
  @media (min-width: 1024px) {
    .pz-stage {
      aspect-ratio: 1 / 1;
      max-height: 560px;
    }
  }
  .pz-stage:focus-visible {
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.35);
  }

  .pz-stage .swiper,
  .pz-stage .swiper-wrapper,
  .pz-stage .swiper-slide {
    width: 100% !important;
    height: 100% !important;
  }

  .pz-main-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #ffffff;
    display: block;
    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    user-select: none;
    pointer-events: none;
  }
  .pz-stage:hover .pz-main-img {
    transform: scale(1.035);
  }
  .pz-fade { animation: pz-fade 0.25s ease; }

  /* ── Placeholder ── */
  .pz-empty {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #94a3b8;
    font-size: 13px;
    font-weight: 600;
  }

  /* ── Badges & Overlays ── */
  .pz-badge {
    position: absolute;
    top: 12px;
    left: 12px;
    z-index: 12;
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.2);
    pointer-events: none;
  }
  .pz-sponsored {
    position: absolute;
    bottom: 12px;
    left: 12px;
    z-index: 12;
    padding: 3px 9px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #ffffff;
    background: rgba(15, 23, 42, 0.72);
    backdrop-filter: blur(6px);
    pointer-events: none;
  }
  .pz-counter {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 12;
    background: rgba(15, 23, 42, 0.68);
    backdrop-filter: blur(8px);
    border-radius: 4px;
    padding: 4px 9px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.03em;
    color: #ffffff;
    pointer-events: none;
  }
  .pz-zoom-icon {
    position: absolute;
    bottom: 12px;
    right: 12px;
    z-index: 12;
    height: 34px;
    padding: 0 11px;
    border: 1px solid rgba(15, 23, 42, 0.08);
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(8px);
    color: #0f172a;
    font-size: 11.5px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
    opacity: 0.92;
    transition: all 0.16s ease;
  }
  .pz-zoom-icon:hover {
    background: #0f172a;
    color: #ffffff;
    transform: translateY(-1px);
  }
  @media (max-width: 639px) {
    .pz-zoom-icon .pz-zoom-label { display: none; }
    .pz-zoom-icon { width: 34px; padding: 0; justify-content: center; }
  }

  /* ── Stage Nav Arrows ── */
  .pz-arrow {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: 12;
    width: 36px;
    height: 36px;
    border: 1px solid #e2e8f0;
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.94);
    color: #0f172a;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.14);
    transition: all 0.16s ease;
  }
  .pz-arrow.left { left: 12px; }
  .pz-arrow.right { right: 12px; }
  .pz-arrow:hover {
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    border-color: transparent;
    color: #ffffff;
    transform: translateY(-50%) scale(1.06);
  }
  @media (hover: hover) and (min-width: 1024px) {
    .pz-arrow { opacity: 0; pointer-events: none; }
    .pz-stage:hover .pz-arrow { opacity: 1; pointer-events: auto; }
  }
  @media (max-width: 639px) {
    .pz-arrow { width: 32px; height: 32px; opacity: 0.88; }
    .pz-arrow.left { left: 8px; }
    .pz-arrow.right { right: 8px; }
  }

  /* ── Thumbnail Strip ── */
  .pz-thumb-rail {
    display: flex;
    align-items: center;
    gap: 8px;
    overflow-x: auto;
    padding: 4px 2px 6px;
    scrollbar-width: none;
  }
  .pz-thumb-rail::-webkit-scrollbar { display: none; }
  @media (max-width: 1023px) {
    .pz-thumb-rail { padding: 4px 12px 6px; }
  }
  .pz-thumb {
    position: relative;
    width: 64px;
    height: 64px;
    flex-shrink: 0;
    padding: 2px;
    border-radius: 5px;
    border: 2px solid #e2e8f0;
    background: #ffffff;
    cursor: pointer;
    overflow: hidden;
    transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
  }
  @media (max-width: 639px) {
    .pz-thumb { width: 56px; height: 56px; }
  }
  .pz-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 4px;
    display: block;
  }
  .pz-thumb:hover { border-color: #94a3b8; transform: translateY(-1px); }
  .pz-thumb.active {
    border-color: transparent;
    background: linear-gradient(135deg, #4f46e5, #ec4899, #f59e0b);
    transform: scale(1.04);
    box-shadow: 0 6px 16px -6px rgba(79, 70, 229, 0.55);
  }

  /* ── Fullscreen Lightbox ── */
  .pz-lb-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1400;
    background: rgba(2, 6, 23, 0.96);
    backdrop-filter: blur(12px);
    display: flex;
    flex-direction: column;
    animation: pz-lbIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    touch-action: none;
  }
  .pz-lb-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    flex-shrink: 0;
    z-index: 10;
  }
  .pz-lb-counter {
    color: #f8fafc;
    font-size: 13px;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.12);
    padding: 5px 12px;
    border-radius: 5px;
  }
  .pz-lb-tools {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .pz-lb-pct {
    color: #cbd5e1;
    font-size: 12px;
    font-weight: 700;
    min-width: 42px;
    text-align: center;
  }
  .pz-lb-btn {
    width: 36px;
    height: 36px;
    border-radius: 5px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.15s ease;
  }
  .pz-lb-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.22); transform: scale(1.04); }
  .pz-lb-btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .pz-lb-close:hover { background: #e11d48 !important; border-color: #e11d48 !important; }

  .pz-lb-stage {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    user-select: none;
    position: relative;
  }
  .pz-lb-img {
    max-width: 92vw;
    max-height: 100%;
    object-fit: contain;
    transform-origin: center center;
    will-change: transform;
    pointer-events: none;
    user-select: none;
    border-radius: 4px;
  }

  .pz-lb-nav {
    position: fixed;
    top: 50%;
    transform: translateY(-50%);
    z-index: 15;
    width: 44px;
    height: 44px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(15, 23, 42, 0.72);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.16s ease;
  }
  .pz-lb-nav:hover { background: linear-gradient(135deg, #4f46e5, #ec4899); border-color: transparent; }
  .pz-lb-nav.left { left: 16px; }
  .pz-lb-nav.right { right: 16px; }
  @media (max-width: 639px) {
    .pz-lb-nav { width: 36px; height: 36px; }
    .pz-lb-nav.left { left: 8px; }
    .pz-lb-nav.right { right: 8px; }
  }

  .pz-lb-thumbs {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 16px calc(14px + env(safe-area-inset-bottom, 0px));
    overflow-x: auto;
    scrollbar-width: none;
  }
  .pz-lb-thumbs::-webkit-scrollbar { display: none; }
  .pz-lb-thumb {
    width: 52px;
    height: 52px;
    flex-shrink: 0;
    padding: 2px;
    border-radius: 5px;
    border: 2px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.08);
    cursor: pointer;
    overflow: hidden;
    opacity: 0.65;
    transition: opacity 0.15s ease, transform 0.15s ease;
  }
  .pz-lb-thumb img { width: 100%; height: 100%; object-fit: cover; border-radius: 3px; display: block; }
  .pz-lb-thumb.active {
    opacity: 1;
    border-color: transparent;
    background: linear-gradient(135deg, #6366f1, #ec4899, #f59e0b);
    transform: scale(1.08);
  }
  .pz-lb-hint {
    flex-shrink: 0;
    text-align: center;
    padding: 12px 16px calc(16px + env(safe-area-inset-bottom, 0px));
    color: rgba(255, 255, 255, 0.55);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
`;

/* ─────────────────────────────────────────────
   ProductZoom Component
───────────────────────────────────────────── */
export const ProductZoom = (props) => {
  const {
    images: rawImages,
    badge,
    countInStock,
    isSponsored,
    productName = "",
  } = props || {};

  const images = useMemo(() => {
    if (!Array.isArray(rawImages)) return [];
    const seen = new Set();
    const cleaned = [];
    rawImages.forEach((img) => {
      if (typeof img === "string") {
        const trimmed = img.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          cleaned.push(trimmed);
        }
      }
    });
    return cleaned;
  }, [rawImages]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const swiperRef = useRef(null);
  const thumbRailRef = useRef(null);

  const total = images.length;
  const badgeInfo = useMemo(() => resolveBadge(badge, countInStock), [badge, countInStock]);

  const goTo = useCallback(
    (index) => {
      if (total === 0) return;
      const clamped = Math.min(Math.max(0, index), total - 1);
      setSlideIndex(clamped);
      swiperRef.current?.swiper?.slideTo(clamped);
    },
    [total]
  );

  const goPrev = (e) => {
    e.stopPropagation();
    goTo(slideIndex - 1);
  };
  const goNext = (e) => {
    e.stopPropagation();
    goTo(slideIndex + 1);
  };

  const openLightbox = () => {
    if (total > 0) setLightboxOpen(true);
  };

  const onStageKeyDown = (e) => {
    if (e.key === "ArrowLeft") goTo(slideIndex - 1);
    else if (e.key === "ArrowRight") goTo(slideIndex + 1);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLightbox();
    }
  };

  // Reset slide cleanly whenever image array changes (e.g., color variant switch)
  useEffect(() => {
    setSlideIndex(0);
    swiperRef.current?.swiper?.slideTo(0, 0);
  }, [images]);

  // Keep active thumbnail smoothly scrolled into view
  useEffect(() => {
    const activeThumb = thumbRailRef.current?.querySelector(`[data-pz-idx="${slideIndex}"]`);
    activeThumb?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [slideIndex]);

  return (
    <>
      <style>{styles}</style>

      {lightboxOpen && total > 0 && (
        <ZoomOverlay
          images={images}
          initialIndex={slideIndex}
          productName={productName}
          onClose={() => setLightboxOpen(false)}
        />
      )}

      <div className="pz-wrapper">
        {/* Main Stage */}
        <div
          className="pz-stage"
          onClick={openLightbox}
          onKeyDown={onStageKeyDown}
          tabIndex={0}
          role="button"
          aria-label="Open fullscreen product gallery"
        >
          {badgeInfo && (
            <span className="pz-badge" style={{ background: badgeInfo.bg, color: badgeInfo.color }}>
              {badgeInfo.label}
            </span>
          )}

          {isSponsored && <span className="pz-sponsored">Sponsored</span>}

          {total > 1 && (
            <div className="pz-counter">
              {slideIndex + 1} / {total}
            </div>
          )}

          {total > 0 && (
            <button
              type="button"
              className="pz-zoom-icon"
              onClick={(e) => {
                e.stopPropagation();
                openLightbox();
              }}
              aria-label="Zoom image"
            >
              <FiMaximize2 size={13} />
              <span className="pz-zoom-label">Zoom</span>
            </button>
          )}

          {total > 1 && slideIndex > 0 && (
            <button type="button" className="pz-arrow left" onClick={goPrev} aria-label="Previous image">
              <FiChevronLeft size={18} />
            </button>
          )}
          {total > 1 && slideIndex < total - 1 && (
            <button type="button" className="pz-arrow right" onClick={goNext} aria-label="Next image">
              <FiChevronRight size={18} />
            </button>
          )}

          {total > 0 ? (
            <Swiper
              ref={swiperRef}
              slidesPerView={1}
              spaceBetween={0}
              onSlideChange={(s) => {
                if (s.activeIndex !== slideIndex) {
                  setSlideIndex(s.activeIndex);
                }
              }}
              style={{ width: "100%", height: "100%" }}
            >
              {images.map((item, i) => (
                <SwiperSlide key={`${item}-${i}`}>
                  <div
                    className={i === slideIndex ? "pz-fade" : ""}
                    style={{ width: "100%", height: "100%" }}
                  >
                    <img
                      className="pz-main-img"
                      src={item}
                      alt={productName ? `${productName} - ${i + 1}` : `Product ${i + 1}`}
                      loading={i === 0 ? "eager" : "lazy"}
                      draggable={false}
                    />
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className="pz-empty">
              <FiImage size={36} />
              <span>No image available</span>
            </div>
          )}
        </div>

        {/* Scrollable Thumbnail Strip */}
        {total > 1 && (
          <div className="pz-thumb-rail" ref={thumbRailRef} aria-label="Product thumbnails">
            {images.map((src, i) => (
              <button
                key={`thumb-${src}-${i}`}
                type="button"
                data-pz-idx={i}
                className={`pz-thumb${i === slideIndex ? " active" : ""}`}
                onClick={() => goTo(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === slideIndex ? "true" : undefined}
              >
                <img src={src} alt="" loading="lazy" draggable={false} />
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
