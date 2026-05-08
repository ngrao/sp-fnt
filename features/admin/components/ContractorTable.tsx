import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { FaDollarSign } from "react-icons/fa";
import { canEdit, canDelete, canView } from "@/shared/lib/permissionUtils";
import DataTable, { ColumnDef } from "@/shared/components/DataTable";
import RowActions from "@/shared/components/RowActions";
import { API_BASE_URL, API_ENDPOINTS } from "@/shared/lib/config/config";
import { Star } from "lucide-react";

interface ContractorData {
  id: string;
  name: string;
  plan: string;
  jobs: number;
  quotes: number;
  invoice: number;
  status: 'Active' | 'Inactive';
  avatar?: string;
  rating: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ContractorTableProps {
  tenantId?: string;
  userPermissions?: string[];
  onContractorChange?: () => void;
  onEditTenant?: (tenantId: string) => void;
}

export default function ContractorTable({ userPermissions = [], onContractorChange, onEditTenant }: ContractorTableProps) {
  const router = useRouter();
  const [contractors, setContractors] = useState<ContractorData[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({
    key: null,
    dir: null,
  });
  const [filters, setFilters] = useState<Record<string, string[]>>({});

  const STATIC_IMG = "/samepage-property.jpg";

  // Fetch contractors from backend
  const fetchContractors = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.list}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch contractors: ${response.statusText}`);
      }

      const data = await response.json();
      const DEFAULT_RATING = 5;

      const normalized: ContractorData[] = Array.isArray(data)
        ? data.map((t: any) => ({
            id: t.id,
            name: t.name,
            plan: t.plan || "",
            jobs: t.jobs ?? 0,
            quotes: t.quotes ?? 0,
            invoice: t.invoices ?? 0,
            status: t.status ? t.status.charAt(0).toUpperCase() + t.status.slice(1) : "Active",
            avatar: STATIC_IMG,
            rating: DEFAULT_RATING,
          }))
        : [];

      // Apply client-side sorting if needed
      let sortedData = [...normalized];
      if (sort.key && sort.dir) {
        sortedData.sort((a, b) => {
          const aVal = (a as any)[sort.key!];
          const bVal = (b as any)[sort.key!];
          if (typeof aVal === 'string' && typeof bVal === 'string') {
            return sort.dir === 'asc'
              ? aVal.toLowerCase().localeCompare(bVal.toLowerCase())
              : bVal.toLowerCase().localeCompare(aVal.toLowerCase());
          }
          if (typeof aVal === 'number' && typeof bVal === 'number') {
            return sort.dir === 'asc' ? aVal - bVal : bVal - aVal;
          }
          return 0;
        });
      }

      // Apply client-side filtering
      let filteredData = sortedData;
      Object.entries(filters).forEach(([key, values]) => {
        if (values && values.length > 0) {
          filteredData = filteredData.filter(item => {
            const itemValue = String((item as any)[key]);
            return values.includes(itemValue);
          });
        }
      });

      setTotalRows(filteredData.length);

      // Apply client-side pagination
      const paginatedData = filteredData.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
      );

      setContractors(paginatedData);
    } catch (err) {
      console.error('Error fetching contractors:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContractors();
  }, []);

  useEffect(() => {
    fetchContractors();
  }, [currentPage, rowsPerPage, sort, filters]);

  const editTenant = (tenantId: string) => {
    if (onEditTenant) {
      onEditTenant(tenantId);
    }
  }

  const handleDelete = async (contractorId: string) => {
    // if (!confirm('Are you sure you want to delete this contractor?')) {
    //   return;
    // }

    try {
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.delete}/${contractorId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete contractor: ${response.statusText}`);
      }

      // Refresh the list
      fetchContractors();

      // Notify parent component
      if (onContractorChange) {
        onContractorChange();
      }
    } catch (err) {
      console.error('Error deleting contractor:', err);
      alert(err instanceof Error ? err.message : 'Failed to delete contractor');
    }
  };

  const handleStatusChange = async (contractorId: string, newStatus: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.update}/${contractorId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update status: ${response.statusText}`);
      }

      // Refresh the list
      fetchContractors();

      if (onContractorChange) {
        onContractorChange();
      }
    } catch (err) {
      console.error('Error updating contractor status:', err);
      alert(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const getStatusDropdown = (contractor: ContractorData) => {
    const statusStyles: Record<string, string> = {
      'Active': 'bg-green-100 text-green-800 border-green-300',
      'Inactive': 'bg-red-100 text-red-800 border-red-300',
    };
    const style = statusStyles[contractor.status] || 'bg-gray-100 text-gray-800 border-gray-300';
    return (
      <select
        value={contractor.status}
        onChange={(e) => handleStatusChange(contractor.id, e.target.value)}
        className={`px-2 py-1 text-xs font-semibold rounded-full border cursor-pointer outline-none ${style}`}
      >
        <option value="Inactive">Inactive</option>
        <option value="Active">Active</option>
      </select>
    );
  };

  const renderRating = (rating: number) => {
    return (
      <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`h-3.5 w-3.5 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'fill-gray-200 text-gray-200'}`}
          />
        ))}
      </div>
    );
  };

  // Filter options
  function columnValuesForContractor(data: ContractorData[], key: 'name' | 'plan' | 'status') {
    const set = new Set<string>();
    for (const r of data) {
      if (key === 'name' && r.name) set.add(r.name);
      if (key === 'plan' && r.plan) set.add(r.plan);
      if (key === 'status' && r.status) set.add(r.status);
    }
    return Array.from(set).sort();
  }

  const nameOptions = useMemo(
    () =>
      columnValuesForContractor(contractors, 'name').map(v => ({
        label: v,
        value: v,
      })),
    [contractors]
  );

  const planOptions = useMemo(
    () =>
      columnValuesForContractor(contractors, 'plan').map(v => ({
        label: v,
        value: v,
      })),
    [contractors]
  );

  const statusOptions = useMemo(
    () =>
      columnValuesForContractor(contractors, 'status').map(v => ({
        label: v,
        value: v,
      })),
    [contractors]
  );

  const columns: ColumnDef<ContractorData>[] = [
    {
      key: 'id',
      title: '',
      render: () => (
        <input type="checkbox" className="w-4 h-4" />
      )
    },
    {
      key: 'images',
      title: 'Images',
      sortable: false,
      render: (r: ContractorData) => (
        <img src={r.avatar || STATIC_IMG} alt="Contractor" className="w-8 h-8 rounded object-cover mx-auto" />
      )
    },
    {
      key: 'name',
      title: 'Name of Contractor',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: nameOptions,
    },
    {
      key: 'plan',
      title: 'Plan',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: planOptions,
    },
    {
      key: 'jobs',
      title: 'Job Count',
      sortable: true,
    },
    {
      key: 'quotes',
      title: 'Quote Count',
      sortable: true,
    },
    {
      key: 'invoice',
      title: 'Invoice Total',
      sortable: true,
      render: (r: ContractorData) => (
        <span>${typeof r.invoice === 'number' ? r.invoice.toLocaleString('en-US', { minimumFractionDigits: 0 }) : r.invoice}</span>
      )
    },
    {
      key: 'status',
      title: 'Status',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: statusOptions,
      render: (r: ContractorData) => getStatusDropdown(r)
    },
    {
      key: 'actions',
      title: 'Actions',
      // align: 'right',
      render: (r: ContractorData) => (
        <RowActions
          onView={
            () => router.push(`/contractor-dashboard?tenantId=${r.id}`)
            // canView(userPermissions, "dashboard")
            //   ? () => {
            //       router.push(`/contractor-dashboard?tenantId=${r.id}`);
            //     }
            //   : () => {console.log("in else")}
          }
          onEdit={
            () => editTenant(r.id)
            // canEdit(userPermissions, "dashboard")
            //   ? () => {
            //       // Handle edit action
            //     }
            //   : undefined
          }
          onDelete={
            canDelete(userPermissions, "dashboard")
              ? () => {
                  handleDelete(r.id);
                }
              : undefined
          }
        //   extraActions={[
        //     {
        //       label: 'Payment',
        //       title: 'Payment',
        //       onClick: () => {
        //         // Handle payment action
        //         console.log('Payment for contractor:', r.id);
        //       },
        //       icon: <FaDollarSign className="text-sm" />,
        //     },
        //   ]}
        />
      ),
    },
  ];

  return (
    <div className="p-4">
      <div className="overflow-x-auto">
        <DataTable
          data={contractors}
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
      </div>
    </div>
  );
}
