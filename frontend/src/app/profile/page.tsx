"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { FiUser, FiPackage, FiMapPin, FiHeart, FiShield, FiEdit2, FiSave, FiX, FiCalendar, FiMail, FiPhone, FiAlertCircle, FiCheck, FiChevronRight, FiClock, FiKey, FiPlus, FiGrid } from "react-icons/fi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  date_of_birth: string | null;
  user_type: string;
  profile_picture_url: string | null;
  created_at: string;
}

const tabs = [
  { key: "profile", label: "Profile", icon: FiUser },
  { key: "orders", label: "Orders", icon: FiPackage },
  { key: "addresses", label: "Addresses", icon: FiMapPin },
  { key: "wishlist", label: "Wishlist", icon: FiHeart },
  { key: "security", label: "Security", icon: FiShield },
];

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") || "profile";
  const [activeTab, setActiveTab] = useState(tabParam);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ first_name: "", last_name: "", phone: "", date_of_birth: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => { setActiveTab(tabParam); }, [tabParam]);

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setForm({ first_name: data.first_name || "", last_name: data.last_name || "", phone: data.phone || "", date_of_birth: data.date_of_birth ? data.date_of_birth.split("T")[0] : "" });
      } else { router.push("/"); }
    } catch { router.push("/"); }
    finally { setLoading(false); }
  }

  function switchTab(key: string) {
    setActiveTab(key);
    router.push(`/profile?tab=${key}`, { scroll: false });
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError(null); setSuccess(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/update-profile`, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(form) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed to update"); }
      setSuccess("Profile updated successfully!"); setEditing(false); fetchProfile(); setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Update failed"); }
    finally { setSaving(false); }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full">
          <div className="animate-pulse space-y-4"><div className="h-8 w-48 bg-gray-200 rounded" /><div className="h-64 bg-gray-200 rounded-xl" /></div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1">
        {/* Profile header */}
        <div className="bg-linear-to-r from-emerald-600 to-teal-600">
          <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center text-3xl font-bold text-white border-2 border-white/30">
                {user?.first_name?.charAt(0)}{user?.last_name?.charAt(0)}
              </div>
              <div className="text-center sm:text-left">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">{user?.first_name} {user?.last_name}</h1>
                <p className="text-emerald-100/80 text-sm mt-1">{user?.email}</p>
                <p className="text-emerald-200/60 text-xs mt-0.5 flex items-center justify-center sm:justify-start gap-1"><FiCalendar size={12} /> Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "—"}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Tab sidebar */}
            <nav className="lg:w-64 shrink-0">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden sticky top-24">
                <div className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible scrollbar-hide">
                  {tabs.map(t => (
                    <button 
                      key={t.key} 
                      onClick={() => switchTab(t.key)} 
                      className={`flex items-center gap-3 px-5 py-4 text-sm font-semibold whitespace-nowrap transition-all relative ${
                        activeTab === t.key 
                        ? "bg-emerald-50 text-emerald-700" 
                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                      }`}
                    >
                      {activeTab === t.key && <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-600 hidden lg:block" />}
                      {activeTab === t.key && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 lg:hidden" />}
                      <t.icon size={18} className={activeTab === t.key ? "text-emerald-600" : "text-gray-400"} />
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="hidden lg:block p-4 border-t border-gray-100 mt-2">
                  {user?.user_type === "ADMIN" && (
                    <a 
                      href="/admin"
                      className="flex items-center gap-3 px-5 py-3 w-full text-sm font-semibold text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all mb-2"
                    >
                      <FiGrid size={18} /> Admin Dashboard
                    </a>
                  )}
                  <button 
                    onClick={async () => {
                      await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST', credentials: 'include' });
                      router.push('/');
                      router.refresh();
                    }}
                    className="flex items-center gap-3 px-5 py-3 w-full text-sm font-semibold text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  >
                    <FiX size={18} /> Sign Out
                  </button>
                </div>
              </div>
            </nav>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center mb-4"><FiAlertCircle className="mr-2 shrink-0" />{error}<button onClick={() => setError(null)} className="ml-auto"><FiX size={16} /></button></div>}
              {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center mb-4"><FiCheck className="mr-2 shrink-0" />{success}<button onClick={() => setSuccess(null)} className="ml-auto"><FiX size={16} /></button></div>}

              {activeTab === "profile" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-white">
                    <div>
                      <h2 className="font-bold text-gray-900 text-lg">Personal Information</h2>
                      <p className="text-xs text-gray-500 mt-0.5">Manage your public profile and contact details</p>
                    </div>
                    {!editing && (
                      <button 
                        onClick={() => setEditing(true)} 
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-xl font-bold transition-all"
                      >
                        <FiEdit2 size={14} /> Edit
                      </button>
                    )}
                  </div>
                  {editing ? (
                    <form onSubmit={handleSaveProfile} className="p-6 space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-1">
                          <label className="text-sm font-bold text-gray-700 ml-1">First Name</label>
                          <input type="text" value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all font-medium" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-bold text-gray-700 ml-1">Last Name</label>
                          <input type="text" value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all font-medium" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-bold text-gray-700 ml-1">Phone Number</label>
                          <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all font-medium" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-bold text-gray-700 ml-1">Date of Birth</label>
                          <input type="date" value={form.date_of_birth} onChange={e => setForm({...form, date_of_birth: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all font-medium" />
                        </div>
                      </div>
                      <div className="flex gap-3 pt-2">
                        <button type="submit" disabled={saving} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center gap-2">
                          <FiSave size={18} /> {saving ? "Saving Changes..." : "Save Changes"}
                        </button>
                        <button type="button" onClick={() => { setEditing(false); if (user) setForm({ first_name: user.first_name, last_name: user.last_name, phone: user.phone || "", date_of_birth: user.date_of_birth?.split("T")[0] || "" }); }} className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-xl transition-all">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[
                        { icon: FiUser, label: "Full Name", value: `${user?.first_name} ${user?.last_name}`, color: "bg-blue-50 text-blue-600" },
                        { icon: FiMail, label: "Email Address", value: user?.email, color: "bg-purple-50 text-purple-600" },
                        { icon: FiPhone, label: "Phone Number", value: user?.phone || "Not provided", color: "bg-orange-50 text-orange-600" },
                        { icon: FiCalendar, label: "Date of Birth", value: user?.date_of_birth ? new Date(user.date_of_birth).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "Not provided", color: "bg-teal-50 text-teal-600" },
                      ].map(field => (
                        <div key={field.label} className="flex gap-4 p-4 rounded-2xl bg-gray-50/50 border border-gray-100 hover:border-gray-200 transition-all">
                          <div className={`w-12 h-12 ${field.color} rounded-2xl flex items-center justify-center shrink-0`}>
                            <field.icon size={20} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{field.label}</p>
                            <p className="text-base font-bold text-gray-900 mt-0.5 truncate">{field.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "orders" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <FiPackage className="text-gray-300" size={40} />
                  </div>
                  <h3 className="font-bold text-gray-900 text-xl">No orders found</h3>
                  <p className="text-gray-500 mt-2 mb-8 max-w-sm mx-auto text-sm leading-relaxed">You haven't placed any orders yet. Start exploring our wide range of medicines and healthcare products.</p>
                  <a href="/medicines" className="inline-flex items-center gap-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20">
                    Browse Shop <FiChevronRight size={18} />
                  </a>
                </div>
              )}

              {activeTab === "addresses" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">
                    <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <FiMapPin className="text-gray-300" size={32} />
                    </div>
                    <h3 className="font-bold text-gray-900 text-lg">No saved addresses</h3>
                    <p className="text-gray-500 mt-1 mb-6 text-sm">Add a delivery address to experience faster checkout delivery.</p>
                    <button className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-all">
                      <FiPlus size={18} /> Add New Address
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "security" && (
                <div className="max-w-2xl space-y-6">
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/50">
                      <h2 className="font-bold text-gray-900 flex items-center gap-2">
                        <FiKey className="text-emerald-600" size={18} /> Change Password
                      </h2>
                    </div>
                    <div className="p-6 space-y-5">
                      <div className="space-y-1">
                        <label className="text-sm font-bold text-gray-700 ml-1">Current Password</label>
                        <input type="password" placeholder="Enter current password" className="w-full px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-sm font-bold text-gray-700 ml-1">New Password</label>
                          <input type="password" placeholder="Min. 8 characters" className="w-full px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-bold text-gray-700 ml-1">Confirm New Password</label>
                          <input type="password" placeholder="Repeat new password" className="w-full px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all" />
                        </div>
                      </div>
                      <button className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 w-full sm:w-auto">
                        Update Password
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex items-center justify-between group cursor-help transition-all hover:border-emerald-200">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-50 group-hover:bg-emerald-50 rounded-2xl flex items-center justify-center transition-colors">
                        <FiClock className="text-gray-400 group-hover:text-emerald-600" size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">Session Activity</p>
                        <p className="text-xs text-gray-500">Currently active on this Chrome / Windows device</p>
                      </div>
                    </div>
                    <div className="px-3 py-1 bg-green-50 text-green-600 text-[10px] font-bold uppercase tracking-widest rounded-full">
                      Active Now
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full" /></div>}>
      <ProfileContent />
    </Suspense>
  );
}
