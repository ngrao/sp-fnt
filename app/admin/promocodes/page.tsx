'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Tag, Plus, Pencil, Trash2, Loader2, Check, X, Search } from 'lucide-react';
import LeftSidebar from '@/shared/components/LeftSidebar';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import { useUserStore } from '@/shared/store/useUserStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface Promocode {
  id: string;
  promoType: 'percentage' | 'value';
  promocode: string;
  value: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

const emptyForm = () => ({
  promoType: 'percentage' as 'percentage' | 'value',
  promocode: '',
  value: '',
  status: 'Active' as 'Active' | 'Inactive',
});

function PromocodesContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get('tenantId');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accessToken = useUserStore(s => s.accessToken);

  const [items, setItems] = useState<Promocode[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  // Add / Edit form
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const fetchPromocodes = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/tenants/promocodes/list`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPromocodes(); }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm());
    setError('');
    setShowForm(true);
  };

  const openEdit = (p: Promocode) => {
    setEditingId(p.id);
    setForm({ promoType: p.promoType, promocode: p.promocode, value: p.value, status: p.status });
    setError('');
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.promocode.trim() || !form.value.trim()) {
      setError('Code and value are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const url = editingId
        ? `${API_URL}/tenants/promocodes/${editingId}`
        : `${API_URL}/tenants/promocodes`;
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ ...form, promocode: form.promocode.trim().toUpperCase(), value: form.value.trim() }),
      });
      if (!res.ok) throw new Error();
      await fetchPromocodes();
      setShowForm(false);
    } catch {
      setError('Failed to save. Code may already exist.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this promocode?')) return;
    setDeletingId(id);
    try {
      await fetch(`${API_URL}/tenants/promocodes/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setItems(prev => prev.filter(p => p.id !== id));
    } catch {
      alert('Failed to delete.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = items.filter(p =>
    p.promocode.toLowerCase().includes(search.toLowerCase()) ||
    p.promoType.toLowerCase().includes(search.toLowerCase()) ||
    p.status.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="promocodes"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />

      <div className={`flex-1 flex flex-col min-h-0 transition-all duration-300 ${
        sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : 'ml-64'
      }`}>
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Promocodes"
          subtitle="Manage discount codes"
        />

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-4">

            {/* Header bar */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="relative flex-1 min-w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search promocodes…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
              <button
                onClick={openAdd}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={14} /> Add Promocode
              </button>
            </div>

            {/* Add / Edit form */}
            {showForm && (
              <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 space-y-4">
                <p className="text-sm font-semibold text-blue-600">{editingId ? 'Edit Promocode' : 'New Promocode'}</p>
                {error && <p className="text-xs text-red-500">{error}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Code */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Code *</label>
                    <input
                      type="text"
                      value={form.promocode}
                      onChange={e => setForm(f => ({ ...f, promocode: e.target.value.toUpperCase() }))}
                      placeholder="e.g. SAVE20"
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 uppercase"
                    />
                  </div>

                  {/* Type */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Type *</label>
                    <select
                      value={form.promoType}
                      onChange={e => setForm(f => ({ ...f, promoType: e.target.value as 'percentage' | 'value' }))}
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="value">Fixed Value ($)</option>
                    </select>
                  </div>

                  {/* Value */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Value * {form.promoType === 'percentage' ? '(%)' : '($)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.value}
                      onChange={e => setForm(f => ({ ...f, value: e.target.value }))}
                      placeholder={form.promoType === 'percentage' ? '10' : '50'}
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Status *</label>
                    <select
                      value={form.status}
                      onChange={e => setForm(f => ({ ...f, status: e.target.value as 'Active' | 'Inactive' }))}
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    {editingId ? 'Save Changes' : 'Add'}
                  </button>
                  <button
                    onClick={() => { setShowForm(false); setError(''); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <X size={13} /> Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
                <Tag size={15} className="text-blue-500" />
                <h2 className="text-sm font-semibold text-gray-700">All Promocodes</h2>
                {loading
                  ? <Loader2 size={13} className="animate-spin text-gray-400 ml-1" />
                  : <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{filtered.length}</span>
                }
              </div>

              {filtered.length === 0 && !loading ? (
                <p className="text-sm text-gray-400 text-center py-12">
                  {search ? 'No results found.' : 'No promocodes yet. Click Add Promocode to create one.'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Code</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Type</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Value</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Status</th>
                        <th className="text-right px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filtered.map(p => (
                        <tr key={p.id} className="hover:bg-gray-50 group transition-colors">
                          <td className="px-5 py-3 font-mono font-semibold text-gray-800">{p.promocode}</td>
                          <td className="px-5 py-3 text-gray-600 capitalize">{p.promoType}</td>
                          <td className="px-5 py-3 text-gray-800 font-medium">
                            {p.promoType === 'percentage' ? `${p.value}%` : `$${p.value}`}
                          </td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              p.status === 'Active'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-500'
                            }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-1 justify-end">
                              <button
                                onClick={() => openEdit(p)}
                                className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-all"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                onClick={() => handleDelete(p.id)}
                                disabled={deletingId === p.id}
                                className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 disabled:opacity-40 transition-all"
                              >
                                {deletingId === p.id
                                  ? <Loader2 size={13} className="animate-spin" />
                                  : <Trash2 size={13} />
                                }
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default function PromocodesPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen text-gray-400">Loading…</div>}>
      <PromocodesContent />
    </Suspense>
  );
}
