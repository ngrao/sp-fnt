'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BarChart2, TrendingUp, Users, Briefcase, FileText, Loader2, Search } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';
import LeftSidebar from '@/shared/components/LeftSidebar';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import { useUserStore } from '@/shared/store/useUserStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface TenantStat {
  id: string;
  name: string;
  companyName: string | null;
  plan: string;
  status: string;
  trialEndsAt: string | null;
  stripeSubId: string | null;
  createdAt: string;
  hasPromocode: boolean;
  jobs: number;
  quotes: number;
  invoices: number;
  employees: number;
  users: number;
}

interface ReportData {
  tenants: TenantStat[];
  planDist: Record<string, number>;
  monthlyCounts: { month: string; count: number }[];
}

const PLAN_COLORS: Record<string, string> = {
  trial:    '#f59e0b',
  starter:  '#3b82f6',
  pro:      '#8b5cf6',
  business: '#6366f1',
  free:     '#9ca3af',
};

const PIE_COLORS = ['#3b82f6', '#8b5cf6', '#f59e0b', '#6366f1', '#10b981', '#9ca3af'];

const STATUS_DOT: Record<string, string> = {
  Active:    'bg-green-400',
  Inactive:  'bg-gray-400',
  Trial:     'bg-yellow-400',
  Suspended: 'bg-red-400',
};

function ReportsContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get('tenantId');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accessToken = useUserStore(s => s.accessToken);

  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'jobs' | 'quotes' | 'invoices' | 'employees' | 'users' | 'createdAt'>('jobs');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/tenants/reports/summary`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) return;
        const json = await res.json();
        setData(json);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [accessToken]);

  const tenants = data?.tenants ?? [];
  const monthlyCounts = data?.monthlyCounts ?? [];
  const planDist = data?.planDist ?? {};

  const planChartData = Object.entries(planDist).map(([plan, count]) => ({
    plan: plan.charAt(0).toUpperCase() + plan.slice(1),
    count,
    fill: PLAN_COLORS[plan.toLowerCase()] ?? '#9ca3af',
  }));

  const totalJobs      = tenants.reduce((s, t) => s + t.jobs, 0);
  const totalQuotes    = tenants.reduce((s, t) => s + t.quotes, 0);
  const totalInvoices  = tenants.reduce((s, t) => s + t.invoices, 0);
  const totalEmployees = tenants.reduce((s, t) => s + t.employees, 0);

  const filtered = tenants
    .filter(t => {
      const q = search.toLowerCase();
      return !q ||
        (t.companyName || t.name).toLowerCase().includes(q) ||
        t.plan.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const va = sortBy === 'createdAt' ? new Date(a.createdAt).getTime() : a[sortBy];
      const vb = sortBy === 'createdAt' ? new Date(b.createdAt).getTime() : b[sortBy];
      return sortDir === 'desc' ? (vb as number) - (va as number) : (va as number) - (vb as number);
    });

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortBy(col); setSortDir('desc'); }
  };

  const SortIcon = ({ col }: { col: typeof sortBy }) =>
    sortBy === col ? (
      <span className="ml-0.5 text-blue-400">{sortDir === 'desc' ? '↓' : '↑'}</span>
    ) : (
      <span className="ml-0.5 text-gray-300">↕</span>
    );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="reports"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />

      <div className={`flex-1 flex flex-col min-h-0 transition-all duration-300 ${
        sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : 'ml-64'
      }`}>
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Reports"
          subtitle="Tenant activity & growth overview"
        />

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">

            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Total Jobs',      value: totalJobs,      icon: Briefcase,  color: 'text-blue-500',   bg: 'bg-blue-50' },
                { label: 'Total Quotes',    value: totalQuotes,    icon: FileText,   color: 'text-purple-500', bg: 'bg-purple-50' },
                { label: 'Total Invoices',  value: totalInvoices,  icon: BarChart2,  color: 'text-indigo-500', bg: 'bg-indigo-50' },
                { label: 'Total Employees', value: totalEmployees, icon: Users,      color: 'text-green-500',  bg: 'bg-green-50' },
              ].map(card => (
                <div key={card.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-4">
                  <div className={`${card.bg} rounded-xl p-3`}>
                    <card.icon size={18} className={card.color} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">{card.label}</p>
                    {loading
                      ? <div className="h-7 w-12 bg-gray-100 rounded animate-pulse mt-1" />
                      : <p className="text-2xl font-bold text-gray-800">{card.value.toLocaleString()}</p>
                    }
                  </div>
                </div>
              ))}
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

              {/* Monthly signups */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp size={15} className="text-blue-500" />
                  <h2 className="text-sm font-semibold text-gray-700">New Tenants (Last 12 Months)</h2>
                </div>
                {loading ? (
                  <div className="h-48 flex items-center justify-center">
                    <Loader2 size={20} className="animate-spin text-gray-300" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={monthlyCounts} barSize={20}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }}
                        cursor={{ fill: '#f9fafb' }}
                      />
                      <Bar dataKey="count" name="Signups" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Plan distribution */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <BarChart2 size={15} className="text-purple-500" />
                  <h2 className="text-sm font-semibold text-gray-700">Plan Distribution</h2>
                </div>
                {loading ? (
                  <div className="h-48 flex items-center justify-center">
                    <Loader2 size={20} className="animate-spin text-gray-300" />
                  </div>
                ) : planChartData.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-16">No data</p>
                ) : (
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={planChartData}
                        dataKey="count"
                        nameKey="plan"
                        cx="50%"
                        cy="50%"
                        outerRadius={65}
                        innerRadius={35}
                        paddingAngle={3}
                      >
                        {planChartData.map((entry, i) => (
                          <Cell key={entry.plan} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
                      <Legend
                        iconType="circle"
                        iconSize={8}
                        formatter={(v) => <span style={{ fontSize: 11, color: '#6b7280' }}>{v}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Per-tenant activity chart */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase size={15} className="text-indigo-500" />
                <h2 className="text-sm font-semibold text-gray-700">Activity by Tenant (Top 10)</h2>
              </div>
              {loading ? (
                <div className="h-48 flex items-center justify-center">
                  <Loader2 size={20} className="animate-spin text-gray-300" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={[...tenants]
                      .sort((a, b) => (b.jobs + b.quotes + b.invoices) - (a.jobs + a.quotes + a.invoices))
                      .slice(0, 10)
                      .map(t => ({
                        name: (t.companyName || t.name).slice(0, 14),
                        Jobs: t.jobs,
                        Quotes: t.quotes,
                        Invoices: t.invoices,
                      }))}
                    barSize={10}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
                    <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ fontSize: 11, color: '#6b7280' }}>{v}</span>} />
                    <Bar dataKey="Jobs"     fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Quotes"   fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Invoices" fill="#6366f1" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Detailed table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 flex-wrap">
                <Users size={15} className="text-blue-500" />
                <h2 className="text-sm font-semibold text-gray-700">Tenant Breakdown</h2>
                {loading
                  ? <Loader2 size={13} className="animate-spin text-gray-400" />
                  : <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{filtered.length}</span>
                }
                <div className="relative ml-auto min-w-48">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search tenants…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
              </div>

              {!loading && filtered.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-10">No tenants found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Company</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Plan</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Status</th>
                        <th
                          onClick={() => handleSort('jobs')}
                          className="text-right px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide cursor-pointer hover:text-gray-600"
                        >Jobs <SortIcon col="jobs" /></th>
                        <th
                          onClick={() => handleSort('quotes')}
                          className="text-right px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide cursor-pointer hover:text-gray-600"
                        >Quotes <SortIcon col="quotes" /></th>
                        <th
                          onClick={() => handleSort('invoices')}
                          className="text-right px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide cursor-pointer hover:text-gray-600"
                        >Invoices <SortIcon col="invoices" /></th>
                        <th
                          onClick={() => handleSort('employees')}
                          className="text-right px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide cursor-pointer hover:text-gray-600"
                        >Employees <SortIcon col="employees" /></th>
                        <th
                          onClick={() => handleSort('users')}
                          className="text-right px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide cursor-pointer hover:text-gray-600"
                        >Users <SortIcon col="users" /></th>
                        <th
                          onClick={() => handleSort('createdAt')}
                          className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide cursor-pointer hover:text-gray-600"
                        >Joined <SortIcon col="createdAt" /></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filtered.map(t => (
                        <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-5 py-3">
                            <p className="font-medium text-gray-800 truncate max-w-[180px]">{t.companyName || t.name}</p>
                            {t.companyName && t.name !== t.companyName && (
                              <p className="text-xs text-gray-400 truncate max-w-[180px]">{t.name}</p>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize"
                              style={{
                                background: (PLAN_COLORS[t.plan?.toLowerCase()] ?? '#9ca3af') + '22',
                                color: PLAN_COLORS[t.plan?.toLowerCase()] ?? '#6b7280',
                              }}>
                              {t.plan}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[t.status] ?? 'bg-gray-400'}`} />
                              <span className="text-xs text-gray-600">{t.status}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <StatCell value={t.jobs} max={Math.max(...filtered.map(x => x.jobs), 1)} color="#3b82f6" />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <StatCell value={t.quotes} max={Math.max(...filtered.map(x => x.quotes), 1)} color="#8b5cf6" />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <StatCell value={t.invoices} max={Math.max(...filtered.map(x => x.invoices), 1)} color="#6366f1" />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <StatCell value={t.employees} max={Math.max(...filtered.map(x => x.employees), 1)} color="#10b981" />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <StatCell value={t.users} max={Math.max(...filtered.map(x => x.users), 1)} color="#f59e0b" />
                          </td>
                          <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                            {new Date(t.createdAt).toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

function StatCell({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center justify-end gap-2">
      <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-xs font-medium text-gray-700 w-6 text-right">{value}</span>
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen text-gray-400">Loading…</div>}>
      <ReportsContent />
    </Suspense>
  );
}
