import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import 'swiper/css/free-mode';

import { Navigation,FreeMode } from "swiper/modules";
import { Link } from "react-router-dom";
import { useAppContext } from "../../hooks/useAppContext";

// Har category tile ko alag colour milta hai (style: Pages/Home/style.css → .cat-tile)
const CAT_COLORS = ["#FF6B2B", "#7C3AED", "#0D9488", "#EC4899", "#2563EB", "#F59E0B", "#059669", "#EF4444"];

const HomeCatSlider = (props) => {

  const context = useAppContext();

  return (
    <div className="homeCatSlider py-2 lg:py-3">
      <div className="container">
        <Swiper
          slidesPerView={8}
          spaceBetween={8}
          navigation={context?.windowWidth < 992 ? false : true}
          modules={[Navigation, FreeMode]}
          freeMode={true}
          breakpoints={{
            300: {
              slidesPerView: 4,
              spaceBetween: 6,
            },
            550: {
              slidesPerView: 5,
              spaceBetween: 8,
            },
            768: {
              slidesPerView: 6,
              spaceBetween: 8,
            },
            1024: {
              slidesPerView: 7,
              spaceBetween: 8,
            },
            1280: {
              slidesPerView: 8,
              spaceBetween: 8,
            },
          }}
          className="mySwiper"
        >
          {
            props?.data?.map((cat, index) => {
              const color = CAT_COLORS[index % CAT_COLORS.length];
              return (
                <SwiperSlide key={cat?._id || index} style={{ padding: "4px 2px 6px" }}>
                  <Link to={`/products?catId=${cat?._id}`}>
                    <div
                      className="cat-tile py-2 lg:py-2.5 px-1.5 rounded-[5px] text-center flex items-center justify-center flex-col"
                      style={{ "--c": color, "--cs": `${color}1A`, "--cm": `${color}38` }}
                    >
                      <span className="cat-icon w-[40px] h-[40px] lg:w-[46px] lg:h-[46px] p-[2.5px] rounded-full">
                        <span className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center shadow-sm">
                          <img
                            src={cat?.images?.[0]}
                            alt={cat?.name || "category"}
                            loading="lazy"
                            className="w-full h-full object-cover object-top transition-transform duration-300"
                          />
                        </span>
                      </span>
                      <h3 className="text-[10px] lg:text-[11px] font-[600] mt-1.5 mb-0 leading-tight line-clamp-1 w-full px-0.5">{cat?.name}</h3>
                    </div>
                  </Link>
                </SwiperSlide>
              )
            })
          }


        </Swiper>
      </div>
    </div>
  );
};

export default HomeCatSlider;
