'use client';
import React, { useState, useEffect, useRef } from 'react';
import { ClipboardList, Plus, Pencil, Trash2, Check, X, Loader2, FileText, Download, Upload } from 'lucide-react';

interface ScopeOfWork {
  id: string;
  service: string;
  scope: string;
  documentName?: string;
  documentPath?: string;
  createdAt: string;
}

interface EditState {
  service: string;
  scope: string;
  file: File | null;
}

const emptyEdit = (): EditState => ({ service: '', scope: '', file: null });

export default function ScopeOfWorks({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

  const [items, setItems] = useState<ScopeOfWork[]>([]);
  const [loading, setLoading] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [addState, setAddState] = useState<EditState>(emptyEdit());
  const [adding, setAdding] = useState(false);
  const addFileRef = useRef<HTMLInputElement>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>(emptyEdit());
  const [saving, setSaving] = useState(false);
  const editFileRef = useRef<HTMLInputElement>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/scope-of-works?tenantId=${tenantId}`);
        if (!res.ok) return;
        const data = await res.json();
        setItems(Array.isArray(data) ? data : []);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  const handleAdd = async () => {
    if (!addState.service.trim() || !addState.scope.trim() || !tenantId) return;
    setAdding(true);
    try {
      const fd = new FormData();
      fd.append('tenantId', tenantId);
      fd.append('service', addState.service.trim());
      fd.append('scope', addState.scope.trim());
      if (addState.file) fd.append('document', addState.file);

      const res = await fetch(`${apiUrl}/scope-of-works`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setItems(prev => [created, ...prev]);
      setAddState(emptyEdit());
      setShowAdd(false);
    } catch {
      alert('Failed to add record.');
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (item: ScopeOfWork) => {
    setEditingId(item.id);
    setEditState({ service: item.service, scope: item.scope, file: null });
  };

  const handleEditSave = async () => {
    if (!editingId || !editState.service.trim() || !editState.scope.trim()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('service', editState.service.trim());
      fd.append('scope', editState.scope.trim());
      if (editState.file) fd.append('document', editState.file);

      const res = await fetch(`${apiUrl}/scope-of-works/${editingId}`, { method: 'PUT', body: fd });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setItems(prev => prev.map(it => it.id === editingId ? updated : it));
      setEditingId(null);
    } catch {
      alert('Failed to update record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this scope of work?')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${apiUrl}/scope-of-works/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setItems(prev => prev.filter(it => it.id !== id));
    } catch {
      alert('Failed to delete record.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <ClipboardList size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Scope of Works</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
          {!loading && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{items.length}</span>
          )}
        </div>
        {!showAdd && (
          <button
            onClick={() => setShowAdd(true)}
            disabled={!tenantId}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-500 border border-blue-200 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus size={13} /> Add New
          </button>
        )}
      </div>

      {/* Add New Form */}
      {showAdd && (
        <div className="mb-5 p-4 border border-blue-100 rounded-xl bg-blue-50/40 space-y-3">
          <p className="text-xs font-semibold text-blue-600 mb-1">New Scope of Work</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Service *</label>
              <input
                autoFocus
                type="text"
                value={addState.service}
                onChange={e => setAddState(s => ({ ...s, service: e.target.value }))}
                placeholder="e.g. Cleaning"
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Scope *</label>
              <textarea
                value={addState.scope}
                onChange={e => setAddState(s => ({ ...s, scope: e.target.value }))}
                placeholder="Describe the scope…"
                rows={2}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-medium text-gray-500 mb-1">Document (optional)</label>
            <div
              onClick={() => addFileRef.current?.click()}
              className="flex items-center gap-2 cursor-pointer border border-dashed border-gray-300 rounded-lg px-3 py-2 hover:border-blue-400 hover:bg-white transition-colors"
            >
              <Upload size={13} className="text-gray-400" />
              <span className="text-xs text-gray-500 truncate">
                {addState.file ? addState.file.name : 'Click to upload document…'}
              </span>
            </div>
            <input
              ref={addFileRef}
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              className="hidden"
              onChange={e => setAddState(s => ({ ...s, file: e.target.files?.[0] || null }))}
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleAdd}
              disabled={adding || !addState.service.trim() || !addState.scope.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {adding ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              Save
            </button>
            <button
              onClick={() => { setShowAdd(false); setAddState(emptyEdit()); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X size={13} /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {items.length === 0 && !loading && !showAdd && (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400 gap-2">
          <ClipboardList size={32} className="text-gray-200" />
          <p className="text-sm">No scope of works added yet.</p>
        </div>
      )}

      {/* Table */}
      {items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-medium text-gray-400 pb-2 pr-4">Service</th>
                <th className="text-left text-xs font-medium text-gray-400 pb-2 pr-4">Scope</th>
                <th className="text-left text-xs font-medium text-gray-400 pb-2 pr-4">Document</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map(item => (
                <tr key={item.id} className="group hover:bg-gray-50 transition-colors">
                  {editingId === item.id ? (
                    <td colSpan={4} className="py-3">
                      <div className="p-3 border border-blue-100 rounded-xl bg-blue-50/30 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">Service *</label>
                            <input
                              autoFocus
                              type="text"
                              value={editState.service}
                              onChange={e => setEditState(s => ({ ...s, service: e.target.value }))}
                              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">Scope *</label>
                            <textarea
                              value={editState.scope}
                              onChange={e => setEditState(s => ({ ...s, scope: e.target.value }))}
                              rows={2}
                              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-gray-500 mb-1">
                            Replace Document {item.documentName && <span className="text-gray-400">(current: {item.documentName})</span>}
                          </label>
                          <div
                            onClick={() => editFileRef.current?.click()}
                            className="flex items-center gap-2 cursor-pointer border border-dashed border-gray-300 rounded-lg px-3 py-2 hover:border-blue-400 hover:bg-white transition-colors"
                          >
                            <Upload size={13} className="text-gray-400" />
                            <span className="text-xs text-gray-500 truncate">
                              {editState.file ? editState.file.name : 'Click to upload new document…'}
                            </span>
                          </div>
                          <input
                            ref={editFileRef}
                            type="file"
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                            className="hidden"
                            onChange={e => setEditState(s => ({ ...s, file: e.target.files?.[0] || null }))}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={handleEditSave}
                            disabled={saving || !editState.service.trim() || !editState.scope.trim()}
                            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                          >
                            {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                            Save
                          </button>
                          <button
                            onClick={() => { setEditingId(null); setEditState(emptyEdit()); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            <X size={13} /> Cancel
                          </button>
                        </div>
                      </div>
                    </td>
                  ) : (
                    <>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                            <ClipboardList size={13} className="text-blue-500" />
                          </div>
                          <span className="font-medium text-gray-800 text-sm">{item.service}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 max-w-xs">
                        <p className="text-xs text-gray-600 line-clamp-2">{item.scope}</p>
                      </td>
                      <td className="py-3 pr-4">
                        {item.documentPath ? (
                          <a
                            href={item.documentPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 transition-colors"
                          >
                            <FileText size={12} />
                            <span className="truncate max-w-[140px]">{item.documentName || 'View'}</span>
                            <Download size={11} className="shrink-0" />
                          </a>
                        ) : (
                          <span className="text-xs text-gray-300">No document</span>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity justify-end">
                          <button
                            onClick={() => startEdit(item)}
                            className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-50 transition-colors"
                            title="Edit"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 disabled:opacity-40 transition-colors"
                            title="Delete"
                          >
                            {deletingId === item.id
                              ? <Loader2 size={13} className="animate-spin" />
                              : <Trash2 size={13} />
                            }
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
