"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { FiPackage, FiHeart, FiMapPin, FiShoppingCart, FiClock, FiChevronRight, FiUser, FiShield, FiStar } from "react-icons/fi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  user_type: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    fetchUser();
    updateCartCount();
    window.addEventListener("cartUpdated", updateCartCount);
    return () => window.removeEventListener("cartUpdated", updateCartCount);
  }, []);

  async function fetchUser() {
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: "include" });
      if (res.ok) setUser(await res.json());
      else router.push("/");
    } catch { router.push("/"); }
    finally { setLoading(false); }
  }

  function updateCartCount() {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      setCartCount(cart.reduce((s: number, i: { quantity: number }) => s + (i.quantity || 1), 0));
    } catch { setCartCount(0); }
  }

  const quickActions = [
    { label: "Browse Medicines", desc: "Find & order medicines", icon: FiShoppingCart, href: "/medicines", color: "emerald" },
    { label: "My Orders", desc: "Track your orders", icon: FiPackage, href: "/profile?tab=orders", color: "blue" },
    { label: "My Profile", desc: "Edit personal info", icon: FiUser, href: "/profile", color: "violet" },
    { label: "Addresses", desc: "Manage delivery addresses", icon: FiMapPin, href: "/profile?tab=addresses", color: "amber" },
    { label: "Wishlist", desc: "Saved products", icon: FiHeart, href: "/profile?tab=wishlist", color: "rose" },
    { label: "Security", desc: "Password & privacy", icon: FiShield, href: "/profile?tab=security", color: "slate" },
  ];

  const colorMap: Record<string, string> = {
    emerald: "bg-emerald-50 text-emerald-600", blue: "bg-blue-50 text-blue-600", violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600", rose: "bg-rose-50 text-rose-600", slate: "bg-slate-100 text-slate-600",
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full"><div className="animate-pulse space-y-4"><div className="h-8 w-48 bg-gray-200 rounded" /><div className="h-48 bg-gray-200 rounded-xl" /></div></main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
          {/* Welcome */}
          <div className="bg-linear-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 sm:p-8 text-white">
            <h1 className="text-2xl sm:text-3xl font-bold">Welcome back, {user?.first_name}!</h1>
            <p className="text-emerald-100/80 mt-1">Here&apos;s your account overview.</p>
            <div className="flex flex-wrap gap-4 mt-6">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl px-5 py-3">
                <p className="text-2xl font-bold">0</p><p className="text-xs text-emerald-100/70">Orders</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl px-5 py-3">
                <p className="text-2xl font-bold">{cartCount}</p><p className="text-xs text-emerald-100/70">In Cart</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl px-5 py-3">
                <p className="text-2xl font-bold">0</p><p className="text-xs text-emerald-100/70">Wishlist</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {quickActions.map(a => (
                <Link key={a.label} href={a.href} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition group">
                  <div className={`w-10 h-10 ${colorMap[a.color]} rounded-lg flex items-center justify-center mb-3`}><a.icon size={20} /></div>
                  <h3 className="font-semibold text-gray-900 text-sm group-hover:text-emerald-700 transition">{a.label}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{a.desc}</p>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-bold text-gray-900">Recent Orders</h2>
                <Link href="/profile?tab=orders" className="text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1">View All <FiChevronRight size={14} /></Link>
              </div>
              <div className="p-8 text-center">
                <FiClock className="mx-auto text-gray-300 mb-2" size={32} />
                <p className="text-sm text-gray-500">No recent orders</p>
                <Link href="/medicines" className="text-sm text-emerald-600 font-medium mt-2 inline-block">Start Shopping</Link>
              </div>
            </div>

            {/* Health Tips */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100"><h2 className="font-bold text-gray-900">Health Tips</h2></div>
              <div className="divide-y divide-gray-50">
                {[
                  { title: "Stay Hydrated", desc: "Drink 8 glasses of water daily for better health" },
                  { title: "Never Skip Medicines", desc: "Set reminders to take your medicines on time" },
                  { title: "Regular Checkups", desc: "Visit your doctor for routine health checkups" },
                ].map(tip => (
                  <div key={tip.title} className="px-5 py-3 flex items-start gap-3">
                    <FiStar className="text-amber-500 shrink-0 mt-0.5" size={16} />
                    <div><p className="text-sm font-medium text-gray-900">{tip.title}</p><p className="text-xs text-gray-500">{tip.desc}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
