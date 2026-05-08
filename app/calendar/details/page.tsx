'use client';

import React, { useState, useEffect, Suspense } from "react";
import { useUserStore } from "@/shared/store/useUserStore";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import moment from "moment";
import { useSearchParams } from "next/navigation";
import { CalendarUI } from "@/features/invoices/components/Calendar";

interface JobVisit {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
}

interface JobData {
  id: string;
  propertyName: string;
  jobAddress: string;
  jobStatus: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  jobType: string;
  serviceType: string;
  jobNotes: string;
  latestVisit: JobVisit | null;
  lastVisitDate: string | null;
  nextVisitDate: string | null;
  lastVisitId: string | null;
  nextJobDate: string;
  thisVisitOnlyNote: string | null;
  createdAt: string;
  updatedAt: string;
}

const statusMap: Record<string, { bg: string; text: string; label: string }> = {
  scheduled: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Scheduled' },
  'in-progress': { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'In Progress' },
  completed: { bg: 'bg-green-100', text: 'text-green-800', label: 'Completed' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-800', label: 'Cancelled' },
};

function JobDetailListContent() {
  const searchParams = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [jobs, setJobs] = useState<JobData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchDate, setSearchDate] = useState('');
  const [searchEndDate, setSearchEndDate] = useState('');
  const [searchAddress, setSearchAddress] = useState('');
  const [searchService, setSearchService] = useState('');

  const tenantId = searchParams.get("tenantId");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  /* -------------------- MOBILE CHECK -------------------- */
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  /* -------------------- FETCH JOBS -------------------- */
  const fetchJobs = async (filters: Record<string, string[]> = {}) => {
    if (!tenantId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`${apiUrl}/jobs/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, skip: 0, take: 100, filters }),
      });

      if (!res.ok) throw new Error("Failed to fetch jobs");

      const result = await res.json();
      setJobs(Array.isArray(result) ? result : result.data || []);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError("Failed to load jobs");
    } finally {
      setLoading(false);
    }
  };

  const buildFilters = (overrides: Partial<{ startDate: string; endDate: string; address: string; service: string }> = {}) => {
    const filters: Record<string, string[]> = {};
    const startDate = overrides.startDate ?? searchDate;
    const endDate = overrides.endDate ?? searchEndDate;
    const address = overrides.address ?? searchAddress;
    const service = overrides.service ?? searchService;

    if (startDate) {
      const parsed = moment(startDate, 'DD/MM/YYYY');
      if (parsed.isValid()) filters.startDate = [parsed.toISOString()];
    }
    if (endDate) {
      const parsed = moment(endDate, 'DD/MM/YYYY');
      if (parsed.isValid()) filters.endDate = [parsed.toISOString()];
    }
    if (address) filters.jobAddress = [address];
    if (service) filters.serviceType = [service];
    return filters;
  };

  useEffect(() => {
    fetchJobs();
  }, [tenantId]);

  const getStatusBadge = (status: string) => {
    const style = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${style.bg} ${style.text}`}>
        {style.label}
      </span>
    );
  };

  const formatVisitTime = (startsAt: string, endsAt: string) => {
    const start = moment(startsAt);
    const end = moment(endsAt);
    const duration = moment.duration(end.diff(start));
    const hours = Math.round(duration.asHours());
    return {
      range: `${start.format('hh:mma')} - ${end.format('hh:mma')}`,
      hours: `${hours} hour${hours !== 1 ? 's' : ''}`,
    };
  };

  const searchJobs = async () => {
    setSearchDate("")
    setSearchEndDate("")
    setSearchAddress("")
    setSearchService("")
    fetchJobs();
  }

  /* -------------------- UI -------------------- */
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">

      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="calendar"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />
      <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : "ml-64"}`}>

        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Jobs"
          subtitle="Detail View"
        />

        <div className="flex-1 overflow-hidden p-6">

          {/* ---------------- FILTERS ---------------- */}
          <div className="flex gap-3 mb-4 flex-wrap items-end">
            <CalendarUI label="Search for start date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => {setSearchDate(date); fetchJobs(buildFilters({ startDate: date }));}} />
            -
            <CalendarUI label="Search for end date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => {setSearchEndDate(date); fetchJobs(buildFilters({ endDate: date }));}} />
            {/* <input
              placeholder="Search for start date"
              value={searchDate}
              onChange={(e) => setSearchDate(e.target.value)}
              className="border px-3 py-2 rounded text-sm"
            /> - */}
            {/* <input
              placeholder="Search for end date"
              value={searchEndDate}
              onChange={(e) => setSearchEndDate(e.target.value)}
              className="border px-3 py-2 rounded text-sm"
            /> */}
            <input
              placeholder="Search for address"
              value={searchAddress}
              onChange={(e) => setSearchAddress(e.target.value)}
              onBlur={() => fetchJobs(buildFilters({ address: searchAddress }))}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchJobs(buildFilters({ address: searchAddress })); }}
              className="border px-3 py-2 rounded text-sm"
            />
            <input
              placeholder="Search for service"
              value={searchService}
              onChange={(e) => setSearchService(e.target.value)}
              onBlur={() => fetchJobs(buildFilters({ service: searchService }))}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchJobs(buildFilters({ service: searchService })); }}
              className="border px-3 py-2 rounded text-sm"
            />
            <button
              onClick={searchJobs}
              className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded text-sm"
            >
              Clear
            </button>
          </div>

          {/* ---------------- TABLE ---------------- */}
          <div className="bg-white border border-gray-300 shadow rounded h-full flex flex-col">

            <div className="overflow-auto h-full">

              <table className="min-w-[1500px] w-full border-collapse text-sm">

                {/* HEADER */}
                <thead className="sticky top-0 bg-gray-200 z-10 border-b border-gray-400">
                  <tr>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Start Date</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Address</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Service</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Editable Notes</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">This Visit Notes</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Every Visit Notes</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Status</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Times</th>
                    <th className="px-3 py-3 border-r border-gray-400 text-left">Edit</th>
                    <th className="px-3 py-3 text-center">Invoice</th>
                  </tr>
                </thead>

                {/* BODY */}
                <tbody>

                  {loading && (
                    <tr>
                      <td colSpan={10} className="text-center py-10 text-gray-500">
                        Loading jobs...
                      </td>
                    </tr>
                  )}

                  {error && (
                    <tr>
                      <td colSpan={10} className="text-center py-10 text-red-500">
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && jobs.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center py-10 text-gray-500">
                        No jobs found
                      </td>
                    </tr>
                  )}

                  {!loading && !error && jobs.map((job: JobData) => {
                    const visitTime = job.latestVisit
                      ? formatVisitTime(job.latestVisit.startsAt, job.latestVisit.endsAt)
                      : null;

                    return (
                      <tr key={job.id} className="border-b border-gray-300 align-top hover:bg-gray-50">

                        <td className="px-3 py-4 border-r border-gray-300 whitespace-nowrap">
                          {job.lastVisitDate
                            ? moment(job.lastVisitDate).format("DD/MM/YY hh:mma")
                            : '-'}
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300">
                          <div className="font-medium">{job.jobAddress}</div>
                          {job.propertyName && (
                            <div className="text-xs text-gray-500 mt-0.5">{job.propertyName}</div>
                          )}
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300">
                          {job.serviceType || job.jobType || '-'}
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300 space-y-4 min-w-[220px]">
                          <div className="border-b pb-2 font-semibold text-xs">Field Notes</div>
                          <div className="border-b pb-2 font-semibold text-xs">Invoice Notes</div>
                          <div className="font-semibold text-xs">Next Visit Notes</div>
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300 min-w-[250px] text-xs">
                          {job.thisVisitOnlyNote || job.jobNotes || '-'}
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300 min-w-[250px] text-xs">
                          {job.jobNotes || '-'}
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300">
                          {getStatusBadge(job.jobStatus)}
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300 text-xs min-w-[200px]">
                          {visitTime ? (
                            <>
                              <div className="font-semibold">{visitTime.hours}</div>
                              <div className="text-gray-600">{visitTime.range}</div>
                            </>
                          ) : (
                            <div className="text-gray-400">No visit scheduled</div>
                          )}
                          {job.lastVisitDate && (
                            <div className="text-gray-500 mt-1">
                              Last: {moment(job.lastVisitDate).format("DD/MM/YY")}
                            </div>
                          )}
                          {job.nextVisitDate && (
                            <div className="text-gray-500">
                              Next: {moment(job.nextVisitDate).format("DD/MM/YY")}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-4 border-r border-gray-300">
                          <button className="text-blue-600 hover:underline text-xs">
                            Edit
                          </button>
                        </td>

                        <td className="px-3 py-4 text-center">
                          <input type="checkbox" />
                        </td>

                      </tr>
                    );
                  })}

                </tbody>
              </table>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function JobDetailList() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
      <JobDetailListContent />
    </Suspense>
  );
}
