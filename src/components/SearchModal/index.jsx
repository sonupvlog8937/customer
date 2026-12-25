import React, { useRef, useEffect, useState } from "react";
import { IoChevronBack } from "react-icons/io5";
import { FiClock, FiTrendingUp, FiGrid, FiTrash2, FiX } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../hooks/useAppContext";
import Search from "../Search";
import "./style.css";

const RECENT_KEY = "zd_recent_searches_v1";
const TRENDING = ["Shoes", "T-Shirt", "Jeans", "Saree", "Watch", "Mobile", "Headphones", "Kurti"];

const readRecent = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((s) => typeof s === "string" && s.trim()).slice(0, 6) : [];
  } catch {
    return [];
  }
};

const SearchModal = ({ isOpen, onClose }) => {
  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const context = useAppContext();
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setRecent(readRecent());
      const t = setTimeout(() => searchInputRef.current?.focus(), 140);
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const handleKey = (e) => {
        if (e.key === "Escape") onClose?.();
      };
      window.addEventListener("keydown", handleKey);
      return () => {
        clearTimeout(t);
        document.body.style.overflow = prevOverflow;
        window.removeEventListener("keydown", handleKey);
      };
    }
    return undefined;
  }, [isOpen, onClose]);

  const goQuery = (q) => {
    const clean = String(q || "").trim();
    if (!clean) return;
    try {
      const next = [clean, ...readRecent().filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      setRecent(next);
    } catch {
      // ignore
    }
    navigate(`/search?query=${encodeURIComponent(clean)}`);
    onClose?.();
  };

  const clearRecent = () => {
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
    setRecent([]);
  };

  const cats = Array.isArray(context?.catData) ? context.catData.slice(0, 8) : [];

  return (
    <div
      className={`search-modal-overlay${isOpen ? " is-open" : ""}`}
      role={isOpen ? "dialog" : undefined}
      aria-modal={isOpen ? "true" : undefined}
      aria-label="Search ZeeDaddy"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="search-modal-container">
        <div className="search-modal-rainbow" />

        {/* Header: Back + Search Bar + Close */}
        <div className="search-modal-header">
          <button
            type="button"
            className="search-modal-back-btn"
            onClick={onClose}
            aria-label="Go back"
          >
            <IoChevronBack size={20} />
          </button>

          <div className="search-modal-search-wrapper">
            <Search onSearchComplete={onClose} inputRef={searchInputRef} />
          </div>

          <button
            type="button"
            className="search-modal-close-btn"
            onClick={onClose}
            aria-label="Close search"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Discovery Body */}
        <div className="search-modal-body">
          {recent.length > 0 && (
            <section className="sm-sec">
              <div className="sm-sec-head">
                <span className="sm-sec-title">
                  <FiClock size={13} /> Recent Searches
                </span>
                <button type="button" className="sm-clear-btn" onClick={clearRecent}>
                  <FiTrash2 size={11} /> Clear
                </button>
              </div>
              <div className="sm-chips">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="sm-chip recent"
                    onClick={() => goQuery(term)}
                  >
                    <FiClock size={11} /> {term}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="sm-sec">
            <div className="sm-sec-head">
              <span className="sm-sec-title">
                <FiTrendingUp size={13} /> Trending Searches
              </span>
            </div>
            <div className="sm-chips">
              {TRENDING.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="sm-chip trend"
                  onClick={() => goQuery(term)}
                >
                  🔥 {term}
                </button>
              ))}
            </div>
          </section>

          {cats.length > 0 && (
            <section className="sm-sec">
              <div className="sm-sec-head">
                <span className="sm-sec-title">
                  <FiGrid size={13} /> Top Categories
                </span>
              </div>
              <div className="sm-cats">
                {cats.map((cat) => (
                  <button
                    key={cat?._id}
                    type="button"
                    className="sm-cat-card"
                    onClick={() => {
                      navigate(`/products?catId=${cat?._id}`);
                      onClose?.();
                    }}
                  >
                    {cat?.images?.[0] && (
                      <img src={cat.images[0]} alt="" className="sm-cat-img" />
                    )}
                    <span className="sm-cat-name">{cat?.name}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchModal;
