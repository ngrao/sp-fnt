/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useQuoteForm, Item, Extra, JobTypeSolution } from "../components/QuotesFormContext";
import { useTenantSettingsStore, TenantItem, TenantExtra } from "@/shared/store/useTenantSettingsStore";

function digitsOnly(v: string) {
  return (v || "").replace(/\D+/g, "");
}

function calcCost(unitPrice: string, hours: string) {
  const u = Number(digitsOnly(unitPrice));
  const h = Number(digitsOnly(hours));
  if (!Number.isFinite(u) || !Number.isFinite(h)) return "";
  return String(u * h);
}

function SolutionCard({
  index,
  solution,
  errors,
  onUpdate,
  onUpdateItems,
  onUpdateExtras,
  onRemove,
  tenantItems,
  tenantExtras,
}: {
  index: number;
  solution: JobTypeSolution;
  errors: any;
  onUpdate: (patch: Partial<JobTypeSolution>) => void;
  onUpdateItems: (updater: (prev: Item[]) => Item[]) => void;
  onUpdateExtras: (updater: (prev: Extra[]) => Extra[]) => void;
  onRemove?: () => void;
  tenantItems: TenantItem[];
  tenantExtras: TenantExtra[];
}) {
  const updateItem = (itemIndex: number, patch: Partial<Item>) => {
    onUpdateItems((prev) => prev.map((it, i) => (i === itemIndex ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    onUpdateItems((prev) => [...prev, { name: "", description: "", fixedPrice: false, unitPrice: "", hours: "", cost: "" }]);
  };

  const removeItem = (itemIndex: number) => {
    onUpdateItems((prev) => prev.filter((_, i) => i !== itemIndex));
  };

  const updateExtra = (extraIndex: number, patch: Partial<Extra>) => {
    onUpdateExtras((prev) => prev.map((ex, i) => (i === extraIndex ? { ...ex, ...patch } : ex)));
  };

  const addExtra = () => {
    onUpdateExtras((prev) => [...prev, { name: "", quantity: "1.00" }]);
  };

  const removeExtra = (extraIndex: number) => {
    onUpdateExtras((prev) => prev.filter((_, i) => i !== extraIndex));
  };

  // Item dropdown state
  const [itemDropdownOpen, setItemDropdownOpen] = useState<number | null>(null);
  const [itemSearch, setItemSearch] = useState<Record<number, string>>({});
  const [itemDropdownRect, setItemDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);

  // Extra dropdown state
  const [extraDropdownOpen, setExtraDropdownOpen] = useState<number | null>(null);
  const [extraSearch, setExtraSearch] = useState<Record<number, string>>({});
  const [extraDropdownRect, setExtraDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);

  const itemErrors = errors?.itemErrors || [];
  const extraErrors = errors?.extraErrors || [];

  return (
    <div className="border rounded-md bg-white px-3 py-3 space-y-4 relative">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-gray-800">Solution {index + 1}</div>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-red-600 border border-red-300 hover:bg-red-50 px-2 py-0.5 rounded text-xs"
          >
            Remove
          </button>
        )}
      </div>

      <label className="block text-sm text-gray-700">
        Name <span className="text-red-500">*</span>
        <input
          className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
          placeholder="Name the Solution"
          value={solution.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
        />
        {errors?.solutionName ? <p className="mt-1 text-xs text-red-600">{errors.solutionName}</p> : null}
      </label>

      <label className="block text-sm text-gray-700">
        Method <span className="text-red-500">*</span>
        <textarea
          className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white resize-none"
          rows={2}
          placeholder="Enter"
          value={solution.method}
          onChange={(e) => onUpdate({ method: e.target.value })}
        />
        {errors?.method ? <p className="mt-1 text-xs text-red-600">{errors.method}</p> : null}
      </label>

      <label className="block text-sm text-gray-700">
        Additional details <span className="text-red-500">*</span>
        <textarea
          className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white resize-none"
          rows={2}
          placeholder="Enter"
          value={solution.additionalDetails}
          onChange={(e) => onUpdate({ additionalDetails: e.target.value })}
        />
        {errors?.additionalDetails ? <p className="mt-1 text-xs text-red-600">{errors.additionalDetails}</p> : null}
      </label>

      {/* ITEMS */}
      <div className="space-y-3">
        <div className="text-sm font-semibold text-gray-800">Items *</div>

        {solution.items.map((item, itemIdx) => {
          const ie: any = itemErrors[itemIdx] || {};

          return (
            <div key={itemIdx} className="space-y-2 pb-3 border-b last:border-b-0 last:pb-0 relative">
              {solution.items.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeItem(itemIdx)}
                  className="absolute right-0 top-0 text-red-600 border border-red-300 hover:bg-red-50 px-2 py-0.5 rounded text-xs"
                >
                  X
                </button>
              )}

              {/* Item name — searchable dropdown */}
              <div className="relative">
                <input
                  className="w-full border rounded px-3 py-2 text-sm bg-white"
                  placeholder="Search items…"
                  value={itemDropdownOpen === itemIdx ? (itemSearch[itemIdx] ?? item.name) : item.name}
                  onFocus={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setItemDropdownRect({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
                    setItemDropdownOpen(itemIdx);
                    setItemSearch(prev => ({ ...prev, [itemIdx]: "" }));
                  }}
                  onChange={(e) => setItemSearch(prev => ({ ...prev, [itemIdx]: e.target.value }))}
                  onBlur={() => setTimeout(() => setItemDropdownOpen(null), 150)}
                />
                {itemDropdownOpen === itemIdx && itemDropdownRect && (
                  <ul
                    style={{ position: "fixed", top: itemDropdownRect.top + 4, left: itemDropdownRect.left, width: itemDropdownRect.width, zIndex: 9999 }}
                    className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto text-sm"
                  >
                    {tenantItems
                      .filter(t => t.name.toLowerCase().includes((itemSearch[itemIdx] ?? "").toLowerCase()))
                      .map(t => (
                        <li
                          key={t.id}
                          onMouseDown={() => {
                            const cost = calcCost(String(t.price), item.hours);
                            updateItem(itemIdx, { name: t.name, unitPrice: String(t.price), cost });
                            setItemDropdownOpen(null);
                          }}
                          className="px-3 py-2 cursor-pointer hover:bg-blue-50 hover:text-blue-700 flex justify-between"
                        >
                          <span>{t.name}</span>
                          <span className="text-gray-400">${Number(t.price).toFixed(2)}</span>
                        </li>
                      ))}
                    {tenantItems.filter(t => t.name.toLowerCase().includes((itemSearch[itemIdx] ?? "").toLowerCase())).length === 0 && (
                      <li className="px-3 py-2 text-gray-400 italic">No items found</li>
                    )}
                  </ul>
                )}
              </div>
              {ie.name ? <p className="mt-1 text-[11px] text-red-600">{ie.name}</p> : null}

              <input
                className="w-full border rounded px-3 py-2 text-sm bg-white"
                placeholder="Description"
                value={item.description}
                onChange={(e) => updateItem(itemIdx, { description: e.target.value })}
              />
              {ie.description ? <p className="mt-1 text-[11px] text-red-600">{ie.description}</p> : null}

              <label className="inline-flex items-center gap-2 text-xs text-gray-700">
                <input
                  type="checkbox"
                  className="rounded border-gray-300"
                  checked={item.fixedPrice}
                  onChange={(e) => updateItem(itemIdx, { fixedPrice: e.target.checked })}
                />
                Make this service a fixed price
              </label>

              <div className="flex gap-2 text-xs">
                <div className="flex-1">
                  <div className="mb-1 text-[11px] text-gray-600">Unit price incl. GST *</div>
                  <input
                    className="w-full border rounded px-2 py-1 bg-white"
                    type="text"
                    inputMode="numeric"
                    placeholder="$0.00"
                    value={item.unitPrice}
                    onChange={(e) => {
                      const up = digitsOnly(e.target.value);
                      const cost = calcCost(up, item.hours);
                      updateItem(itemIdx, { unitPrice: up, cost });
                    }}
                  />
                  {ie.unitPrice ? <p className="mt-1 text-[11px] text-red-600">{ie.unitPrice}</p> : null}
                </div>

                <div className="w-20">
                  <div className="mb-1 text-[11px] text-gray-600">Hours *</div>
                  <input
                    className="w-full border rounded px-2 py-1 bg-white"
                    inputMode="numeric"
                    placeholder="0"
                    value={item.hours}
                    onChange={(e) => {
                      const hrs = digitsOnly(e.target.value);
                      const cost = calcCost(item.unitPrice, hrs);
                      updateItem(itemIdx, { hours: hrs, cost });
                    }}
                  />
                  {ie.hours ? <p className="mt-1 text-[11px] text-red-600">{ie.hours}</p> : null}
                </div>

                <div className="w-24">
                  <div className="mb-1 text-[11px] text-gray-600">Cost *</div>
                  <input className="w-full border rounded px-2 py-1 bg-white" placeholder="$0.00" value={item.cost} readOnly />
                  {ie.cost ? <p className="mt-1 text-[11px] text-red-600">{ie.cost}</p> : null}
                </div>
              </div>

              {errors?.items ? <p className="text-xs text-red-600">{errors.items}</p> : null}
            </div>
          );
        })}

        <button type="button" onClick={addItem} className="w-full bg-blue-600 text-white rounded py-2 text-sm">
          Add an item
        </button>
      </div>

      {/* EXTRAS */}
      <div className="space-y-3">
        <div className="text-sm font-semibold text-gray-800">Extras *</div>

        {solution.extras.map((extra, extraIdx) => {
          const ee: any = extraErrors[extraIdx] || {};
          return (
            <div key={extraIdx} className="space-y-2 pb-3 border-b last:border-b-0 last:pb-0 relative">
              {solution.extras.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeExtra(extraIdx)}
                  className="absolute right-0 top-0 text-red-600 border border-red-300 hover:bg-red-50 px-2 py-0.5 rounded text-xs"
                >
                  X
                </button>
              )}

              {/* Extra name — searchable dropdown */}
              <label className="block text-sm text-gray-700">
                Extra name *
                <div className="relative mt-1">
                  <input
                    className="w-full border rounded px-3 py-2 text-sm bg-white"
                    placeholder="Search extras…"
                    value={extraDropdownOpen === extraIdx ? (extraSearch[extraIdx] ?? extra.name) : extra.name}
                    onFocus={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setExtraDropdownRect({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
                      setExtraDropdownOpen(extraIdx);
                      setExtraSearch(prev => ({ ...prev, [extraIdx]: "" }));
                    }}
                    onChange={(e) => setExtraSearch(prev => ({ ...prev, [extraIdx]: e.target.value }))}
                    onBlur={() => setTimeout(() => setExtraDropdownOpen(null), 150)}
                  />
                  {extraDropdownOpen === extraIdx && extraDropdownRect && (
                    <ul
                      style={{ position: "fixed", top: extraDropdownRect.top + 4, left: extraDropdownRect.left, width: extraDropdownRect.width, zIndex: 9999 }}
                      className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto text-sm"
                    >
                      {tenantExtras
                        .filter(e => e.name.toLowerCase().includes((extraSearch[extraIdx] ?? "").toLowerCase()))
                        .map(e => (
                          <li
                            key={e.id}
                            onMouseDown={() => {
                              updateExtra(extraIdx, { name: e.name });
                              setExtraDropdownOpen(null);
                            }}
                            className="px-3 py-2 cursor-pointer hover:bg-blue-50 hover:text-blue-700"
                          >
                            {e.name}
                          </li>
                        ))}
                      {tenantExtras.filter(e => e.name.toLowerCase().includes((extraSearch[extraIdx] ?? "").toLowerCase())).length === 0 && (
                        <li className="px-3 py-2 text-gray-400 italic">No extras found</li>
                      )}
                    </ul>
                  )}
                </div>
                {ee.name ? <p className="mt-1 text-[11px] text-red-600">{ee.name}</p> : null}
              </label>

              <label className="block text-sm text-gray-700">
                Quantity *
                <select
                  className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
                  value={extra.quantity}
                  onChange={(e) => updateExtra(extraIdx, { quantity: e.target.value })}
                >
                  <option value="1.00">1.00</option>
                  <option value="2.00">2.00</option>
                  <option value="3.00">3.00</option>
                </select>
                {ee.quantity ? <p className="mt-1 text-[11px] text-red-600">{ee.quantity}</p> : null}
              </label>

              {errors?.extras ? <p className="text-xs text-red-600">{errors.extras}</p> : null}
            </div>
          );
        })}

        <button type="button" onClick={addExtra} className="w-full bg-blue-600 text-white rounded py-2 text-sm">
          Add an extra
        </button>
      </div>
    </div>
  );
}

