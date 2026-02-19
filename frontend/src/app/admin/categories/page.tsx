"use client";

import { useState, useEffect, useCallback } from "react";
import { FiPlus, FiSearch, FiX, FiEdit2, FiTrash2, FiCheck, FiAlertCircle, FiGrid } from "react-icons/fi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface Category {
  category_id: number;
  category_name: string;
  description: string | null;
  product_count: number;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [form, setForm] = useState({ category_name: "", description: "" });
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/categories`, { credentials: "include" });
      if (res.ok) {
        const result = await res.json();
        let categoriesData = result.data || [];

        // Fetch products to calculate active product count per category
        const prodRes = await fetch(`${API_BASE}/api/products?limit=10000`, { credentials: "include" });
        if (prodRes.ok) {
          const prodResult = await prodRes.json();
          const countMap = (prodResult.data || []).reduce((acc: Record<number, number>, p: any) => {
            const catId = p.category?.category_id || p.category_id;
            if (catId) {
              acc[catId] = (acc[catId] || 0) + 1;
            }
            return acc;
          }, {});
          categoriesData = categoriesData.map((c: Category) => ({ ...c, product_count: countMap[c.category_id] || 0 }));
        }
        setCategories(categoriesData);
      }
    } catch { setError("Failed to fetch categories"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const filtered = categories.filter(c =>
    c.category_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.description || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openModal = (mode: "add" | "edit", cat?: Category) => {
    setModalMode(mode); setSelectedCategory(cat || null); setError(null); setSuccess(null);
    setForm(cat ? { category_name: cat.category_name, description: cat.description || "" } : { category_name: "", description: "" });
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setSelectedCategory(null); setForm({ category_name: "", description: "" }); setError(null); setSuccess(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setActionLoading(true); setError(null); setSuccess(null);
    try {
      const url = modalMode === "add" ? `${API_BASE}/api/categories` : `${API_BASE}/api/categories/${selectedCategory?.category_id}`;
      // Trim trailing spaces from category fields before sending
      const nameTrimmed = form.category_name ? form.category_name.trimEnd() : "";
      const descTrimmed = form.description ? form.description.trimEnd() : "";
      const payload: Record<string, string | null> = { category_name: nameTrimmed };
      if (modalMode === "add") {
        if (descTrimmed !== "") payload.description = descTrimmed;
      } else {
        // on edit: send null explicitly when description cleared so backend sets NULL
        payload.description = descTrimmed === "" ? null : descTrimmed;
      }
      const res = await fetch(url, { method: modalMode === "add" ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess(`Category ${modalMode === "add" ? "created" : "updated"} successfully!`);
      fetchCategories(); setTimeout(closeModal, 1200);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async (id: number) => {
    setActionLoading(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/categories/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess("Category deleted!"); fetchCategories(); setDeleteConfirm(null); setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setActionLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Categories</h1>
          <p className="text-gray-500 mt-1">Organize products into categories ({categories.length} total)</p>
        </div>
        <button onClick={() => openModal("add")} className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition">
          <FiPlus className="w-5 h-5 mr-2" /> Add Category
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center"><FiAlertCircle className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{error}</span><button onClick={() => setError(null)}><FiX className="w-5 h-5" /></button></div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center"><FiCheck className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{success}</span><button onClick={() => setSuccess(null)}><FiX className="w-5 h-5" /></button></div>}

      <div className="relative max-w-md">
        <FiSearch className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search categories..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 animate-pulse"><div className="h-5 w-2/3 bg-gray-200 rounded mb-3"/><div className="h-4 w-full bg-gray-100 rounded mb-2"/><div className="h-4 w-1/3 bg-gray-100 rounded"/></div>)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FiGrid className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <p className="font-medium text-gray-600">No categories found</p>
          <p className="text-sm text-gray-400 mt-1">Create a category to organise your products</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(cat => (
            <div key={cat.category_id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition group">
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0"><FiGrid className="text-emerald-600" size={16}/></div>
                    <h3 className="font-bold text-gray-900 truncate">{cat.category_name}</h3>
                  </div>
                  {cat.description && <p className="text-sm text-gray-500 mt-2 line-clamp-2">{cat.description}</p>}
                  <p className="text-xs text-gray-400 mt-3"><span className="font-semibold text-gray-600">{cat.product_count}</span> products</p>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                  <button onClick={() => openModal("edit", cat)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"><FiEdit2 size={15}/></button>
                  {deleteConfirm === cat.category_id ? (
                    <div className="flex gap-1">
                      <button onClick={() => handleDelete(cat.category_id)} disabled={actionLoading} className="p-1.5 text-white bg-red-500 rounded-lg"><FiCheck size={15}/></button>
                      <button onClick={() => setDeleteConfirm(null)} className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-lg"><FiX size={15}/></button>
                    </div>
                  ) : (<button onClick={() => setDeleteConfirm(cat.category_id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"><FiTrash2 size={15}/></button>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto"><div className="flex items-center justify-center min-h-screen px-4 py-8">
          <div className="fixed inset-0 bg-black/40" onClick={closeModal}/>
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">{modalMode === "add" ? "Add Category" : "Edit Category"}</h3>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg"><FiX className="w-5 h-5 text-gray-500"/></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
              {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">{success}</div>}
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Category Name *</label><input type="text" value={form.category_name} onChange={e => setForm({...form, category_name: e.target.value})} required className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" placeholder="e.g. Pain Relief"/></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Description</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none" placeholder="Brief description of this category"/></div>
              <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
                <button type="button" onClick={closeModal} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition">Cancel</button>
                <button type="submit" disabled={actionLoading} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition flex items-center">{actionLoading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"/>}{modalMode === "add" ? "Create" : "Save"}</button>
              </div>
            </form>
          </div>
        </div></div>
      )}
    </div>
  );
}
