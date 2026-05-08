'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Layers, Plus, Trash2, Loader2, Check, X, Pencil } from 'lucide-react';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';
import { useUserStore } from '@/shared/store/useUserStore';

interface TenantExtra {
  id: string;
  name: string;
  createdAt: string;
}

const emptyAdd = () => ({ name: '' });

export default function Extras({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const fetchTenantSettings = useTenantSettingsStore(s => s.fetchTenantSettings);
  const accessToken = useUserStore(s => s.accessToken);

  const [extras, setExtras] = useState<TenantExtra[]>([]);
  const [loading, setLoading] = useState(false);

  // Per-row edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Add
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState(emptyAdd());
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ── Load ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-extras`);
        if (!res.ok) return;
        const data = await res.json();
        setExtras(Array.isArray(data) ? data : []);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  // ── Edit ────────────────────────────────────────────────────────
  const startEdit = (extra: TenantExtra) => {
    setEditingId(extra.id);
    setEditName(extra.name);
    setTimeout(() => editInputRef.current?.focus(), 50);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return;
    setSavingId(id);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-extras/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) throw new Error();
      const updated: TenantExtra = await res.json();
      setExtras(prev => prev.map(e => e.id === id ? updated : e));
      setEditingId(null);
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      // silently fail — stay in edit mode for retry
    } finally {
      setSavingId(null);
    }
  };

  // ── Add ─────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!addForm.name.trim() || !tenantId) return;
    setAdding(true);
    setAddError('');
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/tenant-extras`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: addForm.name.trim() }),
      });
      if (!res.ok) throw new Error();
      const created: TenantExtra = await res.json();
      setExtras(prev => [created, ...prev]);
      setAddForm(emptyAdd());
      setShowAdd(false);
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      setAddError('Failed to add extra. Name may already exist.');
    } finally {
      setAdding(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this extra?')) return;
    setDeletingId(id);
    try {
      await fetch(`${apiUrl}/tenants/${tenantId}/tenant-extras/${id}`, { method: 'DELETE' });
      setExtras(prev => prev.filter(e => e.id !== id));
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      alert('Failed to delete extra.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Layers size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Extras</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
          {!loading && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{extras.length}</span>
          )}
        </div>
        {!showAdd && (
          <button
            onClick={() => { setShowAdd(true); setTimeout(() => nameInputRef.current?.focus(), 50); }}
            disabled={!tenantId}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-500 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus size={13} /> Add Extra
          </button>
        )}
      </div>

      {/* List */}
      {extras.length === 0 && !loading && !showAdd && (
        <p className="text-sm text-gray-400 text-center py-10">
          No extras yet. Click <strong>Add Extra</strong> to get started.
        </p>
      )}

      {extras.length > 0 && (
        <div className="border border-gray-100 rounded-xl overflow-hidden">
          <div className="divide-y divide-gray-50">
            {extras.map(extra => (
              <div
                key={extra.id}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 group transition-colors"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />

                {/* Name / Edit input */}
                {editingId === extra.id ? (
                  <input
                    ref={editInputRef}
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') saveEdit(extra.id); if (e.key === 'Escape') cancelEdit(); }}
                    className="flex-1 text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                ) : (
                  <span className="flex-1 text-sm text-gray-800 truncate">{extra.name}</span>
                )}

                {/* Created at */}
                {editingId !== extra.id && (
                  <span className="text-xs text-gray-400 shrink-0">
                    {new Date(extra.createdAt).toLocaleDateString()}
                  </span>
                )}

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {editingId === extra.id ? (
                    <>
                      <button
                        onClick={() => saveEdit(extra.id)}
                        disabled={savingId === extra.id || !editName.trim()}
                        className="p-1.5 rounded-lg text-green-500 hover:bg-green-50 disabled:opacity-40 transition-all"
                      >
                        {savingId === extra.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-all"
                      >
                        <X size={13} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => startEdit(extra)}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(extra.id)}
                        disabled={deletingId === extra.id}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 disabled:opacity-40 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        {deletingId === extra.id
                          ? <Loader2 size={13} className="animate-spin" />
                          : <Trash2 size={13} />
                        }
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add form */}
      {showAdd && (
        <div className="mt-3 p-4 border border-blue-100 rounded-xl bg-blue-50/30 space-y-3">
          <p className="text-xs font-semibold text-blue-600">New Extra</p>

          {addError && <p className="text-xs text-red-500">{addError}</p>}

          <div>
            <label className="block text-[10px] font-medium text-gray-500 mb-1">Name *</label>
            <input
              ref={nameInputRef}
              type="text"
              value={addForm.name}
              onChange={e => setAddForm({ name: e.target.value })}
              onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') { setShowAdd(false); setAddForm(emptyAdd()); } }}
              placeholder="e.g. Weekend Surcharge"
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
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
