'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Package, Plus, Trash2, Loader2, Check, X, Pencil } from 'lucide-react';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';
import { useUserStore } from '@/shared/store/useUserStore';
import DataTable, { ColumnDef } from '@/shared/components/DataTable';

interface TenantItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
}

interface RowDraft {
  name: string;
  description: string;
  price: string;
  editing: boolean;
  saving: boolean;
}

const emptyAdd = () => ({ name: '', description: '', price: '' });

export default function Items({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const fetchTenantSettings = useTenantSettingsStore(s => s.fetchTenantSettings);
  const accessToken = useUserStore(s => s.accessToken);

  const [items, setItems] = useState<TenantItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});

  // Add
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState(emptyAdd());
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ── Load ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-items`);
        if (!res.ok) return;
        const data = await res.json();
        const list: TenantItem[] = Array.isArray(data) ? data : [];
        setItems(list);
        const d: Record<string, RowDraft> = {};
        list.forEach(item => {
          d[item.id] = {
            name: item.name,
            description: item.description ?? '',
            price: item.price != null ? String(item.price) : '',
            editing: false,
            saving: false,
          };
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

  // ── Edit row ────────────────────────────────────────────────────
  const startEdit = (id: string) => {
    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], editing: true } }));
  };

  const cancelEdit = (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    setDrafts(prev => ({
      ...prev,
      [id]: { name: item.name, description: item.description ?? '', price: String(item.price), editing: false, saving: false },
    }));
  };

  const saveRow = async (id: string) => {
    const draft = drafts[id];
    if (!draft || !draft.name.trim()) return;
    const price = draft.price === '' ? 0 : parseFloat(draft.price);
    if (isNaN(price)) return;

    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], saving: true } }));
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-items/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: draft.name.trim(), description: draft.description.trim() || null, price }),
      });
      if (!res.ok) throw new Error();
      const updated: TenantItem = await res.json();
      setItems(prev => prev.map(i => i.id === id ? updated : i));
      setDrafts(prev => ({
        ...prev,
        [id]: { name: updated.name, description: updated.description ?? '', price: String(updated.price), editing: false, saving: false },
      }));
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      setDrafts(prev => ({ ...prev, [id]: { ...prev[id], saving: false } }));
    }
  };

  // ── Add ─────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!addForm.name.trim() || !tenantId) return;
    setAdding(true);
    setAddError('');
    try {
      const price = addForm.price === '' ? 0 : parseFloat(addForm.price);
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: addForm.name.trim(), description: addForm.description.trim() || null, price }),
      });
      if (!res.ok) throw new Error();
      const created: TenantItem = await res.json();
      setItems(prev => [created, ...prev]);
      setDrafts(prev => ({
        ...prev,
        [created.id]: { name: created.name, description: created.description ?? '', price: String(created.price), editing: false, saving: false },
      }));
      setAddForm(emptyAdd());
      setShowAdd(false);
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      setAddError('Failed to add item. Name may already exist.');
    } finally {
      setAdding(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this item?')) return;
    setDeletingId(id);
    try {
      await fetch(`${apiUrl}/tenants/${tenantId}/tenant-items/${id}`, { method: 'DELETE' });
      setItems(prev => prev.filter(i => i.id !== id));
      setDrafts(prev => { const d = { ...prev }; delete d[id]; return d; });
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      alert('Failed to delete item.');
    } finally {
      setDeletingId(null);
    }
  };

  // ── Columns ─────────────────────────────────────────────────────
  const columns: ColumnDef<TenantItem>[] = [
    {
      key: 'name',
      title: 'Name',
      sortable: true,
      render: (item) => {
        const draft = drafts[item.id];
        if (!draft) return null;
        return draft.editing ? (
          <input
            type="text"
            value={draft.name}
            autoFocus
            onChange={e => setDrafts(prev => ({ ...prev, [item.id]: { ...prev[item.id], name: e.target.value } }))}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
          />
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
            <span className="text-sm text-gray-800 truncate">{item.name}</span>
          </div>
        );
      },
    },
    {
      key: 'description',
      title: 'Description',
      sortable: true,
      render: (item) => {
        const draft = drafts[item.id];
        if (!draft) return null;
        return draft.editing ? (
          <input
            type="text"
            value={draft.description}
            onChange={e => setDrafts(prev => ({ ...prev, [item.id]: { ...prev[item.id], description: e.target.value } }))}
            placeholder="Optional"
            className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
          />
        ) : (
          <span className="text-sm text-gray-500 truncate">
            {item.description || <span className="text-gray-300 italic">—</span>}
          </span>
        );
      },
    },
    {
      key: 'price',
      title: 'Price',
      sortable: true,
      render: (item) => {
        const draft = drafts[item.id];
        if (!draft) return null;
        return draft.editing ? (
          <div className="relative">
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.price}
              onChange={e => setDrafts(prev => ({ ...prev, [item.id]: { ...prev[item.id], price: e.target.value } }))}
              className="w-full pl-5 pr-2 py-1 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-right"
            />
          </div>
        ) : (
          <span className="text-sm text-gray-800 font-medium">${Number(item.price).toFixed(2)}</span>
        );
      },
    },
    {
      key: 'actions',
      title: '',
      align: 'right',
      render: (item) => {
        const draft = drafts[item.id];
        if (!draft) return null;
        return draft.editing ? (
          <div className="flex items-center gap-1 justify-end">
            <button
              onClick={() => saveRow(item.id)}
              disabled={draft.saving || !draft.name.trim()}
              className="p-1.5 rounded-lg text-green-500 hover:bg-green-50 disabled:opacity-40 transition-all"
            >
              {draft.saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            </button>
            <button onClick={() => cancelEdit(item.id)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-all">
              <X size={13} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 justify-end">
            <button
              onClick={() => startEdit(item.id)}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-all"
            >
              <Pencil size={13} />
            </button>
            <button
              onClick={() => handleDelete(item.id)}
              disabled={deletingId === item.id}
              className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 disabled:opacity-40 transition-all"
            >
              {deletingId === item.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
            </button>
          </div>
        );
      },
    },
  ];

  const pagedItems = items.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Package size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Items</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
          {!loading && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{items.length}</span>
          )}
        </div>
        {!showAdd && (
          <button
            onClick={() => { setShowAdd(true); setTimeout(() => nameInputRef.current?.focus(), 50); }}
            disabled={!tenantId}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-500 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus size={13} /> Add Item
          </button>
        )}
      </div>

      {/* Table */}
      <DataTable
        data={pagedItems}
        columns={columns}
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={items.length}
        onPageChange={setPage}
        onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
        showRowsPerPage
        showPaginationArrows
      />

      {items.length === 0 && !loading && !showAdd && (
        <p className="text-sm text-gray-400 text-center py-10">
          No items yet. Click <strong>Add Item</strong> to get started.
        </p>
      )}

      {/* Add new form */}
      {showAdd && (
        <div className="mt-3 p-4 border border-blue-100 rounded-xl bg-blue-50/30 space-y-3">
          <p className="text-xs font-semibold text-blue-600">New Item</p>

          {addError && <p className="text-xs text-red-500">{addError}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.5fr_110px] gap-3">
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Name *</label>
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

            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Description</label>
              <input
                type="text"
                value={addForm.description}
                onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Optional"
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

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
