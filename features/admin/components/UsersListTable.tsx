import React, { useState, useEffect, useMemo, useImperativeHandle, forwardRef } from "react";
import { usePagination } from "@/shared/hooks/usePagination";
import TablePagination from "@/shared/components/TablePagination";
import { FaRegEye, FaEdit, FaRegEnvelope } from "react-icons/fa";
import { useUserStore } from "@/shared/store/useUserStore";
import { PermissionData, canCreate, canDelete, canEdit, canView } from "@/shared/lib/permissionUtils";
import DataTable, { ColumnDef } from "@/shared/components/DataTable";
import RowActions from "@/shared/components/RowActions";

interface User {
    id: string;
    name: string;
    username: string;
    email: string;
    mobile: string;
    scope: string;
    roles: string;
    status: "Active" | "Inactive";
    createdAt?: Date;
}

interface UsersListTableProps {
  tenantId?: string | null;
  userPermissions?: string[];
  selectedUser: (data: any) => void;
  onViewUser?: (user: any) => void;
  onEditUser?: (user: any) => void;
  onDeleteUser?: (user: any) => void;
}

export interface UsersListTableRef {
  refresh: () => void;
}

const UsersListTable = forwardRef<UsersListTableRef, UsersListTableProps>(({ tenantId: propTenantId, userPermissions = [], selectedUser, onViewUser, onEditUser, onDeleteUser }, ref) => {
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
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
  const fetchUsers = async () => {
        if (!tenantId) return;
        try {
            setLoading(true);
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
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
            const response = await fetch(`${apiUrl}/users/tenant`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(reqObj),
            });
            if (response.ok) {
                const result = await response.json();
                // Handle both old format (array) and new format ({ data, total })
                if (Array.isArray(result)) {
                    setUsers(result);
                    setTotalRows(result.length);
                } else {
                    setUsers(result.data || []);
                    setTotalRows(result.total || 0);
                }
            }
        } catch (error) {
            console.error("Error fetching users:", error);
        } finally {
            setLoading(false);
        }
    };

  // Expose refresh method to parent via ref
  useImperativeHandle(ref, () => ({
    refresh: () => {
      fetchUsers();
    }
  }));

  useEffect(() => {
    console.log("calling users ")
    fetchUsers();
  }, [tenantId]);

  useEffect(() => {
    fetchUsers();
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

  function columnValuesForInvoice(data: User[], key: 'name' | 'username' | 'email' | 'mobile' | 'status' | 'roles' | 'scope') {
    const set = new Set<string>();

    for (const r of data) {
      if (key === 'name') set.add(r.name);
      if (key === 'username') set.add(r.username);
      if (key === 'status' && r.status) set.add(r.status);
      if (key === 'email' && r.email) set.add(r.email);
      if (key === 'mobile' && r.mobile) set.add(r.mobile);
      if (key === 'roles' && r.roles) set.add(r.roles);
      if (key === 'scope' && r.scope) set.add(r.scope);
    }

    return Array.from(set).sort();
  }
  const nameOptions = useMemo(
    () =>
      columnValuesForInvoice(users, 'name').map(v => ({
        label: v,
        value: v,
      })),
    [users]
  );

  const statusOptions = useMemo(
    () =>
      columnValuesForInvoice(users, 'status').map(v => ({
        label: v,
        value: v,
      })),
    [users]
  );
  const usernameOptions = useMemo(
    () =>
      columnValuesForInvoice(users, 'username').map(v => ({
        label: v,
        value: v,
      })),
    [users]
  );
  const emailOptions = useMemo(
    () =>
      columnValuesForInvoice(users, 'email').map(v => ({
        label: v,
        value: v,
      })),
    [users]
  );
  const mobileOptions = useMemo(
    () =>
      columnValuesForInvoice(users, 'mobile').map(v => ({
        label: v,
        value: v,
      })),
    [users]
  );
  const roleOptions = useMemo(
    () =>
      columnValuesForInvoice(users, 'roles').map(v => ({
        label: v,
        value: v,
      })),
    [users]
  );
  const scopeOptions = useMemo(
    () =>
      columnValuesForInvoice(users, 'scope').map(v => ({
        label: v,
        value: v,
      })),
    [users]
  );
  

  const columns: ColumnDef<User>[] = [
    {
      key: 'name',
      title: 'Name',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: nameOptions,
    },
    {
      key: 'username',
      title: 'Username',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: usernameOptions
    },
    {
      key: 'email',
      title: 'Email',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: emailOptions
    },
    {
      key: 'mobile',
      title: 'Mobile',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: mobileOptions
    },
    {
      key: 'status',
      title: 'Status',
      filterable: true,
      filterType: 'multi',
      filterOptions: statusOptions
    },
    {
      key: 'roles',
      title: 'Roles',
      filterable: true,
      filterOptions: roleOptions
    },
    {
      key: 'scope',
      title: 'Scope',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: scopeOptions
    },
    {
      key: 'actions',
      title: 'Actions',
      // align: 'right',
      render: (r: User) => (
        <RowActions
          onView={
              () => {
                  setActionMenu(null);
                  onViewUser?.(r);
                }
            }
          onEdit={
            () => {
                setActionMenu(null);
                onEditUser?.(r);
              }
          }
          onDelete={
            () => {
              setActionMenu(null);
              onDeleteUser?.(r);
            }
          }
        />
      ),
    },
  ];
  return (
    <div className="p-4">
      <div className="overflow-x-auto">
        <DataTable
          data={users}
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
          rowClick={(data) => selectedUser(data)}
        />
      </div>
    </div>
  );
});

UsersListTable.displayName = 'UsersListTable';

export default UsersListTable;
