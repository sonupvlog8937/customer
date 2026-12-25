import React, { useState, useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Navigation, Autoplay, Pagination } from "swiper/modules";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../hooks/useAppContext";

/* ─── Skeleton Loader ─────────────────────────────────────── */
const SliderSkeleton = () => (
  <div className="container py-2.5 lg:py-3">
    <div className="w-full h-[165px] sm:h-[240px] lg:h-[320px] xl:h-[350px] bg-gray-200 animate-pulse rounded-md lg:rounded-[5px] overflow-hidden relative">
      <div className="absolute inset-0 animate-shimmer" />
    </div>
  </div>
);

/* ─── Main Component ──────────────────────────────────────── */
const HomeSlider = (props) => {
  const context = useAppContext();
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const swiperRef = useRef(null);

  const slides = props?.data?.length ? [...props.data].reverse() : [];
  const isMobile = context?.windowWidth < 992;

  /**
   * Click pe navigate — but only if user ne swipe/drag nahi kiya.
   * Supported fields: item.link | item.url | item.redirectUrl | item.href
   * External URL → new tab, Internal route → react-router navigate
   */
  const handleSlideClick = (item) => {
    if (isDragging) return;

    const url = item?.link ||
      item?.url ||
      item?.redirectUrl ||
      item?.href ||
      null;

    if (!url) return;

    if (url.startsWith("http://") || url.startsWith("https://")) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      navigate(url);
    }
  };

  if (!slides.length) return <SliderSkeleton />;

  return (
    <>
      <style>{`
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        .animate-shimmer {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 1000px 100%;
          animation: shimmer 1.8s infinite;
        }
        .home-swiper .swiper-button-next,
        .home-swiper .swiper-button-prev { display: none !important; }
        .home-swiper .swiper-pagination-bullet {
          width: 6px; height: 6px;
          background: rgba(255,255,255,0.55);
          opacity: 1;
          transition: all 0.3s ease;
        }
        .home-swiper .swiper-pagination-bullet-active {
          width: 20px;
          border-radius: 4px;
          background: #ffffff;
        }
        .home-swiper .swiper-pagination { bottom: 10px; }

        .slide-clickable img { transition: transform 0.7s cubic-bezier(.22,.61,.36,1); }
        .slide-clickable:hover img { transform: scale(1.02); }
        @media (prefers-reduced-motion: reduce) {
          .slide-clickable img { transition: none; }
        }
      `}</style>

      <section className="homeSlider w-full py-2.5 lg:py-3">
        <div className="container">

          {/* ── Main Banner Swiper ── */}
          <div className="relative rounded-md lg:rounded-[5px] overflow-hidden shadow-[0_10px_30px_rgba(124,58,237,0.14)] ring-1 ring-white/60 group">

            <Swiper
              ref={swiperRef}
              loop={true}
              spaceBetween={0}
              slidesPerView={1}
              modules={[Navigation, Autoplay, Pagination]}
              autoplay={{ delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true }}
              speed={750}
              pagination={{ clickable: true }}
              onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
              onTouchStart={() => setIsDragging(false)}
              onTouchMove={() => setIsDragging(true)}
              onTouchEnd={() => setTimeout(() => setIsDragging(false), 100)}
              className="home-swiper w-full"
            >
              {slides.map((item, index) => {
                const hasLink = !!(item?.link || item?.url || item?.redirectUrl || item?.href);

                return (
                  <SwiperSlide key={index}>
                    <div
                      onClick={() => handleSlideClick(item)}
                      onKeyDown={(e) => e.key === "Enter" && handleSlideClick(item)}
                      role={hasLink ? "link" : undefined}
                      tabIndex={hasLink ? 0 : undefined}
                      aria-label={hasLink ? (item?.title || `Banner ${index + 1}`) : undefined}
                      className={`
                        relative w-full h-[165px] sm:h-[240px] lg:h-[320px] xl:h-[350px] overflow-hidden
                        ${hasLink ? "slide-clickable cursor-pointer" : "cursor-default"}
                      `}
                    >
                      {/* Banner Image */}
                      <img
                        src={item?.images?.[0]}
                        alt={item?.title || `Banner ${index + 1}`}
                        className="w-full h-full object-cover"
                        loading={index === 0 ? "eager" : "lazy"}
                      />

                      {/* Bottom gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />

                      {/* "Tap to explore" hint on mobile for clickable slides */}
                      {hasLink && isMobile && (
                        <div className="absolute bottom-8 right-3 z-10 pointer-events-none">
                          <span className="flex items-center gap-1 bg-black/40 backdrop-blur-sm text-white text-[10px] font-medium px-2.5 py-1 rounded-full">
                            Tap to explore
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                          </span>
                        </div>
                      )}

                      {/* Optional text overlay */}
                      {(item?.title || item?.subtitle || item?.badge) && (
                        <div className="absolute bottom-8 left-4 sm:left-6 lg:left-10 max-w-xs sm:max-w-sm lg:max-w-md z-10 pointer-events-none">
                          {item?.badge && (
                            <span className="inline-block mb-1.5 px-2.5 py-0.5 rounded-full text-[9.5px] sm:text-[10.5px] font-bold tracking-wider uppercase bg-gradient-to-r from-[#FF6B2B] to-[#EC4899] text-white shadow-md">
                              {item.badge}
                            </span>
                          )}
                          {item?.title && (
                            <h2 className="text-white text-[15px] sm:text-[20px] lg:text-[28px] font-bold leading-tight drop-shadow-md">
                              {item.title}
                            </h2>
                          )}
                          {item?.subtitle && (
                            <p className="text-white/85 text-[11px] sm:text-[12.5px] mt-1 drop-shadow">
                              {item.subtitle}
                            </p>
                          )}
                          {hasLink && item?.cta && (
                            <span className="inline-block mt-2 px-3.5 py-1.5 bg-white text-gray-900 text-[11px] font-bold rounded-full shadow-md">
                              {item.cta} →
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </SwiperSlide>
                );
              })}
            </Swiper>

            {/* ── Custom Arrow Buttons (desktop) ── */}
            {!isMobile && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); swiperRef.current?.swiper?.slidePrev(); }}
                  className="absolute left-2.5 lg:left-3 top-1/2 -translate-y-1/2 z-20
                    w-8 h-8 lg:w-9 lg:h-9 flex items-center justify-center
                    bg-white/90 hover:bg-white text-gray-800 rounded-full shadow-lg
                    border border-white/60 opacity-0 group-hover:opacity-100
                    transition-all duration-300 hover:scale-110 active:scale-95"
                  aria-label="Previous slide"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); swiperRef.current?.swiper?.slideNext(); }}
                  className="absolute right-2.5 lg:right-3 top-1/2 -translate-y-1/2 z-20
                    w-8 h-8 lg:w-9 lg:h-9 flex items-center justify-center
                    bg-white/90 hover:bg-white text-gray-800 rounded-full shadow-lg
                    border border-white/60 opacity-0 group-hover:opacity-100
                    transition-all duration-300 hover:scale-110 active:scale-95"
                  aria-label="Next slide"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {/* ── Slide Counter ── */}
            <div className="absolute top-2.5 right-2.5 z-20 bg-black/45 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded-full pointer-events-none border border-white/15">
              {activeIndex + 1} / {slides.length}
            </div>

          </div>

        </div>
      </section>
    </>
  );
};

export default HomeSlider;