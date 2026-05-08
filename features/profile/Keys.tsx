'use client';
import React, { useState, useEffect, useRef } from 'react';
import { KeyRound, Plus, Loader2, Check, X, Pencil, Trash2 } from 'lucide-react';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';
import { useUserStore } from '@/shared/store/useUserStore';
import DataTable, { ColumnDef } from '@/shared/components/DataTable';

interface Property {
  id: string;
  name: string;
  address: string;
}

interface TenantKey {
  id: string;
  key: string;
  propertyId: string;
  createdAt: string;
  property: Property;
}

const emptyAdd = () => ({ key: '', propertyId: '' });

export default function Keys({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const fetchTenantSettings = useTenantSettingsStore(s => s.fetchTenantSettings);
  const accessToken = useUserStore(s => s.accessToken);

  const [keys, setKeys] = useState<TenantKey[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);

  // Per-row edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editKey, setEditKey] = useState('');
  const [editPropertyId, setEditPropertyId] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Add
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState(emptyAdd());
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const keyInputRef = useRef<HTMLInputElement>(null);

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ── Load ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [keysRes, propsRes] = await Promise.all([
          fetch(`${apiUrl}/tenants/${tenantId}/tenant-keys`),
          fetch(`${apiUrl}/tenants/${tenantId}/properties`),
        ]);
        if (keysRes.ok) {
          const data = await keysRes.json();
          setKeys(Array.isArray(data) ? data : []);
        }
        if (propsRes.ok) {
          const data = await propsRes.json();
          setProperties(Array.isArray(data) ? data : []);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  // ── Edit ────────────────────────────────────────────────────────
  const startEdit = (k: TenantKey) => {
    setEditingId(k.id);
    setEditKey(k.key);
    setEditPropertyId(k.propertyId);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditKey('');
    setEditPropertyId('');
  };

  const saveEdit = async (id: string) => {
    if (!editKey.trim() || !editPropertyId) return;
    setSavingId(id);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-keys/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: editKey.trim(), propertyId: editPropertyId }),
      });
      if (!res.ok) throw new Error();
      const updated: TenantKey = await res.json();
      setKeys(prev => prev.map(k => k.id === id ? updated : k));
      cancelEdit();
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      // silently fail — stay in edit mode
    } finally {
      setSavingId(null);
    }
  };

  // ── Add ─────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!addForm.key.trim() || !addForm.propertyId || !tenantId) return;
    setAdding(true);
    setAddError('');
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: addForm.key.trim(), propertyId: addForm.propertyId }),
      });
      if (!res.ok) throw new Error();
      const created: TenantKey = await res.json();
      setKeys(prev => [created, ...prev]);
      setAddForm(emptyAdd());
      setShowAdd(false);
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      setAddError('Failed to add key. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this key?')) return;
    setDeletingId(id);
    try {
      await fetch(`${apiUrl}/tenants/${tenantId}/tenant-keys/${id}`, { method: 'DELETE' });
      setKeys(prev => prev.filter(k => k.id !== id));
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      alert('Failed to delete key.');
    } finally {
      setDeletingId(null);
    }
  };

  // ── Columns ─────────────────────────────────────────────────────
  const columns: ColumnDef<TenantKey>[] = [
    {
      key: 'key',
      title: 'Key',
      sortable: true,
      render: (k) =>
        editingId === k.id ? (
          <input
            type="text"
            value={editKey}
            autoFocus
            onChange={e => setEditKey(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') saveEdit(k.id); if (e.key === 'Escape') cancelEdit(); }}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full"
          />
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound size={12} className="text-gray-400 shrink-0" />
            <span className="text-sm text-gray-800 font-medium truncate">{k.key}</span>
          </div>
        ),
    },
    {
      key: 'property',
      title: 'Property',
      sortable: true,
      render: (k) =>
        editingId === k.id ? (
          <select
            value={editPropertyId}
            onChange={e => setEditPropertyId(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white w-full"
          >
            <option value="">Select property…</option>
            {properties.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        ) : (
          <div className="min-w-0">
            <p className="text-sm text-gray-700 truncate">{k.property.name}</p>
            <p className="text-xs text-gray-400 truncate">{k.property.address}</p>
          </div>
        ),
    },
    {
      key: 'createdAt',
      title: 'Created',
      sortable: true,
      render: (k) =>
        editingId === k.id
          ? null
          : <span className="text-sm text-gray-500">{new Date(k.createdAt).toLocaleDateString()}</span>,
    },
    {
      key: 'actions',
      title: '',
      align: 'right',
      render: (k) =>
        editingId === k.id ? (
          <div className="flex items-center gap-1 justify-end">
            <button
              onClick={() => saveEdit(k.id)}
              disabled={savingId === k.id || !editKey.trim() || !editPropertyId}
              className="p-1.5 rounded-lg text-green-500 hover:bg-green-50 disabled:opacity-40 transition-all"
            >
              {savingId === k.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            </button>
            <button onClick={cancelEdit} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-all">
              <X size={13} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 justify-end">
            <button
              onClick={() => startEdit(k)}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition-all"
            >
              <Pencil size={13} />
            </button>
            <button
              onClick={() => handleDelete(k.id)}
              disabled={deletingId === k.id}
              className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 disabled:opacity-40 transition-all"
            >
              {deletingId === k.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
            </button>
          </div>
        ),
    },
  ];

  const pagedKeys = keys.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <KeyRound size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Keys</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
          {!loading && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{keys.length}</span>
          )}
        </div>
        {!showAdd && (
          <button
            onClick={() => { setShowAdd(true); setTimeout(() => keyInputRef.current?.focus(), 50); }}
            disabled={!tenantId}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-500 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus size={13} /> Add Key
          </button>
        )}
      </div>

      {/* Table */}
      <DataTable
        data={pagedKeys}
        columns={columns}
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={keys.length}
        onPageChange={setPage}
        onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
        showRowsPerPage
        showPaginationArrows
      />

      {keys.length === 0 && !loading && !showAdd && (
        <p className="text-sm text-gray-400 text-center py-10">
          No keys yet. Click <strong>Add Key</strong> to get started.
        </p>
      )}

      {/* Add form */}
      {showAdd && (
        <div className="mt-3 p-4 border border-blue-100 rounded-xl bg-blue-50/30 space-y-3">
          <p className="text-xs font-semibold text-blue-600">New Key</p>

          {addError && <p className="text-xs text-red-500">{addError}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Key */}
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Key *</label>
              <input
                ref={keyInputRef}
                type="text"
                value={addForm.key}
                onChange={e => setAddForm(f => ({ ...f, key: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') { setShowAdd(false); setAddForm(emptyAdd()); } }}
                placeholder="e.g. Front Door #42"
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            {/* Property */}
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Property *</label>
              <select
                value={addForm.propertyId}
                onChange={e => setAddForm(f => ({ ...f, propertyId: e.target.value }))}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
              >
                <option value="">Select property…</option>
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name} — {p.address}</option>
                ))}
              </select>
              {properties.length === 0 && !loading && (
                <p className="text-[10px] text-gray-400 mt-1">No properties found for this tenant.</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleAdd}
              disabled={adding || !addForm.key.trim() || !addForm.propertyId}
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
