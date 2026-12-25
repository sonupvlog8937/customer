import React, { useMemo, useState } from "react";
import { IoMdTime } from "react-icons/io";
import { IoIosArrowForward } from "react-icons/io";
import { FiBookOpen, FiImage } from "react-icons/fi";
import { Link } from "react-router-dom";
import { LazyLoadImage } from "react-lazy-load-image-component";
import "react-lazy-load-image-component/src/effects/blur.css";

const BlogItem = (props) => {
  const [imgErr, setImgErr] = useState(false);
  const item = props?.item || {};
  const blogLink = `/blog/${item?._id}`;
  const rawDesc = useMemo(
    () => String(item?.description || "").replace(/<[^>]*>/g, "").trim(),
    [item?.description]
  );
  const readMins = useMemo(() => {
    const words = rawDesc ? rawDesc.split(/\s+/).length : 0;
    return Math.max(1, Math.ceil(words / 200));
  }, [rawDesc]);

  const dateLabel = item?.createdAt ? String(item.createdAt).split("T")[0] : "";
  const coverSrc = item?.images?.[0] || "";

  return (
    <article className="blogItem group relative bg-white rounded-[6px] border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden h-full flex flex-col">
      <div
        className="h-[3px] w-full flex-shrink-0"
        style={{ background: "linear-gradient(90deg, #6366f1, #ec4899, #f59e0b, #10b981)" }}
      />

      <Link
        to={blogLink}
        className="imgWrapper block w-full aspect-[16/10] overflow-hidden cursor-pointer relative bg-slate-100"
      >
        {coverSrc && !imgErr ? (
          <LazyLoadImage
            alt={item?.title || "blog"}
            effect="blur"
            wrapperClassName="block w-full h-full"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            src={coverSrc}
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            <FiImage size={28} />
          </div>
        )}

        <div className="absolute bottom-2 left-2 right-2 z-10 flex items-center justify-between gap-1.5 pointer-events-none">
          <span
            className="inline-flex items-center gap-1 text-white rounded-[4px] px-2 py-0.5 text-[10px] font-[700] shadow-sm"
            style={{ background: "rgba(15, 23, 42, 0.78)" }}
          >
            <FiBookOpen size={10} /> {readMins} min read
          </span>
          {dateLabel && (
            <span
              className="inline-flex items-center gap-1 text-white rounded-[4px] px-2 py-0.5 text-[10px] font-[700] shadow-sm"
              style={{ background: "linear-gradient(135deg, #f59e0b, #ea580c)" }}
            >
              <IoMdTime size={11} /> {dateLabel}
            </span>
          )}
        </div>
      </Link>

      <div className="info p-3.5 flex flex-col flex-1">
        <h2 className="text-[13.5px] font-[800] text-slate-900 leading-snug mb-1.5 line-clamp-2">
          <Link to={blogLink} className="hover:text-indigo-600 transition-colors no-underline text-inherit">
            {item?.title || "Untitled Story"}
          </Link>
        </h2>

        <p className="mb-3 mt-0 text-[11.5px] text-slate-500 leading-relaxed line-clamp-2 flex-1">
          {rawDesc || "Read the full article on ZeeDaddy Blog."}
        </p>

        <Link
          to={blogLink}
          className="text-[11.5px] font-[800] text-indigo-600 hover:text-pink-600 inline-flex items-center gap-0.5 mt-auto transition-colors no-underline"
        >
          Read More <IoIosArrowForward size={12} />
        </Link>
      </div>
    </article>
  );
};

export default BlogItem;
