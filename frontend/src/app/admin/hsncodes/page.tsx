"use client";

import { useState, useEffect, useCallback } from "react";
import { FiPlus, FiSearch, FiX, FiEdit2, FiTrash2, FiCheck, FiAlertCircle, FiHash } from "react-icons/fi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface HsnCode {
  hsn_id: number;
  hsn_code: string;
  description: string | null;
  gst_rate: number;
  product_count: number;
  is_active: boolean;
}

export default function HsnCodesPage() {
  const [hsnCodes, setHsnCodes] = useState<HsnCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [selectedHsn, setSelectedHsn] = useState<HsnCode | null>(null);
  const [form, setForm] = useState({ hsn_code: "", description: "", gst_rate: "" });
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const fetchHsnCodes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/hsn-codes`, { credentials: "include" });
      if (res.ok) {
        const result = await res.json();
        let hsnCodes = result.data || [];
        // Fetch products to calculate active product count per HSN
        const prodRes = await fetch(`${API_BASE}/api/products?limit=10000`, { credentials: "include" });
        if (prodRes.ok) {
          const prodResult = await prodRes.json();
          const countMap = (prodResult.data || []).reduce((acc: Record<number, number>, p: any) => {
            const hsnId = p.hsn_id || p.hsn_code?.hsn_id;
            if (hsnId) {
              acc[hsnId] = (acc[hsnId] || 0) + 1;
            }
            return acc;
          }, {});
          hsnCodes = hsnCodes.map((h: HsnCode) => ({ ...h, product_count: countMap[h.hsn_id] || 0 }));
        }
        setHsnCodes(hsnCodes);
      }
    } catch { setError("Failed to fetch HSN codes"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchHsnCodes(); }, [fetchHsnCodes]);

  const filtered = hsnCodes.filter(h =>
    h.hsn_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (h.description || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openModal = (mode: "add" | "edit", hsn?: HsnCode) => {
    setModalMode(mode); setSelectedHsn(hsn || null); setError(null); setSuccess(null);
    setForm(hsn ? { hsn_code: hsn.hsn_code, description: hsn.description || "", gst_rate: hsn.gst_rate.toString() } : { hsn_code: "", description: "", gst_rate: "" });
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setSelectedHsn(null); setForm({ hsn_code: "", description: "", gst_rate: "" }); setError(null); setSuccess(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setActionLoading(true); setError(null); setSuccess(null);
    try {
      const url = modalMode === "add" ? `${API_BASE}/api/hsn-codes` : `${API_BASE}/api/hsn-codes/${selectedHsn?.hsn_id}`;
      // Trim trailing spaces from HSN code and description before sending
      const codeTrimmed = form.hsn_code ? form.hsn_code.trimEnd() : "";
      const descTrimmed = form.description ? form.description.trimEnd() : "";
      const payload: Record<string, string | number | null> = { hsn_code: codeTrimmed, gst_rate: parseFloat(form.gst_rate) };
      // For creation: only include description when provided (after trimming)
      if (modalMode === "add") {
        if (descTrimmed !== "") payload.description = descTrimmed;
      } else {
        // For edit: explicitly send null when user clears the description so backend can set it to NULL
        payload.description = descTrimmed === "" ? null : descTrimmed;
      }
      const res = await fetch(url, { method: modalMode === "add" ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess(`HSN Code ${modalMode === "add" ? "created" : "updated"} successfully!`);
      fetchHsnCodes(); setTimeout(closeModal, 1200);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async (id: number) => {
    setActionLoading(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/hsn-codes/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed"); }
      setSuccess("HSN Code deactivated!"); fetchHsnCodes(); setDeleteConfirm(null); setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setActionLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">HSN Codes</h1>
          <p className="text-gray-500 mt-1">Manage GST Harmonized System Codes ({hsnCodes.length} total)</p>
        </div>
        <button onClick={() => openModal("add")} className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition">
          <FiPlus className="w-5 h-5 mr-2" /> Add HSN Code
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center"><FiAlertCircle className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{error}</span><button onClick={() => setError(null)}><FiX className="w-5 h-5" /></button></div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center"><FiCheck className="w-5 h-5 mr-3 shrink-0" /><span className="flex-1">{success}</span><button onClick={() => setSuccess(null)}><FiX className="w-5 h-5" /></button></div>}

      <div className="relative max-w-md">
        <FiSearch className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search HSN codes..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">HSN Code</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">Description</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">GST Rate</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Products</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-center px-4 sm:px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? [...Array(5)].map((_, i) => (
                <tr key={i}><td className="px-4 sm:px-6 py-4" colSpan={6}><div className="h-4 bg-gray-200 rounded animate-pulse" /></td></tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  <FiHash className="w-12 h-12 mx-auto text-gray-300 mb-3" /><p className="font-medium">No HSN codes found</p>
                </td></tr>
              ) : filtered.map(h => (
                <tr key={h.hsn_id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 sm:px-6 py-4"><div className="flex items-center"><div className="w-8 h-8 bg-violet-100 rounded-lg flex items-center justify-center mr-3"><FiHash className="text-violet-600" size={16} /></div><span className="font-semibold text-gray-900">{h.hsn_code}</span></div></td>
                  <td className="px-4 sm:px-6 py-4 text-sm text-gray-600 hidden sm:table-cell">{h.description ? <span className="truncate max-w-50 block">{h.description}</span> : <span className="text-gray-400">—</span>}</td>
                  <td className="px-4 sm:px-6 py-4"><span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">{h.gst_rate}%</span></td>
                  <td className="px-4 sm:px-6 py-4 text-sm font-medium text-gray-600 hidden md:table-cell">{h.product_count}</td>
                  <td className="px-4 sm:px-6 py-4"><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${h.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{h.is_active ? "Active" : "Inactive"}</span></td>
                  <td className="px-4 sm:px-6 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => openModal("edit", h)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"><FiEdit2 size={16}/></button>
                      {deleteConfirm === h.hsn_id ? (
                        <div className="flex gap-1"><button onClick={() => handleDelete(h.hsn_id)} disabled={actionLoading} className="p-2 text-white bg-red-500 rounded-lg"><FiCheck size={16}/></button><button onClick={() => setDeleteConfirm(null)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><FiX size={16}/></button></div>
                      ) : (<button onClick={() => setDeleteConfirm(h.hsn_id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"><FiTrash2 size={16}/></button>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto"><div className="flex items-center justify-center min-h-screen px-4 py-8">
          <div className="fixed inset-0 bg-black/40" onClick={closeModal}/>
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">{modalMode === "add" ? "Add HSN Code" : "Edit HSN Code"}</h3>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg"><FiX className="w-5 h-5 text-gray-500"/></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
              {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">{success}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">HSN Code *</label><input type="text" value={form.hsn_code} onChange={e => setForm({...form, hsn_code: e.target.value})} required className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" placeholder="e.g. 30049099"/></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">GST Rate (%) *</label><input type="number" value={form.gst_rate} onChange={e => setForm({...form, gst_rate: e.target.value})} required step="0.01" min="0" max="100" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" placeholder="e.g. 12"/></div>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Description</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none" placeholder="Description of goods"/></div>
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
