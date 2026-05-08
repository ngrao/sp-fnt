"use client";

import { useState, useCallback } from "react";
import { CalendarUI } from "@/features/invoices/components/Calendar";
import { Users, Loader2 } from "lucide-react";

type FilterMode = "all" | "current";

type TeamStat = {
  name: string;
  shiftCount: number;
  roles: { name: string; count: number }[];
};

type EmployeeStatRow = {
  employeeId: string;
  employeeName: string;
  email: string;
  role: string;
  teams: TeamStat[];
  sickLeaveCount: number;
  holidayLeaveCount: number;
  totalShifts: number;
};

export function EmployeeStatistics({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const [dateFrom,   setDateFrom]   = useState<Date | undefined>(undefined);
  const [dateTo,     setDateTo]     = useState<Date | undefined>(undefined);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [rows,       setRows]       = useState<EmployeeStatRow[]>([]);
  const [loading,    setLoading]    = useState(false);

  const fetchStats = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ tenantId, filter: filterMode });
      if (dateFrom) params.set("startDate", dateFrom.toISOString());
      if (dateTo)   { const e = new Date(dateTo); e.setHours(23,59,59,999); params.set("endDate", e.toISOString()); }

      const res = await fetch(`${apiUrl}/rosters/employee-stats?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tenantId, dateFrom, dateTo, filterMode]);

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Employee Statistics</h2>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
        {/* Date range */}
        <div className="sm:col-span-2 lg:col-span-1">
          <div className="flex items-end gap-2 flex-wrap">
            <CalendarUI label="From" placeholder="dd/mm/yyyy" defaultValue={dateFrom}
              updateDateValue={(d: Date | undefined) => d && setDateFrom(d)} />
            <span className="text-gray-400 pb-2 text-xs">to</span>
            <CalendarUI label="To" placeholder="dd/mm/yyyy" defaultValue={dateTo}
              updateDateValue={(d: Date | undefined) => d && setDateTo(d)} />
          </div>
        </div>

        {/* Filter mode */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Show</label>
          <select value={filterMode} onChange={e => setFilterMode(e.target.value as FilterMode)}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white">
            <option value="all">Show All</option>
            <option value="current">Show Current (with shifts)</option>
          </select>
        </div>

        {/* Run button */}
        <div className="flex items-end">
          <button type="button" onClick={fetchStats}
            disabled={loading || !tenantId}
            className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50">
            {loading ? <span className="flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin" />Loading…</span> : "Run Report"}
          </button>
        </div>
      </div>

      {/* Table */}
      {rows.length > 0 && (
        <div className="rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto overflow-y-auto max-h-[500px]">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-200">Employee</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-200">Teams & Roles</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-200">Sick Leave</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-200">Holiday Leave</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-200">Total Shifts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white overflow-y-auto">
              {rows.map(row => (
                <tr key={row.employeeId} className="hover:bg-gray-50">
                  {/* Employee */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                        <Users size={14} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{row.employeeName}</p>
                        {row.email && <p className="text-xs text-gray-400">{row.email}</p>}
                        {row.role  && <p className="text-xs text-gray-400">{row.role}</p>}
                      </div>
                    </div>
                  </td>

                  {/* Teams & Roles */}
                  <td className="px-4 py-3">
                    {row.teams.length === 0 ? (
                      <span className="text-xs text-gray-300">—</span>
                    ) : (
                      <div className="space-y-1.5">
                        {row.teams.map(t => (
                          <div key={t.name}>
                            <span className="text-xs font-semibold text-gray-700">{t.name}</span>
                            <span className="ml-1.5 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">{t.shiftCount}</span>
                            <div className="flex flex-wrap gap-1 mt-0.5 ml-1">
                              {t.roles.map(r => (
                                <span key={r.name} className="text-[10px] text-gray-500">
                                  {r.name} ({r.count})
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>

                  {/* Sick leave */}
                  <td className="px-4 py-3 text-center">
                    {row.sickLeaveCount > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-100 text-red-600 text-xs font-semibold">{row.sickLeaveCount}</span>
                      : <span className="text-xs text-gray-300">—</span>
                    }
                  </td>

                  {/* Holiday leave */}
                  <td className="px-4 py-3 text-center">
                    {row.holidayLeaveCount > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-600 text-xs font-semibold">{row.holidayLeaveCount}</span>
                      : <span className="text-xs text-gray-300">—</span>
                    }
                  </td>

                  {/* Total shifts */}
                  <td className="px-4 py-3 text-center">
                    {row.totalShifts > 0
                      ? <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-green-100 text-green-700 text-xs font-semibold">{row.totalShifts}</span>
                      : <span className="text-xs text-gray-300">0</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50 font-medium text-sm">
              <tr>
                <td className="px-4 py-2 text-gray-700">{rows.length} employee{rows.length !== 1 ? "s" : ""}</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2 text-center text-gray-700">{rows.reduce((s, r) => s + r.sickLeaveCount, 0)}</td>
                <td className="px-4 py-2 text-center text-gray-700">{rows.reduce((s, r) => s + r.holidayLeaveCount, 0)}</td>
                <td className="px-4 py-2 text-center text-gray-700">{rows.reduce((s, r) => s + r.totalShifts, 0)}</td>
              </tr>
            </tfoot>
          </table>
          </div>
        </div>
      )}

      {rows.length === 0 && !loading && (
        <p className="text-sm text-gray-400 text-center py-8">Run the report to see employee statistics.</p>
      )}
    </div>
  );
}
