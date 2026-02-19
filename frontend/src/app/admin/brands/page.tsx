"use client";

import { useState, useEffect, useCallback } from "react";
import { FiPlus, FiSearch, FiX, FiEye, FiEdit2, FiCheck, FiAlertCircle, FiTag } from "react-icons/fi";
import MultiImageUploader, { ImageItem } from "@/components/MultiImageUploader";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface Brand {
  brand_id: number;
  brand_name: string;
  origin_country: string | null;
  manufacturer_name: string | null;
  web_url: string | null;
  is_active: boolean;
  product_count: number;
}

interface BrandForm {
  brand_name: string;
  origin_country: string;
  manufacturer_name: string;
  web_url: string;
  is_active: boolean;
}

const initialForm: BrandForm = { brand_name: "", origin_country: "", manufacturer_name: "", web_url: "", is_active: true };

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [filtered, setFiltered] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit" | "view">("add");
  const [selected, setSelected] = useState<Brand | null>(null);
  const [form, setForm] = useState<BrandForm>(initialForm);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [brandImages, setBrandImages] = useState<ImageItem[]>([]);

  const fetchBrands = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/brands`, { credentials: "include" });
      if (res.ok) {
        const result = await res.json();
        let brandsData = result.data || result;
        brandsData = Array.isArray(brandsData) ? brandsData : [];

        // Fetch products to calculate active product count per brand
        const prodRes = await fetch(`${API_BASE}/api/products?limit=10000`, { credentials: "include" });
        if (prodRes.ok) {
          const prodResult = await prodRes.json();
          const countMap = (prodResult.data || []).reduce((acc: Record<number, number>, p: any) => {
            const brandId = p.brand?.brand_id || p.brand_id;
            if (brandId) {
              acc[brandId] = (acc[brandId] || 0) + 1;
            }
            return acc;
          }, {});
          brandsData = brandsData.map((b: Brand) => ({ ...b, product_count: countMap[b.brand_id] || 0 }));
        }
        setBrands(brandsData);
      }
    } catch { setError("Failed to fetch brands"); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchBrands(); }, [fetchBrands]);

  useEffect(() => {
    if (!search.trim()) { setFiltered(brands); return; }
    const q = search.toLowerCase();
    setFiltered(brands.filter(b =>
      b.brand_name.toLowerCase().includes(q) ||
      b.manufacturer_name?.toLowerCase().includes(q) ||
      b.origin_country?.toLowerCase().includes(q) ||
      b.brand_id.toString().includes(q)
    ));
  }, [search, brands]);

  const openModal = (mode: "add" | "edit" | "view", brand?: Brand) => {
    setModalMode(mode); setSelected(brand || null); setError(null); setSuccess(null);
    if (brand && mode !== "add") {
      setForm({ brand_name: brand.brand_name, origin_country: brand.origin_country || "", manufacturer_name: brand.manufacturer_name || "", web_url: brand.web_url || "", is_active: brand.is_active ?? true });
    } else { setForm(initialForm); }
    setBrandImages([]);
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setSelected(null); setForm(initialForm); setBrandImages([]); setError(null); setSuccess(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setActionLoading(true); setError(null); setSuccess(null);
    try {
      const url = modalMode === "add" ? `${API_BASE}/api/brands` : `${API_BASE}/api/brands/${selected?.brand_id}`;
      // Trim trailing spaces from brand fields before sending
      const brandNameTrimmed = form.brand_name ? form.brand_name.trimEnd() : "";
      const originTrimmed = form.origin_country ? form.origin_country.trimEnd() : "";
      const manuTrimmed = form.manufacturer_name ? form.manufacturer_name.trimEnd() : "";
      const webTrimmed = form.web_url ? form.web_url.trimEnd() : "";

      const payload: Record<string, unknown> = { brand_name: brandNameTrimmed };
      if (originTrimmed !== "") payload.origin_country = originTrimmed;
      else if (modalMode === "edit") payload.origin_country = null;
      if (manuTrimmed !== "") payload.manufacturer_name = manuTrimmed;
      else if (modalMode === "edit") payload.manufacturer_name = null;
      if (webTrimmed !== "") payload.web_url = webTrimmed;
      else if (modalMode === "edit") payload.web_url = null;
      if (modalMode === "edit") payload.is_active = form.is_active;
      const res = await fetch(url, { method: modalMode === "add" ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess(`Brand ${modalMode === "add" ? "created" : "updated"} successfully!`);
      fetchBrands(); setTimeout(closeModal, 1200);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); } finally { setActionLoading(false); }
  };

  const handleDelete = async (id: number) => {
    setActionLoading(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/brands/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess("Brand deactivated!"); fetchBrands(); setDeleteConfirm(null); setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); } finally { setActionLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Brands</h1>
          <p className="text-gray-500 mt-1">Manage product brands and suppliers</p>
        </div>
        <button onClick={() => openModal("add")} className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition">
          <FiPlus className="w-5 h-5 mr-2" /> Add Brand
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center"><FiAlertCircle className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{error}</span><button onClick={() => setError(null)}><FiX className="w-5 h-5" /></button></div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center"><FiCheck className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{success}</span><button onClick={() => setSuccess(null)}><FiX className="w-5 h-5" /></button></div>}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="relative">
          <FiSearch className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search brands by name, manufacturer, country or ID..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">ID</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Brand</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Manufacturer</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">Country</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">Products</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-center px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? [...Array(4)].map((_, i) => (
                <tr key={i}><td className="px-4 sm:px-6 py-4" colSpan={7}><div className="h-4 bg-gray-200 rounded animate-pulse" /></td></tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                  <FiTag className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                  <p className="font-medium">No brands found</p>
                </td></tr>
              ) : filtered.map(brand => (
                <tr key={brand.brand_id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 sm:px-6 py-4 text-sm text-gray-500">#{brand.brand_id}</td>
                  <td className="px-4 sm:px-6 py-4">
                    <div className="flex items-center"><div className="w-9 h-9 bg-emerald-100 rounded-lg flex items-center justify-center mr-3 shrink-0"><span className="text-emerald-700 font-bold text-sm">{brand.brand_name[0]?.toUpperCase()}</span></div>
                    <p className="font-semibold text-gray-900 truncate">{brand.brand_name}</p></div>
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-gray-600 hidden md:table-cell">{brand.manufacturer_name || "—"}</td>
                  <td className="px-4 sm:px-6 py-4 text-gray-600 hidden lg:table-cell">{brand.origin_country || "—"}</td>
                  <td className="px-4 sm:px-6 py-4 hidden sm:table-cell"><span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm font-medium">{brand.product_count ?? 0}</span></td>
                  <td className="px-4 sm:px-6 py-4"><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${brand.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}><span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${brand.is_active ? "bg-green-500" : "bg-red-500"}`}/>{brand.is_active ? "Active" : "Inactive"}</span></td>
                  <td className="px-4 sm:px-6 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => openModal("view", brand)} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition" title="View"><FiEye size={16}/></button>
                      <button onClick={() => openModal("edit", brand)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Edit"><FiEdit2 size={16}/></button>
                      {deleteConfirm === brand.brand_id ? (
                        <div className="flex gap-1"><button onClick={() => handleDelete(brand.brand_id)} disabled={actionLoading} className="p-2 text-white bg-red-500 hover:bg-red-600 rounded-lg transition"><FiCheck size={16}/></button><button onClick={() => setDeleteConfirm(null)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><FiX size={16}/></button></div>
                      ) : (<button onClick={() => setDeleteConfirm(brand.brand_id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition" title="Deactivate"><FiX size={16}/></button>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 sm:px-6 py-3 bg-gray-50 border-t border-gray-100 text-sm text-gray-500">Showing {filtered.length} of {brands.length} brands</div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto"><div className="flex items-center justify-center min-h-screen px-4 py-8">
          <div className="fixed inset-0 bg-black/40" onClick={closeModal}/>
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-gray-900">{modalMode === "add" ? "Add Brand" : modalMode === "edit" ? "Edit Brand" : "Brand Details"}</h3>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg"><FiX className="w-5 h-5 text-gray-500"/></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
              {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">{success}</div>}
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Brand Name *</label><input type="text" name="brand_name" value={form.brand_name} onChange={e => setForm({...form, brand_name: e.target.value})} disabled={modalMode==="view"} required className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50" placeholder="Brand name"/></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Manufacturer</label><input type="text" value={form.manufacturer_name} onChange={e => setForm({...form, manufacturer_name: e.target.value})} disabled={modalMode==="view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50" placeholder="Manufacturer name"/></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Origin Country</label><input type="text" value={form.origin_country} onChange={e => setForm({...form, origin_country: e.target.value})} disabled={modalMode==="view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50" placeholder="Origin country"/></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Website URL</label><input type="url" value={form.web_url} onChange={e => setForm({...form, web_url: e.target.value})} disabled={modalMode==="view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50" placeholder="https://example.com"/></div>

              {/* Brand Images */}
              <MultiImageUploader
                images={brandImages}
                onChange={setBrandImages}
                disabled={modalMode === "view"}
                targetWidth={400}
                targetHeight={400}
                maxImages={5}
              />

              {modalMode === "edit" && (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div><p className="font-medium text-gray-800 text-sm">Active</p></div>
                  <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})} className="sr-only peer"/><div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"/></label>
                </div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition">{modalMode === "view" ? "Close" : "Cancel"}</button>
                {modalMode !== "view" && <button type="submit" disabled={actionLoading} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition flex items-center">{actionLoading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"/>}{modalMode === "add" ? "Create" : "Save"}</button>}
              </div>
            </form>
          </div>
        </div></div>
      )}
    </div>
  );
}
