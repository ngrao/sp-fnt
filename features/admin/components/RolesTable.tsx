import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/shared/store/useUserStore";
import DataTable, { ColumnDef } from "@/shared/components/DataTable";
import RowActions from "@/shared/components/RowActions";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Clock, Eye, Plus } from "lucide-react";
import { RoleCreateForm } from "@/features/admin/components/AddRole";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

interface RolePermissions {
  jobs: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  jobCalendar: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  usersRoles: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  properties: { view: boolean; create: boolean; edit: boolean; delete: boolean };
}

interface AssignedUser {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
}

interface Permission {
  module: string;
  resource: string;
  actions: string;
}

interface RoleData {
  id: string;
  name: string;
  description: string;
  scope: string;
  assignedUsers: number;
  assignedUsersList: AssignedUser[];
  status: "Active" | "Inactive";
  createdAt?: string;
  permissions?: RolePermissions;
  landingPage?: string;
}

interface RolesTableProps {
  tenantId?: string;
  userPermissions?: string[];
  onNotification?: (message: string, variant: "success" | "error", duration?: number) => void;
}

export default function RolesTable({ tenantId: propTenantId, userPermissions = [], onNotification }: RolesTableProps) {
  const router = useRouter();
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<RoleData | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [editSelectedRole, setEditSelectedRole] = useState<RoleData | null>(null);

  const user = useUserStore((state) => state.user);
  const tenantId = propTenantId || user?.tenantId;

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({
    key: null,
    dir: null,
  });
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [usersPage, setUsersPage] = useState(1);
  const [usersRowsPerPage, setUsersRowsPerPage] = useState(5);

  const toPermissionsMap = (rows: any[]) => {
    const result: any = {};
    const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'manage'] as const;
    for (const row of rows) {
      const code = row.permission.code;
      const [module, action] = code.split('.');
      if (!module || !action) continue;
      if (!ACTIONS.includes(action as any)) continue;
      if (!result[module]) {
        result[module] = { view: false, create: false, edit: false, delete: false };
      }
      (result[module] as any)[action] = true;
    }
    return result;
  };

  const fetchRoles = async () => {
    if (!tenantId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
      const response = await fetch(`${apiUrl}/roles/tenant/${tenantId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "x-tenant-id": tenantId,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch roles");
      }

      const result = await response.json();

      const transformedRoles: RoleData[] = (result.data || []).map((dbRole: any) => {
        const permissions = toPermissionsMap(dbRole.perms);
        return {
          id: dbRole.id,
          name: dbRole.name,
          description: dbRole.description || "",
          scope: dbRole.scope || "Contractor",
          assignedUsers: dbRole.assignedUsers || dbRole.UserTenant?.length || 0,
          assignedUsersList: dbRole.assignedUsersList || [],
          status: dbRole.status || "Active",
          createdAt: dbRole.createdAt,
          permissions: permissions,
          landingPage: dbRole.landingPage || "dashboard",
        };
      });

      // Sort by creation date - newest first
      const sortedRoles = transformedRoles.sort((a: any, b: any) => {
        if (!a.createdAt || !b.createdAt) return 0;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      setRoles(sortedRoles);
      setTotalRows(sortedRoles.length);
      if (sortedRoles.length > 0 && !selectedRole) {
        setSelectedRole(sortedRoles[0]);
      }
    } catch (error) {
      console.error("Error fetching roles:", error);
      onNotification?.("Failed to load roles", "error", 3000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, [tenantId]);

  // Client-side filtering
  const filteredRoles = useMemo(() => {
    let result = [...roles];

    if (filters.name?.length) {
      result = result.filter(r => filters.name.includes(r.name));
    }
    if (filters.scope?.length) {
      result = result.filter(r => filters.scope.includes(r.scope));
    }
    if (filters.status?.length) {
      result = result.filter(r => filters.status.includes(r.status));
    }

    // Client-side sorting
    if (sort.key) {
      const dir = sort.dir === 'asc' ? 1 : -1;
      result.sort((a: any, b: any) => {
        const valA = typeof a[sort.key!] === 'string' ? a[sort.key!].toLowerCase() : a[sort.key!];
        const valB = typeof b[sort.key!] === 'string' ? b[sort.key!].toLowerCase() : b[sort.key!];
        if (valA < valB) return -dir;
        if (valA > valB) return dir;
        return 0;
      });
    }

    return result;
  }, [roles, filters, sort]);

  // Client-side pagination
  const paginatedRoles = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredRoles.slice(start, start + rowsPerPage);
  }, [filteredRoles, currentPage, rowsPerPage]);

  const handleViewRoleDetails = (role: RoleData) => {
    setSelectedRole(role);
    setTimeout(() => {
      const element = document.querySelector('[data-test-id="resources-actions-section"]');
      element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleEditRole = (role: RoleData) => {
    setEditingRoleId(role.id);
    setEditSelectedRole(role);
    setShowCreateForm(true);
  };

  const handleDeleteRole = async (role: RoleData) => {
    if (!confirm(`Delete role "${role.name}"? This cannot be undone.`)) return;
    try {
      if (!tenantId) {
        onNotification?.("Tenant ID is missing", "error", 3000);
        return;
      }
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
      const response = await fetch(`${apiUrl}/roles/${role.id}`, {
        method: "DELETE",
        headers: { "x-tenant-id": tenantId },
      });
      if (!response.ok) {
        const errorData = await response.json();
        onNotification?.(errorData.message || "Failed to delete role", "error", 3000);
        return;
      }
      onNotification?.(`Role "${role.name}" deleted successfully`, "success", 3000);
      if (selectedRole?.id === role.id) setSelectedRole(null);
      await fetchRoles();
    } catch (error) {
      console.error("Error deleting role:", error);
      onNotification?.("Failed to delete role", "error", 3000);
    }
  };

  const handleToggleRoleStatus = async (role: RoleData) => {
    try {
      if (!tenantId) {
        onNotification?.("Tenant ID is missing", "error", 3000);
        return;
      }

      const newStatus = role.status === "Active" ? "Inactive" : "Active";

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
      const response = await fetch(`${apiUrl}/roles/${role.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-tenant-id": tenantId,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        onNotification?.(errorData.message || "Failed to update role status", "error", 3000);
        throw new Error(errorData.message || "Failed to update role status");
      }

      onNotification?.(`Role "${role.name}" ${newStatus === "Active" ? "activated" : "deactivated"} successfully!`, "success", 3000);
      await fetchRoles();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update role status";
      console.error("Error updating role status:", error);
    }
  };

  const getResourcesAndActions = (role: any): Permission[] => {
    if (!role || !role.permissions) return [];

    const permissions: Permission[] = [];
    for (const module of Object.keys(role.permissions)) {
      const actions = [];
      for (const action of Object.keys(role.permissions[module])) {
        if (role.permissions[module][action]) {
          actions.push(action);
        }
      }
      permissions.push({
        module: module,
        resource: module,
        actions: actions.join(", "),
      });
    }
    return permissions;
  };

  // Filter options
  function columnValuesForRole(data: RoleData[], key: 'name' | 'scope' | 'status') {
    const set = new Set<string>();
    for (const r of data) {
      if (key === 'name') set.add(r.name);
      if (key === 'scope') set.add(r.scope);
      if (key === 'status') set.add(r.status);
    }
    return Array.from(set).sort();
  }

  const nameOptions = useMemo(
    () => columnValuesForRole(roles, 'name').map(v => ({ label: v, value: v })),
    [roles]
  );

  const scopeOptions = useMemo(
    () => columnValuesForRole(roles, 'scope').map(v => ({ label: v, value: v })),
    [roles]
  );

  const statusOptions = useMemo(
    () => columnValuesForRole(roles, 'status').map(v => ({ label: v, value: v })),
    [roles]
  );

  useEffect(() => {
    setUsersPage(1);
  }, [selectedRole?.id]);

  const columns: ColumnDef<RoleData>[] = [
    {
      key: 'name',
      title: 'Role Name',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: nameOptions,
      render: (r: RoleData) => (
        <div>
          <div className="font-medium text-gray-900">{r.name}</div>
          <div className="text-xs text-gray-500 mt-0.5 line-clamp-1 md:hidden">{r.description}</div>
        </div>
      ),
    },
    {
      key: 'description',
      title: 'Description',
      render: (r: RoleData) => (
        <span className="text-gray-700">{r.description || r.name}</span>
      ),
    },
    {
      key: 'scope',
      title: 'Scope',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: scopeOptions,
      render: (r: RoleData) => (
        <Badge
          variant="outline"
          className="bg-orange-50 text-orange-600 border-orange-200 text-xs"
        >
          {r.scope}
        </Badge>
      ),
    },
    {
      key: 'assignedUsers',
      title: 'Assigned Users',
      sortable: true,
    },
    {
      key: 'status',
      title: 'Status',
      sortable: true,
      filterable: true,
      filterType: 'multi',
      filterOptions: statusOptions,
      render: (r: RoleData) => (
        <Badge
          variant="outline"
          className={
            r.status === "Active"
              ? "bg-green-50 text-green-600 border-green-200"
              : "bg-gray-50 text-gray-700 border-gray-200"
          }
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      title: 'Actions',
      render: (r: RoleData) => (
        <RowActions
          onView={() => handleViewRoleDetails(r)}
          onEdit={() => handleEditRole(r)}
          onDelete={() => handleDeleteRole(r)}
          extraActions={[
            {
              label: 'Toggle Status',
              title: r.status === 'Active' ? 'Deactivate' : 'Activate',
              onClick: () => handleToggleRoleStatus(r),
              icon: <Clock size={16} />,
              className: 'text-teal-600',
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button
          className="bg-orange-500 hover:bg-orange-600"
          onClick={() => setShowCreateForm(!showCreateForm)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add new role
        </Button>
      </div>

      {showCreateForm && (
        <div className="mb-4">
          <RoleCreateForm
            editSelectedRole={editSelectedRole}
            onSuccess={() => {
              setShowCreateForm(false);
              setEditingRoleId(null);
              setEditSelectedRole(null);
              fetchRoles();
            }}
          />
        </div>
      )}

      <DataTable
        data={paginatedRoles}
        columns={columns}
        loading={loading}
        page={currentPage}
        pageSize={rowsPerPage}
        total={filteredRoles.length}
        onPageChange={setCurrentPage}
        onPageSizeChange={(s: number) => {
          setRowsPerPage(s);
          setCurrentPage(1);
        }}
        onSortChange={setSort}
        onFilterChange={setFilters}
        rowClick={(role: RoleData) => setSelectedRole(selectedRole?.id === role.id ? null : role)}
        showRowsPerPage
        showPaginationArrows
      />

      {/* Resources & Actions + Assigned Users Section */}
      {selectedRole && (
        <div className="mt-6 grid gap-2 md:grid-cols-2" data-test-id="resources-actions-section">
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead colSpan={3} className="bg-white">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 py-2">
                      <div>
                        <h2 className="text-xs text-gray-500 uppercase tracking-wide font-light mb-1">
                          RESOURCES & ACTIONS FOR ROLE
                        </h2>
                        <h3 className="text-xl font-bold text-gray-900">
                          {selectedRole.name}
                        </h3>
                      </div>
                      <Button variant="outline" size="sm" className="shrink-0 w-full sm:w-auto">
                        <Eye className="w-4 h-4 mr-2" />
                        Read-only preview
                      </Button>
                    </div>
                  </TableHead>
                </TableRow>
                <TableRow>
                  <TableHead className="text-xs sm:text-sm">Module</TableHead>
                  <TableHead className="text-xs sm:text-sm">Resource</TableHead>
                  <TableHead className="text-xs sm:text-sm">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {getResourcesAndActions(selectedRole).map((permission, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium text-gray-900 text-xs sm:text-sm">
                      {permission.module}
                    </TableCell>
                    <TableCell className="text-gray-900 text-xs sm:text-sm">
                      {permission.resource}
                    </TableCell>
                    <TableCell className="text-gray-900 text-xs sm:text-sm">
                      {permission.actions}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="border border-gray-200 rounded-lg">
            <div className="px-4 pt-4 pb-2">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-light mb-1">ASSIGNED USERS</p>
              <h3 className="text-xl font-bold text-gray-900">
                {selectedRole.name} ({selectedRole.assignedUsers})
              </h3>
            </div>
            <DataTable<AssignedUser>
              data={(selectedRole.assignedUsersList ?? []).slice(
                (usersPage - 1) * usersRowsPerPage,
                usersPage * usersRowsPerPage,
              )}
              columns={[
                { key: 'name',  title: 'Name',   render: (u) => u.name  || '-' },
                { key: 'email', title: 'Email',  render: (u) => u.email || '-' },
                { key: 'phone', title: 'Mobile', render: (u) => u.phone || '-' },
              ] as ColumnDef<AssignedUser>[]}
              total={selectedRole.assignedUsersList?.length ?? 0}
              page={usersPage}
              pageSize={usersRowsPerPage}
              onPageChange={setUsersPage}
              onPageSizeChange={(s: number) => {
                setUsersRowsPerPage(s);
                setUsersPage(1);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
