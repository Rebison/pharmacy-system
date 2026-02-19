"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FiPlus, FiSearch, FiX, FiEye, FiEdit2, FiTrash2, FiCheck, FiAlertCircle,
  FiBox, FiFilter, FiChevronDown, FiChevronLeft, FiChevronRight,
} from "react-icons/fi";
import MultiImageUploader, { ImageItem } from "@/components/MultiImageUploader";
import FaqEditor, { FaqItem } from "@/components/FaqEditor";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface Product {
  product_id: string;
  product_code: string;
  product_name: string;
  generic_name: string | null;
  brand: { brand_id: number; brand_name: string } | null;
  category: { category_id: number; category_name: string };
  hsn_id: number | null;
  hsn_code: { hsn_id: number; hsn_code: string; gst_rate: number } | null;
  requires_prescription: boolean;
  is_otc: boolean;
  is_controlled_substance: boolean;
  dosage_form: string | null;
  strength: string | null;
  pack_size: string | null;
  description: string | null;
  uses_and_benefits: string | null;
  directions_for_use: string | null;
  faq: FaqItem[] | null;
  pricing: { min_price: number; max_price: number; avg_price: number } | null;
  stock_status: string;
  total_available_quantity: number;
  is_active: boolean;
}

interface Brand { brand_id: number; brand_name: string; }
interface Category { category_id: number; category_name: string; }
interface HsnCode { hsn_id: number; hsn_code: string; description: string | null; gst_rate: number; }

interface ProductForm {
  product_code: string;
  product_name: string;
  generic_name: string;
  brand_id: number | null;
  category_id: number | null;
  hsn_id: number | null;
  requires_prescription: boolean;
  is_otc: boolean;
  is_controlled_substance: boolean;
  drug_schedule: string;
  dosage_form: string;
  strength: string;
  pack_size: string;
  description: string;
  uses_and_benefits: string;
  directions_for_use: string;
  faq: FaqItem[];
  is_active: boolean;
}

const initialForm: ProductForm = {
  product_code: "", product_name: "", generic_name: "", brand_id: null, category_id: null, hsn_id: null,
  requires_prescription: false, is_otc: true, is_controlled_substance: false, drug_schedule: "",
  dosage_form: "", strength: "", pack_size: "", description: "",
  uses_and_benefits: "", directions_for_use: "", faq: [],
  is_active: true,
};

const dosageForms = ["Tablet", "Capsule", "Syrup", "Suspension", "Injection", "Cream", "Ointment", "Gel", "Lotion", "Drops", "Inhaler", "Powder", "Patch", "Suppository"];

