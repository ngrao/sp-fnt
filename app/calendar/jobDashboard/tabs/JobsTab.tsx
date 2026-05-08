/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import JobCard from "../components/JobCard";
import { useSearchParams } from "next/navigation";
import { API_BASE_URL, API_ENDPOINTS } from "@/shared/lib/config/config";
import { useUserStore } from "@/shared/store/useUserStore";

interface JobWithDetails {
  id: string;
  jobId: string;
  visitId: string;
  nextJobDate: string;
  jobAddress: string;
  propertyName: string;
  jobStatus: string;
  jobType: string;
  serviceType: string;
  jobNotes: string;
  description?: string;
  priority?: string;
  assignTo?: string | null;
  latestVisit?: { id: string; startsAt: string; endsAt: string | null; status: string; durationMinutes?: number } | null;
  items?: { id: string; name: string; quantity: number; price: number; total: number }[];
  extras?: { id: string; name: string; qty: number }[];
  thisVisitOnlyNote?: string | null;
  everyVisitNotes?: any;
  fieldNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function JobsTab() {
  const [jobs, setJobs] = useState<JobWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const user = useUserStore((state) => state.user);
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  console.log(searchParams, "SEARCH PARAMS");
  console.log(tenantId, "TENANT ID");
  useEffect(() => {
    if (!tenantId) {
      return console.log("No tenantId provided", tenantId);
    }

    let alive = true;
    console.log(tenantId, "TENANT ID");

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams();
        if (tenantId) params.set("tenantId", tenantId);
        console.log("user -------------")
        console.log(user)
        if (user?.id) params.set("userId", user.id);
        const permQuery = params.toString() ? `?${params.toString()}` : '';
        const url = `${API_BASE_URL}${API_ENDPOINTS.jobs.userJobs}${permQuery}`;
        console.log(url, "URL");
        const res = await fetch(url, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
        console.log(res, "RES");
        console.log(res.ok, "OK");

        if (!res.ok) {
          throw new Error(`Failed to load jobs (${res.status})`);
        }

        const data = (await res.json()) as JobWithDetails[];

        if (alive) setJobs(Array.isArray(data) ? data : []);
      } catch (err: any) {
        if (alive) setError(err?.message ?? "Something went wrong");
      } finally {
        if (alive) setLoading(false);
      }
    };

    if(tenantId && user?.id) {
      void load();
    }
    

    return () => {
      alive = false;
    };
  }, [tenantId, user]);

  if (loading) {
    return <div className="text-sm text-[#6B7280]">Loading jobs…</div>;
  }

  if (error) {
    return <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>;
  }

  if (!jobs.length) {
    return <div className="text-sm text-[#6B7280]">No jobs found.</div>;
  }

  return (
    <div className="flex flex-col gap-2">
      {jobs.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </div>
  );
}