export function SolutionsTab() {
  const {
    activeTab,
    solutions,
    addSolution,
    removeSolution,
    updateSolution,
    updateSolutionItems,
    updateSolutionExtras,
    solutionsErrors,
  } = useQuoteForm();

  const tenantItems = useTenantSettingsStore(s => s.items);
  const tenantExtras = useTenantSettingsStore(s => s.extras);

  if (activeTab !== "solutions") return null;

  return (
    <div className="flex-1 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-gray-800">Solutions ({solutions.length})</div>
      </div>

      <div className="space-y-3 max-h-[60vh] overflow-y-auto">
        {solutions.map((solution, index) => (
          <SolutionCard
            key={index}
            index={index}
            solution={solution}
            errors={solutionsErrors.perSolution?.[index] || {}}
            onUpdate={(patch) => updateSolution(index, patch)}
            onUpdateItems={(updater) => updateSolutionItems(index, updater)}
            onUpdateExtras={(updater) => updateSolutionExtras(index, updater)}
            onRemove={solutions.length > 1 ? () => removeSolution(index) : undefined}
            tenantItems={tenantItems}
            tenantExtras={tenantExtras}
          />
        ))}
      </div>

      {/* <button type="button" onClick={addSolution} className="w-full bg-blue-600 text-white rounded py-2 text-sm">
        + Add Solution
      </button> */}
    </div>
  );
}
