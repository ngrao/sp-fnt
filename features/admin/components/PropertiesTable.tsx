import React, { useState, useMemo, useEffect } from "react";
import { ClipboardList } from "lucide-react";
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
import RowActions from "@/shared/components/RowActions";

interface PropertyData {
  id: string;
  name: string;
  address: string;
  strataPlan?: string;
  servicesOpted: string[];
  contacts: Array<{
    name: string;
    role: string;
    email?: string;
    phone?: string;
  }>;
  recentJobs: Array<{
    status: string;
    priority: string;
    createdAt: Date;
  }>;
  activeQuotes: number;
  rating?: number;
}

interface PropertiesTableProps {
  tenantId?: string;
  onPropertyChange?: () => void;
  userPermissions?: string[];
}

export default function PropertiesTable({ tenantId: propTenantId, onPropertyChange, userPermissions = [] }: PropertiesTableProps) {
  const [sortBy, setSortBy] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filterMenu, setFilterMenu] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);

  // Debug logging for permissions
  useEffect(() => {
    console.log('📌 PropertiesTable received userPermissions:', userPermissions);
    if (userPermissions.length > 0) {
      const propsPermission = userPermissions.includes('property.manage');
      console.log('📌 Properties permission:', propsPermission);
      console.log('📌 Can edit?', userPermissions.includes('property.edit'));
    }
  }, [userPermissions]);
  const [error, setError] = useState<string | null>(null);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [propertyToDelete, setPropertyToDelete] = useState<{ id: string; address: string } | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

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
  const handleRowSelect = (id: string) => {
    console.log("id", id)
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
  const fetchProperties = async () => {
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
      const response = await fetch(`${apiUrl}/properties/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqObj),
      });
      // const response = await fetch(`${apiUrl}/properties?${params}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch properties: ${response.statusText}`);
      }

      const result = await response.json();
      // Handle both old format (array) and new format ({ data, total })
      if (Array.isArray(result)) {
        setProperties(result);
        setTotalRows(result.length);
      } else {
        setProperties(result.data || []);
        setTotalRows(result.total || 0);
      }
    } catch (err) {
      console.error('Error fetching properties:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch properties');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    

    fetchProperties();
  }, [tenantId]);

  useEffect(() => {
    console.log("filters .....")
    console.log(filters)
    fetchProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView, currentPage, rowsPerPage, sort, filters]);

  const handleDelete = async (propertyId: string) => {
    setDeleting(propertyId);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
      const response = await fetch(`${apiUrl}/properties/${propertyId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete property: ${response.statusText}`);
      }

      // Remove the property from the list
      setProperties(prev => prev.filter(p => p.id !== propertyId));
      setSelectedRows(prev => {
        const newSet = new Set(prev);
        newSet.delete(propertyId);
        return newSet;
      });
      setDeleteDialogOpen(false);
      setPropertyToDelete(null);

      // Show success badge
      setShowDeleteSuccess(true);
      setTimeout(() => {
        setShowDeleteSuccess(false);
      }, 1500);

      // Notify parent component to refresh stats
      if (onPropertyChange) {
        onPropertyChange();
      }
    } catch (err) {
      console.error('Error deleting property:', err);
      alert(err instanceof Error ? err.message : 'Failed to delete property');
      setDeleteDialogOpen(false);
      setPropertyToDelete(null);
    } finally {
      setDeleting(null);
    }
  };

  // Sorting logic
  // const sortedProperties = useMemo(() => {
  //   return [...properties].sort((a, b) => {
  //     if (!sortBy) return 0;

  //     let aVal: any;
  //     let bVal: any;

  //     if (sortBy === "servicesOpted") {
  //       aVal = a.servicesOpted.join(', ');
  //       bVal = b.servicesOpted.join(', ');
  //     } else {
  //       aVal = a[sortBy as keyof PropertyData];
  //       bVal = b[sortBy as keyof PropertyData];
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
  // }, [properties, sortBy, sortDir]);

  // Pagination logic for sorted data (totalRows is now from state, set by API response)
  // const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  // const paginatedProperties = useMemo(() => {
  //   const startIndex = (currentPage - 1) * rowsPerPage;
  //   const endIndex = startIndex + rowsPerPage;
  //   return sortedProperties.slice(startIndex, endIndex);
  // }, [sortedProperties, currentPage, rowsPerPage]);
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
    { key: "images", label: "Images", sortable: false },
    { key: "address", label: "Property addr.", sortable: true },
    { key: "strataPlan", label: "Strata Plan", sortable: true },
    { key: "servicesOpted", label: "Services opted", sortable: true },
    { key: "rating", label: "Rating", sortable: true },
    { key: "actions", label: "Actions", sortable: false },
  ];

  function columnValuesForProperty(data: PropertyData[], key: 'name' | 'address' | 'strataPlan' | 'servicesOpted' | 'contactName' ) {
    const set = new Set<string>();

    for (const r of data) {
      if (key === 'name') set.add(r.name);
      if (key === 'address') set.add(r.address);
      if (key === 'strataPlan' && r.strataPlan) set.add(r.strataPlan);
      if (key === 'servicesOpted' && r.servicesOpted) {
        r.servicesOpted.forEach(s => set.add(s));
      }
      if (key === 'contactName' && r.contacts?.[0]?.name) set.add(r.contacts[0].name);
    }

    return Array.from(set).sort();
  }
  const nameOptions = useMemo(
    () =>
      columnValuesForProperty(properties, 'name').map(v => ({
        label: v,
        value: v,
      })),
    [properties]
  );

  const addressOptions = useMemo(
    () =>
      columnValuesForProperty(properties, 'address').map(v => ({
        label: v,
        value: v,
      })),
    [properties]
  );

  const strataPlanOptions = useMemo(
    () =>
      columnValuesForProperty(properties, 'strataPlan').map(v => ({
        label: v,
        value: v,
      })),
    [properties]
  );

  const servicesOptedOptions = useMemo(
    () =>
      columnValuesForProperty(properties, 'servicesOpted').map(v => ({
        label: v,
        value: v,
      })),
    [properties]
  );

  const contactNameOptions = useMemo(
    () =>
      columnValuesForProperty(properties, 'contactName').map(v => ({
        label: v,
        value: v,
      })),
    [properties]
  );

  // const ratingOptions = useMemo(
  //   () =>
  //     columnValuesForProperty(properties, 'rating').map(v => ({
  //       label: v,
  //       value: v,
  //     })),
  //   [properties]
  // );

  const columns: ColumnDef<PropertyData>[] = [
    // {
    //   key: 'id',
    //   title: '',
    //   render: (r: PropertyData) => (
    //     <input
    //       type="checkbox"
    //       className="w-4 h-4"
    //       checked={selectedRows.has(r.id)}
    //       onChange={() => handleRowSelect(r.id)}
    //     />
    //   )
    // },
    {
      key: 'images',
      title: 'Images',
      sortable: false,
      render: (r: PropertyData) => (
        <><img src="/samepage-property.jpg" alt="Property" className="w-8 h-8 rounded object-cover mx-auto" /></>
      )
    },
    // {
    //   key: 'name',
    //   title: 'Property Name',
    //   sortable: true,
    //   filterable: true,
    //   filterType: 'multi',
    //   filterOptions: nameOptions,
    // },
    {
      key: 'address',
      title: 'Property addr.',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: addressOptions,
    },
    {
      key: 'contactName',
      title: 'Contact Name',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: contactNameOptions,
      render: (r: PropertyData) => r.contacts?.[0]?.name || 'N/A',
    },
    {
      key: 'strataPlan',
      title: 'Strata Plan'
    },
    {
      key: 'servicesOpted',
      title: 'Services opted',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: servicesOptedOptions,
    },
    // {
    //   key: 'rating',
    //   title: 'Rating'
    // },
    {
      key: 'actions',
      title: 'Actions',
      // align: 'right',
      render: (r: PropertyData) => (
        <RowActions
          onView={
              canView(userPermissions, "property")
              ? () => {
                  router.push(`/contractor-dashboard/properties/${r.id}?tenantId=${tenantId}`)
                }
              : undefined
            }
          onEdit={
            canEdit(userPermissions, "property")
            ? () => {
                router.push(`/contractor-dashboard/properties/edit/${r.id}${tenantId ? `?tenantId=${tenantId}` : ''}`)
              }
            : undefined
          }
          onDelete={
            canDelete(userPermissions, "invoice") ? () => {
              setPropertyToDelete({ id: r.id, address: r.address });
              setDeleteDialogOpen(true);
            }: undefined
          }
          extraActions={[
            {
              label: 'Scope of Works',
              title: 'Scope of Works',
              icon: <ClipboardList size={16} />,
              className: 'text-blue-500',
              onClick: () => {
                const params = new URLSearchParams();
                if (tenantId) params.set('tenantId', tenantId);
                params.set('propertyId', r.id);
                router.push(`/calendar/scopeOfWorks?${params.toString()}`);
              },
            },
          ]}
        />
      ),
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
            data={properties}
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
                <th className="font-medium px-1 py-2 text-xs align-middle text-center w-8">
                  <input type="checkbox" />
                </th>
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
                  <td colSpan={7} className="px-1 py-8 text-center text-gray-500">
                    Loading properties...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="px-1 py-8 text-center text-red-500">
                    {error}
                  </td>
                </tr>
              ) : paginatedProperties.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-1 py-8 text-center text-gray-500">
                    No properties found
                  </td>
                </tr>
              ) : (
                paginatedProperties.map((row: PropertyData, index: number) => (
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
                      <input
                        type="checkbox"
                        className="w-4 h-4"
                        checked={selectedRows.has(row.id)}
                        onChange={() => handleRowSelect(row.id)}
                      />
                    </td>
                    <td className="px-1 py-2 align-middle text-center">
                      <img src="/samepage-property.jpg" alt="Property" className="w-8 h-8 rounded object-cover mx-auto" />
                    </td>
                    <td className="px-1 py-2 align-middle text-gray-900 font-medium">{row.address}</td>
                    <td className="px-1 py-2 align-middle text-gray-700">{row.strataPlan || 'N/A'}</td>
                    <td className="px-1 py-2 align-middle text-gray-700">
                      {row.servicesOpted.length > 0 ? row.servicesOpted.join(', ') : 'N/A'}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`h-3.5 w-3.5 ${i < (row.rating || 0) ? 'fill-yellow-400 text-yellow-400' : 'fill-gray-200 text-gray-200'}`} />
                        ))}
                      </div>
                    </td>
                    <td className="px-1 py-2 align-middle">
                      <div className="flex items-center gap-1">
                        canView
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={!canView(userPermissions, "property")}
                                onClick={() => router.push(`/contractor-dashboard/properties/${row.id}`)}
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
                                variant="ghost"
                                size="icon"
                                onClick={() => router.push(`/contractor-dashboard/properties/edit/${row.id}${tenantId ? `?tenantId=${tenantId}` : ''}`)}
                                disabled={!canEdit(userPermissions, "property")}
                                className="h-8 w-8 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{canEdit(userPermissions, "property") ? "Edit" : "No edit permission"}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setPropertyToDelete({ id: row.id, address: row.address });
                                  setDeleteDialogOpen(true);
                                }}
                                disabled={deleting === row.id || !canDelete(userPermissions, "property")}
                                className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {deleting === row.id ? (
                                  <div className="h-4 w-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{canDelete(userPermissions, "property") ? "Delete" : "No delete permission"}</p>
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

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the property{' '}
              <span className="font-semibold">{propertyToDelete?.address}</span> and all associated data.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (propertyToDelete) {
                  handleDelete(propertyToDelete.id);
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
