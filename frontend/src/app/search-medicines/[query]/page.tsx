"use client";

import { useState, useEffect, useCallback, Suspense, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import CategoryBar from "@/components/CategoryBar";
import Footer from "@/components/Footer";
import {
  FiSearch, FiFilter, FiX, FiChevronDown, FiChevronLeft, FiChevronRight,
  FiShoppingCart, FiBox, FiHeart, FiStar, FiGrid, FiList,
} from "react-icons/fi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

interface Product {
  product_id: string;
  product_name: string;
  generic_name: string | null;
  brand: { brand_name: string } | null;
  category: { category_id: number; category_name: string };
  dosage_form: string | null;
  strength: string | null;
  pack_size: string | null;
  pricing: { min_price: number; max_price: number; avg_price: number } | null;
  stock_status: string;
  total_available_quantity: number;
  requires_prescription: boolean;
  is_active: boolean;
}

interface Category {
  category_id: number;
  category_name: string;
  product_count: number;
}

interface Brand {
  brand_id: number;
  brand_name: string;
}

function addToCart(product: Product) {
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const existing = cart.find((i: { product_id: string }) => i.product_id === product.product_id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      product_id: product.product_id,
      product_name: product.product_name,
      brand: product.brand?.brand_name || "",
      price: product.pricing?.min_price || 0,
      dosage_form: product.dosage_form || "",
      strength: product.strength || "",
      pack_size: product.pack_size || "",
      quantity: 1,
    });
  }
  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
}

