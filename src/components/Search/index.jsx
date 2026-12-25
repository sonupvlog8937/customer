import React, { useEffect, useMemo, useRef } from "react";
import { useAppContext } from "../../hooks/useAppContext";
import { useLocation, useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoSearch,
  IoTimeOutline,
  IoClose,
  IoFlameOutline,
  IoSparklesOutline,
  IoStorefrontOutline,
  IoPricetagOutline,
} from "react-icons/io5";
import useSearch from "../../hooks/useSearch";

const styles = `
  .search-root * { box-sizing: border-box; }

  .search-wrapper {
    position: relative;
    width: 100%;
    font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  }

  .search-box {
    display: flex;
    align-items: center;
    width: 100%;
    height: 40px;
    background: #f1f5f9;
    border-radius: 5px;
    border: 1.5px solid #cbd5e1;
    padding: 0 5px 0 12px;
    gap: 8px;
    transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.05);
  }

  .search-box:hover {
    border-color: #94a3b8;
    background: #ffffff;
  }

  .search-box:focus-within {
    background: #ffffff;
    border-color: #7c3aed;
    box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.14);
  }

  .search-icon { font-size: 17px; color: #64748b; flex-shrink: 0; transition: color 0.2s; }
  .search-box:focus-within .search-icon { color: #7c3aed; }

  .search-input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    font-size: 13.5px;
    font-weight: 500;
    color: #0f172a;
    font-family: inherit;
    letter-spacing: -0.01em;
  }

  .search-input::placeholder { color: #64748b; font-weight: 400; }

  .clear-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: #64748b;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    border-radius: 50%;
    transition: background 0.15s, color 0.15s;
    flex-shrink: 0;
  }

  .clear-btn:hover { background: #e2e8f0; color: #0f172a; }

  .search-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 30px;
    padding: 0 12px;
    border-radius: 4px;
    background: linear-gradient(135deg, #FF6B2B, #EC4899);
    color: #ffffff;
    font-size: 12px;
    font-weight: 700;
    border: none;
    cursor: pointer;
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(236, 72, 153, 0.25);
    transition: filter 0.2s, box-shadow 0.2s, transform 0.1s;
  }

  .search-btn:hover { filter: brightness(1.06); box-shadow: 0 4px 12px rgba(236, 72, 153, 0.35); }
  .search-btn:active { transform: scale(0.97); }

  .search-dropdown {
    position: fixed;
    top: 60px;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    background: #ffffff;
    border-top: 1.5px solid #ececec;
    box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.06);
    z-index: 9999;
    overflow: hidden;
    animation: dropIn 0.16s ease;
  }

  @keyframes dropIn {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes sdShimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }

  @keyframes sdBar {
    0% { background-position: 0% 50%; }
    100% { background-position: 200% 50%; }
  }

  .search-loading-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2.5px;
    background: linear-gradient(90deg, #ff6b2b, #ec4899, #7c3aed, #ff6b2b);
    background-size: 200% 100%;
    animation: sdBar 1.1s linear infinite;
    z-index: 2;
  }

  .dropdown-scroll {
    height: 100%;
    overflow-y: auto;
    padding: 12px 14px 80px;
  }

  @media (min-width: 993px) {
    .search-dropdown {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      bottom: auto;
      max-height: 470px;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 16px 40px rgba(15, 23, 42, 0.16);
    }

    .dropdown-scroll {
      height: auto;
      max-height: 470px;
      padding: 10px 10px 12px;
    }
  }

  .dropdown-scroll::-webkit-scrollbar { width: 5px; }
  .dropdown-scroll::-webkit-scrollbar-track { background: transparent; }
  .dropdown-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }

  .section-label {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #64748b;
    padding: 6px 8px 4px;
  }

  .section-label svg { font-size: 12px; color: #7c3aed; }

  .suggestion-list { list-style: none; margin: 0; padding: 0; }

  .suggestion-list li button,
  .suggestion-item {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    padding: 7px 8px;
    border: none;
    background: transparent;
    text-align: left;
    cursor: pointer;
    border-radius: 4px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    color: #0f172a;
    transition: background 0.12s;
  }

  .suggestion-list li button:hover,
  .suggestion-item:hover,
  .suggestion-list li button.active { background: #f1f5f9; }

  .sugg-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 4px;
    background: #f1f5f9;
    flex-shrink: 0;
    font-size: 13px;
    color: #64748b;
  }

  .recent-icon { background: #eef2ff; color: #4f46e5; }
  .trending-icon { background: #fff1f2; color: #e11d48; }
  .brand-icon { background: #fffbeb; color: #d97706; }
  .category-icon { background: #ecfdf5; color: #059669; }

  .chip-row { display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 6px 8px; }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 10px;
    border-radius: 999px;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    font-family: inherit;
    font-size: 12px;
    color: #334155;
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s, transform 0.1s;
    font-weight: 500;
  }

  .chip:hover { background: #e2e8f0; transform: translateY(-1px); }
  .chip.recent-chip { background: #eef2ff; color: #4f46e5; border-color: #c7d2fe; padding-right: 6px; }
  .chip.recent-chip:hover { background: #e0e7ff; }
  .chip-remove { display:inline-flex; align-items:center; justify-content:center; width:16px; height:16px; border:none; background:rgba(79,70,229,0.12); color:#4f46e5; border-radius:50%; padding:0; margin-left:2px; cursor:pointer; }
  .chip-remove:hover { background:#4f46e5; color:#fff; }
  .section-header-row { display:flex; align-items:center; justify-content:space-between; padding-right:6px; }
  .recent-clear-btn { background:none; border:none; font-family:inherit; font-size:10.5px; font-weight:700; color:#e11d48; cursor:pointer; padding:2px 6px; border-radius:4px; }
  .recent-clear-btn:hover { background:#fff1f2; }
  .in-cat-tag { color:#7c3aed; font-weight:700; }
  .chip.popular-chip { background: #fdf2f8; color: #db2777; border-color: #fbcfe8; }
  .chip.popular-chip:hover { background: #fce7f3; }

  .divider { height: 1px; background: #f1f5f9; margin: 5px 0; }

  .did-you-mean-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    padding: 8px 10px;
    border: 1px solid #c4b5fd;
    background: linear-gradient(135deg, #f5f3ff, #fdf2f8);
    border-radius: 4px;
    font-family: inherit;
    font-size: 12.5px;
    cursor: pointer;
    margin-bottom: 6px;
    transition: filter 0.13s;
    color: #0f172a;
    text-align: left;
  }

  .did-you-mean-btn:hover,
  .did-you-mean-btn.active { filter: brightness(0.97); }
  .did-you-mean-label { color: #64748b; font-size: 12px; }
  .did-you-mean-word { font-weight: 700; color: #7c3aed; }

  .sd-skel-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 8px;
  }

  .sd-skel {
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%;
    animation: sdShimmer 1.3s ease-in-out infinite;
    border-radius: 5px;
  }

  .product-card {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 7px 8px;
    border: none;
    background: transparent;
    text-align: left;
    cursor: pointer;
    border-radius: 4px;
    font-family: inherit;
    transition: background 0.12s;
  }

  .product-card:hover,
  .product-card.active { background: #f8fafc; }

  .product-thumb {
    width: 42px;
    height: 42px;
    border-radius: 4px;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .product-thumb img { width: 100%; height: 100%; object-fit: cover; object-position: top center; }

  .product-info { flex: 1; min-width: 0; }
  .product-name {
    font-size: 12.5px;
    font-weight: 600;
    color: #0f172a;
    margin: 0 0 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .product-brand { font-size: 11px; color: #64748b; margin: 0; }
  .product-price-wrap { text-align: right; flex-shrink: 0; }
  .product-price { font-size: 12.5px; font-weight: 800; color: #e11d48; display: block; }
  .product-off { font-size: 10px; font-weight: 700; color: #059669; display: block; }
  .products-grid { display: flex; flex-direction: column; gap: 2px; margin-top: 2px; }

  .search-empty-hint {
    padding: 18px 12px;
    text-align: center;
    color: #64748b;
    font-size: 12.5px;
  }

  .search-dropdown mark {
    background: #fef08a;
    color: inherit;
    padding: 0 2px;
    border-radius: 2px;
  }
`;

