"use client";

import { useState, useCallback } from "react";
import { CalendarUI } from "@/features/invoices/components/Calendar";
import { Loader2 } from "lucide-react";

type QuoteStatRow = {
  address: string;
  service: string;
  approved: number;
  rejected: number;
  draft: number;
  problems: number;
  solutions: number;
};

export function QuoteStatistics({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [rows, setRows] = useState<QuoteStatRow[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ tenantId });
      if (dateFrom) params.set("startDate", dateFrom.toISOString());
      if (dateTo) {
        const e = new Date(dateTo);
        e.setHours(23, 59, 59, 999);
        params.set("endDate", e.toISOString());
      }
      const res = await fetch(`${apiUrl}/quotes/quote-statistics?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tenantId, dateFrom, dateTo]);

  const total = {
    approved: rows.reduce((s, r) => s + r.approved, 0),
    rejected: rows.reduce((s, r) => s + r.rejected, 0),
    draft: rows.reduce((s, r) => s + r.draft, 0),
    problems: rows.reduce((s, r) => s + r.problems, 0),
    solutions: rows.reduce((s, r) => s + r.solutions, 0),
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Quote Statistics</h2>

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

        <div className="flex items-end">
          <button
            type="button"
            onClick={fetchReport}
            disabled={loading || !tenantId}
            className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? <span className="flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin" />Loading…</span>
              : "Run Report"}
          </button>
        </div>
      </div>

      {/* Table */}
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Address</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Service</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Approved</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Rejected</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Draft</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Problems</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Solutions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {rows.map((row, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-800 max-w-xs">
                    <p className="truncate">{row.address}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{row.service}</td>
                  <td className="px-4 py-3 text-center">
                    {row.approved > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-green-100 text-green-700 text-xs font-semibold">{row.approved}</span>
                      : <span className="text-xs text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.rejected > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-100 text-red-600 text-xs font-semibold">{row.rejected}</span>
                      : <span className="text-xs text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.draft > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">{row.draft}</span>
                      : <span className="text-xs text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.problems > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">{row.problems}</span>
                      : <span className="text-xs text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.solutions > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">{row.solutions}</span>
                      : <span className="text-xs text-gray-300">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50 font-medium text-sm">
              <tr>
                <td className="px-4 py-2 text-gray-700">{rows.length} row{rows.length !== 1 ? "s" : ""}</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2 text-center text-green-700">{total.approved}</td>
                <td className="px-4 py-2 text-center text-red-600">{total.rejected}</td>
                <td className="px-4 py-2 text-center text-gray-600">{total.draft}</td>
                <td className="px-4 py-2 text-center text-amber-700">{total.problems}</td>
                <td className="px-4 py-2 text-center text-blue-700">{total.solutions}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {rows.length === 0 && !loading && (
        <p className="text-sm text-gray-400 text-center py-8">Run the report to see quote statistics.</p>
      )}
    </div>
  );
}
