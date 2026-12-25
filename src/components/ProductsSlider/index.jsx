import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/free-mode";

import { Navigation, FreeMode } from "swiper/modules";
import ProductItem from "../ProductItem";
import { useAppContext } from "../../hooks/useAppContext";

const ProductsSlider = ({ data = [], items = 5 }) => {
  const context = useAppContext();
  if (!Array.isArray(data) || data.length === 0) return null;

  return (
    <div className="productsSlider pt-1 lg:pt-3 pb-0">
      <Swiper
        slidesPerView={items}
        spaceBetween={10}
        navigation={context?.windowWidth >= 992}
        modules={[Navigation, FreeMode]}
        freeMode={true}
        breakpoints={{
          0: { slidesPerView: 2, spaceBetween: 8 },
          640: { slidesPerView: 3, spaceBetween: 10 },
          900: { slidesPerView: 4, spaceBetween: 10 },
          1150: { slidesPerView: 5, spaceBetween: 12 },
        }}
        className="mySwiper"
      >
        {data.map((item, index) => (
          <SwiperSlide key={item?._id || index}>
            <ProductItem item={item} />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

export default ProductsSlider;
