import React, { useState, useEffect, useMemo } from "react";
import { usePagination } from "@/shared/hooks/usePagination";
import TablePagination from "@/shared/components/TablePagination";
import { FaRegEye, FaEdit, FaRegEnvelope } from "react-icons/fa";
import { useUserStore } from "@/shared/store/useUserStore";
import { PermissionData, canCreate, canDelete, canEdit, canView } from "@/shared/lib/permissionUtils";
import DataTable, { ColumnDef } from "@/shared/components/DataTable";
import RowActions from "@/shared/components/RowActions";
import moment from "moment";
import { useRouter } from "next/navigation";

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  address: string;
  invoiceServicesItems: string;
  invoiceAmount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  followupsDates: string[];
  nextFollowupDate?: string;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

interface InvoicesTableProps {
  tenantId?: string;
  userPermissions?: string[];
}

export default function InvoicesTable({ tenantId: propTenantId, userPermissions = [] }: InvoicesTableProps = {}) {
  const router = useRouter();
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // Fetch invoices from backend
  const fetchInvoices = async () => {
    if (!tenantId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Use environment variable or default to localhost:3001
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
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
      }
      console.log("reqObj")
      console.log(reqObj)
      const response = await fetch(`${apiUrl}/invoices/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqObj),
      });
      // const response = await fetch(`${apiUrl}/properties?${params}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch properties: ${response.statusText}`);
      }
      // const response = await fetch(`${apiUrl}/invoices?tenantId=${tenantId}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch invoices: ${response.statusText}`);
      }

      const result = await response.json();
      // Handle both old format (array) and new format ({ data, total })
      if (Array.isArray(result)) {
        setInvoices(result);
        setTotalRows(result.length);
      } else {
        setInvoices(result.data || []);
        setTotalRows(result.total || 0);
      }
    } catch (err) {
      console.error('Error fetching invoices:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch invoices');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchInvoices();
  }, [tenantId]);

  useEffect(() => {
    fetchInvoices();
  }, [currentPage, rowsPerPage, sort, filters]);

  // const pagination = usePagination({ data: invoices });

  const handleActionClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionMenu(actionMenu === id ? null : id);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatFollowupDates = (dates: string[]) => {
    if (!dates || dates.length === 0) return 'N/A';
    return dates.map(date => formatDate(date)).join(', ');
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      'draft': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Draft' },
      'sent': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Sent' },
      'paid': { bg: 'bg-green-100', text: 'text-green-800', label: 'Paid' },
      'overdue': { bg: 'bg-red-100', text: 'text-red-800', label: 'Overdue' },
      'cancelled': { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Cancelled' },
    };
    const style = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${style.bg} ${style.text}`}>
        {style.label}
      </span>
    );
  };

  function columnValuesForInvoice(data: InvoiceData[], key: 'address' | 'invoiceNumber' | 'status' | 'invoiceAmount' | 'followupsDates' | 'invoiceServicesItems' | 'nextFollowupDate') {
    const set = new Set<string>();

    for (const r of data) {
      if (key === 'invoiceNumber') set.add(r.invoiceNumber);
      if (key === 'address') set.add(r.address);
      if (key === 'status' && r.status) set.add(r.status);
      if (key === 'invoiceAmount' && r.invoiceAmount) set.add(r.invoiceAmount.toString());
      if (key === 'invoiceServicesItems' && r.invoiceServicesItems) set.add(r.invoiceServicesItems);
      if (key === 'followupsDates' && r.followupsDates){

        const fDates = r.followupsDates.map((fDate) => {
          set.add(moment(fDate).local().format('YYYY-MM-DD'))
          return
        })
        console.log("fDates")
        console.log(set)
        // set.add(fDates);
      } 
      if (key === 'nextFollowupDate' && r.nextFollowupDate) {
        const fDate = moment(r.nextFollowupDate).local().format('YYYY-MM-DD')
        set.add(fDate);
      } 
    }

    return Array.from(set).sort();
  }
  const invoiceNumberOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'invoiceNumber').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );

  const statusOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'status').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );
  const invoiceAmountOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'invoiceAmount').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );
  const addressOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'address').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );
  const serviceItemsOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'invoiceServicesItems').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );

  const followupsDatesOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'followupsDates').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );

  const nextFollowupDateOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'nextFollowupDate').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );

  const invoiceDateOptions = useMemo(() => {
    const map = new Map<string, string>();

    for (const r of invoices) {
      if (!r.invoiceDate) continue;

      const iso = r.invoiceDate.slice(0, 10); // YYYY-MM-DD
      const label = new Date(r.invoiceDate).toLocaleDateString();

      map.set(iso, label);
    }

    return Array.from(map.entries()).map(([value, label]) => ({
      value,  
      label, 
    }));
  }, [invoices]);

  const dueDateOptions = useMemo(() => {
    const map = new Map<string, string>();

    for (const r of invoices) {
      if (!r.dueDate) continue;

      const iso = r.dueDate.slice(0, 10); // YYYY-MM-DD
      const label = new Date(r.dueDate).toLocaleDateString();

      map.set(iso, label);
    }

    return Array.from(map.entries()).map(([value, label]) => ({
      value,  
      label, 
    }));
  }, [invoices]);

  const columns: ColumnDef<InvoiceData>[] = [
    {
      key: 'invoiceNumber',
      title: 'Invoice Number',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: invoiceNumberOptions,
    },
    {
      key: 'invoiceDate',
      title: 'Invoice Date',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: invoiceDateOptions,
      render: (r: InvoiceData) =>
        r.invoiceDate ? moment(r.invoiceDate).local().format('DD/MM/YYYY') : '—',
    },
    {
      key: 'dueDate',
      title: 'Due Date',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: dueDateOptions,
      render: (r: InvoiceData) =>
        r.dueDate ? moment(r.dueDate).local().format('DD/MM/YYYY') : '—',
    },
    {
      key: 'address',
      title: 'Address',
      filterable: true,
      filterOptions: addressOptions
    },
    {
      key: 'invoiceServicesItems',
      title: 'Service Items',
      filterable: true,
      filterOptions: serviceItemsOptions
    },
    {
      key: 'invoiceAmount',
      title: 'Amount',
      filterable: true,
      filterOptions: invoiceAmountOptions
    },
    {
      key: 'status',
      title: 'Status',
      filterable: true,
      filterType: 'multi',
      filterOptions: statusOptions
    },
    {
      key: 'followupsDates',
      title: 'Followups Dates',
      filterable: true,
      filterOptions: followupsDatesOptions,
      render: (r: InvoiceData) => (
        <>{
          r.followupsDates.map((fDate, index) => {
            return (<div key={index}>
              {moment(fDate).local().format('DD/MM/YYYY')}
            </div>)
          }) 
        }</>
      )
    },
    {
      key: 'nextFollowupDate',
      title: 'Next Followup dt',
      filterable: true,
      filterOptions: nextFollowupDateOptions,
      render: (r: InvoiceData) => (
        <>{
            moment(r.nextFollowupDate).local().format('DD/MM/YYYY')
        }</>
      )
    },
    {
      key: 'actions',
      title: 'Actions',
      // align: 'right',
      render: (r: InvoiceData) => (
        <RowActions
          onView={
              canView(userPermissions, "invoice")
              ? () => {
                  router.push(`/invoices/${r.id}?tenantId=${tenantId}`);
                }
              : undefined
            }
          onEdit={
            canEdit(userPermissions, "invoice")
            ? () => {
                router.push(`/invoices/${r.id}/edit${tenantId ? `?tenantId=${tenantId}` : ''}`);
              }
            : undefined
          }
          onDelete={
            canDelete(userPermissions, "invoice") ? () => {
              setActionMenu(null);
            }: undefined
          }
        />
      ),
    },
  ];
  return (
    <div className="p-4">
      <div className="overflow-x-auto">
        <DataTable
          data={invoices}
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
              <th className="text-center py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider w-8">
                <input type="checkbox" />
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Invoice #
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Invoice Date
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Due Date
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Address
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Invoice services/items
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Invoice Amount
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Followups Dates
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Next Followup dt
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
                  Loading invoices...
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
                  No invoices found
                </td>
              </tr>
            ) : (
              pagination.paginatedData.map((invoice: InvoiceData) => (
                <tr key={invoice.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-2 text-center w-8">
                    <input type="checkbox" />
                  </td>
                  <td className="py-3 px-2 text-sm font-medium text-gray-900">{invoice.invoiceNumber}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">{formatDate(invoice.invoiceDate)}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">{formatDate(invoice.dueDate)}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">{invoice.address}</td>
                  <td className="py-3 px-2 text-sm text-gray-700">{invoice.invoiceServicesItems}</td>
                  <td className="py-3 px-2 text-sm font-semibold text-gray-900">
                    {invoice.currency} {invoice.invoiceAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-2 text-left">
                    {getStatusBadge(invoice.status)}
                  </td>
                  <td className="py-3 px-2 text-sm text-gray-700">
                    {formatFollowupDates(invoice.followupsDates)}
                  </td>
                  <td className="py-3 px-2 text-sm text-gray-900">
                    {invoice.nextFollowupDate ? formatDate(invoice.nextFollowupDate) : 'N/A'}
                  </td>
                  <td className="py-3 px-2 relative">
                    <button
                      className="text-gray-400 hover:text-gray-600 text-lg px-2"
                      onClick={(e) => handleActionClick(invoice.id, e)}
                    >
                      ⋮
                    </button>
                    {actionMenu === invoice.id && (
                      <div className="absolute right-0 top-8 z-20 bg-white border border-gray-200 rounded shadow-lg text-gray-700 w-44 text-xs">
                        <button
                          disabled={!canCreate(userPermissions, "invoice")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center gap-2 text-purple-600"
                          onClick={() => {
                            // Handle send email action
                            console.log('Send email for invoice:', invoice.id);
                            // TODO: Open email modal or send invoice email
                            setActionMenu(null);
                          }}
                          title={!canCreate(userPermissions, "invoice") ? "No permission to send email" : "Send Email"}
                        >
                          <FaRegEnvelope className="text-sm" />
                          Send Email
                        </button>
                        <button
                          disabled={!canEdit(userPermissions, "invoice")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 disabled:hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2 text-blue-600 disabled:cursor-not-allowed"
                          onClick={() => {
                            // Handle edit invoice action
                            console.log('Edit invoice:', invoice.id);
                            // TODO: Navigate to invoice edit page
                            setActionMenu(null);
                          }}
                          title={!canEdit(userPermissions, "invoice") ? "No edit permission" : "Edit invoice"}
                        >
                          <FaEdit className="text-sm" />
                          Edit Invoice
                        </button>
                        <button
                          disabled={!canView(userPermissions, "invoice")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center gap-2 text-green-600"
                          onClick={() => {
                            // Handle view invoice action
                            console.log('View invoice:', invoice.id);
                            // TODO: Navigate to invoice view page or open modal
                            setActionMenu(null);
                          }}
                          title={!canView(userPermissions, "invoice") ? "No view permission" : "View invoice"}
                        >
                          <FaRegEye className="text-sm" />
                          View Invoice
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
  );
}
