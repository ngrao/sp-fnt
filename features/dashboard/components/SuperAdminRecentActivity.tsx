'use client';
import React, { useEffect, useState, useCallback } from 'react';
import { cardContainer } from '@/shared/lib/ui';

interface ActivityEntry {
  id: string;
  tenantId: string;
  tenantName?: string;
  type: string;
  changeType: string;
  entityName: string;
  changedBy: string;
  changedAt: string;
}

const typeIcons: Record<string, string> = {
  job: '🔧',
  quote: '📄',
  roster: '📅',
  invoice: '💰',
  user: '👤',
};

const typeBgColors: Record<string, string> = {
  job: 'bg-blue-100',
  quote: 'bg-green-100',
  roster: 'bg-purple-100',
  invoice: 'bg-yellow-100',
  user: 'bg-orange-100',
};

const typeTextColors: Record<string, string> = {
  job: 'text-blue-600',
  quote: 'text-green-600',
  roster: 'text-purple-600',
  invoice: 'text-yellow-600',
  user: 'text-orange-600',
};

const tenantColors = [
  'bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-rose-500',
  'bg-amber-500', 'bg-cyan-500', 'bg-pink-500', 'bg-indigo-500',
];

function getTenantColor(tenantId: string) {
  let hash = 0;
  for (let i = 0; i < tenantId.length; i++) hash = tenantId.charCodeAt(i) + ((hash << 5) - hash);
  return tenantColors[Math.abs(hash) % tenantColors.length];
}

function formatRelativeTime(dateStr: string): string {
  const diffMin = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateStr).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
}

const TYPE_OPTIONS = ['all', 'job', 'quote', 'invoice', 'roster', 'user'];

export default function SuperAdminRecentActivity() {
  const [items, setItems] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');

  const fetchActivity = useCallback(async () => {
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const params = new URLSearchParams({ limit: '50' });
      if (typeFilter !== 'all') params.set('type', typeFilter);
      const res = await fetch(`${apiUrl}/activity/all?${params}`);
      if (res.ok) setItems(await res.json());
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => { fetchActivity(); }, [fetchActivity]);

  // Poll every 30s for live-ish updates
  useEffect(() => {
    const id = setInterval(fetchActivity, 30000);
    return () => clearInterval(id);
  }, [fetchActivity]);

  return (
    <div className={`${cardContainer} flex flex-col w-full h-[520px]`}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <span className="text-sm font-semibold text-gray-900">All Tenants Activity</span>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white text-gray-600 focus:outline-none"
        >
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {t === 'all' ? 'All types' : typeIcons[t] + ' ' + t}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            Loading activity...
          </div>
        ) : items.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            No activity yet
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3 items-start">
                {/* Type icon */}
                <div className="flex-shrink-0 mt-0.5">
                  <div className={`w-9 h-9 rounded-full ${typeBgColors[item.type] || 'bg-gray-100'} flex items-center justify-center text-sm`}>
                    <span className={typeTextColors[item.type] || 'text-gray-600'}>
                      {typeIcons[item.type] || '📋'}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-xs text-gray-900 leading-tight">
                      {item.changeType}
                    </p>
                    {/* Tenant badge */}
                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium text-white ${getTenantColor(item.tenantId)}`}>
                      {item.tenantName || item.tenantId.slice(-6)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">
                    {item.entityName} &middot; {item.changedBy}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {formatRelativeTime(item.changedAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 pb-4 pt-2 border-t border-gray-100">
        <button
          onClick={fetchActivity}
          className="w-full text-xs text-gray-500 hover:text-gray-700 py-1 transition-colors"
        >
          ↻ Refresh
        </button>
      </div>
    </div>
  );
}
