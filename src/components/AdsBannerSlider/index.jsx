import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/free-mode";

import { Navigation, FreeMode, Autoplay } from "swiper/modules";
import { useAppContext } from "../../hooks/useAppContext";
import { Link } from "react-router-dom";

const AdsBannerSlider = ({ data = [] }) => {
  const context = useAppContext();
  if (!Array.isArray(data) || data.length === 0) return null;

  return (
    <section className="w-full py-2.5">
      <Swiper
        spaceBetween={10}
        navigation={context?.windowWidth >= 992}
        autoplay={{ delay: 3200, disableOnInteraction: false }}
        modules={[Navigation, FreeMode, Autoplay]}
        breakpoints={{
          0: { slidesPerView: 1.2, spaceBetween: 8 },
          480: { slidesPerView: 2, spaceBetween: 10 },
          768: { slidesPerView: 3, spaceBetween: 10 },
          1200: { slidesPerView: 4, spaceBetween: 12 },
        }}
        className="w-full"
      >
        {data.map((item, index) => (
          <SwiperSlide key={item?._id || index}>
            <Link to={`/products?catId=${item?.catId || ""}`} className="block group no-underline">
              <div className="relative overflow-hidden rounded-[6px] shadow-sm hover:shadow-md transition-all duration-300 border border-slate-200 bg-white">
                <div className="relative w-full aspect-[16/10]">
                  <img
                    src={item?.images?.[0]}
                    alt={item?.bannerTitle || "banner"}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h3 className="text-[12.5px] md:text-[13.5px] font-[800] leading-snug line-clamp-1 mb-0">
                      {item?.bannerTitle || "Special Offer"}
                    </h3>
                    {item?.subTitle && (
                      <p className="text-[10.5px] text-white/80 mt-0.5 mb-0 line-clamp-1">
                        {item.subTitle}
                      </p>
                    )}
                    <span className="inline-block mt-2 px-2.5 py-1 bg-white/95 text-slate-900 text-[10px] font-[800] rounded-[4px] group-hover:bg-gradient-to-r group-hover:from-[#ff6b2b] group-hover:to-[#ec4899] group-hover:text-white transition-all duration-300 shadow-sm">
                      Explore →
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
};

export default AdsBannerSlider;
