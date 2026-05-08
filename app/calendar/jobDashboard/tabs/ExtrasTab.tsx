"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { API_BASE_URL, API_ENDPOINTS } from "@/shared/lib/config/config";
import { useUserStore } from "@/shared/store/useUserStore";

type ExtraDto = {
  id: string;
  name: string;
  qty: number;
};

type JobVisitEvent = {
  jobId: string;
  visitId: string;
  propertyName: string;
  jobAddress: string;
  extras: ExtraDto[];
};

type GroupedJob = {
  jobId: string;
  propertyName: string;
  jobAddress: string;
  extras: ExtraDto[];
};

export default function ExtrasTab() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  const user = useUserStore((state) => state.user);

  const [grouped, setGrouped] = useState<GroupedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Track which job sections are collapsed
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!tenantId || !user?.id) return;

    let alive = true;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const url = `${API_BASE_URL}${API_ENDPOINTS.jobs.userJobs}?tenantId=${encodeURIComponent(tenantId)}&userId=${encodeURIComponent(user.id)}`;
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load extras");

        const events = (await res.json()) as JobVisitEvent[];

        // Group extras by jobId
        const jobMap = new Map<string, GroupedJob>();
        for (const ev of events) {
          if (!ev.extras || ev.extras.length === 0) continue;

          if (jobMap.has(ev.jobId)) {
            // Merge extras, avoid duplicates by id
            const existing = jobMap.get(ev.jobId)!;
            for (const ex of ev.extras) {
              if (!existing.extras.some((e) => e.id === ex.id)) {
                existing.extras.push(ex);
              }
            }
          } else {
            jobMap.set(ev.jobId, {
              jobId: ev.jobId,
              propertyName: ev.propertyName,
              jobAddress: ev.jobAddress,
              extras: [...ev.extras],
            });
          }
        }

        if (alive) setGrouped(Array.from(jobMap.values()));
      } catch (e: any) {
        if (alive) setError(e?.message ?? "Failed to load extras");
      } finally {
        if (alive) setLoading(false);
      }
    };

    void load();
    return () => {
      alive = false;
    };
  }, [tenantId, user]);

  const toggleSection = (jobId: string) => {
    setCollapsed((prev) => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  if (loading) return <div className="text-sm text-[#6B7280]">Loading…</div>;
  if (error) return <div className="text-sm text-red-600">{error}</div>;

  if (grouped.length === 0) {
    return <div className="text-sm text-[#6B7280]">No extras for today&apos;s jobs.</div>;
  }

  return (
    <div className="flex flex-col gap-3">
      {grouped.map((job) => {
        const isCollapsed = collapsed[job.jobId] ?? false;

        return (
          <div key={job.jobId} className="rounded-md border border-black/10 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection(job.jobId)}
              className="w-full flex items-center justify-between px-3 py-2.5 bg-blue-500 hover:bg-blue-500 transition-colors"
            >
              <div className="flex flex-col items-start">
                <span className="text-[13px] font-semibold text-white">
                  {job.propertyName}
                </span>
                <span className="text-[11px] text-white">{job.jobAddress}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#6B7280] bg-gray-200 rounded-full px-1.5 py-0.5">
                  {job.extras.length}
                </span>
                <span className="text-white text-sm select-none">
                  {isCollapsed ? "▸" : "▾"}
                </span>
              </div>
            </button>

            {!isCollapsed && (
              <div className="divide-y divide-gray-100">
                {job.extras.map((extra) => (
                  <div key={extra.id} className="flex items-center justify-between px-3 py-2">
                    <div className="text-[13px] text-[#111827]">{extra.name}</div>
                    <div className="text-[12px] font-medium text-[#374151]">
                      Qty: {extra.qty}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
