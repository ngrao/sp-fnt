import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { usePagination } from "@/shared/hooks/usePagination";
import TablePagination from "@/shared/components/TablePagination";
import { FaRegEye, FaEdit, FaRegTrashAlt } from "react-icons/fa";
import { useUserStore } from "@/shared/store/useUserStore";
import { PermissionData, canEdit, canDelete, canView } from "@/shared/lib/permissionUtils";
import DataTable, { ColumnDef } from "@/shared/components/DataTable";
import RowActions from "@/shared/components/RowActions";
import moment from "moment";
import { Badge } from "@/shared/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";

interface QuoteData {
  id: string;
  propertyPhoto?: string;
  quoteNumber: string;
  address: string;
  jobType: string;
  doneBy: string;
  problem: string;
  solution: string;
  dateAndTime: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'expired';
  total: number;
  currency: string;
  validUntil?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface QuotesTableProps {
  tenantId?: string;
  userPermissions?: string[];
  onQuoteChange?: () => void;
}

export default function QuotesTable({ tenantId: propTenantId, userPermissions = [], onQuoteChange }: QuotesTableProps = {}) {
  const router = useRouter();
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<QuoteData[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [quoteToDelete, setQuoteToDelete] = useState<{ id: string; name: string } | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  const user = useUserStore((state) => state.user);
  // Use prop tenantId if provided, otherwise fall back to user store
  const tenantId = propTenantId || user?.tenantId;
  const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(5);
    const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({
      key: null,
      dir: null,
    });
    const [filters, setFilters] = useState<Record<string, string[]>>({});
  // Fetch quotes from backend
  const fetchQuotes = async () => {
    if (!tenantId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Use environment variable or default to localhost:3001
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const reqObj: any = {
        tenantId,
        skip: (currentPage - 1) * rowsPerPage,
        take: rowsPerPage,
        sortKey: sort.key ?? undefined,
        sortDir: sort.dir ?? undefined,
        filters: Object.fromEntries(
          Object.entries(filters)
            .filter(([, v]) => v?.length)
            .map(([k, v]) => [k, v]),
        ),
      };
      const response = await fetch(`${apiUrl}/quotes/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqObj),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch quotes: ${response.statusText}`);
      }

      const result = await response.json();
      // Handle both old format (array) and new format ({ data, total })
      if (Array.isArray(result)) {
        setQuotes(result);
        setTotalRows(result.length);
      } else {
        setQuotes(result.data || []);
        setTotalRows(result.total || 0);
      }
    } catch (err) {
      console.error('Error fetching quotes:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch quotes');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchQuotes();
  }, [tenantId]);

  useEffect(() => {
    fetchQuotes();
  }, [currentPage, rowsPerPage, sort, filters]);

  // const pagination = usePagination({ data: quotes });

  const handleDelete = async (quoteId: string) => {
    setDeleting(quoteId);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const response = await fetch(`${apiUrl}/quotes/${quoteId}?tenantId=${tenantId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete quote: ${response.statusText}`);
      }

      setQuotes(prev => prev.filter(q => q.id !== quoteId));
      setDeleteDialogOpen(false);
      setQuoteToDelete(null);

      setShowDeleteSuccess(true);
      setTimeout(() => setShowDeleteSuccess(false), 1500);

      if (onQuoteChange) onQuoteChange();
    } catch (err) {
      console.error('Error deleting quote:', err);
      alert(err instanceof Error ? err.message : 'Failed to delete quote');
      setDeleteDialogOpen(false);
      setQuoteToDelete(null);
    } finally {
      setDeleting(null);
    }
  };

  const handleActionClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionMenu(actionMenu === id ? null : id);
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      'draft': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Draft' },
      'sent': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Sent' },
      'approved': { bg: 'bg-green-100', text: 'text-green-800', label: 'Approved' },
      'rejected': { bg: 'bg-red-100', text: 'text-red-800', label: 'Rejected' },
      'expired': { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Expired' },
    };
    const style = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${style.bg} ${style.text}`}>
        {style.label}
      </span>
    );
  };
  
  function columnValuesForInvoice(data: QuoteData[], key: 'address' | 'quoteNumber' | 'status' | 'jobType' | 'doneBy' | 'problem' | 'solution') {
    const set = new Set<string>();

    for (const r of data) {
      if (key === 'quoteNumber') set.add(r.quoteNumber);
      if (key === 'address') set.add(r.address);
      if (key === 'status' && r.status) set.add(r.status);
      if (key === 'jobType' && r.jobType) set.add(r.jobType.toString());
      if (key === 'doneBy' && r.doneBy) set.add(r.doneBy);
      if (key === 'problem' && r.problem) set.add(r.problem);
      if (key === 'solution' && r.solution) set.add(r.solution);
    }

    return Array.from(set).sort();
  }
  const quoteNumberOptions = useMemo(
    () =>
      columnValuesForInvoice(quotes, 'quoteNumber').map(v => ({
        label: v,
        value: v,
      })),
    [quotes]
  );

  const statusOptions = useMemo(
    () =>
      columnValuesForInvoice(quotes, 'status').map(v => ({
        label: v,
        value: v,
      })),
    [quotes]
  );
  
  const addressOptions = useMemo(
    () =>
      columnValuesForInvoice(quotes, 'address').map(v => ({
        label: v,
        value: v,
      })),
    [quotes]
  );
  
  const jobTypeOptions = useMemo(
    () =>
      columnValuesForInvoice(quotes, 'jobType').map(v => ({
        label: v,
        value: v,
      })),
    [quotes]
  );

  const doneByOptions = useMemo(
    () =>
      columnValuesForInvoice(quotes, 'doneBy').map(v => ({
        label: v,
        value: v,
      })),
    [quotes]
  );

  const problemOptions = useMemo(
    () =>
      columnValuesForInvoice(quotes, 'problem').map(v => ({
        label: v,
        value: v,
      })),
    [quotes]
  );

  const solutionOptions = useMemo(
    () =>
      columnValuesForInvoice(quotes, 'solution').map(v => ({
        label: v,
        value: v,
      })),
    [quotes]
  );

  const dateAndTimeOptions = useMemo(() => {
    const map = new Map<string, string>();

    for (const r of quotes) {
      if (!r.dateAndTime) continue;

      const iso = r.dateAndTime.slice(0, 10); // YYYY-MM-DD
      const label = new Date(r.dateAndTime).toLocaleDateString();

      map.set(iso, label);
    }

    return Array.from(map.entries()).map(([value, label]) => ({
      value,  
      label, 
    }));
  }, [quotes]);

  const columns: ColumnDef<QuoteData>[] = [
    // {
    //   key: 'id',
    //   title: '',
    //   render: (r: QuoteData) => (
    //     <input
    //       type="checkbox"
    //       className="w-4 h-4"
    //     />
    //   )
    // },
    {
      key: 'images',
      title: 'Images',
      sortable: false,
      render: (r: QuoteData) => (
        <><img src="/samepage-property.jpg" alt="Property" className="w-8 h-8 rounded object-cover mx-auto" /></>
      )
    },
    {
      key: 'quoteNumber',
      title: 'Quote',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: quoteNumberOptions,
    },
    {
      key: 'address',
      title: 'Address',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: addressOptions
    },
    {
      key: 'jobType',
      title: 'Job Type',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: jobTypeOptions
    },
    {
      key: 'doneBy',
      title: 'Done by',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: doneByOptions
    },
    {
      key: 'problem',
      title: 'Problem',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: problemOptions
    },
    {
      key: 'solution',
      title: 'Solution',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: solutionOptions
    },
    {
      key: 'status',
      title: 'Status',
      filterable: true,
      filterType: 'multi',
      filterOptions: statusOptions
    },
    {
      key: 'dateAndTime',
      title: 'Date and time of the quote',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: dateAndTimeOptions,
      render: (r: QuoteData) => (
        <>{moment(r.dateAndTime).local().format('DD/MM/YYYY hh:mm a')}</>
      )
    },
    {
      key: 'actions',
      title: 'Actions',
      // align: 'right',
      render: (r: QuoteData) => (
        <RowActions
          onView={
              canView(userPermissions, "quote")
              ? () => {
                  setActionMenu(null);
                  router.push(`/quotes?tenantId=${tenantId}&quoteId=${r.id}`);
                }
              : undefined
            }
          onEdit={
            canEdit(userPermissions, "quote")
            ? () => {
                setActionMenu(null);
                router.push(`/quotes?tenantId=${tenantId}&quoteId=${r.id}&mode=edit`);
              }
            : undefined
          }
          onDelete={
            canDelete(userPermissions, "quote") ? () => {
              setActionMenu(null);
              setQuoteToDelete({ id: r.id, name: r.quoteNumber || r.address });
              setDeleteDialogOpen(true);
            }: undefined
          }
        />
      ),
    },
  ];
  return (
    <>
      {showDeleteSuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5">
          <Badge className="bg-green-500 text-white text-base py-2 px-4 shadow-lg">
            Quote deleted successfully!
          </Badge>
        </div>
      )}

    <div className="p-4">
      <div className="overflow-x-auto">
        <DataTable
          data={quotes}
          columns={columns}
          loading={loading}
          page={currentPage}
          pageSize={rowsPerPage}
          total={totalRows}
          onPageChange={setCurrentPage}
          onPageSizeChange={(s: number) => {
            setRowsPerPage(s);
            setCurrentPage(1);
          }}
          onSortChange={setSort}
          onFilterChange={setFilters}
          showRowsPerPage
          showPaginationArrows
        />
        {/* <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider w-8">
                <input type="checkbox" />
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                Property Photo as thumbnail
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Quote #
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Address
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Job Type
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Done by
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Problem
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Solution
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date and time of the quote
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-gray-500">
                  Loading quotes...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-red-500">
                  {error}
                </td>
              </tr>
            ) : pagination.paginatedData.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-gray-500">
                  No quotes found
                </td>
              </tr>
            ) : (
              pagination.paginatedData.map((quote: QuoteData) => (
                <tr key={quote.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-2 text-center w-8">
                    <input type="checkbox" />
                  </td>
                  <td className="py-3 px-2 text-center w-16">
                    <img
                      src={quote.propertyPhoto || "/samepage-property.jpg"}
                      alt="Property"
                      className="w-7 h-7 rounded object-cover border border-gray-200 mx-auto"
                    />
                  </td>
                  <td className="py-3 px-2 text-sm text-gray-900 font-medium">{quote.quoteNumber}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">{quote.address}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">{quote.jobType}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">{quote.doneBy}</td>
                  <td className="py-3 px-2 text-sm text-gray-700">{quote.problem}</td>
                  <td className="py-3 px-2 text-sm text-gray-700">{quote.solution}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">{formatDateTime(quote.dateAndTime)}</td>
                  <td className="py-3 px-2">
                    {getStatusBadge(quote.status)}
                  </td>
                  <td className="py-3 px-2 relative">
                    <button
                      className="text-gray-400 hover:text-gray-600 text-lg px-2"
                      onClick={(e) => handleActionClick(quote.id, e)}
                    >
                      ⋮
                    </button>
                    {actionMenu === quote.id && (
                      <div className="absolute right-0 top-8 z-20 bg-white border border-gray-200 rounded shadow-lg text-gray-700 w-36 text-xs">
                        <button
                          disabled={!canView(userPermissions, "quote")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center gap-2"
                          onClick={() => {
                            // Handle view action
                            setActionMenu(null);
                          }}
                          title={!canView(userPermissions, "quote") ? "No View permission" : "View"}
                        >
                          <FaRegEye className="text-sm" />
                          View
                        </button>
                        <button
                          disabled={!canEdit(userPermissions, "quote")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 disabled:hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2 disabled:cursor-not-allowed"
                          onClick={() => {
                            // Handle edit action
                            setActionMenu(null);
                          }}
                          title={!canEdit(userPermissions, "quote") ? "No edit permission" : "Edit quote"}
                        >
                          <FaEdit className="text-sm" />
                          Edit
                        </button>
                        <button
                          disabled={!canDelete(userPermissions, "quote")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 disabled:hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2 text-red-600 disabled:cursor-not-allowed"
                          onClick={() => {
                            // Handle delete action
                            setActionMenu(null);
                          }}
                          title={!canDelete(userPermissions, "quote") ? "No delete permission" : "Delete quote"}
                        >
                          <FaRegTrashAlt className="text-sm" />
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table> */}
      </div>

      {/* <TablePagination
        currentPage={pagination.currentPage}
        totalRows={pagination.totalRows}
        rowsPerPage={pagination.rowsPerPage}
        onPageChange={pagination.setCurrentPage}
        onRowsPerPageChange={pagination.setRowsPerPage}
      /> */}
    </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the quote{' '}
              <span className="font-semibold">{quoteToDelete?.name}</span> and all associated data.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (quoteToDelete) {
                  handleDelete(quoteToDelete.id);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
