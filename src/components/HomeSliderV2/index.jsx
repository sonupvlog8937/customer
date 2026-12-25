import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/navigation";
import "swiper/css/pagination";

import { EffectFade, Navigation, Pagination, Autoplay } from "swiper/modules";
import { Link } from "react-router-dom";
import { useAppContext } from "../../hooks/useAppContext";

const HomeBannerV2 = ({ data = [] }) => {
  const context = useAppContext();
  const slides = (Array.isArray(data) ? data : []).filter(
    (item) => item?.isDisplayOnHomeBanner && item?.bannerimages?.length
  );
  if (slides.length === 0) return null;

  return (
    <Swiper
      loop={slides.length > 1}
      slidesPerView={1}
      effect="fade"
      navigation={context?.windowWidth >= 992 && slides.length > 1}
      pagination={{ clickable: true }}
      autoplay={slides.length > 1 ? { delay: 3500, disableOnInteraction: false } : false}
      modules={[EffectFade, Navigation, Pagination, Autoplay]}
      className="homeSliderV2 rounded-[6px] overflow-hidden shadow-[0_10px_28px_-14px_rgba(15,23,42,0.3)] border border-slate-200"
    >
      {slides.map((item, index) => (
        <SwiperSlide key={item?._id || index}>
          <div className="relative w-full h-[210px] sm:h-[250px] lg:h-[296px] overflow-hidden rounded-[6px]">
            <img
              src={item.bannerimages[0]}
              alt={item?.name || "Featured product"}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-indigo-950/48 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="px-5 sm:px-8 lg:px-10">
                <div className="max-w-[380px] text-white space-y-1.5">
                  <span className="inline-block px-2 py-0.5 rounded-[4px] bg-amber-400/20 border border-amber-300/40 text-[10px] font-[800] uppercase tracking-widest text-amber-200">
                    {item?.brand || "Featured"}
                  </span>
                  <h2 className="text-[18px] sm:text-[22px] lg:text-[26px] font-[800] leading-tight mb-0 line-clamp-2">
                    {item?.name}
                  </h2>
                  <p className="text-[11px] text-white/75 mb-0 pt-0.5">Starting at only</p>
                  <h3 className="text-[17px] sm:text-[21px] font-[800] text-amber-300 leading-none mb-0">
                    {Number(item?.price || 0).toLocaleString("en-IN", {
                      style: "currency",
                      currency: "INR",
                      maximumFractionDigits: 0,
                    })}
                  </h3>
                  <Link
                    to={`/product/${item?._id}`}
                    className="inline-flex items-center gap-1.5 text-[11.5px] font-[800] text-white px-4 py-2 rounded-[5px] mt-2 no-underline shadow-md"
                    style={{ background: "linear-gradient(135deg, #f97316, #ec4899)" }}
                  >
                    Shop Now →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  );
};

export default HomeBannerV2;
