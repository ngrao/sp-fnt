"use client";

import { useState, useEffect, useCallback } from "react";
import { CalendarUI } from "@/features/invoices/components/Calendar";
import { PieChart as RechartsPie, Pie, Cell, Legend, ResponsiveContainer, Tooltip } from "recharts";

type StatusFilter = "all" | "all_deleted" | "deleted" | "not_invoiced" | "invoiced";
type DisplayMode = "count" | "price";

type TenantItem    = { id: string; name: string };
type TenantService = { id: string; name: string };

type ReportResult = {
  chartData:  { name: string; value: number }[];
  tableRows:  { key: string; serviceType: string; itemName: string; qty: number; price: number }[];
  totalQty:   number;
  totalPrice: number;
};

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"];
const fmt = (n: number) => `$${n.toFixed(2)}`;

export function SalesReport({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const [dateFrom,         setDateFrom]         = useState<Date | undefined>(undefined);
  const [dateTo,           setDateTo]           = useState<Date | undefined>(undefined);
  const [statusFilter,     setStatusFilter]     = useState<StatusFilter>("all");
  const [itemSelection,    setItemSelection]    = useState("__all_combined__");
  const [serviceSelection, setServiceSelection] = useState("__all_individual__");
  const [displayMode,      setDisplayMode]      = useState<DisplayMode>("count");

  const [items,    setItems]    = useState<TenantItem[]>([]);
  const [services, setServices] = useState<TenantService[]>([]);
  const [loading,  setLoading]  = useState(false);

  const [result,        setResult]        = useState<ReportResult | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Load tenant items & services once
  useEffect(() => {
    if (!tenantId) { setItems([]); setServices([]); return; }
    const load = async () => {
      setLoading(true);
      try {
        const [ir, sr] = await Promise.all([
          fetch(`${apiUrl}/tenants/${tenantId}/tenant-items`),
          fetch(`${apiUrl}/tenants/${tenantId}/services`),
        ]);
        setItems(ir.ok ? await ir.json() : []);
        setServices(sr.ok ? await sr.json() : []);
      } catch { setItems([]); setServices([]); }
      finally { setLoading(false); }
    };
    load();
  }, [tenantId]);

  const fetchReport = useCallback(async () => {
    if (!tenantId) return;
    setReportLoading(true);
    try {
      const filters: Record<string, string[]> = {};

      if (dateFrom) filters.startDate = [dateFrom.toISOString()];
      if (dateTo) { const e = new Date(dateTo); e.setHours(23, 59, 59, 999); filters.endDate = [e.toISOString()]; }

      if      (statusFilter === "deleted")      filters.status          = ["cancelled"];
      else if (statusFilter === "all_deleted")  filters.includeInactive = ["true"];
      else if (statusFilter === "invoiced")     filters.status          = ["completed"];
      else if (statusFilter === "not_invoiced") filters.status          = ["scheduled", "in-progress"];

      if (serviceSelection !== "__all_combined__" && serviceSelection !== "__all_individual__") {
        const n = services.find(s => s.id === serviceSelection)?.name;
        if (n) filters.serviceType = [n];
      }
      if (itemSelection !== "__all_combined__" && itemSelection !== "__all_individual__") {
        const n = items.find(i => i.id === itemSelection)?.name;
        if (n) filters.itemNames = [n];
      }

      const serviceMode = serviceSelection === "__all_combined__" ? "combined" : "individual";
      const itemMode    = itemSelection    === "__all_combined__" ? "combined" : "individual";

      const res = await fetch(`${apiUrl}/jobs/visits-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, filters, serviceMode, itemMode, displayMode }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch {
      setResult(null);
    } finally {
      setReportLoading(false);
    }
  }, [tenantId, dateFrom, dateTo, statusFilter, serviceSelection, itemSelection, services, items, displayMode]);

  // Derived display flags (for table columns)
  const serviceMode = serviceSelection === "__all_combined__" ? "combined" : "individual";
  const itemMode    = itemSelection    === "__all_combined__" ? "combined" : "individual";
  const showService = serviceMode === "individual";
  const showItem    = itemMode    === "individual";
  const showCount   = displayMode === "count";
  const showPrice   = displayMode === "price";
  const labelCols   = (showService ? 1 : 0) + (showItem ? 1 : 0) || 1;

  const chartTitle =
    serviceMode === "combined" && itemMode === "combined" ? "Total" :
    serviceMode === "combined" ? "By Item" :
    itemMode    === "combined" ? "By Service" : "By Service & Item";

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Sales Report</h2>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <div className="flex items-end gap-2 flex-wrap">
            <CalendarUI label="From" placeholder="dd/mm/yyyy" defaultValue={dateFrom}
              updateDateValue={(d: Date | undefined) => d && setDateFrom(d)} />
            <span className="text-gray-400 pb-2 text-xs">to</span>
            <CalendarUI label="To" placeholder="dd/mm/yyyy" defaultValue={dateTo}
              updateDateValue={(d: Date | undefined) => d && setDateTo(d)} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
            <option value="all">All</option>
            <option value="all_deleted">All + Deleted</option>
            <option value="deleted">Deleted</option>
            <option value="not_invoiced">Not Invoiced</option>
            <option value="invoiced">Invoiced</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Items</label>
          <select value={itemSelection} onChange={e => setItemSelection(e.target.value)}
            disabled={loading || !tenantId}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
            <option value="__all_combined__">All Combined</option>
            <option value="__all_individual__">All Individual</option>
            {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
          <select value={serviceSelection} onChange={e => setServiceSelection(e.target.value)}
            disabled={loading || !tenantId}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
            <option value="__all_combined__">All Combined</option>
            <option value="__all_individual__">All Individual</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Display as</label>
          <div className="flex gap-4 pt-1">
            {(["count", "price"] as const).map(m => (
              <label key={m} className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                <input type="radio" name="displayMode" value={m}
                  checked={displayMode === m} onChange={() => setDisplayMode(m)} />
                {m === "count" ? "Count" : "Price ($)"}
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-end">
          <button type="button" onClick={fetchReport}
            disabled={reportLoading || !tenantId}
            className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50">
            {reportLoading ? "Loading…" : "Run Report"}
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (result.chartData.length > 0 || result.tableRows.length > 0) && (
        <div className="space-y-6">
          {/* Pie chart */}
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              {chartTitle} — {displayMode === "price" ? "Total Price" : "Total Count"}
            </h3>
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={result.chartData}
                    cx="50%" cy="50%"
                    innerRadius={60} outerRadius={110}
                    paddingAngle={2}
                    dataKey="value" nameKey="name"
                    labelLine={{ stroke: "#9ca3af", strokeWidth: 1 }}
                    label={({ name, percent, x, y, midAngle }) => {
                      if (percent == null || midAngle == null || percent < 0.03) return null;
                      const rad = Math.PI / 180;
                      const cos = Math.cos(-rad * midAngle);
                      const sin = Math.sin(-rad * midAngle);
                      return (
                        <text
                          x={(x ?? 0) + 4 * cos} y={(y ?? 0) + 4 * sin}
                          textAnchor={cos >= 0 ? "start" : "end"}
                          dominantBaseline="central"
                          style={{ fontSize: 11, fontWeight: 500, fill: "#374151" }}
                        >
                          {`${name} (${(percent * 100).toFixed(1)}%)`}
                        </text>
                      );
                    }}
                  >
                    {result.chartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip
                    formatter={(v: number | undefined) => [
                      v == null ? 0 : displayMode === "price" ? fmt(v) : v,
                      displayMode === "price" ? "Price" : "Count",
                    ]}
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  />
                  <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                </RechartsPie>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {showService  && <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Service</th>}
                  {showItem     && <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item</th>}
                  {!showService && !showItem && <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Summary</th>}
                  {showCount    && <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Count</th>}
                  {showPrice    && <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Price</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {result.tableRows.map(row => (
                  <tr key={row.key} className="hover:bg-gray-50">
                    {showService  && <td className="px-4 py-2 text-gray-700">{row.serviceType}</td>}
                    {showItem     && <td className="px-4 py-2 text-gray-700">{row.itemName}</td>}
                    {!showService && !showItem && <td className="px-4 py-2 text-gray-700">{row.key}</td>}
                    {showCount    && <td className="px-4 py-2 text-right text-gray-700">{row.qty}</td>}
                    {showPrice    && <td className="px-4 py-2 text-right text-gray-700">{fmt(row.price)}</td>}
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 font-medium">
                <tr>
                  <td colSpan={labelCols} className="px-4 py-2 text-gray-800">Total</td>
                  {showCount && <td className="px-4 py-2 text-right text-gray-800">{result.totalQty}</td>}
                  {showPrice && <td className="px-4 py-2 text-right text-gray-800">{fmt(result.totalPrice)}</td>}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {!result && !reportLoading && (
        <p className="text-sm text-gray-400 text-center py-8">Run the report to see results.</p>
      )}
    </div>
  );
}
