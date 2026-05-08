'use client';
import React, { useState, useEffect, Suspense } from "react";
import { useUserStore } from "@/shared/store/useUserStore";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import moment from "moment";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarUI } from "@/features/invoices/components/Calendar";

interface QuoteItem {
  desc: string;
  qty: number;
  unitPrice: number;
}

interface QuoteProblemFile {
  id: string;
  originalName: string;
  mimeType: string;
  path: string;
}

interface QuoteProblem {
  id: string;
  name: string;
  description: string;
  jobType?: string;
  files: QuoteProblemFile[];
}

interface QuoteSolution {
  id: string;
  name: string;
  method: string;
  additionalDetails: string;
  jobType?: string;
}

interface QuotePhoto {
  id: string;
  originalName: string;
  mimeType: string;
  path: string;
}

interface QuoteData {
  id: string;
  quoteNumber: string;
  propertyName: string;
  address: string;
  jobType: string;
  doneBy: string;
  problem: string;
  solution: string;
  items: QuoteItem[];
  problems: QuoteProblem[];
  solutions: QuoteSolution[];
  photos: QuotePhoto[];
  dateAndTime: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'expired';
  total: number;
  currency: string;
  validUntil?: string;
  createdAt: string;
  updatedAt: string;
}

const statusMap: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Draft' },
  sent: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Sent' },
  approved: { bg: 'bg-green-100', text: 'text-green-800', label: 'Approved' },
  rejected: { bg: 'bg-red-100', text: 'text-red-800', label: 'Rejected' },
  expired: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Expired' },
};

