'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { ScopeTask } from './ScopeOfWorksColumn';

interface ScopeTaskModalProps {
  open: boolean;
  task: Partial<ScopeTask> | null;
  visitId?: string;
  onClose: () => void;
  onSave: (t: Partial<ScopeTask>) => void;
}

export default function ScopeTaskModal({ open, task, visitId, onClose, onSave }: ScopeTaskModalProps) {
  const [form, setForm] = useState<Partial<ScopeTask>>({});

  useEffect(() => {
    setForm(task ?? { frequency: 'Do Every Visit', visitId: visitId ?? null });
  }, [task, visitId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-base font-semibold text-gray-900">{task?.id ? 'Edit Task' : 'Add Task'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Title *</label>
            <input
              autoFocus
              type="text"
              value={form.title ?? ''}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full text-sm border border-gray-300 rounded px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Task description…"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Created By</label>
            <input
              type="text"
              value={form.createdBy ?? ''}
              onChange={e => setForm(f => ({ ...f, createdBy: e.target.value }))}
              className="w-full text-sm border border-gray-300 rounded px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Frequency</label>
            <select
              value={form.frequency ?? 'Do Every Visit'}
              onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}
              className="w-full text-sm border border-gray-300 rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="Do Every Visit">Do Every Visit</option>
              <option value="Do This Visit">Do This Visit</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 px-4 pb-4">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => { if (form.title?.trim()) onSave(form); }}
            disabled={!form.title?.trim()}
            className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
