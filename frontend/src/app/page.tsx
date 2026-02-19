"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import CategoryBar from "@/components/CategoryBar";
import Footer from "@/components/Footer";
import {
  FiShoppingCart,
  FiTruck,
  FiShield,
  FiClock,
  FiArrowRight,
  FiStar,
  FiHeart,
  FiBox,
  FiChevronLeft,
  FiChevronRight,
  FiPercent,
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

const features = [
  { icon: FiTruck, title: "Express Delivery", desc: "Delivered in under 60 minutes", color: "bg-blue-50 text-blue-600" },
  { icon: FiShield, title: "100% Genuine", desc: "Licensed distributors only", color: "bg-emerald-50 text-emerald-600" },
  { icon: FiClock, title: "24/7 Support", desc: "Pharmacist always available", color: "bg-purple-50 text-purple-600" },
  { icon: FiPercent, title: "Best Prices", desc: "Unbeatable deals & discounts", color: "bg-orange-50 text-orange-600" },
];

const categoryEmojis: Record<string, string> = {
  "Pain Relief": "💊", "Vitamins": "🧡", "Diabetes": "🩸", "Heart Care": "❤️",
  "Skin Care": "✨", "Antibiotics": "🔬", "Eye Care": "👁️", "Digestive": "🫁",
  "Mother Care": "🤰", "Baby Care": "👶", "Wellness": "🧘", "Immunity": "🛡️",
  "Cold & Cough": "🤧", "First Aid": "🩹", "Nutrition": "🥗", "Ayurveda": "🌿",
};

function addToCart(product: Product) {
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const existing = cart.find((i: { product_id: string }) => i.product_id === product.product_id);
  if (existing) { existing.quantity += 1; }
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

/* ─── Product Card (compact horizontal-scroll variant) ─── */
function ProductCard({ product }: { product: Product }) {
  const [added, setAdded] = useState(false);
  const price = product.pricing?.min_price;
  const mrp = product.pricing?.max_price;
  const inStock = product.total_available_quantity > 0;
  const discount = price && mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const productSlug = `${slugify(product.product_name)}-${product.product_id}`;

  return (
    <Link href={`/product/${productSlug}`} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg transition-all group flex flex-col min-w-43.75 w-43.75 sm:min-w-48.75 sm:w-48.75 shrink-0">
      <div className="relative px-0 pt-0 pb-1">
        <div className="w-full aspect-square bg-linear-to-br from-gray-50 to-emerald-50/30 flex items-center justify-center">
          <FiBox className="text-emerald-200" size={36} />
        </div>
        {product.requires_prescription && (
          <span className="absolute top-1 left-1 bg-amber-100 text-amber-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full">Rx</span>
        )}
        {discount > 0 && (
          <span className="absolute top-1 right-1 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{discount}% OFF</span>
        )}
        <button className="absolute top-1 right-1 p-1.5 bg-white/80 hover:bg-white rounded-full text-gray-400 hover:text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-all">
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

/* ─── Horizontal Scrollable Product Row ─── */
function ProductRow({ title, subtitle, products, viewAllLink }: { title: string; subtitle?: string; products: Product[]; viewAllLink: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  function updateScrollState() {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
  }

  function scroll(dir: "left" | "right") {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -400 : 400, behavior: "smooth" });
  }

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (el) el.addEventListener("scroll", updateScrollState, { passive: true });
    return () => { if (el) el.removeEventListener("scroll", updateScrollState); };
  }, [products]);

  if (products.length === 0) return null;

  return (
    <section className="py-6 lg:py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-gray-900">{title}</h2>
            {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => scroll("left")} disabled={!canScrollLeft} className="hidden sm:flex w-8 h-8 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 transition">
              <FiChevronLeft size={16} />
            </button>
            <button onClick={() => scroll("right")} disabled={!canScrollRight} className="hidden sm:flex w-8 h-8 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 transition">
              <FiChevronRight size={16} />
            </button>
            <Link href={viewAllLink} className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 ml-2">
              View All <FiArrowRight size={14} />
            </Link>
          </div>
        </div>
        <div ref={scrollRef} className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4 snap-x">
          {products.map((p) => <ProductCard key={p.product_id} product={p} />)}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [categoryProducts, setCategoryProducts] = useState<Record<number, Product[]>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const catsRes = await fetch(`${API_BASE}/api/categories`, { credentials: "include" });
        const catsData = catsRes.ok ? await catsRes.json() : { data: [] };
        const cats: Category[] = (catsData.data || []).filter((c: Category) => c.product_count > 0);
        setCategories(cats);

        const featuredRes = await fetch(`${API_BASE}/api/products?limit=20&sort_by=newest`, { credentials: "include" });
        const featuredData = featuredRes.ok ? await featuredRes.json() : { data: [] };
        setFeaturedProducts(featuredData.data || []);

        const catProductPromises = cats.slice(0, 6).map(async (cat) => {
          const res = await fetch(`${API_BASE}/api/products?category_id=${cat.category_id}&limit=15`, { credentials: "include" });
          const data = res.ok ? await res.json() : { data: [] };
          return { id: cat.category_id, products: data.data || [] };
        });
        const results = await Promise.all(catProductPromises);
        const prodMap: Record<number, Product[]> = {};
        results.forEach((r) => { prodMap[r.id] = r.products; });
        setCategoryProducts(prodMap);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    loadData();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <CategoryBar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-linear-to-br from-emerald-600 via-emerald-700 to-teal-700">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIvPjwvc3ZnPg==')] opacity-50" />
          <div className="max-w-7xl mx-auto px-4 py-12 sm:py-16 lg:py-20 relative">
            <div className="grid lg:grid-cols-1 gap-10 items-center">
              <div>
                <div className="inline-flex items-center bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 mb-5">
                  <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse" />
                  <span className="text-sm text-emerald-100">Delivering in Chennai &amp; nearby</span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight mb-5">
                  Buy Medicines <br className="hidden sm:block" />
                  <span className="text-emerald-200">& Essentials</span>
                </h1>
                <p className="text-base text-emerald-100/90 mb-7 max-w-md">
                  Order genuine medicines from licensed pharmacies. Fast delivery, pharmacist support 24/7.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link href="/medicines" className="inline-flex items-center justify-center px-6 py-3 bg-white text-emerald-700 font-semibold rounded-xl hover:bg-emerald-50 transition shadow-lg">
                    Browse Medicines <FiArrowRight className="ml-2" />
                  </Link>
                  <Link href="/prescription" className="inline-flex items-center justify-center px-6 py-3 border-2 border-white/30 text-white font-medium rounded-xl hover:bg-white/10 transition">
                    Upload Prescription
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute top-1/2 right-0 transform -translate-y-1/2 w-160 h-160 hidden lg:block">
            <div className="bg-white rounded-full overflow-hidden flex items-center justify-center w-200 h-full">
              <img src="/logo.png" alt="Bharath Pharmacy Logo" className="w-100 h-auto object-cover" />
            </div>
          </div>
        </section>

        {/* Feature strip */}
        <section className="max-w-7xl mx-auto px-4 -mt-6 relative z-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {features.map((f) => (
              <div key={f.title} className="bg-white rounded-xl p-4 shadow-md border border-gray-100 flex items-center gap-3">
                <div className={`w-10 h-10 ${f.color} rounded-lg flex items-center justify-center shrink-0`}>
                  <f.icon size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-gray-900 text-sm">{f.title}</h3>
                  <p className="text-xs text-gray-500 truncate">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Browse by Category grid */}
        {categories.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 py-10 lg:py-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl lg:text-2xl font-bold text-gray-900">Browse by Category</h2>
              <Link href="/medicines" className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">See All <FiArrowRight size={14} /></Link>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {categories.slice(0, 8).map((cat) => (
                <Link key={cat.category_id} href={`/shop-by-category/${slugify(cat.category_name)}`} className="bg-white rounded-xl p-3 sm:p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition group text-center">
                  <div className="text-2xl sm:text-3xl mb-2">{categoryEmojis[cat.category_name] || "💊"}</div>
                  <h3 className="font-semibold text-gray-900 text-xs sm:text-sm group-hover:text-emerald-700 transition leading-tight">{cat.category_name}</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">{cat.product_count} items</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Product rows */}
        {loading ? (
          <section className="max-w-7xl mx-auto px-4 py-6">
            <div className="h-6 w-48 bg-gray-200 rounded animate-pulse mb-4" />
            <div className="flex gap-3 overflow-hidden">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="min-w-48.75 bg-white rounded-xl border border-gray-100 p-4 animate-pulse">
                  <div className="w-full h-28 bg-gray-100 rounded-lg mb-3" />
                  <div className="h-3 w-1/3 bg-gray-100 rounded mb-2" />
                  <div className="h-4 w-2/3 bg-gray-200 rounded" />
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            <ProductRow title="Popular Medicines" subtitle="Frequently ordered by our customers" products={featuredProducts} viewAllLink="/medicines?sort=newest" />

            {categories.slice(0, 6).map((cat) => {
              const prods = categoryProducts[cat.category_id] || [];
              if (prods.length === 0) return null;
              return (
                <ProductRow key={cat.category_id} title={cat.category_name} subtitle={`${cat.product_count} products available`} products={prods} viewAllLink={`/shop-by-category/${slugify(cat.category_name)}`} />
              );
            })}
          </>
        )}

        {/* CTA Banner */}
        <section className="bg-emerald-700 mt-4">
          <div className="max-w-7xl mx-auto px-4 py-10 lg:py-14">
            <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-12">
              <div className="flex-1 text-center lg:text-left">
                <h2 className="text-2xl lg:text-3xl font-bold text-white mb-2">Need a Prescription Filled?</h2>
                <p className="text-emerald-100/80 max-w-lg">Upload your prescription and our licensed pharmacists will prepare your order for delivery.</p>
              </div>
              <Link href="/prescription" className="inline-flex items-center px-8 py-3.5 bg-white text-emerald-700 font-semibold rounded-xl hover:bg-emerald-50 transition shadow-lg shrink-0">
                Upload Prescription <FiArrowRight className="ml-2" />
              </Link>
            </div>
          </div>
        </section>

        {/* Popular Brands */}
        <section className="max-w-7xl mx-auto px-4 py-10 lg:py-12">
          <h2 className="text-xl lg:text-2xl font-bold text-gray-900 mb-6">Popular Brands</h2>
          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
            {["Cipla", "Sun Pharma", "Dr. Reddy's", "Lupin", "Zydus", "Mankind", "Abbott", "Himalaya", "Dabur", "Patanjali"].map((brand) => (
              <Link key={brand} href={`/medicines?brand=${encodeURIComponent(brand)}`} className="min-w-30 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition p-4 text-center shrink-0">
                <div className="w-12 h-12 bg-gray-50 rounded-full mx-auto mb-2 flex items-center justify-center text-lg font-bold text-emerald-600">{brand.charAt(0)}</div>
                <p className="text-sm font-semibold text-gray-700">{brand}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
