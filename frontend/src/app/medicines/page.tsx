"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import CategoryBar from "@/components/CategoryBar";
import Footer from "@/components/Footer";
import { FiSearch, FiFilter, FiX, FiChevronDown, FiChevronLeft, FiChevronRight, FiShoppingCart, FiBox, FiHeart, FiStar, FiGrid, FiList } from "react-icons/fi";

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

interface Category { category_id: number; category_name: string; product_count: number; }
interface Brand { brand_id: number; brand_name: string; }

function addToCart(product: Product) {
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const existing = cart.find((i: { product_id: string }) => i.product_id === product.product_id);
  if (existing) { existing.quantity += 1; }
  else {
    cart.push({
      product_id: product.product_id, product_name: product.product_name,
      brand: product.brand?.brand_name || "", price: product.pricing?.min_price || 0,
      dosage_form: product.dosage_form || "", strength: product.strength || "",
      pack_size: product.pack_size || "", quantity: 1,
    });
  }
  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
}

function MedicinesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 24, total_pages: 0 });
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [selectedBrand, setSelectedBrand] = useState(searchParams.get("brand") || "");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "newest");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const fetchProducts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: "24", sort_by: sortBy });
      if (search) params.set("search", search);
      if (selectedCategory) params.set("category_id", selectedCategory);
      if (selectedBrand) params.set("brand_id", selectedBrand);
      const res = await fetch(`${API_BASE}/api/products?${params}`, { credentials: "include" });
      if (res.ok) {
        const result = await res.json();
        setProducts(result.data || []);
        setMeta(result.meta || { total: 0, page: 1, limit: 24, total_pages: 0 });
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [search, selectedCategory, selectedBrand, sortBy]);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/categories`, { credentials: "include" }).then(r => r.ok ? r.json() : { data: [] }),
      fetch(`${API_BASE}/api/brands`, { credentials: "include" }).then(r => r.ok ? r.json() : { data: [] }),
    ]).then(([catsRes, brandsRes]) => {
      setCategories(catsRes.data || []);
      setBrands((brandsRes.data || []).map((b: Brand & { product_count?: number }) => ({ brand_id: b.brand_id, brand_name: b.brand_name })));
    });
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  function handleAddToCart(product: Product) {
    addToCart(product);
    setAddedMap(prev => ({ ...prev, [product.product_id]: true }));
    setTimeout(() => setAddedMap(prev => ({ ...prev, [product.product_id]: false })), 1500);
  }

  function clearFilters() {
    setSearch(""); setSelectedCategory(""); setSelectedBrand(""); setSortBy("newest");
    router.push("/medicines", { scroll: false });
  }

  const hasFilters = !!search || !!selectedCategory || !!selectedBrand;

  return (
    <main className="flex-1">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Medicines</h1>
            <p className="text-gray-500 mt-1">{meta.total} products available</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setViewMode("grid")} className={`p-2 rounded-lg transition ${viewMode === "grid" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:bg-gray-50"}`}><FiGrid size={18} /></button>
            <button onClick={() => setViewMode("list")} className={`p-2 rounded-lg transition ${viewMode === "list" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:bg-gray-50"}`}><FiList size={18} /></button>
          </div>
        </div>

        {/* Search & Filters bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1 relative">
              <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search medicines, generics, brands..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
            </div>
            <div className="flex gap-2">
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white">
                <option value="newest">Newest</option>
                <option value="name_asc">Name A-Z</option>
                <option value="name_desc">Name Z-A</option>
                <option value="price_asc">Price: Low-High</option>
                <option value="price_desc">Price: High-Low</option>
              </select>
              <button onClick={() => setShowFilters(!showFilters)} className={`inline-flex items-center px-4 py-2.5 border rounded-lg text-sm transition ${showFilters ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "border-gray-200 text-gray-700 hover:bg-gray-50"}`}>
                <FiFilter className="mr-2" size={16} /> Filters <FiChevronDown className={`ml-2 transition-transform ${showFilters ? "rotate-180" : ""}`} size={14} />
              </button>
            </div>
          </div>
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100">
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Category</label>
                <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"><option value="">All Categories</option>{categories.map(c => <option key={c.category_id} value={c.category_id}>{c.category_name} ({c.product_count})</option>)}</select></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Brand</label>
                <select value={selectedBrand} onChange={e => setSelectedBrand(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"><option value="">All Brands</option>{brands.map(b => <option key={b.brand_id} value={b.brand_id}>{b.brand_name}</option>)}</select></div>
              {hasFilters && <div className="flex items-end"><button onClick={clearFilters} className="text-sm text-red-500 hover:text-red-600 font-medium flex items-center gap-1"><FiX size={14} /> Clear all filters</button></div>}
            </div>
          )}
        </div>

        {/* Products */}
        {loading ? (
          <div className={viewMode === "grid" ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4" : "space-y-3"}>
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
            <h3 className="font-bold text-gray-900 text-lg">No medicines found</h3>
            <p className="text-gray-500 text-sm mt-1">Try adjusting your search or filters.</p>
            {hasFilters && <button onClick={clearFilters} className="mt-4 text-emerald-600 hover:text-emerald-700 font-medium text-sm">Clear Filters</button>}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {products.map(p => {
              const price = p.pricing?.min_price;
              const inStock = p.total_available_quantity > 0;
              const added = addedMap[p.product_id];
              const productSlug = `${slugify(p.product_name)}-${p.product_id}`;
              return (
                <Link href={`/product/${productSlug}`} key={p.product_id} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg transition-all group flex flex-col">
                  <div className="relative px-0 pt-0 pb-1">
                    <div className="w-full aspect-square bg-linear-to-br from-emerald-50 to-teal-50 flex items-center justify-center"><FiBox className="text-emerald-300" size={32} /></div>
                    {p.requires_prescription && <span className="absolute top-1 left-1 bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Rx</span>}
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} className="absolute top-1 right-1 p-1.5 bg-white/80 hover:bg-white rounded-full text-gray-400 hover:text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-all"><FiHeart size={13} /></button>
                  </div>
                  <div className="px-3 pb-1.5 flex-1">
                    <p className="text-[10px] text-emerald-600 font-medium">{p.brand?.brand_name || p.category?.category_name}</p>
                    <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2">{p.product_name}</h3>
                    {p.dosage_form && <p className="text-[10px] text-gray-400 mt-0.5">{[p.dosage_form, p.strength, p.pack_size].filter(Boolean).join(" • ")}</p>}
                  </div>
                  <div className="px-3 pb-3 mt-auto flex items-center justify-between">
                    {price ? <p className="text-base font-bold text-gray-900">₹{price.toFixed(0)}</p> : <p className="text-xs text-gray-400">—</p>}
                    {inStock ? (
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleAddToCart(p); }} className={`p-1.5 rounded-lg transition text-sm ${added ? "bg-green-100 text-green-600" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"}`}>
                        {added ? <FiStar size={16} /> : <FiShoppingCart size={16} />}
                      </button>
                    ) : <span className="text-[10px] text-red-500 font-medium">Out of stock</span>}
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
                <Link href={`/product/${productSlug}`} key={p.product_id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex gap-4 hover:shadow-md transition">
                  <div className="w-20 h-20 bg-emerald-50 rounded-lg flex items-center justify-center shrink-0"><FiBox className="text-emerald-300" size={28} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-emerald-600 font-medium">{p.brand?.brand_name || p.category?.category_name}</p>
                        <h3 className="font-semibold text-gray-900 truncate">{p.product_name}</h3>
                        <p className="text-xs text-gray-400">{[p.dosage_form, p.strength, p.pack_size].filter(Boolean).join(" • ")}</p>
                      </div>
                      <div className="text-right shrink-0">
                        {price ? <p className="text-lg font-bold text-gray-900">₹{price.toFixed(0)}</p> : <p className="text-sm text-gray-400">—</p>}
                        {p.requires_prescription && <span className="text-[10px] text-amber-600 font-medium">Rx Required</span>}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className={`text-xs font-medium ${inStock ? "text-green-600" : "text-red-500"}`}>{inStock ? `In Stock (${p.total_available_quantity})` : "Out of stock"}</span>
                      {inStock && (
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleAddToCart(p); }} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${added ? "bg-green-100 text-green-600" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}>
                          {added ? "Added!" : "Add to Cart"}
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
            <button onClick={() => fetchProducts(meta.page - 1)} disabled={meta.page <= 1} className="px-3 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50 transition"><FiChevronLeft size={16} /></button>
            {Array.from({ length: Math.min(meta.total_pages, 5) }, (_, i) => {
              const p = meta.page <= 3 ? i + 1 : meta.page + i - 2;
              if (p > meta.total_pages || p < 1) return null;
              return (
                <button key={p} onClick={() => fetchProducts(p)} className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${p === meta.page ? "bg-emerald-600 text-white" : "border border-gray-200 hover:bg-gray-50"}`}>{p}</button>
              );
            })}
            <button onClick={() => fetchProducts(meta.page + 1)} disabled={meta.page >= meta.total_pages} className="px-3 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50 transition"><FiChevronRight size={16} /></button>
          </div>
        )}
      </div>
    </main>
  );
}

export default function MedicinesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <CategoryBar />
      <Suspense fallback={<div className="flex-1 flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full" /></div>}>
        <MedicinesContent />
      </Suspense>
      <Footer />
    </div>
  );
}
