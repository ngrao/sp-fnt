"use client";

import { useRouter, useSearchParams } from "next/navigation";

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
  items?: { id: string; name: string; quantity: number; price: number; total: number }[];
  extras?: { id: string; name: string; qty: number }[];
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

function statusToBg(jobStatus: string) {
  const s = (jobStatus || "").toLowerCase();
  if (s.includes("completed")) return "#DDF7E5";
  if (s.includes("cancelled")) return "#FAD8DD";
  if (s.includes("in-progress")) return "#DDEBFF";
  return "#E5E7EB";
}

export default function JobCard({ job }: { job: JobWithDetails }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");

  const bg = statusToBg(job.jobStatus);

  const line1 = job.jobAddress?.trim() || job.propertyName?.trim() || "Unknown Address";
  const line2 = job.serviceType?.trim() || "";
  const line3 = job.jobType?.trim() || "";

  const onOpen = () => {
    if (!tenantId) return;
    router.push(`/calendar/jobDashboard/jobs/${job.jobId}?tenantId=${encodeURIComponent(tenantId)}&visitId=${encodeURIComponent(job.visitId)}`);
  };

  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full text-left rounded-md border border-black/10 px-3 py-2 flex items-center justify-between"
      style={{ backgroundColor: bg }}
    >
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-[#111827] truncate">{line1}</div>
        {line2 ? <div className="text-[12px] text-[#111827]">{line2}</div> : null}
        {line3 ? <div className="text-[12px] text-[#111827]">{line3}</div> : null}
      </div>

      <div className="ml-3 flex h-8 w-8 items-center justify-center opacity-70 select-none">↩︎</div>
    </button>
  );
}