function QuoteDetailListContent() {
  const searchParams = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quotes, setQuotes] = useState<QuoteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchDate, setSearchDate] = useState('');
  const [searchEndDate, setSearchEndDate] = useState('');
  const [searchAddress, setSearchAddress] = useState('');
  const [searchService, setSearchService] = useState('');
  const [searchDoneBy, setSearchDoneBy] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const user = useUserStore((state) => state.user);
  const router = useRouter();
  const tenantId = searchParams.get("tenantId");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  // Check if mobile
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

  const fetchQuotes = async (filters: Record<string, string[]> = {}) => {
    if (!tenantId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${apiUrl}/quotes/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          skip: 0,
          take: 100,
          filters,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch quotes: ${response.statusText}`);
      }

      const result = await response.json();
      setQuotes(Array.isArray(result) ? result : result.data || []);
    } catch (err) {
      console.error('Error fetching quotes:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch quotes');
    } finally {
      setLoading(false);
    }
  };

  const buildFilters = (overrides: Partial<{ startDate: string; endDate: string; address: string; service: string; doneBy: string }> = {}) => {
    const filters: Record<string, string[]> = {};
    const startDate = overrides.startDate ?? searchDate;
    const endDate = overrides.endDate ?? searchEndDate;
    const address = overrides.address ?? searchAddress;
    const service = overrides.service ?? searchService;
    const doneBy = overrides.doneBy ?? searchDoneBy;

    if (startDate) {
      const parsed = moment(startDate, 'DD/MM/YYYY');
      if (parsed.isValid()) filters.startDate = [parsed.toISOString()];
    }
    if (endDate) {
      const parsed = moment(endDate, 'DD/MM/YYYY');
      if (parsed.isValid()) filters.endDate = [parsed.toISOString()];
    }
    if (address) filters.address = [address];
    if (service) filters.jobType = [service];
    if (doneBy) filters.doneBy = [doneBy];
    return filters;
  };

  useEffect(() => {
    fetchQuotes();
  }, [tenantId]);

  const handleClearFilters = () => {
    setSearchDate('');
    setSearchEndDate('');
    setSearchAddress('');
    setSearchService('');
    setSearchDoneBy('');
    fetchQuotes();
  };

  const getStatusBadge = (status: string) => {
    const style = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${style.bg} ${style.text}`}>
        {style.label}
      </span>
    );
  };

  const getFileUrl = (path: string) => {
    return path.startsWith('http') ? path : `${apiUrl}${path}`;
  };

  const isImageFile = (mimeType: string) => {
    return mimeType.startsWith('image/');
  };

  const goToTemplates = () => {
    if (!tenantId) return;

    router.push(`/quotes/template?tenantId=${tenantId}&tab=quotes`);
  };
  const goToSolutions = () => {
    if (!tenantId) return;

    router.push(`/quotes/solutions?tenantId=${tenantId}&tab=quotes`);
  };
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="quotes"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />

      <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : "ml-64"}`}>
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Quotes"
          subtitle="View all quote details"
        />

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8">
          <div className="flex mt-2 justify-end">
            <button
              className="bg-blue-500 px-4 py-2 rounded text-sm hover:bg-blue-500 mr-5 "
              onClick={goToSolutions}
            >
              Solutions
            </button>
            <button
              className="bg-blue-500 px-4 py-2 rounded text-sm hover:bg-blue-500"
              onClick={goToTemplates}
            >
              Templates
            </button>
          </div>
          {/* Filters */}
          <div className="flex gap-3 mb-4 flex-wrap items-end">
            <CalendarUI label="Search for start date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => {setSearchDate(date); fetchQuotes(buildFilters({ startDate: date }));}} />
            -
            <CalendarUI label="Search for end date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => {setSearchEndDate(date); fetchQuotes(buildFilters({ endDate: date }));}} />
            <input
              type="text"
              placeholder="Search for address"
              value={searchAddress}
              onChange={(e) => setSearchAddress(e.target.value)}
              onBlur={() => fetchQuotes(buildFilters({ address: searchAddress }))}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchQuotes(buildFilters({ address: searchAddress })); }}
              className="border rounded px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Search for service"
              value={searchService}
              onChange={(e) => setSearchService(e.target.value)}
              onBlur={() => fetchQuotes(buildFilters({ service: searchService }))}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchQuotes(buildFilters({ service: searchService })); }}
              className="border rounded px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Search for quoted by"
              value={searchDoneBy}
              onChange={(e) => setSearchDoneBy(e.target.value)}
              onBlur={() => fetchQuotes(buildFilters({ doneBy: searchDoneBy }))}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchQuotes(buildFilters({ doneBy: searchDoneBy })); }}
              className="border rounded px-3 py-2 text-sm"
            />
            <button
              className="bg-gray-200 px-4 py-2 rounded text-sm hover:bg-gray-300"
              onClick={handleClearFilters}
            >
              Clear
            </button>
          </div>

          {/* Table */}
          <div className="bg-white shadow rounded overflow-hidden">
            <table className="w-full border-collapse">
              <thead className="bg-gray-200 text-sm">
                <tr>
                  <th className="border px-3 py-2 text-left">Start Date</th>
                  <th className="border px-3 py-2 text-left">Address</th>
                  <th className="border px-3 py-2 text-left">Service</th>
                  <th className="border px-3 py-2 text-left">
                    Problem(s)/Solution(s)
                  </th>
                  <th className="border px-3 py-2 text-left">Status</th>
                  <th className="border px-3 py-2 text-left">Email</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="border px-3 py-8 text-center text-gray-500">
                      Loading quotes...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="border px-3 py-8 text-center text-red-500">
                      {error}
                    </td>
                  </tr>
                ) : quotes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border px-3 py-8 text-center text-gray-500">
                      No quotes found
                    </td>
                  </tr>
                ) : (
                  quotes.map((item: QuoteData) => (
                    <tr key={item.id} className="hover:bg-gray-50 align-top">
                      <td className="border px-3 py-3 text-sm">
                        {item.dateAndTime
                          ? moment(item.dateAndTime).format('DD/MM/YY')
                          : '-'}
                      </td>

                      <td className="border px-3 py-3 text-sm whitespace-pre-line text-blue-600 underline">
                        {item.address}
                      </td>

                      <td className="border px-3 py-3 text-sm">
                        {item.jobType}
                      </td>

                      <td className="border px-3 py-3 text-sm">
                        <div className="space-y-3">
                          {/* Problems Section */}
                          {item.problems && item.problems.length > 0 ? (
                            <div>
                              <div className="font-semibold text-xs text-red-700 uppercase tracking-wide mb-1">
                                Problem(s)
                              </div>
                              {item.problems.map((prob) => (
                                <div key={prob.id} className="mb-2 pl-2 border-l-2 border-red-200">
                                  <div className="font-medium text-gray-800 text-xs">{prob.name}</div>
                                  <div className="text-xs text-gray-600">{prob.description}</div>
                                  {prob.files && prob.files.length > 0 && (
                                    <div className="flex gap-1.5 mt-1 flex-wrap">
                                      {prob.files.map((file) =>
                                        isImageFile(file.mimeType) ? (
                                          <img
                                            key={file.id}
                                            src={getFileUrl(file.path)}
                                            alt={file.originalName}
                                            className="w-12 h-12 object-cover rounded border border-gray-200 cursor-pointer hover:opacity-80 transition-opacity"
                                            onClick={() => setPreviewImage(getFileUrl(file.path))}
                                          />
                                        ) : (
                                          <a
                                            key={file.id}
                                            href={getFileUrl(file.path)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-600 underline"
                                          >
                                            {file.originalName}
                                          </a>
                                        )
                                      )}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-xs text-red-700 uppercase tracking-wide mb-1">
                                Problem
                              </div>
                              <div className="text-xs text-gray-700 pl-2">{item.problem || '-'}</div>
                            </div>
                          )}

                          {/* Solutions Section */}
                          {item.solutions && item.solutions.length > 0 ? (
                            <div>
                              <div className="font-semibold text-xs text-green-700 uppercase tracking-wide mb-1">
                                Solution(s)
                              </div>
                              {item.solutions.map((sol) => (
                                <div key={sol.id} className="mb-2 pl-2 border-l-2 border-green-200">
                                  <div className="font-medium text-gray-800 text-xs">{sol.name}</div>
                                  {sol.method && (
                                    <div className="text-xs text-gray-600">
                                      <span className="text-gray-500">Method:</span> {sol.method}
                                    </div>
                                  )}
                                  {sol.additionalDetails && (
                                    <div className="text-xs text-gray-600">
                                      <span className="text-gray-500">Details:</span> {sol.additionalDetails}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-xs text-green-700 uppercase tracking-wide mb-1">
                                Solution
                              </div>
                              <div className="text-xs text-gray-700 pl-2">{item.solution || '-'}</div>
                            </div>
                          )}

                          {/* Items Section */}
                          {item.items && item.items.length > 0 && (
                            <div>
                              <div className="font-semibold text-xs text-blue-700 uppercase tracking-wide mb-1">
                                Items
                              </div>
                              <ul className="space-y-0.5 pl-2">
                                {item.items.map((itm, idx) => (
                                  <li key={idx} className="text-xs text-gray-700 flex justify-between">
                                    <span>{itm.desc}</span>
                                    <span className="text-gray-500 ml-2 whitespace-nowrap">
                                      {itm.qty} x ${itm.unitPrice.toFixed(2)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Quote Photos Section */}
                          {item.photos && item.photos.length > 0 && (
                            <div>
                              <div className="font-semibold text-xs text-purple-700 uppercase tracking-wide mb-1">
                                Photos
                              </div>
                              <div className="flex gap-1.5 flex-wrap pl-2">
                                {item.photos.map((photo) => (
                                  <img
                                    key={photo.id}
                                    src={getFileUrl(photo.path)}
                                    alt={photo.originalName}
                                    className="w-12 h-12 object-cover rounded border border-gray-200 cursor-pointer hover:opacity-80 transition-opacity"
                                    onClick={() => setPreviewImage(getFileUrl(photo.path))}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="border px-3 py-3 text-sm">
                        <div className="font-semibold">{item.doneBy}</div>
                        <div className="mt-1">
                          {getStatusBadge(item.status)}
                        </div>
                      </td>

                      <td className="border px-3 py-3 text-sm">
                        <input type="checkbox" className="mr-2" />
                        <button className="text-blue-600 text-xs">
                          Email this quote only
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative bg-white rounded-xl shadow-2xl p-2 max-w-3xl max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute -top-3 -right-3 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg text-gray-600 hover:text-gray-900 text-lg font-bold"
              onClick={() => setPreviewImage(null)}
            >
              &times;
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuoteDetailList() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
      <QuoteDetailListContent />
    </Suspense>
  );
}
