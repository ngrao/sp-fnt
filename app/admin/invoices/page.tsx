'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileSpreadsheet, Search, Loader2, Tag, ExternalLink } from 'lucide-react';
import LeftSidebar from '@/shared/components/LeftSidebar';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import { useUserStore } from '@/shared/store/useUserStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface BillingRecord {
  id: string;
  name: string;
  companyName: string | null;
  email: string | null;
  contactEmail: string | null;
  plan: string;
  status: string;
  trialEndsAt: string | null;
  stripeCustomerId: string | null;
  stripeSubId: string | null;
  createdAt: string;
  promocode: {
    code: string;
    promoType: 'percentage' | 'value';
    value: string;
  } | null;
}

const PLAN_COLORS: Record<string, string> = {
  trial:    'bg-yellow-100 text-yellow-700',
  starter:  'bg-blue-100 text-blue-700',
  pro:      'bg-purple-100 text-purple-700',
  business: 'bg-indigo-100 text-indigo-700',
  free:     'bg-gray-100 text-gray-500',
};

const STATUS_COLORS: Record<string, string> = {
  Active:   'bg-green-100 text-green-700',
  Inactive: 'bg-gray-100 text-gray-500',
  Trial:    'bg-yellow-100 text-yellow-700',
  Suspended:'bg-red-100 text-red-600',
};

function AdminInvoicesContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get('tenantId');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accessToken = useUserStore(s => s.accessToken);

  const [records, setRecords] = useState<BillingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterPlan, setFilterPlan] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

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
    const fetch_ = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/tenants/billing/overview`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        setRecords(Array.isArray(data) ? data : []);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    fetch_();
  }, [accessToken]);

  const plans   = ['all', ...Array.from(new Set(records.map(r => r.plan).filter(Boolean)))];
  const statuses = ['all', ...Array.from(new Set(records.map(r => r.status).filter(Boolean)))];

  const filtered = records.filter(r => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      (r.companyName || r.name || '').toLowerCase().includes(q) ||
      (r.email || r.contactEmail || '').toLowerCase().includes(q) ||
      (r.plan || '').toLowerCase().includes(q) ||
      (r.promocode?.code || '').toLowerCase().includes(q);
    const matchPlan   = filterPlan   === 'all' || r.plan   === filterPlan;
    const matchStatus = filterStatus === 'all' || r.status === filterStatus;
    return matchSearch && matchPlan && matchStatus;
  });

  const fmt = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const isTrialExpired = (r: BillingRecord) =>
    r.trialEndsAt && new Date(r.trialEndsAt) < new Date();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="invoice"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />

      <div className={`flex-1 flex flex-col min-h-0 transition-all duration-300 ${
        sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : 'ml-64'
      }`}>
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Invoices & Billing"
          subtitle="Subscription overview across all contractors"
        />

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-4">

            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Total Tenants',  value: records.length },
                { label: 'Active',         value: records.filter(r => r.status === 'Active').length },
                { label: 'On Trial',       value: records.filter(r => r.plan?.toLowerCase() === 'trial' || r.status?.toLowerCase() === 'trial').length },
                { label: 'With Promocode', value: records.filter(r => r.promocode).length },
              ].map(card => (
                <div key={card.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4">
                  <p className="text-xs text-gray-400 mb-1">{card.label}</p>
                  <p className="text-2xl font-bold text-gray-800">{card.value}</p>
                </div>
              ))}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by company, email, plan, code…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
              <select
                value={filterPlan}
                onChange={e => setFilterPlan(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                {plans.map(p => (
                  <option key={p} value={p}>{p === 'all' ? 'All Plans' : p}</option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                {statuses.map(s => (
                  <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s}</option>
                ))}
              </select>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
                <FileSpreadsheet size={15} className="text-blue-500" />
                <h2 className="text-sm font-semibold text-gray-700">Billing Records</h2>
                {loading
                  ? <Loader2 size={13} className="animate-spin text-gray-400 ml-1" />
                  : <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{filtered.length}</span>
                }
              </div>

              {!loading && filtered.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-12">No records found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Company</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Email</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Plan</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Status</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Trial Ends</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Promocode</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Joined</th>
                        <th className="text-left px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Stripe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filtered.map(r => (
                        <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                          {/* Company */}
                          <td className="px-5 py-3">
                            <p className="font-medium text-gray-800 truncate max-w-[180px]">
                              {r.companyName || r.name}
                            </p>
                            {r.companyName && r.name !== r.companyName && (
                              <p className="text-xs text-gray-400 truncate max-w-[180px]">{r.name}</p>
                            )}
                          </td>

                          {/* Email */}
                          <td className="px-5 py-3 text-gray-600 truncate max-w-[180px]">
                            {r.contactEmail || r.email || '—'}
                          </td>

                          {/* Plan */}
                          <td className="px-5 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                              PLAN_COLORS[r.plan?.toLowerCase()] ?? 'bg-gray-100 text-gray-600'
                            }`}>
                              {r.plan || '—'}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="px-5 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-600'
                            }`}>
                              {r.status}
                            </span>
                          </td>

                          {/* Trial ends */}
                          <td className="px-5 py-3">
                            {r.trialEndsAt ? (
                              <span className={`text-xs ${isTrialExpired(r) ? 'text-red-500 font-medium' : 'text-gray-600'}`}>
                                {fmt(r.trialEndsAt)}
                                {isTrialExpired(r) && <span className="ml-1 text-red-400">(expired)</span>}
                              </span>
                            ) : '—'}
                          </td>

                          {/* Promocode */}
                          <td className="px-5 py-3">
                            {r.promocode ? (
                              <div className="flex items-center gap-1.5">
                                <Tag size={11} className="text-blue-400 shrink-0" />
                                <span className="font-mono text-xs font-semibold text-gray-800">{r.promocode.code}</span>
                                <span className="text-xs text-gray-400">
                                  {r.promocode.promoType === 'percentage'
                                    ? `${r.promocode.value}% off`
                                    : `$${r.promocode.value} off`}
                                </span>
                              </div>
                            ) : <span className="text-gray-300 text-xs">—</span>}
                          </td>

                          {/* Joined */}
                          <td className="px-5 py-3 text-xs text-gray-500">{fmt(r.createdAt)}</td>

                          {/* Stripe */}
                          <td className="px-5 py-3">
                            {r.stripeSubId ? (
                              <span className="inline-flex items-center gap-1 text-xs text-indigo-600 font-medium">
                                <ExternalLink size={11} /> Active
                              </span>
                            ) : (
                              <span className="text-xs text-gray-300">—</span>
                            )}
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

export default function AdminInvoicesPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen text-gray-400">Loading…</div>}>
      <AdminInvoicesContent />
    </Suspense>
  );
}
