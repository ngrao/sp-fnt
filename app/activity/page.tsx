"use client";
import React, { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LeftSidebar } from "@/shared/components";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { cardContainer } from "@/shared/lib";
import { useActivityQuery } from "@/shared/hooks/useActivityQuery";
import { useActivitySSE } from "@/shared/hooks/useActivitySSE";
import { useActivityStore, ActivityEntry } from "@/shared/store/useActivityStore";
import { usePermissions } from "@/shared/hooks/usePermissions";

const typeIcons: Record<string, string> = {
  job: "🔧",
  quote: "📄",
  roster: "📅",
  invoice: "💰",
  user: "👤",
};

const typeBgColors: Record<string, string> = {
  job: "bg-blue-100",
  quote: "bg-green-100",
  roster: "bg-purple-100",
  invoice: "bg-yellow-100",
  user: "bg-orange-100",
};

const typeTextColors: Record<string, string> = {
  job: "text-blue-600",
  quote: "text-green-600",
  roster: "text-purple-600",
  invoice: "text-yellow-600",
  user: "text-orange-600",
};

const typeBadgeColors: Record<string, string> = {
  job: "bg-blue-50 text-blue-700 border-blue-200",
  quote: "bg-green-50 text-green-700 border-green-200",
  roster: "bg-purple-50 text-purple-700 border-purple-200",
  invoice: "bg-yellow-50 text-yellow-700 border-yellow-200",
  user: "bg-orange-50 text-orange-700 border-orange-200",
};

type FilterPreset = "today" | "this_week" | "last_week" | "this_month" | "last_month" | "custom";

function getDateRange(preset: FilterPreset): { from: string; to: string } {
  const now = new Date();
  const startOfDay = (d: Date) => {
    const r = new Date(d);
    r.setHours(0, 0, 0, 0);
    return r;
  };
  const endOfDay = (d: Date) => {
    const r = new Date(d);
    r.setHours(23, 59, 59, 999);
    return r;
  };

  switch (preset) {
    case "today":
      return {
        from: startOfDay(now).toISOString(),
        to: endOfDay(now).toISOString(),
      };
    case "this_week": {
      const day = now.getDay();
      const diff = day === 0 ? 6 : day - 1; // Monday start
      const monday = new Date(now);
      monday.setDate(now.getDate() - diff);
      return {
        from: startOfDay(monday).toISOString(),
        to: endOfDay(now).toISOString(),
      };
    }
    case "last_week": {
      const day = now.getDay();
      const diff = day === 0 ? 6 : day - 1;
      const thisMonday = new Date(now);
      thisMonday.setDate(now.getDate() - diff);
      const lastMonday = new Date(thisMonday);
      lastMonday.setDate(thisMonday.getDate() - 7);
      const lastSunday = new Date(thisMonday);
      lastSunday.setDate(thisMonday.getDate() - 1);
      return {
        from: startOfDay(lastMonday).toISOString(),
        to: endOfDay(lastSunday).toISOString(),
      };
    }
    case "this_month":
      return {
        from: startOfDay(new Date(now.getFullYear(), now.getMonth(), 1)).toISOString(),
        to: endOfDay(now).toISOString(),
      };
    case "last_month": {
      const firstOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        from: startOfDay(firstOfLastMonth).toISOString(),
        to: endOfDay(lastOfLastMonth).toISOString(),
      };
    }
    default:
      return { from: "", to: "" };
  }
}

function formatRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const filterLabels: Record<FilterPreset, string> = {
  today: "Today",
  this_week: "This Week",
  last_week: "Last Week",
  this_month: "Current Month",
  last_month: "Last Month",
  custom: "Custom",
};

function ActivityPageContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterPreset>("today");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  // Get allowed activity types based on user role
  const { allowedActivityTypes } = usePermissions(tenantId);
  const allowedTypes = allowedActivityTypes();

  // Responsive
  React.useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Build date range
  const dateRange = useMemo(() => {
    if (activeFilter === "custom") {
      return {
        from: customFrom ? new Date(customFrom).toISOString() : "",
        to: customTo ? new Date(customTo + "T23:59:59").toISOString() : "",
      };
    }
    return getDateRange(activeFilter);
  }, [activeFilter, customFrom, customTo]);

  // Build type filter: user-selected filter takes precedence, otherwise use role-based allowed types
  const effectiveTypeFilter = useMemo(() => {
    if (typeFilter !== "all") return typeFilter;
    if (allowedTypes.length > 0 && allowedTypes.length < 5) return allowedTypes.join(",");
    return undefined;
  }, [typeFilter, allowedTypes]);

  // Fetch data with filters
  const { data: entries = [], isLoading } = useActivityQuery(
    tenantId,
    100,
    dateRange.from || undefined,
    dateRange.to || undefined,
    effectiveTypeFilter,
  );

  // SSE for live updates
  useActivitySSE(tenantId);
  const liveEntries = useActivityStore((s) => s.liveEntries);

  // Merge live + historical, filter SSE entries by allowed types
  const items = useMemo(() => {
    const allowedSet = new Set(allowedTypes);
    const map = new Map<string, ActivityEntry>();
    for (const entry of liveEntries) {
      if (allowedSet.size === 0 || allowedSet.has(entry.type)) {
        map.set(entry.id, entry);
      }
    }
    for (const entry of entries) {
      if (!map.has(entry.id)) map.set(entry.id, entry);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
    );
  }, [liveEntries, entries, allowedTypes]);

  return (
    <div className="flex h-screen overflow-hidden bg-[#f7f8fa]">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="dashboard"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />
      
      <div className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : isMobile ? "ml-0" : "ml-64"
        }`}>
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Activity Log"
          subtitle="Details"
        />
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {/* Date Filter Tabs */}
          <div className={`${cardContainer} rounded-xl mb-4`}>
            <div className="flex flex-wrap items-center gap-2 p-4">
              {(Object.keys(filterLabels) as FilterPreset[]).map((key) => (
                <button
                  key={key}
                  onClick={() => setActiveFilter(key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeFilter === key
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {filterLabels[key]}
                </button>
              ))}

              {/* Type Filter — only show types the user has access to */}
              {/* <div className="ml-auto">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white"
                >
                  <option value="all">All Types</option>
                  {allowedTypes.includes("job") && <option value="job">Jobs</option>}
                  {allowedTypes.includes("quote") && <option value="quote">Quotes</option>}
                  {allowedTypes.includes("roster") && <option value="roster">Roster</option>}
                  {allowedTypes.includes("invoice") && <option value="invoice">Invoices</option>}
                  {allowedTypes.includes("user") && <option value="user">Users</option>}
                </select>
              </div> */}
            </div>

            {/* Custom Date Range */}
            {activeFilter === "custom" && (
              <div className="flex items-center gap-3 px-4 pb-4">
                <label className="text-sm text-gray-600">From</label>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-gray-300 text-sm"
                />
                <label className="text-sm text-gray-600">To</label>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-gray-300 text-sm"
                />
              </div>
            )}
          </div>

          {/* Activity List */}
          <div className={`${cardContainer} rounded-xl`}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <span className="text-sm font-semibold text-gray-900">
                Activities ({items.length})
              </span>
            </div>

            <div className="divide-y divide-gray-100">
              {isLoading ? (
                <div className="flex items-center justify-center py-16 text-gray-400 text-sm">
                  Loading activities...
                </div>
              ) : items.length === 0 ? (
                <div className="flex items-center justify-center py-16 text-gray-400 text-sm">
                  No activities found for the selected period
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors">
                    {/* Icon */}
                    <div className="flex-shrink-0 mt-0.5">
                      <div className={`w-10 h-10 rounded-full ${typeBgColors[item.type] || "bg-blue-100"} flex items-center justify-center`}>
                        <span className={`${typeTextColors[item.type] || "text-blue-600"} text-sm`}>
                          {typeIcons[item.type] || "📋"}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-sm text-gray-900">{item.changeType}</p>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${typeBadgeColors[item.type] || "bg-gray-50 text-gray-700 border-gray-200"}`}>
                          {item.type}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{item.entityName}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-gray-400">
                          {formatDateTime(item.changedAt)}
                        </span>
                        <span className="text-xs text-gray-400">&middot;</span>
                        <span className="text-xs text-gray-400">
                          {formatRelativeTime(item.changedAt)}
                        </span>
                        <span className="text-xs text-gray-400">&middot;</span>
                        <span className="text-xs text-gray-500">
                          by {item.changedBy}
                        </span>
                      </div>
                    </div>

                    {/* Action badge */}
                    <div className="flex-shrink-0">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 capitalize">
                        {item.action}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ActivityPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
      <ActivityPageContent />
    </Suspense>
  );
}
