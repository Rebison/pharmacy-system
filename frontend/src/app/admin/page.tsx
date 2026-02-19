"use client";

import { useState, useEffect } from "react";
import { FiBox, FiTag, FiGrid, FiHash, FiTrendingUp, FiUsers, FiShoppingCart, FiDollarSign, FiArrowRight, FiAlertCircle } from "react-icons/fi";
import Link from "next/link";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface Stats {
  products: number;
  brands: number;
  categories: number;
  hsnCodes: number;
}

interface Product {
  product_id: string;
  product_name: string;
  product_code: string;
  brand: { brand_name: string } | null;
  stock_status: string;
  total_available_quantity: number;
  pricing: { min_price: number } | null;
  is_active: boolean;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({ products: 0, brands: 0, categories: 0, hsnCodes: 0 });
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    try {
      const [productsRes, brandsRes, catsRes, hsnRes] = await Promise.all([
        fetch(`${API_BASE}/api/products?limit=10&sort_by=newest`, { credentials: "include" }),
        fetch(`${API_BASE}/api/brands`, { credentials: "include" }),
        fetch(`${API_BASE}/api/categories`, { credentials: "include" }),
        fetch(`${API_BASE}/api/hsn-codes`, { credentials: "include" }),
      ]);

      const [productsData, brandsData, catsData, hsnData] = await Promise.all([
        productsRes.ok ? productsRes.json() : { data: [], meta: { total: 0 } },
        brandsRes.ok ? brandsRes.json() : { data: [] },
        catsRes.ok ? catsRes.json() : { data: [] },
        hsnRes.ok ? hsnRes.json() : { data: [] },
      ]);

      setStats({
        products: productsData.meta?.total || (productsData.data || []).length,
        brands: (brandsData.data || brandsData || []).length,
        categories: (catsData.data || catsData || []).length,
        hsnCodes: (hsnData.data || hsnData || []).length,
      });

      const allProducts = productsData.data || [];
      setRecentProducts(allProducts.slice(0, 5));
      setLowStockProducts(allProducts.filter((p: Product) => p.total_available_quantity <= 10 && p.total_available_quantity > 0).slice(0, 5));
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    { label: "Total Products", value: stats.products, icon: FiBox, color: "emerald", href: "/admin/products" },
    { label: "Brands", value: stats.brands, icon: FiTag, color: "blue", href: "/admin/brands" },
    { label: "Categories", value: stats.categories, icon: FiGrid, color: "violet", href: "/admin/categories" },
    { label: "HSN Codes", value: stats.hsnCodes, icon: FiHash, color: "amber", href: "/admin/hsncodes" },
  ];

  const colorMap: Record<string, { bg: string; text: string; iconBg: string }> = {
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", iconBg: "bg-emerald-100" },
    blue: { bg: "bg-blue-50", text: "text-blue-600", iconBg: "bg-blue-100" },
    violet: { bg: "bg-violet-50", text: "text-violet-600", iconBg: "bg-violet-100" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", iconBg: "bg-amber-100" },
  };

  const quickActions = [
    { label: "Add Product", href: "/admin/products", icon: FiBox },
    { label: "Add Brand", href: "/admin/brands", icon: FiTag },
    { label: "Add Category", href: "/admin/categories", icon: FiGrid },
    { label: "View Orders", href: "/admin/orders", icon: FiShoppingCart },
  ];

  return (
    <div className="space-y-6 lg:space-y-8">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back! Here&apos;s an overview of your pharmacy.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map(card => {
          const c = colorMap[card.color];
          return (
            <Link key={card.label} href={card.href} className={`${c.bg} rounded-xl p-4 sm:p-5 border border-gray-100 hover:shadow-md transition group`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`${c.iconBg} p-2.5 rounded-lg`}><card.icon className={c.text} size={20} /></div>
                  <div>
                    <p className="text-xs sm:text-sm text-gray-500 font-medium">{card.label}</p>
                    {loading ? <div className="h-6 w-12 bg-gray-200 rounded animate-pulse mt-1" /> : <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-0.5">{card.value}</p>}
                  </div>
                </div>
                <FiArrowRight className="text-gray-300 group-hover:text-gray-400 transition" size={16} />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Products */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-gray-900">Recent Products</h2>
            <Link href="/admin/products" className="text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1">View All <FiArrowRight size={14} /></Link>
          </div>
          <div className="divide-y divide-gray-50">
            {loading ? [...Array(4)].map((_, i) => (
              <div key={i} className="px-5 py-3"><div className="h-4 bg-gray-100 rounded w-2/3 animate-pulse" /></div>
            )) : recentProducts.length === 0 ? (
              <div className="px-5 py-8 text-center text-gray-400"><FiBox className="mx-auto mb-2" size={24} /><p className="text-sm">No products yet</p></div>
            ) : recentProducts.map(p => (
              <div key={p.product_id} className="px-5 py-3 flex items-center justify-between hover:bg-gray-50/50 transition">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-emerald-50 rounded-lg flex items-center justify-center shrink-0"><FiBox className="text-emerald-500" size={16} /></div>
                  <div className="min-w-0"><p className="font-medium text-gray-900 text-sm truncate">{p.product_name}</p><p className="text-xs text-gray-400">{p.brand?.brand_name || p.product_code}</p></div>
                </div>
                <div className="text-right shrink-0 ml-3">
                  {p.pricing ? <p className="font-semibold text-gray-800 text-sm">₹{p.pricing.min_price.toFixed(0)}</p> : <p className="text-xs text-gray-400">No price</p>}
                  <span className={`text-[10px] font-medium ${p.is_active ? "text-green-600" : "text-red-500"}`}>{p.is_active ? "Active" : "Inactive"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map(a => (
                <Link key={a.label} href={a.href} className="flex flex-col items-center p-3 bg-gray-50 hover:bg-emerald-50 rounded-lg transition group">
                  <a.icon className="text-gray-400 group-hover:text-emerald-600 mb-1.5 transition" size={20} />
                  <span className="text-xs font-medium text-gray-600 group-hover:text-emerald-700 text-center transition">{a.label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Low Stock Alert */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
              <FiAlertCircle className="text-amber-500" size={18} />
              <h2 className="font-bold text-gray-900">Low Stock Alert</h2>
            </div>
            <div className="divide-y divide-gray-50">
              {loading ? <div className="px-5 py-6"><div className="h-4 bg-gray-100 rounded w-1/2 animate-pulse" /></div> : lowStockProducts.length === 0 ? (
                <div className="px-5 py-6 text-center text-gray-400"><p className="text-sm">All products well stocked</p></div>
              ) : lowStockProducts.map(p => (
                <div key={p.product_id} className="px-5 py-3 flex items-center justify-between">
                  <p className="text-sm text-gray-700 truncate">{p.product_name}</p>
                  <span className="text-xs font-bold text-amber-600 shrink-0 ml-2">{p.total_available_quantity} left</span>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-linear-to-br from-emerald-600 to-teal-700 rounded-xl p-5 text-white">
            <FiTrendingUp className="mb-3" size={24} />
            <h3 className="font-bold text-lg">Store Performance</h3>
            <p className="text-emerald-100/80 text-sm mt-1">Orders and analytics coming soon. Set up inventory to get started.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
