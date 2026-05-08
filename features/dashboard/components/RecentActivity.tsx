'use client';
import React, { useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { cardContainer } from "@/shared/lib/ui";
import { useActivityQuery } from "@/shared/hooks/useActivityQuery";
import { useActivitySSE } from "@/shared/hooks/useActivitySSE";
import { useActivityStore, ActivityEntry } from "@/shared/store/useActivityStore";
import { usePermissions } from "@/shared/hooks/usePermissions";

function BellIcon() {
    return (
        <svg
            width="20"
            height="20"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            className="inline-block align-middle"
        >
            <path
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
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

function formatRelativeTime(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);

    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;

    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;

    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
}

interface RecentActivityProps {
    colorScheme?: 'blue' | 'teal';
}

export default function RecentActivity({ colorScheme = 'blue' }: RecentActivityProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const tenantId = searchParams.get('tenantId');

    // Get allowed activity types based on user role
    const { allowedActivityTypes, loading: permLoading } = usePermissions(tenantId);
    const allowedTypes = allowedActivityTypes();
    const typeFilterParam = allowedTypes.length > 0 && allowedTypes.length < 5
        ? allowedTypes.join(',')
        : undefined;

    // Fetch historical data filtered by allowed types
    const { data: historicalEntries = [], isLoading } = useActivityQuery(
        tenantId,
        20,
        undefined,
        undefined,
        typeFilterParam,
    );

    // Subscribe to live SSE updates
    useActivitySSE(tenantId);
    const liveEntries = useActivityStore((s) => s.liveEntries);

    // Merge live + historical, deduplicate, filter by allowed types, sort desc
    const items = useMemo(() => {
        const allowedSet = new Set(allowedTypes);
        const map = new Map<string, ActivityEntry>();

        for (const entry of liveEntries) {
            if (allowedSet.size === 0 || allowedSet.has(entry.type)) {
                map.set(entry.id, entry);
            }
        }
        for (const entry of historicalEntries) {
            if (!map.has(entry.id)) map.set(entry.id, entry);
        }
        return Array.from(map.values())
            .sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime())
            .slice(0, 20);
    }, [liveEntries, historicalEntries, allowedTypes]);

    const buttonColors = {
        blue: 'bg-blue-500 text-white py-3 px-4 rounded-lg hover:bg-blue-600',
        teal: 'bg-teal-500 text-white py-3 px-4 rounded-lg hover:bg-teal-600'
    };

    const loading = isLoading || permLoading;

    return (
        <div className={`${cardContainer} flex flex-col w-full h-[450px] mb-6`}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                <span className="text-sm font-semibold text-gray-900">Recent Activity</span>
                <span className="text-blue-600"><BellIcon /></span>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
                {loading ? (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                        Loading activity...
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                        No recent activity
                    </div>
                ) : (
                    <ul className="space-y-4">
                        {items.slice(0, 4).map((item) => (
                            <li key={item.id} className="flex gap-3 items-start">
                                <div className="flex-shrink-0 mt-1">
                                    <div className={`w-10 h-10 rounded-full ${typeBgColors[item.type] || 'bg-blue-100'} flex items-center justify-center`}>
                                        <span className={`${typeTextColors[item.type] || 'text-blue-600'} text-sm`}>
                                            {typeIcons[item.type] || '📋'}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 leading-tight mb-1">
                                        {item.changeType}
                                    </p>
                                    <p className="text-xs text-gray-500 leading-normal">
                                        {item.entityName} &middot; {item.changedBy}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-1">
                                        {formatRelativeTime(item.changedAt)}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            <div className="px-6 pb-4 pt-2">
                <button
                    onClick={() => router.push(`/activity${tenantId ? `?tenantId=${tenantId}` : ''}`)}
                    className={`w-full ${buttonColors[colorScheme]} text-sm font-medium transition-colors`}
                >
                    View All
                </button>
            </div>
        </div>
    );
}
