import React from "react";
import "./style.css";
import { Link } from "react-router-dom";

const BannerBoxV2 = ({ image, item }) => {
  if (!item) return null;

  const destination = item?.subCatId
    ? `/products?subCatId=${item.subCatId}`
    : `/products?catId=${item?.catId || ""}`;

  return (
    <Link
      to={destination}
      className="bannerBoxV2 box group w-full rounded-[6px] shadow-sm transition-all duration-200 hover:-translate-y-0.5"
    >
      <div className="bannerBoxV2__media">
        <img
          src={image}
          alt={item?.bannerTitle || "Promotional banner"}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="bannerBoxV2__content">
        <p className="bannerBoxV2__label">Limited offer</p>
        <h2 className="bannerBoxV2__title">{item?.bannerTitle}</h2>
        <div className="bannerBoxV2__meta">
          <span className="bannerBoxV2__price">₹{Number(item?.price || 0).toLocaleString("en-IN")}</span>
          <span className="bannerBoxV2__cta">Shop now →</span>
        </div>
      </div>
    </Link>
  );
};

export default BannerBoxV2;
