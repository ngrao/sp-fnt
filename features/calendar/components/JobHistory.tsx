'use client';

import React, { useEffect, useState } from "react";
import { cardContainer } from "@/shared/lib/ui";
import moment from "moment";

interface JobHistoryItem {
  id: string;
  action: string;
  changeType: string;
  changedAt: string;
  changedBy: string;
  oldStartsAt?: string;
  oldEndsAt?: string;
  newStartsAt?: string;
  newEndsAt?: string;
  diffJson?: Record<string, any>;
}

interface JobHistoryProps {
  tenantId: string;
  jobId: string;
  visitId?: string;
  colorScheme?: 'blue' | 'teal';
  onEditVisit?: (jobId: string, visitId: string) => void;
  onClose?: () => void;
  onRefresh?: () => void;
  eventDate?: Date;
  eventTime?: string;
}

export default function JobHistory({
  tenantId,
  jobId,
  visitId,
  colorScheme = 'blue',
  onEditVisit,
  onClose,
  onRefresh,
  eventDate,
  eventTime,
}: JobHistoryProps) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobDetails, setJobDetails] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteMode, setDeleteMode] = useState<'single' | 'all'>('single');
  const [isDeleting, setIsDeleting] = useState(false);
  const [sowEntries, setSowEntries] = useState<{ id: string; service: string; scope: string; documentPath?: string; documentName?: string }[]>([]);
  const [sowExpanded, setSowExpanded] = useState(true);

  /* ---------------- FETCH HISTORY ---------------- */
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

        const res = await fetch(
          `${apiUrl}/jobs/history?tenantId=${tenantId}&jobId=${jobId}&limit=10`
        );

        if (!res.ok) throw new Error("Failed to fetch job history");

        const data = await res.json();
        setItems(data || []);
      } catch (err) {
        console.error("Job history error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [tenantId]);

  /* ---------------- FETCH JOB DETAILS ---------------- */
  useEffect(() => {
    const loadJobDetails = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

        const res = await fetch(
          `${apiUrl}/jobs/getJob/${jobId}`
        );

        if (!res.ok) throw new Error("Failed to fetch job details");

        const data = await res.json();
        setJobDetails(data || null);
      } catch (err) {
        console.error("Job details error:", err);
      } finally {
        setDetailsLoading(false);
      }
    };

    loadJobDetails();
  }, [tenantId, jobId]);

  /* ---------------- FETCH SCOPE OF WORKS ---------------- */
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    fetch(`${apiUrl}/scope-of-works?tenantId=${tenantId}`)
      .then(r => r.ok ? r.json() : [])
      .then((data: any[]) => {
        setSowEntries(
          (Array.isArray(data) ? data : []).map((e: any) => ({
            id: String(e.id),
            service: e.service || e.title || '',
            scope: e.scope || e.description || '',
            documentPath: e.documentPath || e.documentUrl || undefined,
            documentName: e.documentName || undefined,
          }))
        );
      })
      .catch(() => setSowEntries([]));
  }, [tenantId]);

  /* ---------------- COLORS ---------------- */
  const buttonColors = {
    blue: 'bg-blue-500 hover:bg-blue-600',
    teal: 'bg-teal-500 hover:bg-teal-600',
  };

  /* ---------------- ICON MAP ---------------- */
  const iconMap: Record<string, string> = {
    create: "📄",
    update: "✏️",
    delete: "🗑️",
  };

  /* ---------------- FORMAT DATETIME TO LOCAL ---------------- */
  const formatLocalDateTime = (dateStr: string) => {
    return moment(dateStr).local().format("MMM D, YYYY h:mm A");
  };

  /* ---------------- RENDER HISTORY DETAILS ---------------- */
  const renderHistoryDetails = (item: JobHistoryItem) => {
    const hasOldDate = item.oldStartsAt || item.oldEndsAt;
    const hasNewDate = item.newStartsAt || item.newEndsAt;

    if (!hasOldDate && !hasNewDate) {
      return null;
    }

    return (
      <div className="mt-2 text-xs bg-gray-50 rounded p-2 space-y-1">
        {hasOldDate && (
          <div className="text-gray-600">
            <span className="font-medium text-red-600">From: </span>
            {item.oldStartsAt && (
              <span>{formatLocalDateTime(item.oldStartsAt)}</span>
            )}
            {item.oldStartsAt && item.oldEndsAt && <span> → </span>}
            {item.oldEndsAt && (
              <span>{moment(item.oldEndsAt).local().format("h:mm A")}</span>
            )}
          </div>
        )}
        {hasNewDate && (
          <div className="text-gray-600">
            <span className="font-medium text-green-600">To: </span>
            {item.newStartsAt && (
              <span>{formatLocalDateTime(item.newStartsAt)}</span>
            )}
            {item.newStartsAt && item.newEndsAt && <span> → </span>}
            {item.newEndsAt && (
              <span>{moment(item.newEndsAt).local().format("h:mm A")}</span>
            )}
          </div>
        )}
      </div>
    );
  };

  /* ---------------- TIME FORMAT ---------------- */
  const timeAgo = (date: string) => {
    const diff = Math.floor(
      (Date.now() - new Date(date).getTime()) / 60000
    );
    if (diff < 1) return "Just now";
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  };

  /* ---------------- PAST VISIT CHECK ---------------- */
  const isPastVisit = (() => {
    // Use the event date/time passed directly from the calendar
    if (eventDate) {
      const dt = new Date(eventDate);
      if (eventTime) {
        const [time, period] = eventTime.split(' ');
        const [h, m] = time.split(':').map(Number);
        let hour = h;
        if (period?.toUpperCase() === 'PM' && hour !== 12) hour += 12;
        else if (period?.toUpperCase() === 'AM' && hour === 12) hour = 0;
        dt.setHours(hour, m || 0, 0, 0);
      }
      return dt < new Date();
    }
    // Fallback: check via jobDetails visits
    if (!visitId || !jobDetails?.visits) return false;
    const visit = jobDetails.visits.find((v: any) => v.id === visitId);
    if (!visit) return false;
    const visitDate = new Date(visit.startsAt || visit.datetime || visit.date);
    return visitDate < new Date();
  })();

  /* ---------------- DELETE HANDLER ---------------- */
  const handleDelete = async (mode: 'single' | 'all') => {
    if (!visitId) {
      alert('No visit selected');
      return;
    }

    setDeleteMode(mode);
    setIsDeleting(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const endpoint = mode === 'single'
        ? `/jobs/visits/${visitId}/delete`
        : `/jobs/visits/${visitId}/delete-all`;

      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, jobId }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete visit(s)');
      }

      const result = await res.json();
      console.log('Delete successful:', result);

      // Close modal and refresh
      setShowDeleteModal(false);
      if (onRefresh) {
        onRefresh();
      }
      if(onClose) {
        onClose()
      }
    } catch (error) {
      console.error('Error deleting visit(s):', error);
      alert(`Failed to delete: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-4">
      {/* TOP - JOB DETAILS */}
      <div className={`${cardContainer} flex w-full shrink-0 flex-col`}>
        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-6 py-4">
          <span className="min-w-0 text-sm font-semibold text-gray-900">
            Job Details
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-md p-1.5 text-lg leading-none text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
              aria-label="Close"
            >
              ✕
            </button>
          )}
        </div>

        {/* BODY */}
        <div className="overflow-y-auto px-6 py-4">
          {detailsLoading ? (
            <p className="text-sm text-gray-500">Loading job details...</p>
          ) : !jobDetails ? (
            <p className="text-sm text-gray-500">No job details found</p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {/* Property Address (Full width) */}
              {jobDetails.property?.address && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Property Address
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {jobDetails.property.address}
                  </p>
                </div>
              )}

              {/* Job Type */}
              {jobDetails.jobType && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Job Service
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {jobDetails.jobType}
                  </p>
                </div>
              )}

              {/* Job Title */}
              {jobDetails.title && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Job Title
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {jobDetails.title}
                  </p>
                </div>
              )}

              {/* Description (Full width) */}
              {jobDetails.description && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Description
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {jobDetails.description}
                  </p>
                </div>
              )}

              {/* Status */}
              {jobDetails.status && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Status
                  </label>
                  <p className="text-sm text-gray-900 mt-1 capitalize">
                    {jobDetails.status}
                  </p>
                </div>
              )}

              {/* Priority */}
              {jobDetails.priority && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Priority
                  </label>
                  <p className="text-sm text-gray-900 mt-1 capitalize">
                    {jobDetails.priority}
                  </p>
                </div>
              )}

              {/* Created At */}
              {jobDetails.createdAt && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Created At
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(jobDetails.createdAt).local().format("DD/MM/YYYY hh:mm a")}
                  </p>
                </div>
              )}

              {/* Updated At */}
              {jobDetails.updatedAt && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Updated At
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(jobDetails.updatedAt).local().format("DD/MM/YYYY hh:mm a")}
                  </p>
                </div>
              )}

              {/* Assigned To */}
              {jobDetails.assignedTo && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Assigned To
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {jobDetails.assignedTo}
                  </p>
                </div>
              )}

              {/* Due Date */}
              {jobDetails.dueDate && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Due Date
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(jobDetails.dueDate).local().format("DD/MM/YYYY hh:mm a")}
                  </p>
                </div>
              )}

              {/* Scope of Works — filtered to current job type */}
              {(() => {
                const jobType = jobDetails?.jobType?.trim().toLowerCase();
                const filtered = jobType
                  ? sowEntries.filter(e => e.service.trim().toLowerCase() === jobType)
                  : sowEntries;
                if (filtered.length === 0) return null;
                return (
                <div className="col-span-2">
                  <button
                    type="button"
                    onClick={() => setSowExpanded(v => !v)}
                    className="flex w-full items-center justify-between text-xs font-medium text-gray-500 uppercase mb-1"
                  >
                    <span>Scope of Works</span>
                    <span className="text-gray-400 normal-case tracking-normal">{sowExpanded ? '▲' : '▼'}</span>
                  </button>
                  {sowExpanded && (
                    <div className="space-y-2 mt-1">
                      {filtered.map(sow => (
                        <div key={sow.id} className="rounded border border-gray-200 bg-gray-50 px-3 py-2">
                          <p className="text-sm font-semibold text-gray-900">{sow.service}</p>
                          {sow.scope && (
                            <p className="text-xs text-gray-600 mt-0.5 whitespace-pre-line">{sow.scope}</p>
                          )}
                          {sow.documentPath && (
                            <a
                              href={sow.documentPath}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 mt-1 text-xs text-blue-600 hover:underline"
                            >
                              📄 {sow.documentName || 'View document'}
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                );
              })()}

              {/* Visit Items */}
              {(() => {
                const visit = visitId
                  ? jobDetails.visits?.find((v: any) => v.id === visitId)
                  : jobDetails.visits?.[0];
                const visitItems = visit?.jobItems || [];
                const visitExtras = visit?.jobExtras || [];

                return (
                  <>
                    {visitItems.length > 0 && (
                      <div className="col-span-2">
                        <label className="text-xs font-medium text-gray-500 uppercase">
                          Items
                        </label>
                        <div className="mt-1 space-y-1">
                          {visitItems.map((item: any, idx: number) => (
                            <div key={item.id || idx} className="flex justify-between text-sm text-gray-900 bg-gray-50 rounded px-2 py-1">
                              <span>{item.title}</span>
                              <span className="text-gray-600">
                                {item.quantity ? `x${item.quantity}` : ''} {item.unitPrice ? `$${item.unitPrice}` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {visitExtras.length > 0 && (
                      <div className="col-span-2">
                        <label className="text-xs font-medium text-gray-500 uppercase">
                          Extras
                        </label>
                        <div className="mt-1 space-y-1">
                          {visitExtras.map((extra: any, idx: number) => (
                            <div key={extra.id || idx} className="flex justify-between text-sm text-gray-900 bg-gray-50 rounded px-2 py-1">
                              <span>{extra.name}</span>
                              <span className="text-gray-600">
                                {extra.qty ? `x${extra.qty}` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>


        {/* FOOTER - ACTION BUTTONS */}
        <div className="shrink-0 border-t border-gray-200 px-6 pb-4 pt-2">
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={isPastVisit}
              className="rounded bg-blue-500 px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => {
                if (onEditVisit && visitId) {
                  onEditVisit(jobId, visitId);
                }
              }}
            >
              Edit
            </button>
            <button
              type="button"
              disabled={isPastVisit}
              className="rounded bg-red-500 px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => setShowDeleteModal(true)}
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM - HISTORY */}
      <div className={`${cardContainer} flex min-h-0 w-full flex-1 flex-col`}>
        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between px-6 py-4 border-b border-gray-200">
          <span className="text-sm font-semibold text-gray-900">
            Job History
          </span>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <p className="text-sm text-gray-500">Loading history...</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-gray-500">No history found</p>
          ) : (
            <ul className="space-y-4">
              {items.slice(0, 10).map((item: JobHistoryItem) => (
                <li key={item.id} className="flex gap-3 items-start">
                  {/* ICON */}
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-sm">
                      {iconMap[item.action] || "⏱"}
                    </div>
                  </div>

                  {/* CONTENT */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-sm text-gray-900">
                        {formatLocalDateTime(item.changedAt)}
                      </p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 capitalize">
                        {item.action}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 leading-normal">
                      {item.changeType}
                    </p>
                    {renderHistoryDetails(item)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* FOOTER */}
        {/* <div className="px-6 pb-4 pt-2">
          <button
            className={`w-full ${buttonColors[colorScheme]} text-white py-3 px-4 rounded-lg text-sm font-medium transition-colors`}
          >
            View All
          </button>
        </div> */}
      </div>

      {/* DELETE OPTIONS MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full shadow-xl">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Delete Options
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                Choose what you want to delete:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleDelete('single')}
                  disabled={isDeleting}
                  className="px-4 py-3 text-sm font-medium text-white bg-orange-500 rounded-md hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  {isDeleting && deleteMode === 'single' ? 'Deleting...' : 'Delete Single Visit'}
                </button>
                <button
                  onClick={() => handleDelete('all')}
                  disabled={isDeleting}
                  className="px-4 py-3 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  {isDeleting && deleteMode === 'all' ? 'Deleting...' : 'Delete All Visits'}
                </button>
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                  className=" px-4 py-3 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
