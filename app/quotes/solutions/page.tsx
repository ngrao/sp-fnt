'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import LeftSidebar from '@/shared/components/LeftSidebar';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import { Button } from '@/shared/ui/button';
import { Plus, Pencil, Trash2, Package, DollarSign } from 'lucide-react';

interface SolutionItem {
  id?: string;
  name: string;
  quantity: string;
  unitPrice: string;
}

interface SolutionExtra {
  id?: string;
  name: string;
  quantity: string;
}

interface Solution {
  id: string;
  name: string;
  method: string;
  additionalDetails: string;
  description: string;
  totalPrice: number;
  hours: number | null;
  isFixedPrice: boolean;
  createdBy: string | null;
  createdAt: string;
  items: SolutionItem[];
  extras: SolutionExtra[];
}

const emptySolution = () => ({
  name: '',
  method: '',
  additionalDetails: '',
  description: '',
  hours: '',
  isFixedPrice: false,
  items: [{ name: '', quantity: '', unitPrice: '' }] as SolutionItem[],
  extras: [] as SolutionExtra[],
});

/** Convert a Decimal/number from the API to a display string */
const toStr = (v: string | number | null | undefined) =>
  v == null ? '' : String(v);

function SolutionsPageContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get('tenantId');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [form, setForm] = useState(emptySolution());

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

  const fetchSolutions = async () => {
    if (!tenantId) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiUrl}/solutions?tenantId=${tenantId}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setSolutions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching solutions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSolutions(); }, [tenantId]);

  const openNew = () => {
    setEditingId(null);
    setForm(emptySolution());
    setSaveError(null);
    setShowForm(true);
  };

  const openEdit = (sol: Solution) => {
    setEditingId(sol.id);
    setForm({
      name: sol.name ?? '',
      method: sol.method ?? '',
      additionalDetails: sol.additionalDetails ?? '',
      description: sol.description ?? '',
      hours: sol.hours != null ? String(sol.hours) : '',
      isFixedPrice: sol.isFixedPrice ?? false,
      items: sol.items?.length > 0
        ? sol.items.map(i => ({
            id: i.id,
            name: i.name,
            quantity: toStr(i.quantity),
            unitPrice: toStr(i.unitPrice),
          }))
        : [{ name: '', quantity: '', unitPrice: '' }],
      extras: (sol.extras ?? []).map(e => ({
        id: e.id,
        name: e.name,
        quantity: toStr(e.quantity),
      })),
    });
    setSaveError(null);
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setSaveError(null);
    setForm(emptySolution());
  };

  // Items helpers
  const addItem = () =>
    setForm(prev => ({ ...prev, items: [...prev.items, { name: '', quantity: '', unitPrice: '' }] }));

  const updateItem = (index: number, field: keyof SolutionItem, value: string) =>
    setForm(prev => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };
      return { ...prev, items };
    });

  const removeItem = (index: number) =>
    setForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

  // Extras helpers
  const addExtra = () =>
    setForm(prev => ({ ...prev, extras: [...prev.extras, { name: '', quantity: '' }] }));

  const updateExtra = (index: number, field: keyof SolutionExtra, value: string) =>
    setForm(prev => {
      const extras = [...prev.extras];
      extras[index] = { ...extras[index], [field]: value };
      return { ...prev, extras };
    });

  const removeExtra = (index: number) =>
    setForm(prev => ({ ...prev, extras: prev.extras.filter((_, i) => i !== index) }));

  const handleSave = async () => {
    if (!form.name.trim()) { setSaveError('Solution name is required.'); return; }
    setSaving(true);
    setSaveError(null);
    try {
      const body = {
        tenantId: tenantId ?? '',
        name: form.name.trim(),
        method: form.method,
        additionalDetails: form.additionalDetails,
        description: form.description,
        hours: form.hours || undefined,
        isFixedPrice: form.isFixedPrice,
        items: form.items.filter(i => i.name.trim()),
        extras: form.extras.filter(e => e.name.trim()),
      };
      const url = editingId ? `${apiUrl}/solutions/${editingId}` : `${apiUrl}/solutions`;
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Save failed');
      await fetchSolutions();
      cancelForm();
    } catch (err) {
      console.error('Error saving solution:', err);
      setSaveError('Failed to save solution. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this solution?')) return;
    try {
      setDeletingId(id);
      const res = await fetch(`${apiUrl}/solutions/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      setSolutions(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error('Error deleting solution:', err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="quotes"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />

      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : 'ml-64'
        }`}
      >
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Solutions"
          subtitle="Manage reusable quote solutions"
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">

              {/* Add New button */}
              <div className="flex justify-end mb-4">
                <Button className="bg-orange-500 hover:bg-orange-600" onClick={openNew}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add New Solution
                </Button>
              </div>

              {/* Create / Edit form */}
              {showForm && (
                <div className="border border-gray-200 rounded-lg p-6 mb-6 bg-gray-50">
                  <div className="mb-5">
                    <h3 className="text-lg font-bold text-gray-900">
                      {editingId ? 'Edit Solution' : 'Create New Solution'}
                    </h3>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Define a reusable solution with items and optional extras.
                    </p>
                  </div>

                  {/* Row 1: Solution details (full width) */}
                  <div className="bg-white rounded-lg p-4 border border-gray-200 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {/* Name */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Name <span className="text-red-400">*</span></label>
                        <input
                          type="text"
                          value={form.name}
                          onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Solution name"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                      </div>
                      {/* Hours */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Hours</label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={form.hours}
                          onChange={e => setForm(prev => ({ ...prev, hours: e.target.value }))}
                          placeholder="Estimated hours"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {/* Method */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Method</label>
                        <textarea
                          rows={3}
                          value={form.method}
                          onChange={e => setForm(prev => ({ ...prev, method: e.target.value }))}
                          placeholder="Describe the method"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                        />
                      </div>
                      {/* Additional Details */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Additional Details</label>
                        <textarea
                          rows={3}
                          value={form.additionalDetails}
                          onChange={e => setForm(prev => ({ ...prev, additionalDetails: e.target.value }))}
                          placeholder="Any additional details"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                        />
                      </div>
                    </div>

                    {/* Description */}
                    <div className="mb-4">
                      <label className="block text-xs text-gray-600 mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={form.description}
                        onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Short description of this solution"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                      />
                    </div>

                    {/* Fixed price toggle */}
                    <label className="flex items-center gap-2 cursor-pointer select-none w-fit">
                      <input
                        type="checkbox"
                        checked={form.isFixedPrice}
                        onChange={e => setForm(prev => ({ ...prev, isFixedPrice: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-400"
                      />
                      <span className="text-sm text-gray-700">Mark this service as fixed price</span>
                    </label>
                  </div>

                  {/* Row 2: Items table */}
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-sm font-semibold text-gray-900">Items</h4>
                      <button type="button" onClick={addItem} className="text-blue-500 text-xs hover:underline">
                        + Add Item
                      </button>
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                        <div className="grid grid-cols-3 gap-2 text-xs font-medium text-gray-700">
                          <span>Item</span>
                          <span>Qty</span>
                          <span>Unit Price</span>
                        </div>
                      </div>
                      {form.items.map((item, index) => (
                        <div key={index} className="px-3 py-2 grid grid-cols-3 gap-2 items-center border-b border-gray-100 last:border-0">
                          <input
                            type="text"
                            placeholder="Item name"
                            value={item.name}
                            onChange={e => updateItem(index, 'name', e.target.value)}
                            className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                          />
                          <input
                            type="text"
                            placeholder="Qty"
                            value={item.quantity}
                            onChange={e => updateItem(index, 'quantity', e.target.value)}
                            className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Unit price"
                              value={item.unitPrice}
                              onChange={e => updateItem(index, 'unitPrice', e.target.value)}
                              className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                            />
                            <button type="button" onClick={() => removeItem(index)} className="text-red-400 hover:text-red-600 text-base leading-none shrink-0">×</button>
                          </div>
                        </div>
                      ))}
                      {form.items.length === 0 && (
                        <div className="px-3 py-4 text-xs text-gray-400 text-center">No items. Click + Add Item.</div>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Extras table */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-gray-900">Extras</h4>
                      <button type="button" onClick={addExtra} className="text-blue-500 text-xs hover:underline">
                        + Add Extra
                      </button>
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                        <div className="grid grid-cols-2 gap-2 text-xs font-medium text-gray-700">
                          <span>Extra Name</span>
                          <span>Quantity</span>
                        </div>
                      </div>
                      {form.extras.map((extra, index) => (
                        <div key={index} className="px-3 py-2 grid grid-cols-2 gap-2 items-center border-b border-gray-100 last:border-0">
                          <input
                            type="text"
                            placeholder="Extra name"
                            value={extra.name}
                            onChange={e => updateExtra(index, 'name', e.target.value)}
                            className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Qty"
                              value={extra.quantity}
                              onChange={e => updateExtra(index, 'quantity', e.target.value)}
                              className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                            />
                            <button type="button" onClick={() => removeExtra(index)} className="text-red-400 hover:text-red-600 text-base leading-none shrink-0">×</button>
                          </div>
                        </div>
                      ))}
                      {form.extras.length === 0 && (
                        <div className="px-3 py-4 text-xs text-gray-400 text-center">No extras. Click + Add Extra.</div>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={cancelForm}
                      disabled={saving}
                      style={{
                        backgroundColor: '#828385',
                        color: '#ffffff',
                        padding: '8px 24px',
                        fontSize: '14px',
                        fontWeight: '500',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: saving ? 'not-allowed' : 'pointer',
                      }}
                      onMouseEnter={e => !saving && (e.currentTarget.style.backgroundColor = '#6b7280')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#828385')}
                    >
                      Cancel
                    </button>
                    <Button
                      className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? 'Saving…' : editingId ? 'Update Solution' : 'Save Solution'}
                    </Button>
                  </div>

                  {saveError && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                      {saveError}
                    </div>
                  )}
                </div>
              )}

              {/* Solutions list table */}
              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide">Name</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide hidden lg:table-cell">Method</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide hidden xl:table-cell">Description</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide hidden md:table-cell">Total Price</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide hidden sm:table-cell">Hours</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide">Fixed</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide">Items</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide hidden sm:table-cell">Extras</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="text-center py-10 text-gray-400 text-sm">
                          Loading solutions…
                        </td>
                      </tr>
                    ) : solutions.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-12">
                          <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                          <p className="text-sm text-gray-400">No solutions yet. Click <strong>Add New Solution</strong> to create one.</p>
                        </td>
                      </tr>
                    ) : (
                      solutions.map(sol => (
                        <tr key={sol.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 font-medium text-gray-900">{sol.name}</td>
                          <td className="px-4 py-3 text-gray-500 hidden lg:table-cell max-w-[180px] truncate">
                            {sol.method || <span className="italic text-gray-300">—</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-500 hidden xl:table-cell max-w-[200px] truncate">
                            {sol.description || <span className="italic text-gray-300">—</span>}
                          </td>
                          <td className="px-4 py-3 text-right hidden md:table-cell">
                            <span className="inline-flex items-center gap-1 text-gray-800 font-medium">
                              <DollarSign className="w-3 h-3 text-gray-400" />
                              {Number(sol.totalPrice ?? 0).toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center text-gray-600 hidden sm:table-cell">
                            {sol.hours != null ? sol.hours : <span className="text-gray-300">—</span>}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {sol.isFixedPrice
                              ? <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-50 text-green-700 border border-green-200">Fixed</span>
                              : <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-50 text-gray-400 border border-gray-200">Variable</span>
                            }
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">
                              {sol.items?.length ?? 0}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center hidden sm:table-cell">
                            <span className="inline-flex items-center justify-center w-6 h-6 bg-purple-50 text-purple-700 rounded-full text-xs font-semibold">
                              {sol.extras?.length ?? 0}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEdit(sol)}
                                className="p-1.5 bg-orange-100 hover:bg-orange-200 rounded-full transition-colors"
                                title="Edit solution"
                              >
                                <Pencil className="w-3.5 h-3.5 text-orange-500" />
                              </button>
                              <button
                                onClick={() => handleDelete(sol.id)}
                                disabled={deletingId === sol.id}
                                className="p-1.5 bg-red-50 hover:bg-red-100 rounded-full transition-colors disabled:opacity-50"
                                title="Delete solution"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function SolutionsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading…</div>}>
      <SolutionsPageContent />
    </Suspense>
  );
}
