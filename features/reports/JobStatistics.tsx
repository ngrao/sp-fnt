"use client";

import { useState, useEffect, useCallback } from "react";
import { CalendarUI } from "@/features/invoices/components/Calendar";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";

type Team = { id: string; name: string };

type JobStatRow = {
  address: string;
  service: string;
  minTime: number;
  maxTime: number;
  avgTime: number;
  avgRecommendedTime: number;
  timesCompleted: number;
  hasContact: boolean;
};

function fmtMins(mins: number) {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function JobStatistics({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const [teams, setTeams] = useState<Team[]>([]);
  const [teamId, setTeamId] = useState("");
  const today = new Date();
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();

  const [rows, setRows] = useState<JobStatRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [teamsLoading, setTeamsLoading] = useState(false);

  // Load teams once
  useEffect(() => {
    if (!tenantId) return;
    setTeamsLoading(true);
    fetch(`${apiUrl}/teams?tenantId=${tenantId}`)
      .then(r => r.ok ? r.json() : [])
      .then(data => setTeams(Array.isArray(data) ? data : []))
      .catch(() => setTeams([]))
      .finally(() => setTeamsLoading(false));
  }, [tenantId]);

  const fetchReport = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ tenantId });
      if (teamId) params.set("teamId", teamId);
      if (dateFrom) params.set("startDate", dateFrom.toISOString());
      if (dateTo) {
        const e = new Date(dateTo);
        e.setHours(23, 59, 59, 999);
        params.set("endDate", e.toISOString());
      }
      const res = await fetch(`${apiUrl}/jobs/job-statistics?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tenantId, teamId, dateFrom, dateTo]);

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Job Statistics</h2>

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

        {/* Team */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Team</label>
          <select
            value={teamId}
            onChange={e => setTeamId(e.target.value)}
            disabled={teamsLoading || !tenantId}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white"
          >
            <option value="">All Teams</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>

        {/* Run button */}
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
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Min Time</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Max Time</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Avg Time</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Avg Rec. Time</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Times Completed</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wide">Has Contact</th>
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
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                      {fmtMins(row.minTime)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-medium">
                      {fmtMins(row.maxTime)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-xs font-medium">
                      {fmtMins(row.avgTime)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">
                      {fmtMins(row.avgRecommendedTime)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                      {row.timesCompleted}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.hasContact
                      ? <CheckCircle2 size={16} className="text-green-500 mx-auto" />
                      : <XCircle size={16} className="text-gray-300 mx-auto" />}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50 font-medium text-sm">
              <tr>
                <td className="px-4 py-2 text-gray-700">{rows.length} job{rows.length !== 1 ? "s" : ""}</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2" />
                <td className="px-4 py-2" />
                <td className="px-4 py-2" />
                <td className="px-4 py-2" />
                <td className="px-4 py-2 text-center text-gray-700">
                  {rows.reduce((s, r) => s + r.timesCompleted, 0)}
                </td>
                <td className="px-4 py-2 text-center text-gray-500 text-xs">
                  {rows.filter(r => r.hasContact).length} / {rows.length}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {rows.length === 0 && !loading && (
        <p className="text-sm text-gray-400 text-center py-8">Run the report to see job statistics.</p>
      )}
    </div>
  );
}
