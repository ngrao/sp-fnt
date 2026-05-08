import React, { useState, useMemo, useEffect } from "react";
import { ChevronUp, ChevronDown, Filter, Star, Pin, Maximize2, Eye, Pencil, Trash2 } from "lucide-react";
import { cardContainer } from "@/shared/lib/ui";
import TablePagination from "@/shared/components/TablePagination";
import { useUserStore } from "@/shared/store/useUserStore";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { canEdit, canDelete, PermissionData } from "@/shared/lib/permissionUtils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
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
import DataTable, { ColumnDef } from "@/shared/components/DataTable";

export interface InvoiceAgeingBuckets {
  '0-7': number;
  '7-14': number;
  '15-30': number;
  '30-60': number;
  '60+': number;
}

interface AgeingInvoiceData {
  id: string;
  contactId: string;
  contactName: string;
  propertyId: string;
  propertyName: string;
  ageing: InvoiceAgeingBuckets;
}

interface PropertiesTableProps {
  tenantId?: string;
  onPropertyChange?: () => void;
  userPermissions?: string[];
}

export default function AgingByClientTable({ tenantId: propTenantId, onPropertyChange, userPermissions = [] }: PropertiesTableProps) {
  const [sortBy, setSortBy] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filterMenu, setFilterMenu] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<AgeingInvoiceData[] | []>([]);
  const [error, setError] = useState<string | null>(null);

  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({
    key: null,
    dir: null,
  });
  const [filters, setFilters] = useState<Record<string, string[]>>({});

  // Debug logging for permissions
  // // useEffect(() => {
  // //   console.log('📌 PropertiesTable received userPermissions:', userPermissions);
  // //   if (userPermissions.length > 0) {
  // //     const propsPermission = userPermissions.includes('invoice.manage');
  // //     console.log('📌 Invoice permission:', propsPermission);
  // //     console.log('📌 Can edit?', userPermissions.includes('invoice.edit'));
  // //   }
  // // }, [userPermissions]);
  // const [error, setError] = useState<string | null>(null);
  // const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  // const [deleting, setDeleting] = useState<string | null>(null);
  // const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  // const [propertyToDelete, setPropertyToDelete] = useState<{ id: string; address: string } | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  const router = useRouter();
  const user = useUserStore((state) => state.user);
  // Use prop tenantId if provided, otherwise fall back to user store
  const tenantId = propTenantId || user?.tenantId;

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

  // Fetch properties from backend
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
      // const response = await fetch(`${apiUrl}/invoices/client-property-ageing?tenantId=${tenantId}`);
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
      const response = await fetch(`${apiUrl}/invoices/client-property-ageing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqObj),
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch properties: ${response.statusText}`);
      }

      const data = await response.json();
      setInvoices(data);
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

  const totalRows = invoices.length

  // Sorting logic
  // const sortedInvoices = useMemo(() => {
  //   return [...invoices].sort((a, b) => {
  //     if (!sortBy) return 0;

  //     let aVal: any;
  //     let bVal: any;

  //     aVal = a[sortBy as keyof AgeingInvoiceData];
  //     bVal = b[sortBy as keyof AgeingInvoiceData];
      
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

  // // Pagination logic for sorted data
  // const totalRows = sortedInvoices.length;
  // const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  // const paginatedInvoices = useMemo(() => {
  //   const startIndex = (currentPage - 1) * rowsPerPage;
  //   const endIndex = startIndex + rowsPerPage;
  //   return sortedInvoices.slice(startIndex, endIndex);
  // }, [sortedInvoices, currentPage, rowsPerPage]);
  // // Sorting/filtering UI helpers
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
    { key: "client", label: "Client", sortable: true },
    { key: "peroperty", label: "Property", sortable: true },
    { key: "0-7", label: "0-7 Days", sortable: true },
    { key: "7-14", label: "7-14 Days", sortable: true },
    { key: "15-30", label: "15-30 Days", sortable: true },
    { key: "30-60", label: "30-60 Days", sortable: true },
    { key: "60", label: "60+ Days", sortable: true },
    { key: "total_over_due", label: "Total Overdue", sortable: true },
  ];

  function columnValuesForInvoice(data: AgeingInvoiceData[], key: 'contactName' | 'propertyName') {
    const set = new Set<string>();

    for (const r of data) {
      if (key === 'contactName') set.add(r.contactName);
      if (key === 'propertyName' && r.propertyName) set.add(r.propertyName);
      
    }

    return Array.from(set).sort();
  }
  const clientNameOptions = useMemo(
    () =>
      columnValuesForInvoice(invoices, 'contactName').map(v => ({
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
  const columns: ColumnDef<AgeingInvoiceData>[] = [
    {
      key: 'contactName',
      title: 'Client',
      sortable: false,
      filterable: true,
      filterType: 'multi',
      filterOptions: clientNameOptions
    },
    {
      key: 'propertyName',
      title: 'Property',
      sortable: false,
      filterable: true,
      filterType: 'multi',
      filterOptions: propertyNameOptions
    },
    {
      key: '0-7',
      title: '0-7 days',
      sortable: false,
      render: (r: AgeingInvoiceData) => (
        r.ageing['0-7']
      )
    },
    {
      key: '7-14',
      title: '7- 15 days',
      sortable: false,
      render: (r: AgeingInvoiceData) => (
        r.ageing['7-14']
      )
    },
    {
      key: '15-30',
      title: '15 - 30 days',
      sortable: false,
      render: (r: AgeingInvoiceData) => (
        r.ageing['15-30']
      )
    },
    {
      key: '30-60',
      title: '30-60 days',
      sortable: false,
      render: (r: AgeingInvoiceData) => (
        r.ageing['30-60']
      )
    },
    {
      key: '60',
      title: '60+ days',
      sortable: false,
      render: (r: AgeingInvoiceData) => (
        r.ageing['60+']
      )
    },
    {
      key: 'total_over_due',
      title: 'Total Overdue',
      sortable: false
    },
  ];
  return (
    <>
      {/* Success Badge */}
      {showDeleteSuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5">
          <Badge className="bg-green-500 text-white text-base py-2 px-4 shadow-lg">
            ✓ Property deleted successfully!
          </Badge>
        </div>
      )}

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
                  <td colSpan={8} className="px-1 py-8 text-center text-gray-500">
                    Loading data...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="px-1 py-8 text-center text-red-500">
                    {error}
                  </td>
                </tr>
              ) : paginatedInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-1 py-8 text-center text-gray-500">
                    No data found
                  </td>
                </tr>
              ) : (
                paginatedInvoices.map((row: AgeingInvoiceData, index: number) => (
                  <tr
                    key={row.contactId}
                    className={`border-b border-gray-200 hover:bg-gray-50 cursor-pointer ${selectedRows.has(row.contactId) ? 'bg-teal-100' : ''}`}
                  >
                    <td className="px-1 py-2 align-middle text-center">
                      {row.contactName}
                    </td>
                    <td className="px-1 py-2 align-middle text-center">
                      {row.propertyName}
                    </td>
                    <td className="px-1 py-2 align-middle text-gray-900 font-medium">{row.ageing['0-7']}</td>
                    <td className="px-1 py-2 align-middle text-gray-700">{row.ageing['7-14']}</td>
                    <td className="px-1 py-2 align-middle text-gray-700">
                      {row.ageing['15-30']}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      {row.ageing['30-60']}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      {row.ageing['60+']}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      {0}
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
