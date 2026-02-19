"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import CategoryBar from "@/components/CategoryBar";
import Footer from "@/components/Footer";
import {
  FiBox,
  FiHeart,
  FiShoppingCart,
  FiChevronRight,
  FiShare2,
  FiShield,
  FiTruck,
  FiPackage,
  FiAlertCircle,
  FiCheck,
  FiMinus,
  FiPlus,
  FiChevronLeft,
  FiInfo,
  FiClipboard,
  FiStar,
  FiHelpCircle,
  FiActivity,
  FiBookOpen,
} from "react-icons/fi";
import FaqAccordion from "@/components/FaqAccordion";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

/* ───── Types ───── */
interface Batch {
  batch_number: string;
  quantity_available: number;
  expiry_date: string;
  mrp: number;
  selling_price: number;
}

interface WarehouseStock {
  warehouse_id: number;
  warehouse_name: string;
  batches: Batch[];
  total_quantity: number;
}

interface ProductDetail {
  product_id: string;
  product_code: string;
  product_name: string;
  generic_name: string | null;
  brand: { brand_id: number; brand_name: string } | null;
  category: { category_id: number; category_name: string };
  hsn_code: { hsn_id: number; hsn_code: string; gst_rate: number } | null;
  requires_prescription: boolean;
  is_otc: boolean;
  is_controlled_substance: boolean;
  drug_schedule: string | null;
  dosage_form: string | null;
  strength: string | null;
  pack_size: string | null;
  description: string | null;
  uses_and_benefits: string | null;
  directions_for_use: string | null;
  faq: { question: string; answer: string }[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  warehouse_inventory: WarehouseStock[];
  total_stock: number;
  stock_status: string;
}

interface RelatedProduct {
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

/* ───── Helpers ───── */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function makeProductSlug(product: { product_name: string; product_id: string }): string {
  return `${slugify(product.product_name)}-${product.product_id}`;
}

function extractProductId(slug: string): string | null {
  const parts = slug.split("-");
  return parts[parts.length - 1] || null;
}

function getBestPrice(inventories: WarehouseStock[]): { selling: number; mrp: number } | null {
  let bestSelling = Infinity;
  let correspondingMrp = 0;
  for (const wh of inventories) {
    for (const b of wh.batches) {
      if (b.quantity_available > 0 && b.selling_price < bestSelling) {
        bestSelling = b.selling_price;
        correspondingMrp = b.mrp;
      }
    }
  }
  if (bestSelling === Infinity) return null;
  return { selling: bestSelling, mrp: correspondingMrp };
}

function getNearestExpiry(inventories: WarehouseStock[]): string | null {
  let nearest: string | null = null;
  for (const wh of inventories) {
    for (const b of wh.batches) {
      if (b.quantity_available > 0) {
        if (!nearest || new Date(b.expiry_date) < new Date(nearest)) {
          nearest = b.expiry_date;
        }
      }
    }
  }
  return nearest;
}

function addToCart(product: ProductDetail, quantity: number, price: number) {
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const existing = cart.find((i: { product_id: string }) => i.product_id === product.product_id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      product_id: product.product_id,
      product_name: product.product_name,
      brand: product.brand?.brand_name || "",
      price,
      dosage_form: product.dosage_form || "",
      strength: product.strength || "",
      pack_size: product.pack_size || "",
      quantity,
    });
  }
  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
}

