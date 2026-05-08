'use client';
import React, { useState, useEffect } from 'react';
import { Wrench, Plus, Pencil, Trash2, Check, X, Loader2 } from 'lucide-react';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';
import { useUserStore } from '@/shared/store/useUserStore';

interface ServiceType {
  id: string;
  name: string;
}

export default function ServicesOffered({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const fetchTenantSettings = useTenantSettingsStore(s => s.fetchTenantSettings);
  const accessToken = useUserStore(s => s.accessToken);

  const [services, setServices] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(false);
  const [addingName, setAddingName] = useState('');
  const [adding, setAdding] = useState(false);
  const [showAddInput, setShowAddInput] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchServices = async () => {
    if (!tenantId) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/services`);
      if (!res.ok) return;
      const data = await res.json();
      setServices(Array.isArray(data) ? data : []);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchServices(); }, [tenantId]);

  const handleAdd = async () => {
    if (!addingName.trim() || !tenantId) return;
    setAdding(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: addingName.trim() }),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setServices(prev => [...prev, created]);
      setAddingName('');
      setShowAddInput(false);
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      alert('Failed to add service.');
    } finally {
      setAdding(false);
    }
  };

  const handleEditSave = async (id: string) => {
    if (!editingName.trim()) return;
    setSavingId(id);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/services/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingName.trim() }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setServices(prev => prev.map(s => s.id === id ? updated : s));
      setEditingId(null);
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      alert('Failed to update service.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this service?')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/services/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setServices(prev => prev.filter(s => s.id !== id));
      if (tenantId) fetchTenantSettings(tenantId, accessToken ?? '');
    } catch {
      alert('Failed to delete service.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-2">
          <Wrench size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Services Offered</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{services.length}</span>
        </div>
        {!showAddInput && (
          <button
            onClick={() => setShowAddInput(true)}
            disabled={!tenantId}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-500 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus size={13} /> Add
          </button>
        )}
      </div>

      {/* Add input */}
      {showAddInput && (
        <div className="flex items-center gap-2 mb-3 shrink-0">
          <input
            autoFocus
            type="text"
            value={addingName}
            onChange={e => setAddingName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleAdd();
              if (e.key === 'Escape') { setShowAddInput(false); setAddingName(''); }
            }}
            placeholder="Service name…"
            className="flex-1 text-sm border border-blue-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button
            onClick={handleAdd}
            disabled={adding || !addingName.trim()}
            className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 disabled:opacity-40 transition-colors"
          >
            {adding ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
          </button>
          <button
            onClick={() => { setShowAddInput(false); setAddingName(''); }}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto space-y-1.5">
        {services.length === 0 && !loading && !showAddInput && (
          <p className="text-sm text-gray-400 text-center py-8">
            No services yet. Click <strong>Add</strong> to get started.
          </p>
        )}
        {services.map(service => (
          <div
            key={service.id}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 group transition-colors"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />

            {editingId === service.id ? (
              <>
                <input
                  autoFocus
                  type="text"
                  value={editingName}
                  onChange={e => setEditingName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleEditSave(service.id);
                    if (e.key === 'Escape') { setEditingId(null); setEditingName(''); }
                  }}
                  className="flex-1 text-sm border border-blue-300 rounded-md px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                <button
                  onClick={() => handleEditSave(service.id)}
                  disabled={savingId === service.id || !editingName.trim()}
                  className="p-1 rounded text-green-600 hover:bg-green-50 disabled:opacity-40 transition-colors"
                >
                  {savingId === service.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                </button>
                <button
                  onClick={() => { setEditingId(null); setEditingName(''); }}
                  className="p-1 rounded text-gray-400 hover:bg-gray-100 transition-colors"
                >
                  <X size={13} />
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 text-sm text-gray-800">{service.name}</span>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => { setEditingId(service.id); setEditingName(service.name); }}
                    className="p-1 rounded text-blue-400 hover:bg-blue-50 transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(service.id)}
                    disabled={deletingId === service.id}
                    className="p-1 rounded text-red-400 hover:bg-red-50 disabled:opacity-40 transition-colors"
                  >
                    {deletingId === service.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
