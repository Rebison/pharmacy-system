"use client";

import { useState, useEffect, useRef, use } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import CategoryBar from "@/components/CategoryBar";
import Footer from "@/components/Footer";
import {
  FiBox,
  FiHeart,
  FiShoppingCart,
  FiChevronLeft,
  FiChevronRight,
  FiArrowLeft,
  FiFilter,
  FiGrid,
  FiList,
  FiSearch,
  FiX,
} from "react-icons/fi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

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
}

interface Category {
  category_id: number;
  category_name: string;
  product_count: number;
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function addToCart(product: Product) {
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const existing = cart.find((i: { product_id: string }) => i.product_id === product.product_id);
  if (existing) existing.quantity += 1;
  else {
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

const DOSAGE_FORMS = ["Tablet", "Capsule", "Syrup", "Injection", "Cream", "Drops", "Inhaler", "Powder", "Gel", "Ointment"];

/* ─── Compact product card ─── */
function ProductCard({ product, viewMode }: { product: Product; viewMode: "grid" | "list" }) {
  const [added, setAdded] = useState(false);
  const price = product.pricing?.min_price;
  const mrp = product.pricing?.max_price;
  const inStock = product.total_available_quantity > 0;
  const discount = price && mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const productSlug = `${slugify(product.product_name)}-${product.product_id}`;

  if (viewMode === "list") {
    return (
      <Link href={`/product/${productSlug}`} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition p-4 flex gap-4 items-center">
        <div className="w-20 h-20 bg-linear-to-br from-gray-50 to-emerald-50/30 rounded-lg flex items-center justify-center shrink-0">
          <FiBox className="text-emerald-200" size={28} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-emerald-600 font-medium">{product.brand?.brand_name || product.category?.category_name}</p>
          <h3 className="font-semibold text-gray-900 text-sm truncate">{product.product_name}</h3>
          {product.dosage_form && (
            <p className="text-xs text-gray-400">{[product.dosage_form, product.strength, product.pack_size].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        <div className="text-right shrink-0">
          {price ? (
            <div className="flex items-baseline gap-2 justify-end">
              <span className="text-lg font-bold text-gray-900">₹{price.toFixed(0)}</span>
              {mrp && mrp > price && <span className="text-xs text-gray-400 line-through">₹{mrp.toFixed(0)}</span>}
              {discount > 0 && <span className="text-xs text-red-500 font-semibold">{discount}% off</span>}
            </div>
          ) : (
            <span className="text-xs text-gray-400">Price unavailable</span>
          )}
          {inStock ? (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product); setAdded(true); setTimeout(() => setAdded(false), 1500); }}
              className={`mt-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition ${added ? "bg-green-100 text-green-700" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}
            >
              {added ? "✓ Added" : "ADD"}
            </button>
          ) : (
            <span className="text-xs text-red-500 font-medium mt-2 block">Out of Stock</span>
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/product/${productSlug}`} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg transition-all group flex flex-col">
      <div className="relative p-3 pb-1">
        <div className="w-full h-28 bg-linear-to-br from-gray-50 to-emerald-50/30 rounded-lg flex items-center justify-center">
          <FiBox className="text-emerald-200" size={36} />
        </div>
        {product.requires_prescription && (
          <span className="absolute top-5 left-5 bg-amber-100 text-amber-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full">Rx</span>
        )}
        {discount > 0 && (
          <span className="absolute top-5 right-5 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{discount}% OFF</span>
        )}
        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} className="absolute top-5 right-5 p-1.5 bg-white/80 hover:bg-white rounded-full text-gray-400 hover:text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-all">
          <FiHeart size={12} />
        </button>
      </div>
      <div className="px-3 pb-1 flex-1">
        <p className="text-[10px] text-emerald-600 font-medium truncate">{product.brand?.brand_name || product.category?.category_name}</p>
        <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 min-h-10">{product.product_name}</h3>
        {product.dosage_form && (
          <p className="text-[10px] text-gray-400 mt-0.5 truncate">{[product.dosage_form, product.strength, product.pack_size].filter(Boolean).join(" · ")}</p>
        )}
      </div>
      <div className="px-3 pb-3 mt-auto">
        <div className="flex items-end gap-2 mb-2">
          {price ? (
            <>
              <span className="text-base font-bold text-gray-900">₹{price.toFixed(0)}</span>
              {mrp && mrp > price && <span className="text-xs text-gray-400 line-through">₹{mrp.toFixed(0)}</span>}
            </>
          ) : (
            <span className="text-xs text-gray-400">Price unavailable</span>
          )}
        </div>
        {inStock ? (
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product); setAdded(true); setTimeout(() => setAdded(false), 1500); }}
            className={`w-full py-1.5 rounded-lg text-sm font-semibold transition-all ${added ? "bg-green-100 text-green-700 border border-green-200" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}
          >
            {added ? "✓ Added" : "ADD"}
          </button>
        ) : (
          <div className="w-full py-1.5 text-center text-xs text-red-500 font-medium bg-red-50 rounded-lg">Out of Stock</div>
        )}
      </div>
    </Link>
  );
}

/* ─── Horizontal Row ─── */
function ProductScrollRow({ title, products }: { title: string; products: Product[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canL, setCanL] = useState(false);
  const [canR, setCanR] = useState(true);

  function update() {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanL(scrollLeft > 10);
    setCanR(scrollLeft + clientWidth < scrollWidth - 10);
  }

  function scroll(d: "left" | "right") {
    scrollRef.current?.scrollBy({ left: d === "left" ? -400 : 400, behavior: "smooth" });
  }

  useEffect(() => {
    update();
    const el = scrollRef.current;
    if (el) el.addEventListener("scroll", update, { passive: true });
    return () => { if (el) el.removeEventListener("scroll", update); };
  }, [products]);

  if (products.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        <div className="flex gap-2">
          <button onClick={() => scroll("left")} disabled={!canL} className="hidden sm:flex w-7 h-7 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 transition">
            <FiChevronLeft size={14} />
          </button>
          <button onClick={() => scroll("right")} disabled={!canR} className="hidden sm:flex w-7 h-7 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 transition">
            <FiChevronRight size={14} />
          </button>
        </div>
      </div>
      <div ref={scrollRef} className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
        {products.map((p) => (
          <div key={p.product_id} className="min-w-43.75 w-43.75 sm:min-w-48.75 sm:w-48.75 shrink-0">
            <ProductCard product={p} viewMode="grid" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Page Component ─── */
export default function ShopByCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();

  const [category, setCategory] = useState<Category | null>(null);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedForm, setSelectedForm] = useState<string | null>(searchParams.get("type") || null);
  const [showFilter, setShowFilter] = useState(false);

  // Resolve category from slug
  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch(`${API_BASE}/api/categories`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const cats: Category[] = data.data || [];
          setAllCategories(cats);
          const match = cats.find((c) => slugify(c.category_name) === slug);
          setCategory(match || null);
        }
      } catch { /* ignore */ }
    }
    loadCategories();
  }, [slug]);

  // Fetch products for category
  useEffect(() => {
    if (!category) return;
    async function loadProducts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("category_id", String(category!.category_id));
        params.set("limit", "100");
        if (sortBy === "price_asc") params.set("sort_by", "price_asc");
        else if (sortBy === "price_desc") params.set("sort_by", "price_desc");
        else params.set("sort_by", "newest");
        if (search) params.set("search", search);

        const res = await fetch(`${API_BASE}/api/products?${params}`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          setProducts(data.data || []);
        }
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    loadProducts();
  }, [category, sortBy, search]);

  // Group products by dosage form
  const grouped: Record<string, Product[]> = {};
  const filtered = selectedForm
    ? products.filter((p) => p.dosage_form?.toLowerCase() === selectedForm.toLowerCase())
    : products;

  filtered.forEach((p) => {
    const form = p.dosage_form || "Other";
    if (!grouped[form]) grouped[form] = [];
    grouped[form].push(p);
  });

  const dosageFormsAvailable = [...new Set(products.map((p) => p.dosage_form).filter(Boolean))] as string[];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <CategoryBar />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-emerald-600 transition">Home</Link>
            <span>/</span>
            <span className="text-gray-900 font-medium">{category?.category_name || slug}</span>
          </nav>
        </div>

        {/* Page header */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
                {category?.category_name || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
              </h1>
              <p className="text-gray-500 text-sm mt-1">
                {loading ? "Loading..." : `${filtered.length} products found`}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {/* Search */}
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input
                  type="text"
                  placeholder="Search in category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none w-48"
                />
              </div>
              {/* Sort */}
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500 outline-none">
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
              {/* View toggle */}
              <div className="hidden sm:flex border border-gray-200 rounded-lg overflow-hidden">
                <button onClick={() => setViewMode("grid")} className={`p-2 ${viewMode === "grid" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:bg-gray-50"}`}>
                  <FiGrid size={16} />
                </button>
                <button onClick={() => setViewMode("list")} className={`p-2 ${viewMode === "list" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:bg-gray-50"}`}>
                  <FiList size={16} />
                </button>
              </div>
              {/* Filter toggle */}
              <button onClick={() => setShowFilter(!showFilter)} className={`sm:hidden p-2 rounded-lg border ${showFilter ? "border-emerald-500 text-emerald-600 bg-emerald-50" : "border-gray-200 text-gray-500"}`}>
                <FiFilter size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 pb-10">
          <div className="flex gap-6">
            {/* Sidebar filters */}
            <aside className={`${showFilter ? "block" : "hidden"} sm:block w-56 shrink-0`}>
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sticky top-36">
                <h3 className="font-bold text-gray-900 text-sm mb-3">Dosage Form</h3>
                <button
                  onClick={() => setSelectedForm(null)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-sm mb-1 transition ${!selectedForm ? "bg-emerald-50 text-emerald-700 font-semibold" : "text-gray-600 hover:bg-gray-50"}`}
                >
                  All Forms ({products.length})
                </button>
                {dosageFormsAvailable.map((form) => {
                  const count = products.filter((p) => p.dosage_form === form).length;
                  return (
                    <button
                      key={form}
                      onClick={() => setSelectedForm(selectedForm === form ? null : form)}
                      className={`w-full text-left px-3 py-1.5 rounded-lg text-sm mb-1 transition ${selectedForm === form ? "bg-emerald-50 text-emerald-700 font-semibold" : "text-gray-600 hover:bg-gray-50"}`}
                    >
                      {form} ({count})
                    </button>
                  );
                })}

                {/* Quick category links */}
                <hr className="my-4" />
                <h3 className="font-bold text-gray-900 text-sm mb-3">Other Categories</h3>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {allCategories.filter((c) => c.category_id !== category?.category_id && c.product_count > 0).slice(0, 10).map((c) => (
                    <Link key={c.category_id} href={`/shop-by-category/${slugify(c.category_name)}`} className="block text-sm text-gray-600 hover:text-emerald-600 py-1 transition">
                      {c.category_name}
                    </Link>
                  ))}
                </div>
              </div>
            </aside>

            {/* Main content */}
            <div className="flex-1 min-w-0">
              {/* Active filter pills */}
              {selectedForm && (
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-sm text-gray-500">Filtered by:</span>
                  <button
                    onClick={() => setSelectedForm(null)}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium hover:bg-emerald-100 transition"
                  >
                    {selectedForm} <FiX size={12} />
                  </button>
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 animate-pulse">
                      <div className="w-full h-28 bg-gray-100 rounded-lg mb-3" />
                      <div className="h-3 w-1/3 bg-gray-100 rounded mb-2" />
                      <div className="h-4 w-2/3 bg-gray-200 rounded" />
                    </div>
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
                  <FiBox className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 font-medium">No products found</p>
                  <p className="text-sm text-gray-400 mt-1">Try a different filter or search term</p>
                  {selectedForm && (
                    <button onClick={() => setSelectedForm(null)} className="mt-3 text-sm text-emerald-600 font-medium hover:underline">
                      Clear filter
                    </button>
                  )}
                </div>
              ) : selectedForm || viewMode === "list" ? (
                /* Flat view for filtered results or list mode */
                viewMode === "list" ? (
                  <div className="space-y-3">
                    {filtered.map((p) => <ProductCard key={p.product_id} product={p} viewMode="list" />)}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {filtered.map((p) => <ProductCard key={p.product_id} product={p} viewMode="grid" />)}
                  </div>
                )
              ) : (
                /* Grouped by dosage form — horizontal scroll rows */
                Object.entries(grouped).map(([form, prods]) => (
                  <ProductScrollRow key={form} title={form} products={prods} />
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