/* ───── Small Card for Related Products ───── */
function SmallProductCard({ product }: { product: RelatedProduct }) {
  const [added, setAdded] = useState(false);
  const price = product.pricing?.min_price;
  const mrp = product.pricing?.max_price;
  const discount = price && mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const inStock = product.total_available_quantity > 0;

  function handleAdd() {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existing = cart.find((i: { product_id: string }) => i.product_id === product.product_id);
    if (existing) existing.quantity += 1;
    else {
      cart.push({
        product_id: product.product_id,
        product_name: product.product_name,
        brand: product.brand?.brand_name || "",
        price: price || 0,
        dosage_form: product.dosage_form || "",
        strength: product.strength || "",
        pack_size: product.pack_size || "",
        quantity: 1,
      });
    }
    localStorage.setItem("cart", JSON.stringify(cart));
    window.dispatchEvent(new Event("cartUpdated"));
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <Link
      href={`/product/${makeProductSlug(product)}`}
      className="min-w-42.5 w-42.5 sm:min-w-48.75 sm:w-48.75 shrink-0 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all group flex flex-col"
    >
      <div className="relative p-3 pb-1">
        <div className="w-full h-24 bg-linear-to-br from-gray-50 to-emerald-50/30 rounded-lg flex items-center justify-center">
          <FiBox className="text-emerald-200" size={30} />
        </div>
        {product.requires_prescription && (
          <span className="absolute top-4 left-4 bg-amber-100 text-amber-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full">Rx</span>
        )}
        {discount > 0 && (
          <span className="absolute top-4 right-4 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{discount}%</span>
        )}
      </div>
      <div className="px-3 pb-1 flex-1">
        <p className="text-[10px] text-emerald-600 font-medium truncate">{product.brand?.brand_name || product.category?.category_name}</p>
        <h3 className="font-semibold text-gray-900 text-xs leading-tight line-clamp-2 min-h-8">{product.product_name}</h3>
      </div>
      <div className="px-3 pb-3 mt-auto">
        <div className="flex items-end gap-1.5 mb-2">
          {price ? (
            <>
              <span className="text-sm font-bold text-gray-900">₹{price.toFixed(0)}</span>
              {mrp && mrp > price && <span className="text-[10px] text-gray-400 line-through">₹{mrp.toFixed(0)}</span>}
            </>
          ) : (
            <span className="text-[10px] text-gray-400">Price unavailable</span>
          )}
        </div>
        {inStock ? (
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleAdd(); }}
            className={`w-full py-1.5 rounded-lg text-xs font-semibold transition-all ${added ? "bg-green-100 text-green-700 border border-green-200" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}
          >
            {added ? "✓ Added" : "ADD"}
          </button>
        ) : (
          <div className="w-full py-1.5 text-center text-[10px] text-red-500 font-medium bg-red-50 rounded-lg">Out of Stock</div>
        )}
      </div>
    </Link>
  );
}

/* ───── Horizontal Scroll Row ───── */
function ScrollRow({ title, products }: { title: string; products: RelatedProduct[] }) {
  const scrollRef = useState<HTMLDivElement | null>(null);

  function scroll(dir: "left" | "right") {
    scrollRef[0]?.scrollBy({ left: dir === "left" ? -400 : 400, behavior: "smooth" });
  }

  if (!products.length) return null;

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
        <div className="flex gap-2">
          <button onClick={() => scroll("left")} className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 transition">
            <FiChevronLeft size={16} />
          </button>
          <button onClick={() => scroll("right")} className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 transition">
            <FiChevronRight size={16} />
          </button>
        </div>
      </div>
      <div ref={(el) => { scrollRef[0] = el; }} className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
        {products.map((p) => (
          <SmallProductCard key={p.product_id} product={p} />
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════ */
/*  PRODUCT DETAIL PAGE                           */
/* ═══════════════════════════════════════════════ */
export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);
  const [activeTab, setActiveTab] = useState<"description" | "details" | "inventory">("description");
  const [relatedProducts, setRelatedProducts] = useState<RelatedProduct[]>([]);
  const [sameBrandProducts, setSameBrandProducts] = useState<RelatedProduct[]>([]);
  const [wishlisted, setWishlisted] = useState(false);
  const [copied, setCopied] = useState(false);

  const productId = extractProductId(slug);

  // Fetch product
  useEffect(() => {
    if (!productId) {
      setError("Invalid product URL");
      setLoading(false);
      return;
    }

    async function fetchProduct() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/api/products/${productId}`, { credentials: "include" });
        if (!res.ok) throw new Error("Product not found");
        const data = await res.json();
        setProduct(data);

        // Verify slug matches product name — redirect if not
        const correctSlug = makeProductSlug(data);
        if (slug !== correctSlug) {
          router.replace(`/product/${correctSlug}`, { scroll: false });
        }
      } catch {
        setError("Product not found or unavailable");
      } finally {
        setLoading(false);
      }
    }
    fetchProduct();
  }, [productId, slug, router]);

  // Fetch related products (same category)
  useEffect(() => {
    if (!product) return;

    async function fetchRelated() {
      try {
        const params = new URLSearchParams({
          category_id: String(product!.category.category_id),
          limit: "12",
        });
        const res = await fetch(`${API_BASE}/api/products?${params}`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const others = (data.data || []).filter((p: RelatedProduct) => p.product_id !== product!.product_id);
          setRelatedProducts(others);
        }
      } catch { /* ignore */ }
    }

    async function fetchSameBrand() {
      if (!product!.brand) return;
      try {
        const params = new URLSearchParams({
          brand_id: String(product!.brand.brand_id),
          limit: "12",
        });
        const res = await fetch(`${API_BASE}/api/products?${params}`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const others = (data.data || []).filter((p: RelatedProduct) => p.product_id !== product!.product_id);
          setSameBrandProducts(others);
        }
      } catch { /* ignore */ }
    }

    fetchRelated();
    fetchSameBrand();
  }, [product]);

  // Computed
  const prices = product ? getBestPrice(product.warehouse_inventory) : null;
  const discount = prices && prices.mrp > prices.selling
    ? Math.round(((prices.mrp - prices.selling) / prices.mrp) * 100)
    : 0;
  const inStock = product ? product.total_stock > 0 : false;
  const nearestExpiry = product ? getNearestExpiry(product.warehouse_inventory) : null;

  function handleAddToCart() {
    if (!product || !prices) return;
    addToCart(product, quantity, prices.selling);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  }

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: product?.product_name, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  // category slugify for breadcrumb
  const categorySlug = product ? slugify(product.category.category_name) : "";

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <CategoryBar />
        <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
          <div className="animate-pulse">
            <div className="h-4 w-64 bg-gray-200 rounded mb-6" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="h-96 bg-gray-200 rounded-2xl" />
              <div className="space-y-4">
                <div className="h-6 w-24 bg-gray-200 rounded" />
                <div className="h-8 w-3/4 bg-gray-200 rounded" />
                <div className="h-4 w-1/2 bg-gray-200 rounded" />
                <div className="h-12 w-40 bg-gray-200 rounded mt-8" />
                <div className="h-12 w-full bg-gray-200 rounded mt-4" />
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  /* ── Error ── */
  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <CategoryBar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-20">
            <FiAlertCircle className="mx-auto text-gray-300 mb-4" size={48} />
            <h1 className="text-xl font-bold text-gray-900 mb-2">Product Not Found</h1>
            <p className="text-gray-500 mb-6">{error || "The product you're looking for doesn't exist."}</p>
            <Link href="/medicines" className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition">
              <FiChevronLeft size={18} /> Browse Medicines
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  /* ── Main Page ── */
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <CategoryBar />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-4 pt-4 pb-2">
          <nav className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
            <Link href="/" className="hover:text-emerald-600 transition">Home</Link>
            <FiChevronRight size={12} />
            <Link href="/medicines" className="hover:text-emerald-600 transition">Medicines</Link>
            <FiChevronRight size={12} />
            <Link href={`/shop-by-category/${categorySlug}`} className="hover:text-emerald-600 transition">
              {product.category.category_name}
            </Link>
            <FiChevronRight size={12} />
            <span className="text-gray-900 font-medium truncate max-w-50">{product.product_name}</span>
          </nav>
        </div>

        {/* Product Section */}
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Left: Image (2 cols) */}
            <div className="lg:col-span-2">
              <div className="sticky top-36">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="relative aspect-square bg-linear-to-br from-gray-50 via-emerald-50/20 to-gray-50 flex items-center justify-center">
                    <FiBox className="text-emerald-200" size={80} />
                    {/* Badges */}
                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      {product.requires_prescription && (
                        <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-full">
                          Rx Required
                        </span>
                      )}
                      {discount > 0 && (
                        <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                          {discount}% OFF
                        </span>
                      )}
                    </div>
                    {/* Action buttons */}
                    <div className="absolute top-4 right-4 flex flex-col gap-2">
                      <button
                        onClick={() => setWishlisted(!wishlisted)}
                        className={`p-2.5 rounded-full shadow-sm transition-all ${wishlisted ? "bg-red-50 text-red-500" : "bg-white/90 text-gray-400 hover:text-red-500"}`}
                      >
                        <FiHeart size={18} fill={wishlisted ? "currentColor" : "none"} />
                      </button>
                      <button
                        onClick={handleShare}
                        className="p-2.5 bg-white/90 rounded-full text-gray-400 hover:text-emerald-600 shadow-sm transition"
                      >
                        <FiShare2 size={18} />
                      </button>
                    </div>
                    {copied && (
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-3 py-1.5 rounded-full">
                        Link copied!
                      </div>
                    )}
                  </div>
                  {/* Placeholder thumbnails */}
                  <div className="flex gap-2 p-3 border-t border-gray-100">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="w-16 h-16 bg-gray-50 rounded-lg border-2 border-transparent hover:border-emerald-500 cursor-pointer flex items-center justify-center transition">
                        <FiBox className="text-gray-200" size={16} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Trust badges */}
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
                    <FiShield className="mx-auto text-emerald-600 mb-1" size={20} />
                    <p className="text-[10px] text-gray-600 font-medium">100% Genuine</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
                    <FiTruck className="mx-auto text-emerald-600 mb-1" size={20} />
                    <p className="text-[10px] text-gray-600 font-medium">Fast Delivery</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
                    <FiPackage className="mx-auto text-emerald-600 mb-1" size={20} />
                    <p className="text-[10px] text-gray-600 font-medium">Secure Packaging</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Details (3 cols) */}
            <div className="lg:col-span-3">
              {/* Brand & Category */}
              <div className="flex items-center gap-2 mb-2">
                {product.brand && (
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                    {product.brand.brand_name}
                  </span>
                )}
                <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                  {product.category.category_name}
                </span>
              </div>

              {/* Product Name */}
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 leading-tight mb-1">
                {product.product_name}
              </h1>

              {/* Generic name */}
              {product.generic_name && (
                <p className="text-sm text-gray-500 mb-3">
                  Generic: <span className="font-medium text-gray-700">{product.generic_name}</span>
                </p>
              )}

              {/* Meta tags (dosage_form, strength, pack_size) */}
              <div className="flex flex-wrap gap-2 mb-4">
                {product.dosage_form && (
                  <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full">
                    <FiInfo size={12} /> {product.dosage_form}
                  </span>
                )}
                {product.strength && (
                  <span className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full font-medium">
                    {product.strength}
                  </span>
                )}
                {product.pack_size && (
                  <span className="text-xs bg-purple-50 text-purple-700 px-3 py-1.5 rounded-full font-medium">
                    {product.pack_size}
                  </span>
                )}
                {product.is_otc && (
                  <span className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-full font-medium">OTC</span>
                )}
                {product.is_controlled_substance && (
                  <span className="text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-full font-medium">Controlled</span>
                )}
              </div>

              <hr className="mb-4" />

              {/* Pricing Section */}
              <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
                {prices ? (
                  <div className="flex items-end gap-3 mb-1">
                    <span className="text-3xl font-bold text-gray-900">₹{prices.selling.toFixed(2)}</span>
                    {prices.mrp > prices.selling && (
                      <>
                        <span className="text-lg text-gray-400 line-through">MRP ₹{prices.mrp.toFixed(2)}</span>
                        <span className="text-sm font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                          Save {discount}%
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-lg text-gray-400">Price unavailable</p>
                )}
                <p className="text-xs text-gray-500 mt-1">(Inclusive of all taxes)</p>

                {/* Stock Status */}
                <div className="flex items-center gap-2 mt-3">
                  <span className={`inline-flex items-center gap-1 text-sm font-medium ${inStock ? "text-green-600" : "text-red-500"}`}>
                    {inStock ? <FiCheck size={14} /> : <FiAlertCircle size={14} />}
                    {inStock ? `In Stock (${product.total_stock} units)` : "Out of Stock"}
                  </span>
                  {nearestExpiry && (
                    <span className="text-xs text-gray-400 ml-auto">
                      Earliest expiry: {new Date(nearestExpiry).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                    </span>
                  )}
                </div>
              </div>

              {/* Quantity & Add to Cart */}
              {inStock && (
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  {/* Quantity selector */}
                  <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-3 py-3 text-gray-600 hover:bg-gray-50 transition"
                    >
                      <FiMinus size={16} />
                    </button>
                    <span className="px-5 py-3 text-center font-semibold text-gray-900 min-w-12.5 border-x border-gray-200">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(Math.min(product.total_stock, quantity + 1))}
                      className="px-3 py-3 text-gray-600 hover:bg-gray-50 transition"
                    >
                      <FiPlus size={16} />
                    </button>
                  </div>

                  {/* Add to Cart */}
                  <button
                    onClick={handleAddToCart}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-lg text-base font-semibold transition-all ${
                      addedToCart
                        ? "bg-green-100 text-green-700 border border-green-200"
                        : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/20"
                    }`}
                  >
                    {addedToCart ? (
                      <>
                        <FiCheck size={20} /> Added to Cart
                      </>
                    ) : (
                      <>
                        <FiShoppingCart size={20} /> Add to Cart
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Delivery info */}
              <div className="bg-emerald-50/50 rounded-xl border border-emerald-100 p-4 mb-6">
                <div className="flex items-start gap-3">
                  <FiTruck className="text-emerald-600 mt-0.5 shrink-0" size={20} />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Delivery Information</p>
                    <p className="text-xs text-gray-600 mt-1">
                      Free delivery on orders above ₹499. Standard delivery within 1-3 business days.
                    </p>
                  </div>
                </div>
              </div>

              {/* Product Code */}
              <div className="flex items-center gap-4 text-xs text-gray-400 mb-6">
                <span>Product Code: <span className="font-medium text-gray-600">{product.product_code}</span></span>
                {product.hsn_code && (
                  <span>HSN: <span className="font-medium text-gray-600">{product.hsn_code.hsn_code}</span></span>
                )}
                {product.drug_schedule && (
                  <span>Schedule: <span className="font-medium text-gray-600">{product.drug_schedule}</span></span>
                )}
              </div>

              {/* Tabs */}
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <div className="flex border-b border-gray-100 overflow-x-auto">
                  {[
                    { key: "description" as const, label: "Description", icon: FiClipboard, show: true },
                    { key: "details" as const, label: "Product Details", icon: FiInfo, show: true },
                    { key: "inventory" as const, label: "Availability", icon: FiPackage, show: true },
                  ]
                    .filter((tab) => tab.show)
                    .map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
                        activeTab === tab.key
                          ? "text-emerald-600 border-emerald-600 bg-emerald-50/30"
                          : "text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <tab.icon size={14} />
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="p-5">
                  {activeTab === "description" && (
                    <div>
                      {product.description ? (
                        <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed">
                          {product.description.split("\n").map((line, i) => (
                            <p key={i} className="mb-2">{line}</p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-400 text-sm italic">No description available for this product.</p>
                      )}
                    </div>
                  )}

                  {activeTab === "details" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                      {[
                        { label: "Product Name", value: product.product_name },
                        { label: "Generic Name", value: product.generic_name },
                        { label: "Brand", value: product.brand?.brand_name },
                        { label: "Category", value: product.category.category_name },
                        { label: "Dosage Form", value: product.dosage_form },
                        { label: "Strength", value: product.strength },
                        { label: "Pack Size", value: product.pack_size },
                        { label: "Product Code", value: product.product_code },
                        { label: "HSN Code", value: product.hsn_code?.hsn_code },
                        { label: "GST Rate", value: product.hsn_code ? `${product.hsn_code.gst_rate}%` : null },
                        { label: "Prescription Required", value: product.requires_prescription ? "Yes" : "No" },
                        { label: "OTC", value: product.is_otc ? "Yes" : "No" },
                        { label: "Drug Schedule", value: product.drug_schedule },
                        { label: "Controlled Substance", value: product.is_controlled_substance ? "Yes" : "No" },
                      ]
                        .filter((row) => row.value)
                        .map((row) => (
                          <div key={row.label} className="flex justify-between py-2 border-b border-gray-50">
                            <span className="text-sm text-gray-500">{row.label}</span>
                            <span className="text-sm font-medium text-gray-900 text-right">{row.value}</span>
                          </div>
                        ))}
                    </div>
                  )}

                  {activeTab === "inventory" && (
                    <div>
                      {product.warehouse_inventory.length > 0 ? (
                        <div className="space-y-4">
                          {product.warehouse_inventory.map((wh) => (
                            <div key={wh.warehouse_id} className="border border-gray-100 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <h4 className="font-semibold text-gray-900 text-sm">{wh.warehouse_name}</h4>
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${wh.total_quantity > 0 ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"}`}>
                                  {wh.total_quantity} units
                                </span>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="text-xs text-gray-500 border-b border-gray-100">
                                      <th className="text-left py-2">Batch</th>
                                      <th className="text-right py-2">Qty</th>
                                      <th className="text-right py-2">MRP</th>
                                      <th className="text-right py-2">Price</th>
                                      <th className="text-right py-2">Expiry</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {wh.batches.map((b) => (
                                      <tr key={b.batch_number} className="border-b border-gray-50">
                                        <td className="py-2 text-gray-700 font-mono text-xs">{b.batch_number}</td>
                                        <td className="py-2 text-right text-gray-900">{b.quantity_available}</td>
                                        <td className="py-2 text-right text-gray-400">₹{b.mrp.toFixed(2)}</td>
                                        <td className="py-2 text-right text-gray-900 font-medium">₹{b.selling_price.toFixed(2)}</td>
                                        <td className="py-2 text-right text-gray-500">
                                          {new Date(b.expiry_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-400 text-sm italic">No inventory information available.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Uses & Benefits Section */}
              {product.uses_and_benefits && (
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mt-6">
                  <div className="px-5 py-4 border-b border-gray-100 bg-linear-to-r from-emerald-50/50 to-transparent">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <FiActivity className="text-emerald-600" size={18} />
                      Uses & Benefits
                    </h3>
                  </div>
                  <div className="p-5">
                    <div className="space-y-2">
                      {product.uses_and_benefits.split("\n").filter(l => l.trim()).map((line, i) => (
                        <div key={i} className="flex items-start gap-3 py-1.5">
                          <span className="mt-1 w-2 h-2 bg-emerald-500 rounded-full shrink-0" />
                          <p className="text-sm text-gray-700 leading-relaxed">{line}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Directions for Use Section */}
              {product.directions_for_use && (
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mt-6">
                  <div className="px-5 py-4 border-b border-gray-100 bg-linear-to-r from-blue-50/50 to-transparent">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <FiBookOpen className="text-blue-600" size={18} />
                      Directions for Use
                    </h3>
                  </div>
                  <div className="p-5">
                    <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-4 mb-4">
                      <p className="text-xs font-medium text-amber-700 flex items-center gap-1.5">
                        <FiAlertCircle size={12} />
                        Always consult your doctor for personalized dosage recommendations.
                      </p>
                    </div>
                    <div className="space-y-2">
                      {product.directions_for_use.split("\n").filter(l => l.trim()).map((line, i) => (
                        <div key={i} className="flex items-start gap-3 py-1.5">
                          <span className="mt-0.5 w-5 h-5 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                          <p className="text-sm text-gray-700 leading-relaxed">{line}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* FAQ Section */}
              {product.faq && product.faq.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mt-6">
                  <div className="px-5 py-4 border-b border-gray-100 bg-linear-to-r from-purple-50/50 to-transparent">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <FiHelpCircle className="text-purple-600" size={18} />
                      Frequently Asked Questions
                    </h3>
                  </div>
                  <div className="p-5">
                    <FaqAccordion faqs={product.faq} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <ScrollRow title={`More in ${product.category.category_name}`} products={relatedProducts} />
          )}

          {/* Same Brand */}
          {sameBrandProducts.length > 0 && product.brand && (
            <ScrollRow title={`More from ${product.brand.brand_name}`} products={sameBrandProducts} />
          )}

          {/* Bottom spacing */}
          <div className="h-8" />
        </div>
      </main>

      <Footer />
    </div>
  );
}
