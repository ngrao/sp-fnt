'use client';
import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Plus, Pencil, Trash2, Check, X, Loader2, FileText, Download, Upload, Calendar } from 'lucide-react';
import moment from 'moment';

interface InsuranceLicence {
  id: string;
  name: string;
  documentName?: string;
  documentPath?: string;
  lastUpdated?: string;
  nextDueDate?: string;
  createdAt: string;
}

interface EditState {
  name: string;
  lastUpdated: string;
  nextDueDate: string;
  file: File | null;
}

const emptyEdit = (): EditState => ({ name: '', lastUpdated: '', nextDueDate: '', file: null });

function DateBadge({ label, date, warn }: { label: string; date?: string; warn?: boolean }) {
  if (!date) return <span className="text-xs text-gray-300">—</span>;
  const isPast = warn && moment(date).isBefore(moment(), 'day');
  return (
    <div className="flex flex-col gap-0.5">
      <span className={`text-xs font-medium ${isPast ? 'text-red-500' : 'text-gray-700'}`}>
        {moment(date).format('DD MMM YYYY')}
      </span>
      <span className={`text-[10px] ${isPast ? 'text-red-400' : 'text-gray-400'}`}>
        {isPast ? 'Overdue' : moment(date).fromNow()}
      </span>
    </div>
  );
}

export default function InsurancesAndLicences({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [items, setItems] = useState<InsuranceLicence[]>([]);
  const [loading, setLoading] = useState(false);

  // Add new state
  const [showAdd, setShowAdd] = useState(false);
  const [addState, setAddState] = useState<EditState>(emptyEdit());
  const [adding, setAdding] = useState(false);
  const addFileRef = useRef<HTMLInputElement>(null);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>(emptyEdit());
  const [saving, setSaving] = useState(false);
  const editFileRef = useRef<HTMLInputElement>(null);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/insurance-licences?tenantId=${tenantId}`);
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
    if (!addState.name.trim() || !tenantId) return;
    setAdding(true);
    try {
      const fd = new FormData();
      fd.append('tenantId', tenantId);
      fd.append('name', addState.name.trim());
      if (addState.lastUpdated) fd.append('lastUpdated', addState.lastUpdated);
      if (addState.nextDueDate) fd.append('nextDueDate', addState.nextDueDate);
      if (addState.file) fd.append('document', addState.file);

      const res = await fetch(`${apiUrl}/insurance-licences`, { method: 'POST', body: fd });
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

  const startEdit = (item: InsuranceLicence) => {
    setEditingId(item.id);
    setEditState({
      name: item.name,
      lastUpdated: item.lastUpdated ? moment(item.lastUpdated).format('YYYY-MM-DD') : '',
      nextDueDate: item.nextDueDate ? moment(item.nextDueDate).format('YYYY-MM-DD') : '',
      file: null,
    });
  };

  const handleEditSave = async () => {
    if (!editingId || !editState.name.trim()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', editState.name.trim());
      if (editState.lastUpdated) fd.append('lastUpdated', editState.lastUpdated);
      if (editState.nextDueDate) fd.append('nextDueDate', editState.nextDueDate);
      if (editState.file) fd.append('document', editState.file);

      const res = await fetch(`${apiUrl}/insurance-licences/${editingId}`, { method: 'PUT', body: fd });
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
    if (!confirm('Delete this record?')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${apiUrl}/insurance-licences/${id}`, { method: 'DELETE' });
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
          <ShieldCheck size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Insurances &amp; Licences</h2>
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
          <p className="text-xs font-semibold text-blue-600 mb-1">New Record</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Name *</label>
              <input
                autoFocus
                type="text"
                value={addState.name}
                onChange={e => setAddState(s => ({ ...s, name: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') { setShowAdd(false); setAddState(emptyEdit()); } }}
                placeholder="e.g. Public Liability"
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Last Updated</label>
              <input
                type="date"
                value={addState.lastUpdated}
                onChange={e => setAddState(s => ({ ...s, lastUpdated: e.target.value }))}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-1">Next Due Date</label>
              <input
                type="date"
                value={addState.nextDueDate}
                onChange={e => setAddState(s => ({ ...s, nextDueDate: e.target.value }))}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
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
              disabled={adding || !addState.name.trim()}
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
          <ShieldCheck size={32} className="text-gray-200" />
          <p className="text-sm">No insurances or licences added yet.</p>
        </div>
      )}

      {/* Table */}
      {items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-medium text-gray-400 pb-2 pr-4">Name</th>
                <th className="text-left text-xs font-medium text-gray-400 pb-2 pr-4">Document</th>
                <th className="text-left text-xs font-medium text-gray-400 pb-2 pr-4">Last Updated</th>
                <th className="text-left text-xs font-medium text-gray-400 pb-2 pr-4">Next Due</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map(item => (
                <tr key={item.id} className="group hover:bg-gray-50 transition-colors">
                  {editingId === item.id ? (
                    /* Edit row */
                    <td colSpan={5} className="py-3">
                      <div className="p-3 border border-blue-100 rounded-xl bg-blue-50/30 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">Name *</label>
                            <input
                              autoFocus
                              type="text"
                              value={editState.name}
                              onChange={e => setEditState(s => ({ ...s, name: e.target.value }))}
                              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">Last Updated</label>
                            <input
                              type="date"
                              value={editState.lastUpdated}
                              onChange={e => setEditState(s => ({ ...s, lastUpdated: e.target.value }))}
                              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">Next Due Date</label>
                            <input
                              type="date"
                              value={editState.nextDueDate}
                              onChange={e => setEditState(s => ({ ...s, nextDueDate: e.target.value }))}
                              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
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
                            disabled={saving || !editState.name.trim()}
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
                    /* View row */
                    <>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                            <ShieldCheck size={13} className="text-blue-500" />
                          </div>
                          <span className="font-medium text-gray-800 text-sm">{item.name}</span>
                        </div>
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
                      <td className="py-3 pr-4">
                        <DateBadge label="Last Updated" date={item.lastUpdated} />
                      </td>
                      <td className="py-3 pr-4">
                        <DateBadge label="Next Due" date={item.nextDueDate} warn />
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
