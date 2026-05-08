'use client';

import React, { useEffect, useState } from "react";
import { cardContainer } from "@/shared/lib/ui";
import moment from "moment";

interface QuoteHistoryItem {
  id: string;
  quoteId: string;
  visitId?: string;
  action?: string;
  changeType: string;
  diffJson: any;
  changedBy: string;
  changedAt: string;
  oldStartsAt?: string;
  oldEndsAt?: string;
  newStartsAt?: string;
  newEndsAt?: string;
}

interface QuoteHistoryProps {
  tenantId: string;
  quoteId: string;
  visitId?: string;
  colorScheme?: 'purple' | 'teal';
  onEditVisit?: (quoteId: string, visitId: string) => void;
  onClose?: () => void;
  onRefresh?: () => void;
}

export default function QuoteHistory({
  tenantId,
  quoteId,
  visitId,
  colorScheme = 'purple',
  onEditVisit,
  onClose,
  onRefresh,
}: QuoteHistoryProps) {
  const [items, setItems] = useState<QuoteHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [quoteDetails, setQuoteDetails] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteMode, setDeleteMode] = useState<'single' | 'all'>('single');
  const [isDeleting, setIsDeleting] = useState(false);

  /* ---------------- FETCH HISTORY ---------------- */
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

        const res = await fetch(
          `${apiUrl}/quotes/history/${quoteId}?tenantId=${tenantId}&limit=10`
        );

        if (!res.ok) throw new Error("Failed to fetch quote history");

        const data = await res.json();
        setItems(data || []);
      } catch (err) {
        console.error("Quote history error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (quoteId && tenantId) {
      loadHistory();
    }
  }, [tenantId, quoteId]);

  /* ---------------- FETCH QUOTE DETAILS ---------------- */
  useEffect(() => {
    const loadQuoteDetails = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

        const res = await fetch(
          `${apiUrl}/quotes/calendar-quote/${quoteId}`
        );

        if (!res.ok) throw new Error("Failed to fetch quote details");

        const data = await res.json();
        setQuoteDetails(data || null);
      } catch (err) {
        console.error("Quote details error:", err);
      } finally {
        setDetailsLoading(false);
      }
    };

    if (quoteId) {
      loadQuoteDetails();
    }
  }, [quoteId]);

  /* ---------------- COLORS ---------------- */
  const buttonColors = {
    purple: 'bg-blue-500 hover:bg-blue-600',
    teal: 'bg-teal-500 hover:bg-teal-600',
  };

  /* ---------------- ICON MAP ---------------- */
  const iconMap: Record<string, string> = {
    create: "📄",
    update: "✏️",
    delete: "🗑️",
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

  /* ---------------- FORMAT DATETIME TO LOCAL ---------------- */
  const formatLocalDateTime = (dateStr: string) => {
    return moment(dateStr).local().format("MMM D, YYYY h:mm A");
  };

  /* ---------------- RENDER HISTORY DETAILS ---------------- */
  const renderHistoryDetails = (item: QuoteHistoryItem) => {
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
        ? `/quotes/visits/${visitId}/delete`
        : `/quotes/visits/${visitId}/delete-all`;

      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, quoteId }),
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
    <div className="flex flex-col gap-4 w-full h-full">
      {/* TOP - QUOTE DETAILS */}
      <div className={`${cardContainer} flex flex-col w-full`}>
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <span className="text-sm font-semibold text-gray-900">
            Quote Details
          </span>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        {/* BODY */}
        <div className="overflow-y-auto px-6 py-4">
          {detailsLoading ? (
            <p className="text-sm text-gray-500">Loading quote details...</p>
          ) : !quoteDetails ? (
            <p className="text-sm text-gray-500">No quote details found</p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {/* Property Address (Full width) */}
              {quoteDetails.property?.address && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Property Address
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {quoteDetails.property.address}
                  </p>
                </div>
              )}

              {/* Job Type */}
              {quoteDetails.jobType && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Job Type
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {quoteDetails.jobType}
                  </p>
                </div>
              )}

              {/* Status */}
              {quoteDetails.status && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Status
                  </label>
                  <p className="text-sm text-gray-900 mt-1 capitalize">
                    {quoteDetails.status}
                  </p>
                </div>
              )}

              {/* Notes (Full width) */}
              {quoteDetails.notes && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Notes
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {quoteDetails.notes}
                  </p>
                </div>
              )}

              {/* Total */}
              {quoteDetails.total && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Total
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {quoteDetails.currency || 'AUD'} {parseFloat(quoteDetails.total).toFixed(2)}
                  </p>
                </div>
              )}

              {/* Valid Until */}
              {quoteDetails.validUntil && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Valid Until
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(quoteDetails.validUntil).local().format("DD/MM/YYYY")}
                  </p>
                </div>
              )}

              {/* Created At */}
              {quoteDetails.createdAt && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Created At
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(quoteDetails.createdAt).local().format("DD/MM/YYYY hh:mm a")}
                  </p>
                </div>
              )}

              {/* Updated At */}
              {quoteDetails.updatedAt && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Updated At
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(quoteDetails.updatedAt).local().format("DD/MM/YYYY hh:mm a")}
                  </p>
                </div>
              )}

              {/* Assigned To */}
              {quoteDetails.assignedTo && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Assigned To
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {quoteDetails.assignedTo}
                  </p>
                </div>
              )}

              {/* Contact */}
              {quoteDetails.contact?.name && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Contact
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {quoteDetails.contact.name}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FOOTER - ACTION BUTTONS */}
        <div className="px-6 pb-4 pt-2 border-t border-gray-200">
          <div className="flex gap-3 justify-end">
            <button
              className="px-4 py-2 text-sm font-medium rounded transition-colors whitespace-nowrap bg-blue-500 text-white hover:bg-blue-600"
              onClick={() => {
                if (onEditVisit && visitId) {
                  onEditVisit(quoteId, visitId);
                }
              }}
            >
              Edit
            </button>
            <button
              className="px-4 py-2 text-sm font-medium rounded transition-colors whitespace-nowrap bg-red-500 text-white hover:bg-red-600"
              onClick={() => setShowDeleteModal(true)}
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM - HISTORY */}
      <div className={`${cardContainer} flex flex-col w-full flex-1`}>
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <span className="text-sm font-semibold text-gray-900">
            Quote History
          </span>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <p className="text-sm text-gray-500">Loading history...</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-gray-500">No history found</p>
          ) : (
            <ul className="space-y-4">
              {items.slice(0, 10).map((item) => (
                <li key={item.id} className="flex gap-3 items-start">
                  {/* ICON */}
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-sm">
                      {iconMap[item.action || ''] || "⏱"}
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
              <div className="flex flex-wrap gap-3">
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
