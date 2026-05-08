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
interface PaymentData {
    id: string,
    receivedAt: string,
    amount: string,
    method: string,
}

interface PaymentsTableProps {
  tenantId?: string;
  invoiceId?: any;
  userPermissions?: PermissionData[];
}

export default function PaymentsTable({ tenantId: propTenantId, invoiceId, userPermissions = [] }: PaymentsTableProps) {
  const [sortBy, setSortBy] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filterMenu, setFilterMenu] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [payments, setPayments] = useState<PaymentData[]>([]);
  const [loading, setLoading] = useState(true);

  // Debug logging for permissions
  useEffect(() => {
    console.log('📌 IncvoicesTable received userPermissions:', userPermissions);
    if (userPermissions.length > 0) {
      const propsPermission = userPermissions.find(p => p.module?.toLowerCase() === 'invoices');
      console.log('📌 Properties permission:', propsPermission);
      console.log('📌 Can edit?', propsPermission?.permissions?.toLowerCase().includes('edit'));
    }
  }, [userPermissions]);
  const [error, setError] = useState<string | null>(null);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  
  const router = useRouter();
  const user = useUserStore((state) => state.user);
  // Use prop tenantId if provided, otherwise fall back to user store
  const tenantId = propTenantId || user?.tenantId;

  // Handle row selection
  const handleRowSelect = (id: string) => {
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  
    // Fetch properties from backend
    useEffect(() => {
      const fetchPayments = async () => {
        if (!tenantId) {
          setLoading(false);
          return;
        }
  
        try {
          setLoading(true);
          setError(null);
  
          // Use environment variable or default to localhost:3001
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
          const response = await fetch(`${apiUrl}/invoices/getPayments?tenantId=${tenantId}&invoiceId=${invoiceId}`);
  
          if (!response.ok) {
            throw new Error(`Failed to fetch properties: ${response.statusText}`);
          }
  
          const data = await response.json();
          setPayments(data);
        } catch (err) {
          console.error('Error fetching properties:', err);
          setError(err instanceof Error ? err.message : 'Failed to fetch properties');
        } finally {
          setLoading(false);
        }
      };
  
      fetchPayments();
    }, [tenantId]);

  

  // Sorting logic
  const sortedInvoices = useMemo(() => {
    return [...payments].sort((a, b) => {
      if (!sortBy) return 0;

      let aVal: any;
      let bVal: any;

      
    aVal = a[sortBy as keyof PaymentData];
    bVal = b[sortBy as keyof PaymentData];
      

      if (typeof aVal === "string" && typeof bVal === "string") {
        if (aVal.toLowerCase() < bVal.toLowerCase()) return sortDir === "asc" ? -1 : 1;
        if (aVal.toLowerCase() > bVal.toLowerCase()) return sortDir === "asc" ? 1 : -1;
        return 0;
      }
      if (typeof aVal === "number" && typeof bVal === "number") {
        if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
        if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
        return 0;
      }
      return 0;
    });
  }, [payments, sortBy, sortDir]);

  // Pagination logic for sorted data
  const totalRows = sortedInvoices.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  const paginatedInvoices = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return sortedInvoices.slice(startIndex, endIndex);
  }, [sortedInvoices, currentPage, rowsPerPage]);
  // Sorting/filtering UI helpers
  const handleSort = (col: string, dir?: "asc" | "desc") => {
    setSortBy(col);
    setSortDir(dir ? dir : (sortDir === "asc" ? "desc" : "asc"));
    setFilterMenu(null);
    setCurrentPage(1); // Reset to first page when sorting
  };
  const handleFilterClick = (col: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFilterMenu(filterMenu === col ? null : col);
  };

  // Column definitions for mapping (matching screenshot)
  const columns = [
    { key: "receivedAt", label: "Date", sortable: true },
    { key: "amount", label: "Amount", sortable: true },
    { key: "method", label: "Method", sortable: true },
  ];

  return (
    <>
      
      {/* Desktop Table View */}
      <div className={`${cardContainer} p-2 relative`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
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
                paginatedInvoices.map((row: PaymentData, index: number) => (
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
                      {row.receivedAt}
                    </td>
                    <td className="px-1 py-2 align-middle text-center">
                      {row.amount}
                    </td>
                    <td className="px-1 py-2 align-middle text-center">
                      {row.method}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          currentPage={currentPage}
          totalRows={totalRows}
          rowsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
          onRowsPerPageChange={(newRowsPerPage) => {
            setRowsPerPage(newRowsPerPage);
            setCurrentPage(1);
          }}
        />
      </div>
    </>
  );
}
