'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronDown, Check } from 'lucide-react';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';

/* ─── tag option ─── */
interface TagOption {
  id: string;
  label: string;
  group: 'employees' | 'contacts' | 'actions';
}

const ACTION_TAGS: TagOption[] = [
  { id: 'act-call-before',    label: 'Call before',     group: 'actions' },
  { id: 'act-do-this-visit',  label: 'Do this visit',   group: 'actions' },
  { id: 'act-do-every-visit', label: 'Do every visit',  group: 'actions' },
  { id: 'act-do-next-visit',  label: 'Do next visit',   group: 'actions' },
  { id: 'act-goal',           label: 'Goal',            group: 'actions' },
];

/* ─── grouped multi-select ─── */
interface TagPickerProps {
  selected: TagOption[];
  onChange: (opts: TagOption[]) => void;
  options: TagOption[];
  loading?: boolean;
}

function TagPicker({ selected, onChange, options, loading }: TagPickerProps) {
  const [open, setOpen] = useState(false);
  const [dropdownRect, setDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen = () => {
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setDropdownRect({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
    }
    setOpen(o => !o);
  };

  const toggle = (opt: TagOption) => {
    const already = selected.some(s => s.id === opt.id);
    onChange(already ? selected.filter(s => s.id !== opt.id) : [...selected, opt]);
  };

  const remove = (id: string) => onChange(selected.filter(s => s.id !== id));

  const groups: { key: TagOption['group']; label: string }[] = [
    { key: 'employees', label: 'Employees' },
    { key: 'contacts',  label: 'Contacts for Property' },
    { key: 'actions',   label: 'Actions' },
  ];

  return (
    <div ref={ref} className="relative">
      {/* Selected chips + trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className="w-full min-h-[38px] flex flex-wrap gap-1 items-center rounded border border-gray-300 px-2 py-1.5 bg-white text-left focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        {selected.length === 0 && (
          <span className="text-sm text-gray-400 flex-1">Select tags…</span>
        )}
        {selected.map(s => (
          <span
            key={s.id}
            className="inline-flex items-center gap-0.5 rounded-full bg-blue-100 text-blue-800 text-xs px-2 py-0.5"
          >
            {s.label}
            <span
              role="button"
              tabIndex={0}
              onClick={e => { e.stopPropagation(); remove(s.id); }}
              onKeyDown={e => e.key === 'Enter' && (e.stopPropagation(), remove(s.id))}
              className="ml-0.5 hover:text-blue-600 cursor-pointer"
            >
              <X size={10} />
            </span>
          </span>
        ))}
        <ChevronDown size={14} className={`ml-auto shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown — fixed so modal overflow doesn't clip it */}
      {open && dropdownRect && (
        <div
          style={{ position: 'fixed', top: dropdownRect.top + 4, left: dropdownRect.left, width: dropdownRect.width, zIndex: 9999 }}
          className="max-h-64 overflow-y-auto rounded border border-gray-200 bg-white shadow-lg"
        >
          {loading ? (
            <p className="px-3 py-2 text-xs text-gray-400">Loading…</p>
          ) : (
            groups.map(g => {
              const items = options.filter(o => o.group === g.key);
              if (items.length === 0) return null;
              return (
                <div key={g.key}>
                  <p className="sticky top-0 bg-gray-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500 border-b border-gray-100">
                    {g.label}
                  </p>
                  {items.map(opt => {
                    const checked = selected.some(s => s.id === opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggle(opt)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-blue-50 transition-colors"
                      >
                        <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                          {checked && <Check size={10} className="text-white" />}
                        </span>
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* ─── shared hook: fetch employees + contacts ─── */
function useTagOptions(open: boolean, apiUrl?: string, tenantId?: string, propertyId?: string) {
  const [options, setOptions] = useState<TagOption[]>(ACTION_TAGS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !apiUrl || !tenantId) {
      setOptions(ACTION_TAGS);
      return;
    }
    setLoading(true);
    const fetches: Promise<TagOption[]>[] = [];

    fetches.push(
      fetch(`${apiUrl}/users/tenant/${tenantId}/list`)
        .then(r => r.ok ? r.json() : [])
        .then((users: any[]) =>
          users.map(u => ({
            id: `emp-${u.id}`,
            label: u.name || u.username || u.email || String(u.id),
            group: 'employees' as const,
          }))
        )
        .catch(() => [])
    );

    if (propertyId) {
      fetches.push(
        fetch(`${apiUrl}/properties/${propertyId}`)
          .then(r => r.ok ? r.json() : {})
          .then((data: any) => {
            const contacts: any[] = data.contacts || [];
            return contacts.map(pc => ({
              id: `con-${pc.contact?.id ?? pc.id}`,
              label: pc.contact?.name || pc.name || String(pc.id),
              group: 'contacts' as const,
            }));
          })
          .catch(() => [])
      );
    }

    Promise.all(fetches).then(results => {
      const [employees = [], contacts = []] = results;
      setOptions([...employees, ...contacts, ...ACTION_TAGS]);
      setLoading(false);
    });
  }, [open, apiUrl, tenantId, propertyId]);

  return { options, loading };
}

/* ─── item rows ─── */
interface GoalTaskItemRow {
  id: string;
  name: string;
  quantity: string;
  price: string;
}

export interface GoalsAddTaskPayload {
  text: string;
  tags: string;
  photos: File[];
  items: { name: string; quantity: string; price: string }[];
}

export interface GoalsAddTaskInitialValues {
  id: string;
  text: string;
  tags: string;
  items: { id: string; name: string; quantity: string; price: string }[];
}

interface GoalsAddTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: GoalsAddTaskPayload) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
  initialValues?: GoalsAddTaskInitialValues;
  apiUrl?: string;
  tenantId?: string;
  propertyId?: string;
}

export function GoalsAddTaskModal({ open, onClose, onSave, onDelete, initialValues, apiUrl, tenantId, propertyId }: GoalsAddTaskModalProps) {
  const [text, setText] = useState('');
  const [selectedTags, setSelectedTags] = useState<TagOption[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [items, setItems] = useState<GoalTaskItemRow[]>([]);
  const [itemDropdownOpen, setItemDropdownOpen] = useState<number | null>(null);
  const [itemSearch, setItemSearch] = useState<Record<number, string>>({});
  const [itemDropdownRect, setItemDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const [pendingTagLabels, setPendingTagLabels] = useState<string[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { options, loading } = useTagOptions(open, apiUrl, tenantId, propertyId);
  const tenantItems = useTenantSettingsStore(state => state.items);

  useEffect(() => {
    if (!open) return;
    setPhotos([]);
    setItemDropdownOpen(null);
    setItemSearch({});
    if (initialValues) {
      setText(initialValues.text);
      setItems(
        initialValues.items.length > 0
          ? initialValues.items.map(i => ({ id: i.id || `${Date.now()}`, name: i.name, quantity: i.quantity, price: i.price }))
          : [{ id: `${Date.now()}`, name: '', quantity: '', price: '' }],
      );
      const labels = initialValues.tags.split(',').map(s => s.trim()).filter(Boolean);
      setPendingTagLabels(labels.length > 0 ? labels : null);
      setSelectedTags([]);
    } else {
      setText('');
      setSelectedTags([]);
      setItems([{ id: `${Date.now()}`, name: '', quantity: '', price: '' }]);
      setPendingTagLabels(null);
    }
  }, [open]);

  useEffect(() => {
    if (!pendingTagLabels || options.length === 0) return;
    const lower = pendingTagLabels.map(l => l.toLowerCase());
    const matched = options.filter(o => lower.includes(o.label.toLowerCase()));
    setSelectedTags(matched);
    if (!loading) setPendingTagLabels(null);
  }, [options, pendingTagLabels, loading]);

  if (!open) return null;

  const addItemRow = () =>
    setItems(prev => [...prev, { id: `${Date.now()}-${prev.length}`, name: '', quantity: '', price: '' }]);

  const updateItem = (index: number, field: keyof GoalTaskItemRow, value: string) =>
    setItems(prev => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  const removeItem = (index: number) =>
    setItems(prev => prev.filter((_, i) => i !== index));

  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list?.length) return;
    setPhotos((prev) => [...prev, ...Array.from(list)]);
    e.target.value = '';
  };

  const handleSave = async () => {
    if (!text.trim() || selectedTags.length === 0) return;
    await Promise.resolve(
      onSave({
        text: text.trim(),
        tags: selectedTags.map(t => t.label).join(', '),
        photos,
        items: items.map(({ name, quantity, price }) => ({ name: name.trim(), quantity: quantity.trim(), price: price.trim() })),
      }),
    );
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg bg-white shadow-xl border-t-4 border-blue-600"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="goals-add-task-title"
      >
        <div className="shrink-0 border-b px-4 py-3 text-center">
          <h2 id="goals-add-task-title" className="text-base font-semibold text-gray-900">{initialValues?.id ? 'Edit Task' : 'Add Task'}</h2>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Text <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your text here..."
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Tags <span className="text-red-600">*</span>
            </label>
            <TagPicker
              selected={selectedTags}
              onChange={setSelectedTags}
              options={options}
              loading={loading}
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Photos</p>
            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhotos} />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded border border-blue-500 bg-white py-2.5 text-sm font-semibold uppercase tracking-wide text-blue-600 hover:bg-blue-50"
            >
              ADD PHOTOS
            </button>
            {photos.length > 0 && (
              <p className="mt-1 text-xs text-gray-500">{photos.length} file(s) selected</p>
            )}
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Items</p>
              <button type="button" onClick={addItemRow} className="text-blue-500 text-xs hover:underline">+ Add Item</button>
            </div>
            <div className="border rounded-lg overflow-visible">
              <div className="bg-gray-50 px-3 py-2 border-b">
                <div className="grid grid-cols-3 gap-2 text-xs font-medium text-gray-700">
                  <span>Item</span>
                  <span>Quantity</span>
                  <span>Unit Price</span>
                </div>
              </div>
              {items.map((row, index) => (
                <div key={row.id} className="p-3 grid grid-cols-3 gap-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search items…"
                      value={itemDropdownOpen === index ? (itemSearch[index] ?? row.name) : row.name}
                      onFocus={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setItemDropdownRect({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
                        setItemDropdownOpen(index);
                        setItemSearch(prev => ({ ...prev, [index]: '' }));
                      }}
                      onChange={(e) => setItemSearch(prev => ({ ...prev, [index]: e.target.value }))}
                      onBlur={() => setTimeout(() => setItemDropdownOpen(null), 150)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    {itemDropdownOpen === index && itemDropdownRect && (
                      <ul
                        style={{ position: 'fixed', top: itemDropdownRect.top + 4, left: itemDropdownRect.left, width: itemDropdownRect.width, zIndex: 9999 }}
                        className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto text-sm"
                      >
                        {tenantItems
                          .filter(t => t.name.toLowerCase().includes((itemSearch[index] ?? '').toLowerCase()))
                          .map(t => (
                            <li
                              key={t.id}
                              onMouseDown={() => {
                                updateItem(index, 'name', t.name);
                                updateItem(index, 'price', String(t.price));
                                setItemDropdownOpen(null);
                              }}
                              className="px-3 py-2 cursor-pointer hover:bg-blue-50 hover:text-blue-700 flex justify-between"
                            >
                              <span>{t.name}</span>
                              <span className="text-gray-400">${Number(t.price).toFixed(2)}</span>
                            </li>
                          ))
                        }
                        {tenantItems.filter(t => t.name.toLowerCase().includes((itemSearch[index] ?? '').toLowerCase())).length === 0 && (
                          <li className="px-3 py-2 text-gray-400 italic">No items found</li>
                        )}
                      </ul>
                    )}
                  </div>
                  <input
                    type="number"
                    placeholder="Quantity"
                    value={row.quantity}
                    onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Unit Price"
                      value={row.price}
                      onChange={(e) => updateItem(index, 'price', e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button type="button" onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700 text-lg leading-none shrink-0">×</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-3 gap-2 border-t border-gray-200 p-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={!text.trim() || selectedTags.length === 0}
            className="rounded py-2.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
          >
            SAVE
          </button>
          <button type="button" onClick={onClose} className="rounded py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600">
            CANCEL
          </button>
          <button
            type="button"
            onClick={onDelete ?? onClose}
            className="rounded py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700"
          >
            DELETE
          </button>
        </div>
      </div>
    </div>
  );
}

interface GoalsAddGoalModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: { text: string; tags: string }) => void;
  apiUrl?: string;
  tenantId?: string;
  propertyId?: string;
}

export function GoalsAddGoalModal({ open, onClose, onSave, apiUrl, tenantId, propertyId }: GoalsAddGoalModalProps) {
  const [text, setText] = useState('');
  const [selectedTags, setSelectedTags] = useState<TagOption[]>([]);
  const { options, loading } = useTagOptions(open, apiUrl, tenantId, propertyId);

  useEffect(() => {
    if (!open) return;
    setText('');
    setSelectedTags([]);
  }, [open]);

  if (!open) return null;

  const handleSave = () => {
    if (!text.trim() || selectedTags.length === 0) return;
    onSave({ text: text.trim(), tags: selectedTags.map(t => t.label).join(', ') });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-lg bg-white shadow-xl border-t-4 border-blue-600"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="goals-add-goal-title"
      >
        <div className="border-b px-4 py-3 text-center">
          <h2 id="goals-add-goal-title" className="text-base font-semibold text-gray-900">Add Goal</h2>
        </div>
        <div className="px-4 py-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Text <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your text here..."
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Tags <span className="text-red-600">*</span>
            </label>
            <TagPicker
              selected={selectedTags}
              onChange={setSelectedTags}
              options={options}
              loading={loading}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 border-t border-gray-200 p-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={!text.trim() || selectedTags.length === 0}
            className="rounded py-2.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
          >
            SAVE
          </button>
          <button type="button" onClick={onClose} className="rounded py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600">
            CANCEL
          </button>
          <button type="button" onClick={onClose} className="rounded py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700">
            DELETE
          </button>
        </div>
      </div>
    </div>
  );
}
