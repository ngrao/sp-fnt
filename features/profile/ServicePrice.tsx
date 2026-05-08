'use client';
import React, { useState, useEffect, useRef } from 'react';
import { DollarSign, Plus, Trash2, Loader2, Check, X, Tag } from 'lucide-react';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';
import { useUserStore } from '@/shared/store/useUserStore';

interface ServiceType {
  id: string;
  name: string;
  price: number | null;
  isFixedPrice: boolean;
}

interface RowDraft {
  price: string;
  isFixedPrice: boolean;
  saving: boolean;
}

const emptyAdd = () => ({ name: '', price: '', isFixedPrice: false });

export default function ServicePrice({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const fetchTenantSettings = useTenantSettingsStore(s => s.fetchTenantSettings);
  const accessToken = useUserStore(s => s.accessToken);

  const [services, setServices] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(false);

  // Per-row draft state: keyed by service id
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});

  // Add new
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState(emptyAdd());
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/tenants/${tenantId}/services`);
        if (!res.ok) return;
        const data = await res.json();
        const list: ServiceType[] = Array.isArray(data) ? data : [];
        setServices(list);
        // Initialise drafts from loaded data
        const d: Record<string, RowDraft> = {};
        list.forEach(s => {
          d[s.id] = { price: s.price != null ? String(s.price) : '', isFixedPrice: s.isFixedPrice, saving: false };
        });
        setDrafts(d);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  // ── Save single row ───────────────────────────────────────────────────────
  const saveRow = async (id: string, isFixedPriceOverride?: boolean) => {
    const draft = drafts[id];
    if (!draft) return;
    const price = draft.price === '' ? null : parseFloat(draft.price);
    if (draft.price !== '' && isNaN(price as number)) return;
    const isFixedPrice = isFixedPriceOverride !== undefined ? isFixedPriceOverride : draft.isFixedPrice;

    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], saving: true } }));
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/services/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price, isFixedPrice }),
      });
      if (!res.ok) throw new Error();
      const updated: ServiceType = await res.json();
      setServices(prev => prev.map(s => s.id === id ? updated : s));
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      // silently fail — draft stays for retry
    } finally {
      setDrafts(prev => ({ ...prev, [id]: { ...prev[id], saving: false } }));
    }
  };

  const toggleFixed = (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    const nextFixed = !draft.isFixedPrice;
    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], isFixedPrice: nextFixed } }));
    saveRow(id, nextFixed);
  };

  // ── Add new ───────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!addForm.name.trim() || !tenantId) return;
    setAdding(true);
    setAddError('');
    try {
      const price = addForm.price === '' ? undefined : parseFloat(addForm.price);
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: addForm.name.trim(), price, isFixedPrice: addForm.isFixedPrice }),
      });
      if (!res.ok) throw new Error();
      const created: ServiceType = await res.json();
      setServices(prev => [...prev, created]);
      setDrafts(prev => ({
        ...prev,
        [created.id]: { price: created.price != null ? String(created.price) : '', isFixedPrice: created.isFixedPrice, saving: false },
      }));
      setAddForm(emptyAdd());
      setShowAdd(false);
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      setAddError('Failed to add service. Name may already exist.');
    } finally {
      setAdding(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this service?')) return;
    setDeletingId(id);
    try {
      await fetch(`${apiUrl}/tenants/${tenantId}/services/${id}`, { method: 'DELETE' });
      setServices(prev => prev.filter(s => s.id !== id));
      setDrafts(prev => { const d = { ...prev }; delete d[id]; return d; });
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      alert('Failed to delete service.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Tag size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Service Pricing</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
          {!loading && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{services.length}</span>
          )}
        </div>
        {!showAdd && (
          <button
            onClick={() => { setShowAdd(true); setTimeout(() => nameInputRef.current?.focus(), 50); }}
            disabled={!tenantId}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-500 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus size={13} /> Add Service
          </button>
        )}
      </div>

      {/* Column headers */}
      {services.length > 0 && (
        <div className="grid grid-cols-[1fr_140px_120px_36px] gap-3 px-3 mb-1">
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Service Name</span>
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Price</span>
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Fixed Price</span>
          <span />
        </div>
      )}

      {/* Service rows */}
      <div className="space-y-1.5">
        {services.length === 0 && !loading && !showAdd && (
          <p className="text-sm text-gray-400 text-center py-10">
            No services yet. Click <strong>Add Service</strong> to get started.
          </p>
        )}

        {services.map(service => {
          const draft = drafts[service.id];
          if (!draft) return null;
          return (
            <div
              key={service.id}
              className="grid grid-cols-[1fr_140px_120px_36px] gap-3 items-center px-3 py-2.5 rounded-xl hover:bg-gray-50 group transition-colors"
            >
              {/* Name (read-only — edit via ServicesOffered) */}
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                <span className="text-sm text-gray-800 truncate">{service.name}</span>
              </div>

              {/* Price input */}
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.price}
                  onChange={e => setDrafts(prev => ({ ...prev, [service.id]: { ...prev[service.id], price: e.target.value } }))}
                  onBlur={() => saveRow(service.id)}
                  placeholder="0.00"
                  className="w-full pl-6 pr-2 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-right"
                />
              </div>

              {/* Fixed price toggle */}
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <div
                  onClick={() => toggleFixed(service.id)}
                  className={`relative w-9 h-5 rounded-full transition-colors ${
                    draft.isFixedPrice ? 'bg-blue-500' : 'bg-gray-200'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                    draft.isFixedPrice ? 'translate-x-4' : 'translate-x-0'
                  }`} />
                </div>
                <span className="text-xs text-gray-500">{draft.isFixedPrice ? 'Fixed' : 'Variable'}</span>
                {draft.saving && <Loader2 size={11} className="animate-spin text-gray-300" />}
              </label>

              {/* Delete */}
              <button
                onClick={() => handleDelete(service.id)}
                disabled={deletingId === service.id}
                className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 disabled:opacity-40 opacity-0 group-hover:opacity-100 transition-all"
              >
                {deletingId === service.id
                  ? <Loader2 size={13} className="animate-spin" />
                  : <Trash2 size={13} />
                }
              </button>
            </div>
          );
        })}
      </div>

      {/* Add new row */}
      {showAdd && (
        <div className="mt-3 p-4 border border-blue-100 rounded-xl bg-blue-50/30 space-y-3">
          <p className="text-xs font-semibold text-blue-600">New Service</p>

          {addError && (
            <p className="text-xs text-red-500">{addError}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto] gap-3 items-end">
            {/* Name */}
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Service Name *</label>
              <input
                ref={nameInputRef}
                type="text"
                value={addForm.name}
                onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') { setShowAdd(false); setAddForm(emptyAdd()); } }}
                placeholder="e.g. Lawn Mowing"
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            {/* Price */}
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Price</label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={addForm.price}
                  onChange={e => setAddForm(f => ({ ...f, price: e.target.value }))}
                  placeholder="0.00"
                  className="w-full pl-6 pr-2 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-right"
                />
              </div>
            </div>

            {/* Fixed toggle */}
            <div className="pb-0.5">
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Fixed Price</label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <div
                  onClick={() => setAddForm(f => ({ ...f, isFixedPrice: !f.isFixedPrice }))}
                  className={`relative w-9 h-5 rounded-full transition-colors ${addForm.isFixedPrice ? 'bg-blue-500' : 'bg-gray-200'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${addForm.isFixedPrice ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
                <span className="text-xs text-gray-500">{addForm.isFixedPrice ? 'Fixed' : 'Variable'}</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleAdd}
              disabled={adding || !addForm.name.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {adding ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              Add
            </button>
            <button
              onClick={() => { setShowAdd(false); setAddForm(emptyAdd()); setAddError(''); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X size={13} /> Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
