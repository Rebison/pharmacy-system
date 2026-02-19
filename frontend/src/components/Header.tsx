"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiSearch, FiShoppingCart, FiUser, FiMenu, FiX, FiChevronDown, FiLogOut, FiHeart, FiPackage, FiMapPin, FiBox, FiArrowRight, FiTrendingUp } from "react-icons/fi";
import LoginModal from "./LoginModal";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  user_type: string;
}

interface Category {
  category_id: number;
  category_name: string;
}

interface SearchProduct {
  product_id: string;
  product_name: string;
  generic_name: string | null;
  brand: { brand_name: string } | null;
  category: { category_id: number; category_name: string } | null;
  dosage_form: string | null;
  strength: string | null;
  pack_size: string | null;
  pricing: { min_price: number; max_price: number; avg_price: number } | null;
  stock_status: string;
  total_available_quantity: number;
  requires_prescription: boolean;
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const TRENDING_SEARCHES = [
  "Paracetamol", "Dolo 650", "Azithromycin", "Cetirizine",
  "Amoxicillin", "Pan D", "Vitamin D3", "Shelcal",
  "Crocin", "ORS Powder", "Betadine", "Volini",
];

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [liveResults, setLiveResults] = useState<SearchProduct[]>([]);
  const [liveTotal, setLiveTotal] = useState(0);
  const [liveLoading, setLiveLoading] = useState(false);
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState("Select Address");
  const userMenuRef = useRef<HTMLDivElement>(null);
  const overlayInputRef = useRef<HTMLInputElement>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchUser();
    fetchCategories();
    updateCartCount();
    window.addEventListener("cartUpdated", updateCartCount);
    return () => window.removeEventListener("cartUpdated", updateCartCount);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
      if (addressRef.current && !addressRef.current.contains(e.target as Node)) setAddressDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Lock body scroll when overlay is open
  useEffect(() => {
    if (searchOverlayOpen) {
      document.body.style.overflow = "hidden";
      setTimeout(() => overlayInputRef.current?.focus(), 100);
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [searchOverlayOpen]);

  async function fetchUser() {
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: "include" });
      if (res.ok) setUser(await res.json());
    } catch { /* not logged in */ }
  }

  async function fetchCategories() {
    try {
      const res = await fetch(`${API_BASE}/api/categories`, { credentials: "include" });
      if (res.ok) { const r = await res.json(); setCategories((r.data || []).slice(0, 8)); }
    } catch { /* ignore */ }
  }

  function updateCartCount() {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      setCartCount(cart.reduce((sum: number, i: { quantity: number }) => sum + (i.quantity || 1), 0));
    } catch { setCartCount(0); }
  }

  function openSearchOverlay() {
    setSearchOverlayOpen(true);
  }

  function closeSearchOverlay() {
    setSearchOverlayOpen(false);
    setSearchQuery("");
    setLiveResults([]);
    setLiveTotal(0);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigateToSearch(searchQuery.trim());
    }
  }

  function navigateToSearch(query: string) {
    const slug = slugify(query);
    router.push(`/search-medicines/${encodeURIComponent(slug)}?q=${encodeURIComponent(query)}`);
    closeSearchOverlay();
  }

  function handleOverlayInputChange(value: string) {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (value.trim().length < 2) {
      setLiveResults([]);
      setLiveTotal(0);
      return;
    }
    setLiveLoading(true);
    searchTimerRef.current = setTimeout(() => fetchLiveResults(value.trim()), 300);
  }

  async function fetchLiveResults(q: string) {
    try {
      const res = await fetch(`${API_BASE}/api/products?search=${encodeURIComponent(q)}&limit=20`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setLiveResults(data.data || []);
        setLiveTotal(data.meta?.total || 0);
      }
    } catch { /* ignore */ }
    finally { setLiveLoading(false); }
  }

  async function handleLogout() {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, { method: "POST", credentials: "include" });
    } catch { /* ignore */ }
    setUser(null);
    setUserMenuOpen(false);
    router.push("/");
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-sm" style={{ "--header-height": "auto" } as React.CSSProperties}>
        {/* Top bar */}
        <div className="bg-emerald-700 text-white text-xs py-1.5">
          <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="hidden sm:inline">Free delivery on orders above ₹499</span>
              <span className="sm:hidden">Free delivery ₹499+</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/medicines" className="hover:underline">Browse Medicines</Link>
              {user?.user_type === "ADMIN" && <Link href="/admin" className="hover:underline">Admin Panel</Link>}
            </div>
          </div>
        </div>

        {/* Main header */}
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            {/* Mobile menu btn */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900">
              {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <img src="/logo-mini.png" alt="Bharath Pharmacy" className="w-9 h-9 object-contain" />
              <img src="/logo-name.png" alt="Bharath Pharmacy" className="h-9 object-contain block" />
            </Link>

            {/* Delivery Address Selector */}
            <div ref={addressRef} className="relative hidden lg:block shrink-0">
              <button 
                onClick={() => setAddressDropdownOpen(!addressDropdownOpen)} 
                className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 rounded-lg transition group"
              >
                <FiMapPin className="text-gray-700 group-hover:text-emerald-600 transition" size={20} />
                <div className="text-left">
                  <div className="text-xs text-gray-500 leading-tight">Delivery Address</div>
                  <div className="flex items-center gap-1 text-sm font-medium text-gray-900">
                    <span className="max-w-45 truncate">{selectedAddress}</span>
                    <FiChevronDown className="text-gray-400" size={14} />
                  </div>
                </div>
              </button>
              
              {addressDropdownOpen && (
                <div className="absolute left-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">Select Delivery Address</p>
                  </div>
                  
                  {user ? (
                    <>
                      <button
                        onClick={() => {
                          setSelectedAddress("Home - 123 Main St, Chennai");
                          setAddressDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-gray-50 transition"
                      >
                        <div className="flex items-start gap-3">
                          <FiMapPin className="text-emerald-600 mt-0.5 shrink-0" size={16} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">Home</p>
                            <p className="text-xs text-gray-500 mt-0.5">123 Main St, Chennai, 600001</p>
                          </div>
                        </div>
                      </button>
                      
                      <button
                        onClick={() => {
                          setSelectedAddress("Office - 456 Park Ave, Chennai");
                          setAddressDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-gray-50 transition"
                      >
                        <div className="flex items-start gap-3">
                          <FiMapPin className="text-emerald-600 mt-0.5 shrink-0" size={16} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">Office</p>
                            <p className="text-xs text-gray-500 mt-0.5">456 Park Ave, Chennai, 600002</p>
                          </div>
                        </div>
                      </button>
                      
                      <hr className="my-2" />
                      
                      <Link 
                        href="/profile?tab=addresses" 
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-emerald-600 hover:bg-emerald-50 transition font-medium"
                        onClick={() => setAddressDropdownOpen(false)}
                      >
                        <span>+</span> Add New Address
                      </Link>
                    </>
                  ) : (
                    <div className="px-4 py-4 text-center">
                      <p className="text-sm text-gray-600 mb-3">Please login to view your saved addresses</p>
                      <button
                        onClick={() => {
                          setAddressDropdownOpen(false);
                          setLoginModalOpen(true);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition"
                      >
                        Login
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Search bar trigger - opens overlay */}
            <div className="flex-1 max-w-2xl relative hidden md:block">
              <button onClick={openSearchOverlay} className="w-full flex items-center gap-2 pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-400 text-left hover:border-emerald-400 hover:bg-white transition cursor-text relative">
                <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                Search Medicines, Brands And More
              </button>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2 sm:gap-3 ml-auto">
              {/* Search icon for mobile */}
              <button onClick={openSearchOverlay} className="md:hidden p-2 text-gray-600 hover:text-emerald-600 transition">
                <FiSearch size={20} />
              </button>

              {/* Cart */}
              <Link href="/cart" className="relative p-2 text-gray-600 hover:text-emerald-600 transition">
                <FiShoppingCart size={22} />
                {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-emerald-600 text-white text-xs font-bold rounded-full flex items-center justify-center">{cartCount > 99 ? "99+" : cartCount}</span>}
              </Link>

              {/* User */}
              {user ? (
                <div ref={userMenuRef} className="relative">
                  <button onClick={() => setUserMenuOpen(!userMenuOpen)} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded-lg transition">
                    <div className="w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-semibold text-sm">{user.first_name.charAt(0)}{user.last_name.charAt(0)}</div>
                    <span className="hidden sm:block text-sm font-medium text-gray-700">{user.first_name}</span>
                    <FiChevronDown className="hidden sm:block text-gray-400" size={14} />
                  </button>
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="font-semibold text-gray-900">{user.first_name} {user.last_name}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                      {user.user_type === "ADMIN" && (
                        <>
                          <Link href="/admin" className="flex items-center gap-3 px-4 py-2.5 text-sm text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-medium transition" onClick={() => setUserMenuOpen(false)}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                            Admin Dashboard
                          </Link>
                          <hr className="my-1" />
                        </>
                      )}
                      <Link href="/profile" className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition" onClick={() => setUserMenuOpen(false)}><FiUser size={16} /> My Profile</Link>
                      <Link href="/profile?tab=orders" className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition" onClick={() => setUserMenuOpen(false)}><FiPackage size={16} /> My Orders</Link>
                      <Link href="/profile?tab=addresses" className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition" onClick={() => setUserMenuOpen(false)}><FiMapPin size={16} /> Addresses</Link>
                      <Link href="/profile?tab=wishlist" className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition" onClick={() => setUserMenuOpen(false)}><FiHeart size={16} /> Wishlist</Link>
                      <hr className="my-1" />
                      <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"><FiLogOut size={16} /> Logout</button>
                    </div>
                  )}
                </div>
              ) : (
                <button onClick={() => setLoginModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition">
                  <FiUser size={16} /> <span className="hidden sm:inline">Login</span>
                </button>
              )}
            </div>
          </div>


        </div>

        {/* Category navigation - now handled by CategoryBar component */}

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white">
            <nav className="max-w-7xl mx-auto px-4 py-3 space-y-1">
              <Link href="/medicines" className="block px-3 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>All Medicines</Link>
              {categories.map(cat => (
                <Link key={cat.category_id} href={`/medicines?category=${cat.category_id}`} className="block px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>{cat.category_name}</Link>
              ))}
              <hr className="my-2" />
              <Link href="/cart" className="block px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>Cart ({cartCount})</Link>
              {user ? (
                <>
                  <Link href="/profile" className="block px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>My Profile</Link>
                  {user.user_type === "ADMIN" && <Link href="/admin" className="block px-3 py-2.5 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg" onClick={() => setMobileMenuOpen(false)}>Admin Dashboard</Link>}
                </>
              ) : null}
            </nav>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      {searchOverlayOpen && (
        <div className="fixed inset-0 z-50 bg-white">
          {/* Overlay header */}
          <div className="border-b border-gray-200 bg-white">
            <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
              <form onSubmit={handleSearchSubmit} className="flex-1 relative">
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  ref={overlayInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => handleOverlayInputChange(e.target.value)}
                  placeholder="Search Medicines, Brands And More"
                  className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white transition"
                  autoComplete="off"
                />
              </form>
              <button onClick={closeSearchOverlay} className="p-2.5 hover:bg-gray-100 rounded-full transition text-gray-500 hover:text-gray-700">
                <FiX size={24} />
              </button>
            </div>
          </div>

          {/* Overlay content */}
          <div className="overflow-y-auto" style={{ height: "calc(100vh - 80px)" }}>
            <div className="max-w-4xl mx-auto px-4 py-6">
              {/* Show live results when typing */}
              {searchQuery.trim().length >= 2 ? (
                <div>
                  {liveLoading && liveResults.length === 0 ? (
                    <div className="space-y-3">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="flex items-center gap-4 p-3 animate-pulse">
                          <div className="w-16 h-16 bg-gray-100 rounded-lg shrink-0" />
                          <div className="flex-1">
                            <div className="h-3 w-1/4 bg-gray-100 rounded mb-2" />
                            <div className="h-4 w-2/3 bg-gray-200 rounded mb-1" />
                            <div className="h-3 w-1/3 bg-gray-100 rounded" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : liveResults.length > 0 ? (
                    <>
                      <p className="text-sm text-gray-500 mb-4">
                        {liveTotal} result{liveTotal !== 1 ? "s" : ""} for &apos;<span className="font-semibold text-gray-700">{searchQuery}</span>&apos;
                      </p>
                      <div className="space-y-1">
                        {liveResults.map(p => {
                          const productSlug = `${slugify(p.product_name)}-${p.product_id}`;
                          const price = p.pricing?.min_price;
                          const inStock = p.total_available_quantity > 0;
                          return (
                            <Link
                              key={p.product_id}
                              href={`/product/${productSlug}`}
                              onClick={closeSearchOverlay}
                              className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition group"
                            >
                              <div className="w-16 h-16 bg-linear-to-br from-emerald-50 to-teal-50 rounded-lg flex items-center justify-center shrink-0">
                                <FiBox className="text-emerald-300" size={24} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-emerald-600 font-medium">{p.brand?.brand_name || p.category?.category_name || ""}</p>
                                <h4 className="text-sm font-semibold text-gray-900 line-clamp-1 group-hover:text-emerald-700 transition">{p.product_name}</h4>
                                <p className="text-xs text-gray-400 mt-0.5">{[p.dosage_form, p.strength, p.pack_size].filter(Boolean).join(" • ")}</p>
                              </div>
                              <div className="text-right shrink-0">
                                {price ? (
                                  <p className="text-sm font-bold text-gray-900">₹{price.toFixed(0)}</p>
                                ) : (
                                  <p className="text-xs text-gray-400">—</p>
                                )}
                                {p.requires_prescription && (
                                  <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-medium">Rx</span>
                                )}
                                {!inStock && (
                                  <span className="text-[10px] text-red-500 font-medium block mt-0.5">Out of stock</span>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>

                      {/* View All button */}
                      {liveTotal > liveResults.length && (
                        <button
                          onClick={() => navigateToSearch(searchQuery.trim())}
                          className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-sm rounded-xl transition"
                        >
                          View all {liveTotal} results <FiArrowRight size={16} />
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <FiSearch className="mx-auto text-gray-200 mb-3" size={48} />
                      <p className="text-gray-500">No results found for &apos;{searchQuery}&apos;</p>
                      <p className="text-xs text-gray-400 mt-1">Try a different search term</p>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Trending Searches */}
                  <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <FiTrendingUp className="text-emerald-600" size={20} />
                      Trending Searches
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {TRENDING_SEARCHES.map(term => (
                        <button
                          key={term}
                          onClick={() => {
                            setSearchQuery(term);
                            handleOverlayInputChange(term);
                          }}
                          className="px-4 py-2 border border-gray-200 rounded-full text-sm text-gray-700 hover:border-emerald-400 hover:text-emerald-700 hover:bg-emerald-50 transition"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Browse by Category */}
                  {categories.length > 0 && (
                    <div className="mt-6 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Browse by Category</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {categories.map(cat => (
                          <Link
                            key={cat.category_id}
                            href={`/medicines?category=${cat.category_id}`}
                            onClick={closeSearchOverlay}
                            className="flex items-center gap-2 px-4 py-3 rounded-xl border border-gray-100 hover:border-emerald-200 hover:bg-emerald-50 transition text-sm text-gray-700 hover:text-emerald-700 font-medium"
                          >
                            {cat.category_name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} onSuccess={() => { fetchUser(); setLoginModalOpen(false); }} />
    </>
  );
}
