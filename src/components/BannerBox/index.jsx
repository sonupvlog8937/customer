import React from "react";
import { Link } from "react-router-dom";

const BannerBox = ({ item, img }) => {
  if (!img) return null;
  const to = item?.subCatId
    ? `/products?subCatId=${item.subCatId}`
    : `/products?catId=${item?.catId || ""}`;

  return (
    <div className="box bannerBox overflow-hidden rounded-[6px] border border-slate-200 shadow-sm hover:shadow-md transition-shadow group bg-white">
      <Link to={to} className="block w-full h-full">
        <img
          src={img}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          alt={item?.bannerTitle || "Promotional banner"}
        />
      </Link>
    </div>
  );
};

export default BannerBox;
