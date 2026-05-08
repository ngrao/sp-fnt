'use client';

import React, { useEffect, useState } from "react";
import { cardContainer } from "@/shared/lib/ui";
import moment from "moment";

interface RosterHistoryItem {
  id: string;
  rosterId: string;
  shiftId?: string;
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

interface RosterHistoryProps {
  tenantId: string;
  rosterId: string;
  shiftId?: string;
  colorScheme?: 'blue' | 'teal';
  onEditShift?: (rosterId: string, shiftId: string) => void;
  onClose?: () => void;
  onRefresh?: () => void;
}

export default function RosterHistory({
  tenantId,
  rosterId,
  shiftId,
  colorScheme = 'blue',
  onEditShift,
  onClose,
  onRefresh,
}: RosterHistoryProps) {
  const [items, setItems] = useState<RosterHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [rosterDetails, setRosterDetails] = useState<any>(null);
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
          `${apiUrl}/rosters/history/${rosterId}?tenantId=${tenantId}&limit=10`
        );

        if (!res.ok) throw new Error("Failed to fetch roster history");

        const data = await res.json();
        setItems(data || []);
      } catch (err) {
        console.error("Roster history error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (rosterId && tenantId) {
      loadHistory();
    }
  }, [tenantId, rosterId]);

  /* ---------------- FETCH ROSTER DETAILS ---------------- */
  useEffect(() => {
    const loadRosterDetails = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

        const res = await fetch(
          `${apiUrl}/rosters/${rosterId}`
        );

        if (!res.ok) throw new Error("Failed to fetch roster details");

        const data = await res.json();
        setRosterDetails(data || null);
      } catch (err) {
        console.error("Roster details error:", err);
      } finally {
        setDetailsLoading(false);
      }
    };

    if (rosterId) {
      loadRosterDetails();
    }
  }, [rosterId]);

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

  /* ---------------- FORMAT DATETIME TO LOCAL ---------------- */
  const formatLocalDateTime = (dateStr: string) => {
    return moment(dateStr).local().format("MMM D, YYYY h:mm A");
  };

  /* ---------------- RENDER HISTORY DETAILS ---------------- */
  const renderHistoryDetails = (item: RosterHistoryItem) => {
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
    if (!shiftId) {
      alert('No shift selected');
      return;
    }

    setDeleteMode(mode);
    setIsDeleting(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const endpoint = mode === 'single'
        ? `/rosters/shifts/${shiftId}/delete`
        : `/rosters/shifts/${shiftId}/delete-all`;

      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, rosterId }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete shift(s)');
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
      console.error('Error deleting shift(s):', error);
      alert(`Failed to delete: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full h-full">
      {/* TOP - ROSTER DETAILS */}
      <div className={`${cardContainer} flex flex-col w-full`}>
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <span className="text-sm font-semibold text-gray-900">
            Roster Details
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
            <p className="text-sm text-gray-500">Loading roster details...</p>
          ) : !rosterDetails ? (
            <p className="text-sm text-gray-500">No roster details found</p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {/* Employee Name (Full width) */}
              {rosterDetails.employee?.name && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Employee
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {rosterDetails.employee.name}
                  </p>
                </div>
              )}

              {/* Role */}
              {rosterDetails.role && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Role
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {rosterDetails.role}
                  </p>
                </div>
              )}

              {/* Team */}
              {rosterDetails.team && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Team
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {rosterDetails.team}
                  </p>
                </div>
              )}

              {/* Job Title */}
              {rosterDetails.jobTitle && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Job Title
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {rosterDetails.jobTitle}
                  </p>
                </div>
              )}

              {/* Status */}
              {rosterDetails.status && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Status
                  </label>
                  <p className="text-sm text-gray-900 mt-1 capitalize">
                    {rosterDetails.status}
                  </p>
                </div>
              )}

              {/* Notes (Full width) */}
              {rosterDetails.notes && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Notes
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {rosterDetails.notes}
                  </p>
                </div>
              )}

              {/* Next Shift */}
              {rosterDetails.shifts && rosterDetails.shifts.length > 0 && (
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Next Shift
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(rosterDetails.shifts[0].startsAt).local().format("DD/MM/YYYY hh:mm a")} - {moment(rosterDetails.shifts[0].endsAt).local().format("hh:mm a")}
                  </p>
                </div>
              )}

              {/* Created At */}
              {rosterDetails.createdAt && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Created At
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(rosterDetails.createdAt).local().format("DD/MM/YYYY hh:mm a")}
                  </p>
                </div>
              )}

              {/* Updated At */}
              {rosterDetails.updatedAt && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Updated At
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {moment(rosterDetails.updatedAt).local().format("DD/MM/YYYY hh:mm a")}
                  </p>
                </div>
              )}

              {/* Total Shifts */}
              {rosterDetails.shifts && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase">
                    Total Shifts
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {rosterDetails.shifts.length}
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
                if (onEditShift) {
                  // Use provided shiftId, or get the first shift from roster details
                  const effectiveShiftId = shiftId || rosterDetails?.shifts?.[0]?.id;
                  if (effectiveShiftId) {
                    onEditShift(rosterId, effectiveShiftId);
                  } else {
                    // If no shiftId available, still call with empty string to open the modal
                    onEditShift(rosterId, '');
                  }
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
            Roster History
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
              <div className="flex flex-wrap items-center justify-end gap-2 md:gap-3">
                <button
                  onClick={() => handleDelete('single')}
                  disabled={isDeleting}
                  className="px-4 py-3 text-sm font-medium text-white bg-orange-500 rounded-md hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  {isDeleting && deleteMode === 'single' ? 'Deleting...' : 'Delete Single Shift'}
                </button>
                <button
                  onClick={() => handleDelete('all')}
                  disabled={isDeleting}
                  className="px-4 py-3 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  {isDeleting && deleteMode === 'all' ? 'Deleting...' : 'Delete All Shifts'}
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