const formatPrice = (n) =>
  Number(n || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const Search = ({ onSearchComplete, inputRef: externalInputRef }) => {
  const context = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();
  const internalRef = useRef(null);
  const inputRef = externalInputRef || internalRef;
  const suppressOpenRef = useRef(false);
  const suppressTimerRef = useRef(null);

  const {
    wrapperRef,
    search,
    loading,
    suggestionsLoading,
    suggestions,
    inCategorySuggestions,
    recentKeywords,
    topSearches,
    trending,
    products,
    categories,
    brands,
    didYouMean,
    popularCategories,
    popularBrands,
    isDropdownOpen,
    activeIndex,
    onQueryChange,
    syncQueryFromUrl,
    onFocus,
    onKeyDown,
    clearSearch,
    removeRecentSearch,
    clearRecentSearches,
    openDropdown,
    onClose,
  } = useSearch();

  // Keep query text synced from URL WITHOUT re-opening the dropdown
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get("query") || "";
    syncQueryFromUrl(q);
    onClose();
    inputRef.current?.blur?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (context?.openSearchPanel) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [context?.openSearchPanel, inputRef]);

  useEffect(() => {
    return () => {
      clearTimeout(suppressTimerRef.current);
    };
  }, []);

  const closeAll = () => {
    suppressOpenRef.current = true;
    clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = setTimeout(() => {
      suppressOpenRef.current = false;
    }, 250);

    onClose();
    inputRef.current?.blur?.();
    if (
      typeof document !== "undefined" &&
      document.activeElement &&
      wrapperRef.current?.contains(document.activeElement)
    ) {
      document.activeElement.blur?.();
    }
    onSearchComplete?.();
    context?.setOpenSearchPanel?.(false);
  };

  const handleInputFocus = () => {
    if (suppressOpenRef.current) return;
    onFocus();
  };

  const navigateToQuery = (query, catId = "") => {
    const trimmed = String(query || "").trim();
    if (!trimmed) {
      context?.alertBox?.("error", "Please type something to search");
      return;
    }
    syncQueryFromUrl(trimmed);
    closeAll();
    const catParam = catId ? `&catId=${encodeURIComponent(catId)}` : "";
    navigate(`/search?query=${encodeURIComponent(trimmed)}${catParam}&page=1`);
  };

  const handleSearch = (query = search) => navigateToQuery(query);

  const handleSuggestionClick = (e, query) => {
    e.stopPropagation();
    e.preventDefault();
    navigateToQuery(query);
  };

  const handleProductClick = (e, product) => {
    e.stopPropagation();
    e.preventDefault();
    closeAll();
    if (product?._id) {
      navigate(`/product/${product._id}`, { state: { product } });
    } else {
      navigateToQuery(product?.name || search);
    }
  };

  const selectableItems = useMemo(() => {
    const items = [];
    if (didYouMean && didYouMean !== search.trim().toLowerCase()) {
      items.push({ type: "query", value: didYouMean });
    }
    (inCategorySuggestions || []).forEach((c) =>
      items.push({ type: "inCategory", value: c.query, catId: c.catId, label: c.label }),
    );
    suggestions.forEach((s) => items.push({ type: "query", value: s }));
    products.slice(0, 6).forEach((p) => items.push({ type: "product", product: p, value: p.name }));
    return items;
  }, [didYouMean, inCategorySuggestions, search, suggestions, products]);

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeAll();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (isDropdownOpen && activeIndex >= 0 && selectableItems[activeIndex]) {
        const picked = selectableItems[activeIndex];
        if (picked.type === "product" && picked.product?._id) {
          closeAll();
          navigate(`/product/${picked.product._id}`, { state: { product: picked.product } });
          return;
        }
        navigateToQuery(picked.value, picked.catId || "");
        return;
      }
      if (search.trim()) {
        navigateToQuery(search);
      }
      return;
    }
    onKeyDown(e);
  };

  const isSearching = search.trim().length > 0;
  const displayTrending = trending.length ? trending : topSearches.slice(0, 6);
  const displayPopular = popularBrands.length
    ? popularBrands.map((b) => b.name || b)
    : topSearches.slice(6, 12);

  const showCorrection =
    isSearching &&
    didYouMean &&
    didYouMean.toLowerCase() !== search.trim().toLowerCase();

  let cursor = 0;
  const correctionIdx = showCorrection ? cursor++ : -1;
  const inCatStartIdx = cursor;
  cursor += (inCategorySuggestions || []).length;
  const suggestionStartIdx = cursor;
  cursor += suggestions.length;
  const productStartIdx = cursor;

  const hasResults =
    showCorrection ||
    (inCategorySuggestions || []).length > 0 ||
    suggestions.length > 0 ||
    brands.length > 0 ||
    categories.length > 0 ||
    products.length > 0;

  return (
    <div ref={wrapperRef} className="search-root search-wrapper">
      <style>{styles}</style>

      <form
        className="search-box"
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch();
        }}
      >
        {suggestionsLoading && isSearching ? (
          <CircularProgress size={15} sx={{ color: "#7c3aed", flexShrink: 0 }} />
        ) : (
          <IoSearch className="search-icon" aria-hidden="true" />
        )}
        <input
          ref={inputRef}
          type="text"
          enterKeyHint="search"
          placeholder="Search products, brands & more..."
          className="search-input"
          value={search}
          onFocus={handleInputFocus}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          role="combobox"
          aria-expanded={isDropdownOpen}
          aria-autocomplete="list"
        />
        {isSearching && (
          <button
            type="button"
            className="clear-btn"
            onClick={() => {
              suppressOpenRef.current = false;
              clearSearch();
              openDropdown();
              inputRef.current?.focus();
            }}
            aria-label="Clear"
          >
            <IoClose style={{ fontSize: 16 }} />
          </button>
        )}
        <button
          type="submit"
          className="search-btn"
          aria-label="Search"
        >
          {loading ? (
            <CircularProgress size={14} sx={{ color: "#fff" }} />
          ) : (
            <>
              <IoSearch style={{ fontSize: 14 }} />
              <span>Search</span>
            </>
          )}
        </button>
      </form>

      {isDropdownOpen && (
        <div className="search-dropdown" role="listbox">
          {suggestionsLoading && isSearching && (
            <div className="search-loading-bar" aria-hidden="true" />
          )}

          <div className="dropdown-scroll">
            {isSearching ? (
              <>
                {suggestionsLoading && !hasResults && (
                  <div style={{ padding: "4px 2px" }}>
                    {[1, 2, 3].map((i) => (
                      <div className="sd-skel-row" key={`s-${i}`}>
                        <div className="sd-skel" style={{ width: 26, height: 26, borderRadius: 4 }} />
                        <div className="sd-skel" style={{ height: 12, width: `${55 + i * 10}%` }} />
                      </div>
                    ))}
                    <div className="divider" />
                    {[1, 2].map((i) => (
                      <div className="sd-skel-row" key={`p-${i}`}>
                        <div className="sd-skel" style={{ width: 42, height: 42, borderRadius: 4 }} />
                        <div style={{ flex: 1 }}>
                          <div className="sd-skel" style={{ height: 12, width: "75%", marginBottom: 6 }} />
                          <div className="sd-skel" style={{ height: 10, width: "35%" }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {showCorrection && (
                  <button
                    type="button"
                    className={`did-you-mean-btn${activeIndex === correctionIdx ? " active" : ""}`}
                    onMouseDown={(e) => handleSuggestionClick(e, didYouMean)}
                  >
                    <IoSparklesOutline style={{ color: "#7c3aed", flexShrink: 0 }} />
                    <span className="did-you-mean-label">Showing matches for</span>
                    <span className="did-you-mean-word">"{didYouMean}"</span>
                  </button>
                )}

                {(inCategorySuggestions || []).length > 0 && (
                  <>
                    <div className="section-label">
                      <IoStorefrontOutline /> Search in Category
                    </div>
                    <ul className="suggestion-list">
                      {inCategorySuggestions.map((item, idx) => (
                        <li key={`${item.query}-${item.catName}`}>
                          <button
                            type="button"
                            className={activeIndex === inCatStartIdx + idx ? "active" : ""}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              navigateToQuery(item.query, item.catId || "");
                            }}
                          >
                            <span className="sugg-icon category-icon">
                              <IoStorefrontOutline style={{ fontSize: 12 }} />
                            </span>
                            <span>
                              <strong>{item.query}</strong> in{" "}
                              <span className="in-cat-tag">{item.catName}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="divider" />
                  </>
                )}

                {suggestions.length > 0 && (
                  <>
                    <div className="section-label">
                      <IoSearch /> Related Searches
                    </div>
                    <ul className="suggestion-list">
                      {suggestions.map((item, idx) => (
                        <li key={item}>
                          <button
                            type="button"
                            className={activeIndex === suggestionStartIdx + idx ? "active" : ""}
                            onMouseDown={(e) => handleSuggestionClick(e, item)}
                          >
                            <span className="sugg-icon">
                              <IoSearch style={{ fontSize: 12 }} />
                            </span>
                            <span>{item}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {brands.length > 0 && (
                  <>
                    <div className="divider" />
                    <div className="section-label">
                      <IoPricetagOutline /> Brands
                    </div>
                    <ul className="suggestion-list">
                      {brands.slice(0, 5).map((brand) => (
                        <li key={brand.name}>
                          <button
                            type="button"
                            onMouseDown={(e) => handleSuggestionClick(e, brand.name)}
                          >
                            <span className="sugg-icon brand-icon">
                              <IoPricetagOutline style={{ fontSize: 12 }} />
                            </span>
                            <span
                              dangerouslySetInnerHTML={{
                                __html: brand.highlightedName || brand.name,
                              }}
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {categories.length > 0 && (
                  <>
                    <div className="divider" />
                    <div className="section-label">
                      <IoStorefrontOutline /> Categories
                    </div>
                    <ul className="suggestion-list">
                      {categories.slice(0, 5).map((cat) => (
                        <li key={cat._id || cat.name}>
                          <button
                            type="button"
                            onMouseDown={(e) => handleSuggestionClick(e, cat.name)}
                          >
                            <span className="sugg-icon category-icon">
                              <IoStorefrontOutline style={{ fontSize: 12 }} />
                            </span>
                            <span
                              dangerouslySetInnerHTML={{
                                __html: cat.highlightedName || cat.name,
                              }}
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {products.length > 0 && (
                  <>
                    <div className="divider" />
                    <div className="section-label">Products</div>
                    <div className="products-grid">
                      {products.slice(0, 6).map((product, idx) => (
                        <button
                          type="button"
                          key={product?._id || product?.name}
                          className={`product-card${activeIndex === productStartIdx + idx ? " active" : ""}`}
                          onMouseDown={(e) => handleProductClick(e, product)}
                        >
                          <div className="product-thumb">
                            {product?.coverImage || product?.image ? (
                              <img src={product.coverImage || product.image} alt="" />
                            ) : (
                              "🛍️"
                            )}
                          </div>
                          <div className="product-info">
                            <p
                              className="product-name"
                              dangerouslySetInnerHTML={{
                                __html: product?.highlightedName || product?.name,
                              }}
                            />
                            {product?.brand && <p className="product-brand">{product.brand}</p>}
                          </div>
                          {product?.price > 0 && (
                            <div className="product-price-wrap">
                              <span className="product-price">{formatPrice(product.price)}</span>
                              {product?.discount > 0 && (
                                <span className="product-off">{product.discount}% off</span>
                              )}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {!suggestionsLoading && !hasResults && (
                  <div className="search-empty-hint">
                    No instant matches for <strong>"{search}"</strong>. Press Enter to search full catalog.
                  </div>
                )}
              </>
            ) : (
              <>
                {recentKeywords.length > 0 && (
                  <>
                    <div className="section-header-row">
                      <div className="section-label">
                        <IoTimeOutline /> Recent
                      </div>
                      <button
                        type="button"
                        className="recent-clear-btn"
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          clearRecentSearches();
                        }}
                      >
                        Clear
                      </button>
                    </div>
                    <div className="chip-row">
                      {recentKeywords.map((item) => (
                        <span key={item} className="chip recent-chip">
                          <button
                            type="button"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "none",
                              border: "none",
                              color: "inherit",
                              font: "inherit",
                              padding: 0,
                              cursor: "pointer",
                            }}
                            onMouseDown={(e) => handleSuggestionClick(e, item)}
                          >
                            <IoTimeOutline style={{ fontSize: 11 }} />
                            {item}
                          </button>
                          <button
                            type="button"
                            className="chip-remove"
                            aria-label={`Remove ${item}`}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              removeRecentSearch(item);
                            }}
                          >
                            <IoClose style={{ fontSize: 11 }} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="divider" />
                  </>
                )}

                {displayTrending.length > 0 && (
                  <>
                    <div className="section-label">
                      <IoFlameOutline /> Trending
                    </div>
                    <ul className="suggestion-list">
                      {displayTrending.map((item) => (
                        <li key={item}>
                          <button
                            type="button"
                            onMouseDown={(e) => handleSuggestionClick(e, item)}
                          >
                            <span className="sugg-icon trending-icon">
                              <IoFlameOutline style={{ fontSize: 12 }} />
                            </span>
                            <span>{item}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {popularCategories.length > 0 && (
                  <>
                    <div className="divider" />
                    <div className="section-label">Popular Categories</div>
                    <div className="chip-row">
                      {popularCategories.slice(0, 8).map((cat) => (
                        <button
                          type="button"
                          key={cat._id || cat.name}
                          className="chip"
                          onMouseDown={(e) => handleSuggestionClick(e, cat.name)}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {displayPopular.length > 0 && (
                  <>
                    <div className="divider" />
                    <div className="section-label">Popular Brands</div>
                    <div className="chip-row">
                      {displayPopular.map((item) => (
                        <button
                          type="button"
                          key={item}
                          className="chip popular-chip"
                          onMouseDown={(e) => handleSuggestionClick(e, item)}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Search;