function SearchMedicinesContent({ query }: { query: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const displayQuery = searchParams.get("q") || query.replace(/-/g, " ");

  const [products, setProducts] = useState<Product[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [allBrands, setAllBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 24, total_pages: 0 });
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});

  // Filters
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<number[]>([]);
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [brandSearch, setBrandSearch] = useState("");

  const fetchProducts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "24",
        sort_by: sortBy,
        search: displayQuery,
      });
      if (selectedCategories.length === 1) params.set("category_id", selectedCategories[0].toString());
      if (selectedBrands.length === 1) params.set("brand_id", selectedBrands[0].toString());
      const res = await fetch(`${API_BASE}/api/products?${params}`, { credentials: "include" });
      if (res.ok) {
        const result = await res.json();
        setProducts(result.data || []);
        setMeta(result.meta || { total: 0, page: 1, limit: 24, total_pages: 0 });
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [displayQuery, selectedCategories, selectedBrands, sortBy]);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/categories`, { credentials: "include" }).then(r => r.ok ? r.json() : { data: [] }),
      fetch(`${API_BASE}/api/brands`, { credentials: "include" }).then(r => r.ok ? r.json() : { data: [] }),
    ]).then(([catsRes, brandsRes]) => {
      setAllCategories(catsRes.data || []);
      setAllBrands((brandsRes.data || []).map((b: Brand & { product_count?: number }) => ({
        brand_id: b.brand_id,
        brand_name: b.brand_name,
      })));
    });
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  function handleAddToCart(product: Product) {
    addToCart(product);
    setAddedMap(prev => ({ ...prev, [product.product_id]: true }));
    setTimeout(() => setAddedMap(prev => ({ ...prev, [product.product_id]: false })), 1500);
  }

  function toggleCategory(id: number) {
    setSelectedCategories(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  }

  function toggleBrand(id: number) {
    setSelectedBrands(prev =>
      prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]
    );
  }

  function clearAllFilters() {
    setSelectedCategories([]);
    setSelectedBrands([]);
    setSortBy("newest");
  }

  const hasFilters = selectedCategories.length > 0 || selectedBrands.length > 0;

  const filteredCategories = allCategories.filter(c =>
    c.category_name.toLowerCase().includes(categorySearch.toLowerCase())
  );
  const filteredBrands = allBrands.filter(b =>
    b.brand_name.toLowerCase().includes(brandSearch.toLowerCase())
  );

  const FilterSidebar = () => (
    <div className="space-y-6">
      {/* Active filters clear */}
      {hasFilters && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-900">Filters</span>
          <button onClick={clearAllFilters} className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1">
            <FiX size={12} /> Clear all
          </button>
        </div>
      )}

      {/* Category filter */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Category</h4>
        <div className="relative mb-2">
          <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input
            type="text"
            value={categorySearch}
            onChange={e => setCategorySearch(e.target.value)}
            placeholder="Name"
            className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {filteredCategories.slice(0, 10).map(cat => (
            <label key={cat.category_id} className="flex items-center gap-2 py-1.5 px-1 text-sm text-gray-700 hover:bg-gray-50 rounded cursor-pointer">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.category_id)}
                onChange={() => toggleCategory(cat.category_id)}
                className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="truncate">{cat.category_name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brand filter */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Brands</h4>
        <div className="relative mb-2">
          <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input
            type="text"
            value={brandSearch}
            onChange={e => setBrandSearch(e.target.value)}
            placeholder="Name"
            className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {filteredBrands.slice(0, 10).map(brand => (
            <label key={brand.brand_id} className="flex items-center gap-2 py-1.5 px-1 text-sm text-gray-700 hover:bg-gray-50 rounded cursor-pointer">
              <input
                type="checkbox"
                checked={selectedBrands.includes(brand.brand_id)}
                onChange={() => toggleBrand(brand.brand_id)}
                className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="truncate">{brand.brand_name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Price range */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Price</h4>
        <div className="space-y-1">
          {["₹0 - ₹500", "₹500 - ₹1K", "Above ₹1K"].map(label => (
            <label key={label} className="flex items-center gap-2 py-1.5 px-1 text-sm text-gray-700 hover:bg-gray-50 rounded cursor-pointer">
              <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Discount */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Discount</h4>
        <div className="space-y-1">
          {["10% Off or more", "25% Off or more", "35% Off or more"].map(label => (
            <label key={label} className="flex items-center gap-2 py-1.5 px-1 text-sm text-gray-700 hover:bg-gray-50 rounded cursor-pointer">
              <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <main className="flex-1 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Results header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h1 className="text-xl lg:text-2xl font-bold text-gray-900">
              {meta.total} search result{meta.total !== 1 ? "s" : ""} for &apos;{displayQuery}&apos;
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {/* Mobile filter toggle */}
            <button
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="lg:hidden inline-flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition"
            >
              <FiFilter size={16} /> Filters
            </button>
            {/* Sort */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 hidden sm:block">Sort By:</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
              >
                <option value="newest">Relevance</option>
                <option value="name_asc">Name A-Z</option>
                <option value="name_desc">Name Z-A</option>
                <option value="price_asc">Price: Low-High</option>
                <option value="price_desc">Price: High-Low</option>
              </select>
            </div>
            {/* View mode */}
            <div className="hidden sm:flex items-center gap-1 border border-gray-200 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md transition ${viewMode === "grid" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:bg-gray-50"}`}
              >
                <FiGrid size={16} />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-md transition ${viewMode === "list" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:bg-gray-50"}`}
              >
                <FiList size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-6">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-60 shrink-0">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 sticky top-28">
              <FilterSidebar />
            </div>
          </aside>

          {/* Mobile Sidebar */}
          {showMobileFilters && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div className="absolute inset-0 bg-black/30" onClick={() => setShowMobileFilters(false)} />
              <div className="absolute left-0 top-0 bottom-0 w-80 bg-white shadow-xl overflow-y-auto">
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900">Filters</h3>
                  <button onClick={() => setShowMobileFilters(false)} className="p-2 hover:bg-gray-100 rounded-full">
                    <FiX size={20} />
                  </button>
                </div>
                <div className="p-4">
                  <FilterSidebar />
                </div>
              </div>
            </div>
          )}

          {/* Products column */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className={viewMode === "grid" ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3" : "space-y-3"}>
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 animate-pulse">
                    <div className="w-full h-28 bg-gray-100 rounded-lg mb-3" />
                    <div className="h-3 w-1/3 bg-gray-100 rounded mb-2" />
                    <div className="h-4 w-2/3 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
                <FiBox className="mx-auto text-gray-300 mb-3" size={48} />
                <h3 className="font-bold text-gray-900 text-lg">No results found</h3>
                <p className="text-gray-500 text-sm mt-1">Try a different search term or adjust your filters.</p>
                {hasFilters && (
                  <button onClick={clearAllFilters} className="mt-4 text-emerald-600 hover:text-emerald-700 font-medium text-sm">
                    Clear Filters
                  </button>
                )}
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {products.map(p => {
                  const price = p.pricing?.min_price;
                  const inStock = p.total_available_quantity > 0;
                  const added = addedMap[p.product_id];
                  const productSlug = `${slugify(p.product_name)}-${p.product_id}`;
                  return (
                    <Link
                      href={`/product/${productSlug}`}
                      key={p.product_id}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg transition-all group flex flex-col"
                    >
                      <div className="relative p-3 pb-1">
                        <div className="w-full h-28 bg-linear-to-br from-emerald-50 to-teal-50 rounded-lg flex items-center justify-center">
                          <FiBox className="text-emerald-300" size={32} />
                        </div>
                        {p.requires_prescription && (
                          <span className="absolute top-5 left-5 bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Rx</span>
                        )}
                        <button
                          onClick={e => { e.preventDefault(); e.stopPropagation(); }}
                          className="absolute top-5 right-5 p-1.5 bg-white/80 hover:bg-white rounded-full text-gray-400 hover:text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <FiHeart size={13} />
                        </button>
                      </div>
                      <div className="px-3 pb-1.5 flex-1">
                        <p className="text-[10px] text-emerald-600 font-medium">{p.brand?.brand_name || p.category?.category_name}</p>
                        <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2">{p.product_name}</h3>
                        {p.dosage_form && (
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {[p.dosage_form, p.strength, p.pack_size].filter(Boolean).join(" • ")}
                          </p>
                        )}
                      </div>
                      <div className="px-3 pb-3 mt-auto flex items-center justify-between">
                        {price ? (
                          <p className="text-base font-bold text-gray-900">₹{price.toFixed(0)}</p>
                        ) : (
                          <p className="text-xs text-gray-400">—</p>
                        )}
                        {inStock ? (
                          <button
                            onClick={e => { e.preventDefault(); e.stopPropagation(); handleAddToCart(p); }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                              added
                                ? "bg-green-100 text-green-600"
                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            {added ? "Added!" : "Add"}
                          </button>
                        ) : (
                          <span className="text-[10px] text-red-500 font-medium">Out of stock</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {products.map(p => {
                  const price = p.pricing?.min_price;
                  const inStock = p.total_available_quantity > 0;
                  const added = addedMap[p.product_id];
                  const productSlug = `${slugify(p.product_name)}-${p.product_id}`;
                  return (
                    <Link
                      href={`/product/${productSlug}`}
                      key={p.product_id}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex gap-4 hover:shadow-md transition"
                    >
                      <div className="w-20 h-20 bg-emerald-50 rounded-lg flex items-center justify-center shrink-0">
                        <FiBox className="text-emerald-300" size={28} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-emerald-600 font-medium">{p.brand?.brand_name || p.category?.category_name}</p>
                            <h3 className="font-semibold text-gray-900 truncate">{p.product_name}</h3>
                            <p className="text-xs text-gray-400">
                              {[p.dosage_form, p.strength, p.pack_size].filter(Boolean).join(" • ")}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            {price ? (
                              <p className="text-lg font-bold text-gray-900">₹{price.toFixed(0)}</p>
                            ) : (
                              <p className="text-sm text-gray-400">—</p>
                            )}
                            {p.requires_prescription && (
                              <span className="text-[10px] text-amber-600 font-medium">Rx Required</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className={`text-xs font-medium ${inStock ? "text-green-600" : "text-red-500"}`}>
                            {inStock ? `In Stock (${p.total_available_quantity})` : "Out of stock"}
                          </span>
                          {inStock && (
                            <button
                              onClick={e => { e.preventDefault(); e.stopPropagation(); handleAddToCart(p); }}
                              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                                added
                                  ? "bg-green-100 text-green-600"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                              }`}
                            >
                              {added ? "Added!" : "Add"}
                            </button>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {meta.total_pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  onClick={() => fetchProducts(meta.page - 1)}
                  disabled={meta.page <= 1}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50 transition"
                >
                  <FiChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(meta.total_pages, 5) }, (_, i) => {
                  const p = meta.page <= 3 ? i + 1 : meta.page + i - 2;
                  if (p > meta.total_pages || p < 1) return null;
                  return (
                    <button
                      key={p}
                      onClick={() => fetchProducts(p)}
                      className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                        p === meta.page
                          ? "bg-emerald-600 text-white"
                          : "border border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
                <button
                  onClick={() => fetchProducts(meta.page + 1)}
                  disabled={meta.page >= meta.total_pages}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50 transition"
                >
                  <FiChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function SearchMedicinesPage({ params }: { params: Promise<{ query: string }> }) {
  const { query } = use(params);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <CategoryBar />
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full" />
          </div>
        }
      >
        <SearchMedicinesContent query={decodeURIComponent(query)} />
      </Suspense>
      <Footer />
    </div>
  );
}
