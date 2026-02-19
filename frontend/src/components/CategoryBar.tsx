"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { FiChevronDown, FiChevronRight, FiGrid } from "react-icons/fi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface Category {
  category_id: number;
  category_name: string;
  product_count?: number;
}

// Common dosage form / product type groups for dropdown
const productTypes = [
  "Tablet",
  "Capsule",
  "Syrup",
  "Suspension",
  "Injection",
  "Cream",
  "Ointment",
  "Gel",
  "Drops",
  "Inhaler",
  "Powder",
  "Patch",
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function CategoryBar() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [hoveredCategory, setHoveredCategory] = useState<number | null>(null);
  const [showAllMenu, setShowAllMenu] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const allMenuTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch(`${API_BASE}/api/categories`, { credentials: "include" });
        if (res.ok) {
          const result = await res.json();
          setCategories(result.data || []);
        }
      } catch {
        /* ignore */
      }
    }
    fetchCategories();
  }, []);

  function handleMouseEnter(catId: number) {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setHoveredCategory(catId);
    setShowAllMenu(false);
  }

  function handleMouseLeave() {
    timeoutRef.current = setTimeout(() => setHoveredCategory(null), 200);
  }

  function handleAllEnter() {
    if (allMenuTimeoutRef.current) clearTimeout(allMenuTimeoutRef.current);
    setShowAllMenu(true);
    setHoveredCategory(null);
  }

  function handleAllLeave() {
    allMenuTimeoutRef.current = setTimeout(() => setShowAllMenu(false), 200);
  }

  if (categories.length === 0) return null;

  // Show first 8 in the bar, rest in the "All Categories" dropdown
  const visibleCategories = categories.slice(0, 8);
  const hasMore = categories.length > 8;

  return (
    <div className="sticky top-[calc(var(--header-height,64px)+0px)] z-30 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center gap-0 overflow-x-auto scrollbar-hide">
          {/* All Categories button */}
          <div
            className="relative"
            onMouseEnter={handleAllEnter}
            onMouseLeave={handleAllLeave}
          >
            <button className="flex items-center gap-2 px-4 py-3 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 whitespace-nowrap transition-colors">
              <FiGrid size={16} />
              All Categories
              <FiChevronDown size={14} className={`transition-transform ${showAllMenu ? "rotate-180" : ""}`} />
            </button>

            {showAllMenu && (
              <div
                className="absolute top-full left-0 w-72 bg-white rounded-b-xl shadow-2xl border border-gray-200 border-t-0 py-2 z-50 max-h-[70vh] overflow-y-auto"
                onMouseEnter={handleAllEnter}
                onMouseLeave={handleAllLeave}
              >
                {categories.map((cat) => (
                  <Link
                    key={cat.category_id}
                    href={`/shop-by-category/${slugify(cat.category_name)}`}
                    className="flex items-center justify-between px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    <span className="font-medium">{cat.category_name}</span>
                    <div className="flex items-center gap-2">
                      {cat.product_count !== undefined && (
                        <span className="text-xs text-gray-400">{cat.product_count}</span>
                      )}
                      <FiChevronRight size={14} className="text-gray-300" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Individual category tabs */}
          {visibleCategories.map((cat) => (
            <div
              key={cat.category_id}
              className="relative"
              onMouseEnter={() => handleMouseEnter(cat.category_id)}
              onMouseLeave={handleMouseLeave}
            >
              <Link
                href={`/shop-by-category/${slugify(cat.category_name)}`}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                  hoveredCategory === cat.category_id
                    ? "text-emerald-700 border-emerald-600 bg-emerald-50/50"
                    : "text-gray-600 border-transparent hover:text-emerald-700 hover:border-emerald-300"
                }`}
              >
                {cat.category_name}
                <FiChevronDown size={12} className={`transition-transform ${hoveredCategory === cat.category_id ? "rotate-180" : ""}`} />
              </Link>

              {/* Hover dropdown for this category */}
              {hoveredCategory === cat.category_id && (
                <div
                  className="absolute top-full left-0 w-64 bg-white rounded-b-xl shadow-2xl border border-gray-200 border-t-0 py-2 z-50"
                  onMouseEnter={() => handleMouseEnter(cat.category_id)}
                  onMouseLeave={handleMouseLeave}
                >
                  <Link
                    href={`/shop-by-category/${slugify(cat.category_name)}`}
                    className="flex items-center justify-between px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
                  >
                    View All {cat.category_name}
                    <FiChevronRight size={14} />
                  </Link>
                  <hr className="my-1" />
                  <p className="px-4 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Filter by Type
                  </p>
                  {productTypes.map((type) => (
                    <Link
                      key={type}
                      href={`/shop-by-category/${slugify(cat.category_name)}?type=${encodeURIComponent(type)}`}
                      className="block px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-emerald-700 transition-colors"
                    >
                      {type}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* More link if there are hidden categories */}
          {hasMore && (
            <Link
              href="/medicines"
              className="flex items-center gap-1 px-4 py-3 text-sm font-medium text-emerald-600 hover:text-emerald-700 whitespace-nowrap transition-colors"
            >
              More <FiChevronRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