type ModalTab = "basic" | "details" | "images" | "faq";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [hsnCodes, setHsnCodes] = useState<HsnCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, total_pages: 0 });

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterBrand, setFilterBrand] = useState("");
  const [filterHsn, setFilterHsn] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit" | "view">("add");
  const [modalTab, setModalTab] = useState<ModalTab>("basic");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(initialForm);
  const [productImages, setProductImages] = useState<ImageItem[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchProducts = useCallback(async (pageParam = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: "1", limit: "10000" });
      if (searchQuery) params.set("search", searchQuery);
      if (filterCategory) params.set("category_id", filterCategory);
      if (filterBrand) params.set("brand_id", filterBrand);
      
      const res = await fetch(`${API_BASE}/api/products?${params}`, { credentials: "include" });
      if (res.ok) {
        const result = await res.json();
        let allMatching = result.data || [];
        
        // Frontend filter for HSN since backend doesn't support it yet
        if (filterHsn) {
          const hsnIdNum = parseInt(filterHsn);
          allMatching = allMatching.filter((p: any) => 
            p.hsn_id === hsnIdNum || p.hsn_code?.hsn_id === hsnIdNum
          );
        }

        const itemsPerPage = 20;
        const total = allMatching.length;
        const totalPages = Math.ceil(total / itemsPerPage);
        const currentPage = pageParam > totalPages ? Math.max(1, totalPages) : pageParam;
        
        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedList = allMatching.slice(startIndex, startIndex + itemsPerPage);

        setProducts(paginatedList);
        setMeta({ 
          total, 
          page: currentPage, 
          limit: itemsPerPage, 
          total_pages: totalPages || 1 
        });
      }
    } catch { setError("Failed to fetch products"); } finally { setLoading(false); }
  }, [searchQuery, filterCategory, filterBrand, filterHsn]);

  const fetchReferenceData = useCallback(async () => {
    try {
      const [brandsRes, catsRes, hsnRes] = await Promise.all([
        fetch(`${API_BASE}/api/brands`, { credentials: "include" }),
        fetch(`${API_BASE}/api/categories`, { credentials: "include" }),
        fetch(`${API_BASE}/api/hsn-codes`, { credentials: "include" }),
      ]);
      if (brandsRes.ok) { const r = await brandsRes.json(); setBrands((r.data || r).map((b: Brand & { product_count?: number }) => ({ brand_id: b.brand_id, brand_name: b.brand_name }))); }
      if (catsRes.ok) { const r = await catsRes.json(); setCategories((r.data || r).map((c: Category & { product_count?: number }) => ({ category_id: c.category_id, category_name: c.category_name }))); }
      if (hsnRes.ok) { const r = await hsnRes.json(); setHsnCodes(r.data || r); }
    } catch { console.error("Failed to fetch reference data"); }
  }, []);

  useEffect(() => { fetchProducts(); fetchReferenceData(); }, [fetchProducts, fetchReferenceData]);

  // Populate hsn_code objects when hsnCodes loads
  useEffect(() => {
    if (hsnCodes.length > 0) {
      setProducts(prevProducts => prevProducts.map(p => ({
        ...p,
        hsn_code: p.hsn_code || (p.hsn_id ? hsnCodes.find(h => h.hsn_id === p.hsn_id) || null : null)
      })));
    }
  }, [hsnCodes]);

  const openModal = (mode: "add" | "edit" | "view", product?: Product) => {
    setModalMode(mode); setSelectedProduct(product || null); setError(null); setSuccess(null); setModalTab("basic");
    if (product && mode !== "add") {
      setForm({
        product_code: product.product_code, product_name: product.product_name, generic_name: product.generic_name || "",
        brand_id: product.brand?.brand_id || null, category_id: product.category?.category_id || null, hsn_id: product.hsn_code?.hsn_id || product.hsn_id || null,
        requires_prescription: product.requires_prescription, is_otc: product.is_otc, is_controlled_substance: product.is_controlled_substance,
        drug_schedule: "", dosage_form: product.dosage_form || "", strength: product.strength || "", pack_size: product.pack_size || "",
        description: product.description || "",
        uses_and_benefits: product.uses_and_benefits || "",
        directions_for_use: product.directions_for_use || "",
        faq: Array.isArray(product.faq) ? product.faq : [],
        is_active: product.is_active,
      });
    } else { setForm(initialForm); }
    setProductImages([]);
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setSelectedProduct(null); setForm(initialForm); setProductImages([]); setError(null); setSuccess(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setActionLoading(true); setError(null); setSuccess(null);
    try {
      if (!form.category_id || !form.hsn_id) throw new Error("Category and HSN Code are required");
      const url = modalMode === "add" ? `${API_BASE}/api/products` : `${API_BASE}/api/products/${selectedProduct?.product_id}`;
      const payload: Record<string, unknown> = {};
      if (form.product_code) payload.product_code = form.product_code;
      payload.product_name = form.product_name;
      if (form.generic_name) payload.generic_name = form.generic_name;
      if (form.brand_id) payload.brand_id = form.brand_id;
      payload.category_id = form.category_id;
      payload.hsn_id = form.hsn_id;
      payload.requires_prescription = form.requires_prescription;
      payload.is_otc = form.is_otc;
      payload.is_controlled_substance = form.is_controlled_substance;
      if (form.drug_schedule) payload.drug_schedule = form.drug_schedule;
      if (form.dosage_form) payload.dosage_form = form.dosage_form;
      if (form.strength) payload.strength = form.strength;
      if (form.pack_size) payload.pack_size = form.pack_size;
      if (form.description) payload.description = form.description;
      if (form.uses_and_benefits) payload.uses_and_benefits = form.uses_and_benefits;
      if (form.directions_for_use) payload.directions_for_use = form.directions_for_use;
      if (form.faq.length > 0) payload.faq = form.faq.filter(f => f.question.trim());
      if (modalMode === "edit") payload.is_active = form.is_active;

      const res = await fetch(url, { method: modalMode === "add" ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess(`Product ${modalMode === "add" ? "created" : "updated"} successfully!`);
      fetchProducts(meta.page); setTimeout(closeModal, 1200);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); } finally { setActionLoading(false); }
  };

  const handleDelete = async (id: string) => {
    setActionLoading(true); setError(null);
    try {
      const check = await fetch(`${API_BASE}/api/products/${id}`, { credentials: "include" });
      if (!check.ok) { const d = await check.json().catch(() => ({})); throw new Error(d.message || "Failed to fetch product"); }
      const prod = await check.json();
      if (prod.is_active === false) { setError("Product is already inactive"); setDeleteConfirm(null); return; }
      const res = await fetch(`${API_BASE}/api/products/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess("Product deactivated!"); fetchProducts(meta.page); setDeleteConfirm(null); setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); } finally { setActionLoading(false); }
  };

  const modalTabs: { key: ModalTab; label: string; count?: number }[] = [
    { key: "basic", label: "Basic Info" },
    { key: "details", label: "Details & Usage" },
    { key: "images", label: "Images", count: productImages.length },
    { key: "faq", label: "FAQ", count: form.faq.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 mt-1">Manage product catalog ({meta.total} total)</p>
        </div>
        <button onClick={() => openModal("add")} className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition">
          <FiPlus className="w-5 h-5 mr-2" /> Add Product
        </button>
      </div>

      {/* Alerts */}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center"><FiAlertCircle className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{error}</span><button onClick={() => setError(null)}><FiX className="w-5 h-5" /></button></div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center"><FiCheck className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{success}</span><button onClick={() => setSuccess(null)}><FiX className="w-5 h-5" /></button></div>}

      {/* Search & Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <FiSearch className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search products..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
          </div>
          <button onClick={() => setShowFilters(!showFilters)} className={`inline-flex items-center px-4 py-2.5 border rounded-lg transition ${showFilters ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "border-gray-200 text-gray-700 hover:bg-gray-50"}`}>
            <FiFilter className="w-5 h-5 mr-2" /> Filters <FiChevronDown className={`w-4 h-4 ml-2 transition-transform ${showFilters ? "rotate-180" : ""}`} />
          </button>
        </div>
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"><option value="">All</option>{categories.map(c => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}</select></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
              <select value={filterBrand} onChange={e => setFilterBrand(e.target.value)} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"><option value="">All</option>{brands.map(b => <option key={b.brand_id} value={b.brand_id}>{b.brand_name}</option>)}</select></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">HSN Code</label>
              <select value={filterHsn} onChange={e => setFilterHsn(e.target.value)} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"><option value="">All</option>{hsnCodes.map(h => <option key={h.hsn_id} value={h.hsn_id}>{h.hsn_code} — GST {h.gst_rate}%</option>)}</select></div>
            <div className="flex items-end"><button onClick={() => { setFilterCategory(""); setFilterBrand(""); setFilterHsn(""); setSearchQuery(""); }} className="text-sm text-emerald-600 hover:text-emerald-700 font-medium pb-3">Clear filters</button></div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Product</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Category</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">HSN / GST</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">Brand</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">Price</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">Stock</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-center px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? [...Array(5)].map((_, i) => (
                <tr key={i}>
                  <td className="px-4 sm:px-6 py-4" colSpan={8}>
                    <div className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </td>
                </tr>
              )) : products.length === 0 ? (
                <tr><td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                  <FiBox className="w-12 h-12 mx-auto text-gray-300 mb-3" /><p className="font-medium">No products found</p>
                </td></tr>
              ) : products.map(p => (
                <tr key={p.product_id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 sm:px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center mr-3 shrink-0"><FiBox className="text-emerald-600" size={18}/></div>
                      <div className="min-w-0"><p className="font-semibold text-gray-900 truncate max-w-50">{p.product_name}</p><p className="text-xs text-gray-500 truncate">{p.generic_name || p.product_code}</p></div>
                    </div>
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-sm text-gray-600 hidden md:table-cell">{p.category?.category_name || "—"}</td>
                  <td className="px-4 sm:px-6 py-4 hidden lg:table-cell">
                    <div className="text-sm font-medium text-gray-900">{p.hsn_code?.hsn_code || hsnCodes.find(h => h.hsn_id === p.hsn_id)?.hsn_code || "—"}</div>
                    <div className="text-[10px] text-emerald-600 font-bold uppercase">{p.hsn_code ? `${p.hsn_code.gst_rate}% GST` : (hsnCodes.find(h => h.hsn_id === p.hsn_id) ? `${hsnCodes.find(h => h.hsn_id === p.hsn_id)?.gst_rate}% GST` : "")}</div>
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-sm text-gray-600 hidden lg:table-cell">{p.brand?.brand_name || "—"}</td>
                  <td className="px-4 sm:px-6 py-4 hidden sm:table-cell">{p.pricing ? <span className="font-semibold text-gray-800">₹{p.pricing.min_price.toFixed(0)}</span> : <span className="text-gray-400">—</span>}</td>
                  <td className="px-4 sm:px-6 py-4 hidden sm:table-cell">
                    <span className={`font-medium ${p.total_available_quantity === 0 ? "text-red-600" : p.total_available_quantity <= 10 ? "text-yellow-600" : "text-green-600"}`}>{p.total_available_quantity}</span>
                  </td>
                  <td className="px-4 sm:px-6 py-4"><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${p.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{p.is_active ? "Active" : "Inactive"}</span></td>
                  <td className="px-4 sm:px-6 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => openModal("view", p)} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"><FiEye size={16}/></button>
                      <button onClick={() => openModal("edit", p)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"><FiEdit2 size={16}/></button>
                      {deleteConfirm === p.product_id ? (
                        <div className="flex gap-1"><button onClick={() => handleDelete(p.product_id)} disabled={actionLoading} className="p-2 text-white bg-red-500 rounded-lg"><FiCheck size={16}/></button><button onClick={() => setDeleteConfirm(null)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><FiX size={16}/></button></div>
                      ) : (<button onClick={() => setDeleteConfirm(p.product_id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"><FiTrash2 size={16}/></button>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 sm:px-6 py-3 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-sm text-gray-500">Page {meta.page} of {meta.total_pages} ({meta.total} products)</span>
          <div className="flex gap-2">
            <button onClick={() => fetchProducts(meta.page - 1)} disabled={meta.page <= 1} className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-100 transition"><FiChevronLeft className="w-4 h-4"/></button>
            <button onClick={() => fetchProducts(meta.page + 1)} disabled={meta.page >= meta.total_pages} className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-100 transition"><FiChevronRight className="w-4 h-4"/></button>
          </div>
        </div>
      </div>

      {/* ─── Product Modal ─── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 py-8">
            <div className="fixed inset-0 bg-black/40" onClick={closeModal} />
            <div className="relative bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
                <h3 className="text-lg font-bold text-gray-900">
                  {modalMode === "add" ? "Add Product" : modalMode === "edit" ? "Edit Product" : "Product Details"}
                </h3>
                <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg"><FiX className="w-5 h-5 text-gray-500" /></button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-100 px-6 shrink-0 overflow-x-auto">
                {modalTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setModalTab(tab.key)}
                    className={`px-4 py-3 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
                      modalTab === tab.key
                        ? "text-emerald-600 border-emerald-600"
                        : "text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    {tab.label}
                    {tab.count !== undefined && tab.count > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded-full">
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Modal Body */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col">
                <div className="p-6 space-y-4 flex-1">
                  {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
                  {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">{success}</div>}

                  {/* ─── Tab: Basic Info ─── */}
                  {modalTab === "basic" && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                          <input type="text" value={form.product_name} onChange={e => setForm({...form, product_name: e.target.value})} disabled={modalMode === "view"} required className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50" placeholder="Product name" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Product Code *</label>
                          <input type="text" value={form.product_code} onChange={e => setForm({...form, product_code: e.target.value})} disabled={modalMode === "view"} required={modalMode === "add"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50" placeholder="e.g. MED-001" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Generic Name</label>
                          <input type="text" value={form.generic_name} onChange={e => setForm({...form, generic_name: e.target.value})} disabled={modalMode === "view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50" placeholder="Generic name" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                          <select value={form.category_id || ""} onChange={e => setForm({...form, category_id: e.target.value ? parseInt(e.target.value) : null})} disabled={modalMode === "view"} required className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50">
                            <option value="">Select Category</option>{categories.map(c => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">HSN Code *</label>
                          <select value={form.hsn_id || ""} onChange={e => setForm({...form, hsn_id: e.target.value ? parseInt(e.target.value) : null})} disabled={modalMode === "view"} required={modalMode === "add"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50">
                            <option value="">Select HSN Code</option>{hsnCodes.map(h => <option key={h.hsn_id} value={h.hsn_id}>{h.hsn_code} — GST {h.gst_rate}%</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
                          <select value={form.brand_id || ""} onChange={e => setForm({...form, brand_id: e.target.value ? parseInt(e.target.value) : null})} disabled={modalMode === "view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50">
                            <option value="">No Brand</option>{brands.map(b => <option key={b.brand_id} value={b.brand_id}>{b.brand_name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Dosage Form</label>
                          <select value={form.dosage_form} onChange={e => setForm({...form, dosage_form: e.target.value})} disabled={modalMode === "view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50">
                            <option value="">Select</option>{dosageForms.map(f => <option key={f} value={f}>{f}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Strength</label>
                          <input type="text" value={form.strength} onChange={e => setForm({...form, strength: e.target.value})} disabled={modalMode === "view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50" placeholder="e.g. 500mg" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Pack Size</label>
                          <input type="text" value={form.pack_size} onChange={e => setForm({...form, pack_size: e.target.value})} disabled={modalMode === "view"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50" placeholder="e.g. 10 tablets" />
                        </div>
                      </div>

                      {/* Toggles */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                          { key: "requires_prescription", label: "Rx Required" },
                          { key: "is_otc", label: "OTC" },
                          { key: "is_controlled_substance", label: "Controlled" },
                        ].map(t => (
                          <div key={t.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-700">{t.label}</span>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input type="checkbox" checked={form[t.key as keyof ProductForm] as boolean} onChange={e => setForm({...form, [t.key]: e.target.checked})} disabled={modalMode === "view"} className="sr-only peer" />
                              <div className="w-10 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500" />
                            </label>
                          </div>
                        ))}
                      </div>

                      {modalMode === "edit" && (
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div><p className="font-medium text-gray-800 text-sm">Active Status</p></div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})} className="sr-only peer" />
                            <div className="w-10 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500" />
                          </label>
                        </div>
                      )}
                    </>
                  )}

                  {/* ─── Tab: Details & Usage ─── */}
                  {modalTab === "details" && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} disabled={modalMode === "view"} rows={4} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50 resize-none" placeholder="General product description..." />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Uses & Benefits
                          <span className="text-xs font-normal text-gray-400 ml-2">Optional</span>
                        </label>
                        <textarea value={form.uses_and_benefits} onChange={e => setForm({...form, uses_and_benefits: e.target.value})} disabled={modalMode === "view"} rows={4} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50 resize-none" placeholder="Describe the uses and benefits of this product..." />
                        <p className="text-[10px] text-gray-400 mt-1">Separate multiple points with new lines for better display on product page.</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Directions for Use
                          <span className="text-xs font-normal text-gray-400 ml-2">Optional</span>
                        </label>
                        <textarea value={form.directions_for_use} onChange={e => setForm({...form, directions_for_use: e.target.value})} disabled={modalMode === "view"} rows={4} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-gray-50 resize-none" placeholder="How to use this product (dosage, timing, etc.)..." />
                        <p className="text-[10px] text-gray-400 mt-1">Include dosage instructions, timing, and any precautions.</p>
                      </div>
                    </>
                  )}

                  {/* ─── Tab: Images ─── */}
                  {modalTab === "images" && (
                    <MultiImageUploader
                      images={productImages}
                      onChange={setProductImages}
                      disabled={modalMode === "view"}
                      targetWidth={800}
                      targetHeight={800}
                      maxImages={10}
                    />
                  )}

                  {/* ─── Tab: FAQ ─── */}
                  {modalTab === "faq" && (
                    <FaqEditor
                      faqs={form.faq}
                      onChange={(faqs) => setForm({...form, faq: faqs})}
                      disabled={modalMode === "view"}
                    />
                  )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 flex justify-between items-center shrink-0 bg-white">
                  <div className="flex gap-2">
                    {modalTab !== "basic" && (
                      <button type="button" onClick={() => {
                        const tabs: ModalTab[] = ["basic", "details", "images", "faq"];
                        const idx = tabs.indexOf(modalTab);
                        if (idx > 0) setModalTab(tabs[idx - 1]);
                      }} className="px-4 py-2.5 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition flex items-center gap-1">
                        <FiChevronLeft size={14} /> Previous
                      </button>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <button type="button" onClick={closeModal} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition">
                      {modalMode === "view" ? "Close" : "Cancel"}
                    </button>
                    {modalTab !== "faq" && modalMode !== "view" && (
                      <button type="button" onClick={() => {
                        const tabs: ModalTab[] = ["basic", "details", "images", "faq"];
                        const idx = tabs.indexOf(modalTab);
                        if (idx < tabs.length - 1) setModalTab(tabs[idx + 1]);
                      }} className="px-5 py-2.5 bg-gray-800 hover:bg-gray-900 text-white font-medium rounded-lg transition flex items-center gap-1">
                        Next <FiChevronRight size={14} />
                      </button>
                    )}
                    {modalMode !== "view" && (
                      <button type="submit" disabled={actionLoading} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition flex items-center">
                        {actionLoading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />}
                        {modalMode === "add" ? "Create Product" : "Save Changes"}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
