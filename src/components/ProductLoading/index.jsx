import React from 'react';

/**
 * ProductLoading - Compact skeleton loader matching ProductItem card design
 * - Responsive grid support (2 cols mobile, 5 cols lg desktop)
 * - Smooth shimmer animation
 */
const ProductLoading = ({ count = 20, showRating = true }) => {
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 lg:gap-3">
        {Array.from({ length: count }).map((_, index) => (
          <ProductSkeleton key={index} showRating={showRating} />
        ))}
      </div>
      <style>{`
        @keyframes pl-shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes pl-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.65; }
        }
      `}</style>
    </>
  );
};

const ProductSkeleton = ({ showRating }) => {
  return (
    <div
      className="relative bg-white rounded-[8px] overflow-hidden border border-gray-100"
      style={{
        boxShadow: '0 2px 10px rgba(15,23,42,0.04)',
        animation: 'pl-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }}
    >
      {/* Image Area */}
      <div
        className="relative w-full bg-gradient-to-br from-violet-50 via-gray-100 to-orange-50"
        style={{ aspectRatio: '1 / 1' }}
      >
        <div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-40"
          style={{
            animation: 'pl-shimmer 1.8s infinite',
            backgroundSize: '200% 100%',
          }}
        />
      </div>

      {/* Info Area */}
      <div className="p-2.5">
        <div className="h-2.5 w-12 rounded bg-violet-100 mb-1.5" />
        <div className="h-3 w-full rounded bg-gray-200 mb-1.5" />
        {showRating && (
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-4 w-9 rounded bg-emerald-100" />
            <div className="h-2.5 w-8 rounded bg-gray-200" />
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <div className="h-4 w-12 rounded bg-orange-100" />
          <div className="h-3 w-9 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
};

export default ProductLoading;
