import React, { useState, useMemo, useEffect } from "react";
import { ChevronUp, ChevronDown, Filter, Star, Pin, Maximize2, Eye, Pencil, Trash2 } from "lucide-react";
import { cardContainer } from "@/shared/lib/ui";
import TablePagination from "@/shared/components/TablePagination";
import { useUserStore } from "@/shared/store/useUserStore";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { canEdit, canDelete, PermissionData, canView } from "@/shared/lib/permissionUtils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import DataTable, { ColumnDef } from "@/shared/components/DataTable";
import RowActions from "@/shared/components/RowActions";
interface InvoiceData {
    id: string,
    invoiceNumber: string,
    invoiceDate: string,
    dueDate: string,
    address: string,
    invoiceServicesItems: string,
    invoiceAmount: string,
    status: string,
    followupsDates: string,
    nextFollowupDate: string,
    currency: string,
    createdAt: string,
    updatedAt: string,
    contact: string,
    propertyName: string,
    dueDays: number,
    outstanding: string
}

interface PropertiesTableProps {
  tenantId?: string;
  onPropertyChange?: () => void;
  userPermissions?: string[];
}

export default function InvoicesTable({ tenantId: propTenantId, onPropertyChange, userPermissions = [] }: PropertiesTableProps) {
  const [sortBy, setSortBy] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filterMenu, setFilterMenu] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalRows, setTotalRows] = useState(0);

  // Debug logging for permissions
  useEffect(() => {
    console.log('📌 IncvoicesTable received userPermissions:', userPermissions);
    if (userPermissions.length > 0) {
      const propsPermission = userPermissions.includes('invoice.manage');
      console.log('📌 Invoices permission:', propsPermission);
      console.log('📌 Can edit?', userPermissions.includes('invoice.edit'));
    }
  }, [userPermissions]);
  const [error, setError] = useState<string | null>(null);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  
  const router = useRouter();
  const user = useUserStore((state) => state.user);
  // Use prop tenantId if provided, otherwise fall back to user store
  const tenantId = propTenantId || user?.tenantId;

  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({
    key: null,
    dir: null,
  });

  const [filters, setFilters] = useState<Record<string, string[]>>({});

  // Handle row selection
  // const handleRowSelect = (id: string) => {
  //   setSelectedRows(prev => {
  //     const newSet = new Set(prev);
  //     if (newSet.has(id)) {
  //       newSet.delete(id);
  //     } else {
  //       newSet.add(id);
  //     }
  //     return newSet;
  //   });
  // };

  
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
        // const response = await fetch(`${apiUrl}/invoices?tenantId=${tenantId}`);

        if (!response.ok) {
          throw new Error(`Failed to fetch properties: ${response.statusText}`);
        }

        const result = await response.json();
        if (Array.isArray(result)) {
          setInvoices(result);
          setTotalRows(result.length);
        } else {
          setInvoices(result.data || []);
          setTotalRows(result.total || 0);
        }
        // setInvoices(data);
      } catch (err) {
        console.error('Error fetching properties:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch properties');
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

  

  // Sorting logic
  // const sortedInvoices = useMemo(() => {
  //   return [...invoices].sort((a, b) => {
  //     if (!sortBy) return 0;

  //     let aVal: any;
  //     let bVal: any;

  //     if (sortBy === "invoiceServicesItems") {
  //       aVal = a.invoiceServicesItems.join(', ');
  //       bVal = b.invoiceServicesItems.join(', ');
  //     } else {
  //       aVal = a[sortBy as keyof InvoiceData];
  //       bVal = b[sortBy as keyof InvoiceData];
  //     }

  //     if (typeof aVal === "string" && typeof bVal === "string") {
  //       if (aVal.toLowerCase() < bVal.toLowerCase()) return sortDir === "asc" ? -1 : 1;
  //       if (aVal.toLowerCase() > bVal.toLowerCase()) return sortDir === "asc" ? 1 : -1;
  //       return 0;
  //     }
  //     if (typeof aVal === "number" && typeof bVal === "number") {
  //       if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
  //       if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
  //       return 0;
  //     }
  //     return 0;
  //   });
  // }, [invoices, sortBy, sortDir]);

  // Pagination logic for sorted data
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  // const paginatedInvoices = useMemo(() => {
  //   const startIndex = (currentPage - 1) * rowsPerPage;
  //   const endIndex = startIndex + rowsPerPage;
  //   return sortedInvoices.slice(startIndex, endIndex);
  // }, [sortedInvoices, currentPage, rowsPerPage]);
  // Sorting/filtering UI helpers
  // const handleSort = (col: string, dir?: "asc" | "desc") => {
  //   setSortBy(col);
  //   setSortDir(dir ? dir : (sortDir === "asc" ? "desc" : "asc"));
  //   setFilterMenu(null);
  //   setCurrentPage(1); // Reset to first page when sorting
  // };
  // const handleFilterClick = (col: string, e: React.MouseEvent) => {
  //   e.stopPropagation();
  //   setFilterMenu(filterMenu === col ? null : col);
  // };

  // Column definitions for mapping (matching screenshot)
  const columnss = [
    { key: "invoiceNumber", label: "Invoice", sortable: true },
    { key: "invoiceDate", label: "Invoice Date", sortable: true },
    { key: "dueDate", label: "Due Date", sortable: true },
    { key: "contact", label: "Client", sortable: true },
    { key: "propertyName", label: "Property", sortable: true },
    { key: "status", label: "Status", sortable: true },
    { key: "invoiceAmount", label: "Total", sortable: true },
    { key: "outstanding", label: "Outstanding", sortable: true },
    { key: "invoiceServicesItems", label: "Service", sortable: true },
    { key: "actions", label: "Actions", sortable: false },
  ];

  function columnValuesForInvoice(data: InvoiceData[], key: 'invoiceNumber' | 'propertyName' | 'invoiceDate' | 'status' | 'invoiceAmount' | 'outstanding' | 'invoiceServicesItems' | 'contact') {
    const set = new Set<string>();

    for (const r of data) {
      if (key === 'invoiceNumber') set.add(r.invoiceNumber);
      if (key === 'propertyName' && r.propertyName) set.add(r.propertyName);
      if (key === 'status' && r.status) set.add(r.status);
      if (key === 'invoiceAmount' && r.invoiceAmount) set.add(r.invoiceAmount);
      if (key === 'contact' && r.contact) set.add(r.contact);
      if (key === 'outstanding' && r.outstanding) set.add(r.outstanding);
      if (key === 'invoiceServicesItems' && r.invoiceServicesItems) set.add(r.invoiceServicesItems);
      if (key === 'invoiceDate' && r.invoiceDate) {
        set.add(new Date(r.invoiceDate).toLocaleDateString());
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

  const propertyNameOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'propertyName').map(v => ({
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
  const outstandingOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'outstanding').map(v => ({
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

  const contactOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'contact').map(v => ({
        label: v,
        value: v,
      })),
    [invoices]
  );

  // const createdDateOptions = useMemo(
  //   () =>
  //     columnValuesForRoles(rawRoles, 'createdAt').map(v => ({
  //       label: v,
  //       value: v,
  //     })),
  //   [rawRoles]
  // );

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
        r.invoiceDate ? new Date(r.invoiceDate).toLocaleDateString() : '—',
    },
    {
      key: 'dueDate',
      title: 'Due Date',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: dueDateOptions,
      render: (r: InvoiceData) =>
        r.dueDate ? new Date(r.dueDate).toLocaleDateString() : '—',
    },
    {
      key: 'contact',
      title: 'Contact',
      filterable: true,
      filterOptions: contactOptions
    },
    {
      key: 'propertyName',
      title: 'Property',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: propertyNameOptions
    },
    {
      key: 'status',
      title: 'Status',
      filterable: true,
      filterOptions: statusOptions
    },
    {
      key: 'invoiceAmount',
      title: 'Amount',
      filterable: true,
      filterOptions: invoiceAmountOptions
    },
    {
      key: 'outstanding',
      title: 'Outstanding',
      filterable: true,
      filterOptions: outstandingOptions
    },
    {
      key: 'invoiceServicesItems',
      title: 'Service Items',
      filterable: true,
      filterOptions: serviceItemsOptions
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
                  router.push(`/invoices/${r.id}?tenantId=${tenantId}`)
                }
              : undefined
            }
          onEdit={
            canEdit(userPermissions, "invoice")
            ? () => {
                router.push(`/invoices/${r.id}/edit${tenantId ? `?tenantId=${tenantId}` : ''}`)
              }
            : undefined
          }
          onDelete={
            canDelete(userPermissions, "invoice") ? () => { 
              // handleDelete(r.id) 
            }: undefined
          }
        />
      ),
    },
  ];

  return (
    <>
      
      {/* Desktop Table View */}
      <div className={`${cardContainer} p-2 relative`}>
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
          {/* <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400 bg-gray-50 h-[32px] border-b border-gray-300">
                {columns.map((col, idx) => (
                  <th
                    key={col.key}
                    className={`font-medium px-1 py-2 text-xs align-middle cursor-pointer relative${col.key === "images" ? " w-16 text-center" : " text-left"}`}
                    onClick={col.sortable ? () => handleSort(col.key) : undefined}
                  >
                    <span className="inline-flex items-center">
                      {col.label}
                      {col.sortable && (
                        <>
                          <span className="inline-flex items-center ml-1">
                            {sortBy === col.key ? (sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : <span className="inline-block opacity-50"><ChevronUp className="h-3 w-3" /></span>}
                            <span className="ml-1 cursor-pointer" onClick={e => handleFilterClick(col.key, e)}><Filter className="h-3 w-3" /></span>
                            {filterMenu === col.key && (
                              <div className="absolute left-0 top-7 z-10 bg-white border border-gray-200 rounded shadow text-gray-700 w-40 text-xs">
                                <button className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center" onClick={() => handleSort(col.key, "asc")}><ChevronUp className="h-3 w-3 mr-2" />Sort Ascending</button>
                                <button className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center" onClick={() => handleSort(col.key, "desc")}><ChevronDown className="h-3 w-3 mr-2" />Sort Descending</button>
                                <button className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center"><Pin className="h-3 w-3 mr-2" />Pin Column</button>
                                <button className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center"><Maximize2 className="h-3 w-3 mr-2" />Auto size Column</button>
                              </div>
                            )}
                          </span>
                        </>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-1 py-8 text-center text-gray-500">
                    Loading data...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={10} className="px-1 py-8 text-center text-red-500">
                    {error}
                  </td>
                </tr>
              ) : paginatedInvoices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-1 py-8 text-center text-gray-500">
                    No data found
                  </td>
                </tr>
              ) : (
                paginatedInvoices.map((row: InvoiceData, index: number) => (
                  <tr
                    key={row.id}
                    className={`border-b border-gray-200 hover:bg-gray-50 cursor-pointer ${selectedRows.has(row.id) ? 'bg-teal-100' : ''}`}
                    onClick={(e) => {
                      // Don't trigger row selection if clicking on checkbox or action button
                      if ((e.target as HTMLElement).closest('input[type="checkbox"]') || (e.target as HTMLElement).closest('button')) {
                        return;
                      }
                      handleRowSelect(row.id);
                    }}
                  >
                    
                    <td className="px-1 py-2 align-middle text-center">
                      {row.invoiceNumber}
                    </td>
                    <td className="px-1 py-2 align-middle text-center">
                      {row.invoiceDate}
                    </td>
                    <td className="px-1 py-2 align-middle text-gray-900 font-medium">{row.dueDate + (row.dueDays > 0 ? ' ('+row.dueDays+')' : '')}</td>
                    <td className="px-1 py-2 align-middle text-gray-700">{row.contact}</td>
                    <td className="px-1 py-2 align-middle text-gray-700">
                      {row.propertyName}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      {row.status}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      {row.invoiceAmount}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      {'N/A'}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      {row.invoiceServicesItems.length > 0 ? row.invoiceServicesItems : 'N/A'}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      <div className="flex items-center gap-1">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                disabled={!canView(userPermissions, "invoice")}
                                title={canView(userPermissions, "invoice") ? "View" : "No view permission"}
                                variant="ghost"
                                size="icon"
                                onClick={() => router.push(`/invoices/${row.id}?tenantId=${tenantId}`)}
                                className="h-8 w-8 hover:bg-blue-50"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>View</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                title={canEdit(userPermissions, "invoice") ? "Edit" : "No edit permission"}
                                variant="ghost"
                                size="icon"
                                onClick={() => router.push(`/invoices/${row.id}/edit${tenantId ? `?tenantId=${tenantId}` : ''}`)}
                                disabled={!canEdit(userPermissions, "invoice")}
                                className="h-8 w-8 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{canEdit(userPermissions, "invoice") ? "Edit" : "No edit permission"}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table> */}
        </div>

        {/* <TablePagination
          currentPage={currentPage}
          totalRows={totalRows}
          rowsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
          onRowsPerPageChange={(newRowsPerPage) => {
            setRowsPerPage(newRowsPerPage);
            setCurrentPage(1);
          }}
        /> */}
      </div>
    </>
  );
}
