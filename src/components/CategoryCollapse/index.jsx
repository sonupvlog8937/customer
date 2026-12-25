import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown, FiChevronRight, FiSearch, FiX } from "react-icons/fi";

const CAT_ACCENTS = ["#4f46e5", "#ec4899", "#f59e0b", "#10b981", "#0ea5e9", "#8b5cf6"];

export const CategoryCollapse = ({ data = [], onSelect }) => {
  const [submenuIndex, setSubmenuIndex] = useState(null);
  const [innerSubmenuIndex, setInnerSubmenuIndex] = useState(null);
  const [query, setQuery] = useState("");

  const list = Array.isArray(data) ? data : [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((cat) => {
      if (String(cat?.name || "").toLowerCase().includes(q)) return true;
      return (cat?.children || []).some((sub) => {
        if (String(sub?.name || "").toLowerCase().includes(q)) return true;
        return (sub?.children || []).some((t) =>
          String(t?.name || "").toLowerCase().includes(q)
        );
      });
    });
  }, [list, query]);

  const toggleSub = (key) => {
    setSubmenuIndex((prev) => (prev === key ? null : key));
    setInnerSubmenuIndex(null);
  };

  const toggleInner = (key) => {
    setInnerSubmenuIndex((prev) => (prev === key ? null : key));
  };

  return (
    <div className="w-full flex flex-col gap-2">
      {list.length > 6 && (
        <div className="relative px-2 pt-1">
          <FiSearch
            size={13}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter categories…"
            className="w-full h-[34px] pl-8 pr-7 rounded-[5px] border border-slate-200 bg-slate-50 text-[12.5px] text-slate-900 focus:bg-white focus:border-indigo-500 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-[3px] border-0 bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <FiX size={11} />
            </button>
          )}
        </div>
      )}

      <div className="scroll w-full">
        <ul className="w-full list-none p-0 m-0 flex flex-col gap-0.5">
          {filtered.map((cat, index) => {
            const catKey = cat?._id || `cat-${index}`;
            const children = Array.isArray(cat?.children) ? cat.children : [];
            const hasChildren = children.length > 0;
            const isOpen = submenuIndex === catKey;
            const accent = CAT_ACCENTS[index % CAT_ACCENTS.length];

            return (
              <li key={catKey} className="w-full flex flex-col">
                <div className="flex items-center justify-between gap-1 rounded-[5px] hover:bg-slate-50 transition-colors pr-1">
                  <Link
                    to={`/products?catId=${cat?._id}`}
                    onClick={() => onSelect?.(cat)}
                    className="flex-1 flex items-center gap-2 py-2 px-2.5 text-[13px] font-[700] text-slate-800 hover:text-indigo-700 no-underline min-w-0"
                  >
                    <span
                      className="w-2 h-2 rounded-[2px] flex-shrink-0"
                      style={{ background: accent }}
                    />
                    <span className="truncate">{cat?.name}</span>
                    {hasChildren && (
                      <span className="text-[10px] font-[800] px-1.5 py-0.5 rounded-[3px] bg-slate-100 text-slate-500">
                        {children.length}
                      </span>
                    )}
                  </Link>

                  {hasChildren && (
                    <button
                      type="button"
                      onClick={() => toggleSub(catKey)}
                      aria-label={isOpen ? "Collapse category" : "Expand category"}
                      className={`w-7 h-7 rounded-[4px] border-0 flex items-center justify-center cursor-pointer transition-colors ${
                        isOpen
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {isOpen ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />}
                    </button>
                  )}
                </div>

                {hasChildren && isOpen && (
                  <ul className="w-full list-none pl-4 pr-1 py-1 m-0 flex flex-col gap-0.5 border-l-2 border-indigo-100 ml-3">
                    {children.map((subCat, subIdx) => {
                      const subKey = subCat?._id || `${catKey}-sub-${subIdx}`;
                      const thirdList = Array.isArray(subCat?.children) ? subCat.children : [];
                      const hasThird = thirdList.length > 0;
                      const isSubOpen = innerSubmenuIndex === subKey;

                      return (
                        <li key={subKey} className="w-full flex flex-col">
                          <div className="flex items-center justify-between gap-1 rounded-[4px] hover:bg-indigo-50/60">
                            <Link
                              to={`/products?subCatId=${subCat?._id}`}
                              onClick={() => onSelect?.(subCat)}
                              className="flex-1 py-1.5 px-2 text-[12.5px] font-[600] text-slate-700 hover:text-indigo-700 no-underline truncate"
                            >
                              {subCat?.name}
                            </Link>
                            {hasThird && (
                              <button
                                type="button"
                                onClick={() => toggleInner(subKey)}
                                aria-label={isSubOpen ? "Collapse sub-category" : "Expand sub-category"}
                                className="w-6 h-6 rounded-[4px] border-0 bg-transparent hover:bg-indigo-100 text-slate-500 flex items-center justify-center cursor-pointer"
                              >
                                {isSubOpen ? <FiChevronDown size={13} /> : <FiChevronRight size={13} />}
                              </button>
                            )}
                          </div>

                          {hasThird && isSubOpen && (
                            <ul className="w-full list-none pl-3 py-0.5 m-0 flex flex-col gap-0.5 border-l border-slate-200 ml-2">
                              {thirdList.map((third, tIdx) => (
                                <li key={third?._id || `${subKey}-t-${tIdx}`}>
                                  <Link
                                    to={`/products?thirdLavelCatId=${third?._id}`}
                                    onClick={() => onSelect?.(third)}
                                    className="block py-1 px-2 rounded-[4px] text-[12px] font-[500] text-slate-600 hover:bg-pink-50 hover:text-pink-700 no-underline truncate"
                                  >
                                    {third?.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}

          {filtered.length === 0 && (
            <li className="text-center py-6 text-[12.5px] text-slate-400 font-[600]">
              No categories found
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};
