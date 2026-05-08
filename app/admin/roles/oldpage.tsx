"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import { useBadgeNotification } from "@/shared/hooks/useBadgeNotification";
import { BadgeNotificationDisplay } from "@/shared/components/BadgeNotificationDisplay";
import LeftSidebar from "@/shared/components/LeftSidebar";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/shared/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/ui/select";
import {
    Search,
    Eye,
    Edit,
    Clock,
    ChevronLeft,
    ChevronRight,
    Plus
} from "lucide-react";
import { Checkbox } from "@/shared/ui/checkbox";
import { Textarea } from "@/shared/ui/textarea";

interface RolePermissions {
    jobs: { view: boolean; create: boolean; edit: boolean; delete: boolean };
    jobCalendar: { view: boolean; create: boolean; edit: boolean; delete: boolean };
    usersRoles: { view: boolean; create: boolean; edit: boolean; delete: boolean };
    properties: { view: boolean; create: boolean; edit: boolean; delete: boolean };
}

interface Role {
    id: string;
    name: string;
    description: string;
    scope: string;
    assignedUsers: number;
    status: "Active" | "Inactive";
    createdAt?: string;
    permissions?: RolePermissions;
}

interface Permission {
    module: string;
    resource: string;
    actions: string;
}

const mockRoles: Role[] = [
    {
        id: "1",
        name: "Contractor Admin",
        description: "Full access to all modules and configuration for this contractor.",
        scope: "Contractor",
        assignedUsers: 3,
        status: "Active",
    },
    {
        id: "2",
        name: "Staff – Supervisor",
        description: "Manage jobs and calendar for assigned teams: no access to user admin.",
        scope: "Contractor",
        assignedUsers: 5,
        status: "Active",
    },
    {
        id: "3",
        name: "Staff – Field worker",
        description: "Execute assigned jobs on mobile / app, capture photos and notes.",
        scope: "Contractor",
        assignedUsers: 18,
        status: "Active",
    },
    {
        id: "4",
        name: "Property Admin – Strata manager",
        description: "Can view jobs, quotes and invoices for linked properties: no editing.",
        scope: "Property admin",
        assignedUsers: 7,
        status: "Active",
    },
];

const mockPermissions: Permission[] = [
    {
        module: "Jobs",
        resource: "Jobs list & details",
        actions: "View, Create, Edit, Delete",
    },
    {
        module: "Calendar",
        resource: "Job calendar",
        actions: "View, Assign",
    },
    {
        module: "Users",
        resource: "User & role management",
        actions: "View, Create, Edit, Deactivate",
    },
    {
        module: "Properties",
        resource: "Property list & details",
        actions: "View, Edit",
    },
];

function RolesPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tenantId = searchParams.get("tenantId");
    const { notification, show: showNotification, hide: dismissNotification } = useBadgeNotification();

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedRole, setSelectedRole] = useState<Role | null>(null);
    const [editSelectedRole, setSEditelectedRole] = useState<Role | null>(null);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
    const [roles, setRoles] = useState<Role[]>([]);
    const [isLoadingRoles, setIsLoadingRoles] = useState(true);
    const [newRole, setNewRole] = useState({
        roleName: "",
        roleKey: "",
        description: "",
        scope: "Contractor",
        status: "Active",
        permissions: {
            jobs: { view: true, create: true, edit: true, delete: false },
            jobCalendar: { view: true, create: false, edit: true, delete: false },
            usersRoles: { view: true, create: false, edit: false, delete: false },
            properties: { view: true, create: false, edit: false, delete: false },
        }
    });

    // Check if mobile
    React.useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            if (mobile) setSidebarCollapsed(true);
        };

        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    // Fetch roles from backend
    const fetchRoles = async () => {
        if (!tenantId) return;

        try {
            setIsLoadingRoles(true);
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

            // Transform backend roles to match frontend interface
            const transformedRoles: Role[] = (result.data || []).map((dbRole: any) => {
                // Parse permissions - handle both string and object formats
                let permissions;
                if (dbRole.permissionsJson) {
                    if (typeof dbRole.permissionsJson === 'string') {
                        try {
                            permissions = JSON.parse(dbRole.permissionsJson);
                        } catch (e) {
                            permissions = {
                                jobs: { view: false, create: false, edit: false, delete: false },
                                jobCalendar: { view: false, create: false, edit: false, delete: false },
                                usersRoles: { view: false, create: false, edit: false, delete: false },
                                properties: { view: false, create: false, edit: false, delete: false },
                            };
                        }
                    } else {
                        // Already an object
                        permissions = dbRole.permissionsJson;
                    }
                } else {
                    permissions = {
                        jobs: { view: false, create: false, edit: false, delete: false },
                        jobCalendar: { view: false, create: false, edit: false, delete: false },
                        usersRoles: { view: false, create: false, edit: false, delete: false },
                        properties: { view: false, create: false, edit: false, delete: false },
                    };
                }

                return {
                    id: dbRole.id,
                    name: dbRole.name,
                    description: dbRole.description || "",
                    scope: dbRole.scope || "Contractor",
                    assignedUsers: dbRole.assignedUsers || dbRole.UserTenant?.length || 0,
                    status: dbRole.status || "Active",
                    createdAt: dbRole.createdAt, // Store creation date for sorting
                    permissions: permissions
                };
            });

            // Sort by creation date - newest first
            const sortedRoles = transformedRoles.sort((a: any, b: any) => {
                if (!a.createdAt || !b.createdAt) return 0;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });

            setRoles(sortedRoles);
            if (sortedRoles.length > 0 && !selectedRole) {
                setSelectedRole(sortedRoles[0]);
            }
        } catch (error) {
            console.error("Error fetching roles:", error);
            showNotification("Failed to load roles", "error", 3000);
        } finally {
            setIsLoadingRoles(false);
        }
    };

    // Load roles on component mount or when tenantId changes
    React.useEffect(() => {
        fetchRoles();
    }, [tenantId]);

    // Reset to page 1 when search query changes
    React.useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery]);

    /**
     * Handle save role - sends role and permissions to backend API
     * Handles both creating new roles and editing existing roles
     */
    const handleSaveRole = async () => {
        try {
            // Validate required fields
            if (!newRole.roleName || !newRole.roleName.trim()) {
                showNotification("Role name is required", "error", 3000);
                return;
            }

            if (!tenantId) {
                showNotification("Tenant ID is missing", "error", 3000);
                return;
            }

            const isEditing = editingRoleId !== null;

            // Prepare role data for API
            const roleData = {
                roleName: newRole.roleName.trim(),
                roleKey: newRole.roleKey?.trim() || undefined,
                description: newRole.description?.trim() || undefined,
                scope: newRole.scope,
                status: newRole.status,
                permissions: newRole.permissions,
            };

            // Call backend API - Use PATCH for editing, POST for creating
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
            const method = isEditing ? "PATCH" : "POST";
            const endpoint = isEditing ? `${apiUrl}/roles/${editingRoleId}` : `${apiUrl}/roles`;

            const response = await fetch(endpoint, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    "x-tenant-id": tenantId,
                },
                body: JSON.stringify(roleData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                showNotification(errorData.message || isEditing ? "Failed to update role" : "Failed to create role", "error", 3000);
                throw new Error(errorData.message || isEditing ? "Failed to update role" : "Failed to create role");
            }

            const result = await response.json();

            // Show success message
            const message = isEditing ? `Role "${newRole.roleName}" updated successfully!` : `Role "${newRole.roleName}" created successfully!`;
            showNotification(message, "success", 3000);

            // Reset form
            setNewRole({
                roleName: "",
                roleKey: "",
                description: "",
                scope: "Contractor",
                status: "Active",
                permissions: {
                    jobs: { view: true, create: true, edit: true, delete: false },
                    jobCalendar: { view: true, create: false, edit: true, delete: false },
                    usersRoles: { view: true, create: false, edit: false, delete: false },
                    properties: { view: true, create: false, edit: false, delete: false },
                }
            });

            // Clear editing state
            setEditingRoleId(null);

            // Close form
            setShowCreateForm(false);

            // Refresh the roles list
            await fetchRoles();
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to save role";
            dismissNotification();
            showNotification(message, "error", 3000);
            console.error("Error saving role:", error);
        }
    };

    /**
     * Action 1: Handle view role details - scrolls to the permissions section
     */
    const handleViewRoleDetails = (role: Role) => {
        setSelectedRole(role);
        // Scroll to the resources & actions section
        setTimeout(() => {
            const element = document.querySelector('[data-test-id="resources-actions-section"]');
            element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    /**
     * Action 2: Handle edit role - opens form with role data pre-filled
     */
    const handleEditRole = (role: Role) => {
        setEditingRoleId(role.id);
        setNewRole({
            roleName: role.name,
            roleKey: "",
            description: role.description,
            scope: role.scope,
            status: role.status,
            permissions: {
                jobs: { view: true, create: true, edit: true, delete: false },
                jobCalendar: { view: true, create: false, edit: true, delete: false },
                usersRoles: { view: true, create: false, edit: false, delete: false },
                properties: { view: true, create: false, edit: false, delete: false },
            }
        });
        setShowCreateForm(true);
        // Scroll to form
        setTimeout(() => {
            const element = document.querySelector('[data-test-id="create-role-form"]');
            element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    /**
     * Action 3: Handle toggle role status - activate/deactivate role
     */
    const handleToggleRoleStatus = async (role: Role) => {
        try {
            if (!tenantId) {
                showNotification("Tenant ID is missing", "error", 3000);
                return;
            }

            const newStatus = role.status === "Active" ? "Inactive" : "Active";

            // Call backend API to update role status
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
                showNotification(errorData.message || "Failed to update role status", "error", 3000);
                throw new Error(errorData.message || "Failed to update role status");
            }

            // Show success message
            showNotification(`Role "${role.name}" ${newStatus === "Active" ? "activated" : "deactivated"} successfully!`, "success", 3000);

            // Refresh the roles list
            await fetchRoles();
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to update role status";
            dismissNotification();
            showNotification(message, "error", 3000);
            console.error("Error updating role status:", error);
        }
    };

    /**
     * Generate resources and actions display based on role permissions
     * @param role - The role with permissions
     * @returns Array of Permission objects for display
     */
    const getResourcesAndActions = (role: Role | null): Permission[] => {
        if (!role || !role.permissions) return [];

        const permissions: Permission[] = [];

        // Jobs
        const jobActions = [];
        if (role.permissions.jobs.view) jobActions.push("View");
        if (role.permissions.jobs.create) jobActions.push("Create");
        if (role.permissions.jobs.edit) jobActions.push("Edit");
        if (role.permissions.jobs.delete) jobActions.push("Delete");
        if (jobActions.length > 0) {
            permissions.push({
                module: "Jobs",
                resource: "Jobs list & details",
                actions: jobActions.join(", ")
            });
        }

        // Job Calendar
        const calendarActions = [];
        if (role.permissions.jobCalendar.view) calendarActions.push("View");
        if (role.permissions.jobCalendar.create) calendarActions.push("Assign");
        if (role.permissions.jobCalendar.edit) calendarActions.push("Edit");
        if (role.permissions.jobCalendar.delete) calendarActions.push("Delete");
        if (calendarActions.length > 0) {
            permissions.push({
                module: "Calendar",
                resource: "Job calendar",
                actions: calendarActions.join(", ")
            });
        }

        // Users & Roles
        const usersRolesActions = [];
        if (role.permissions.usersRoles.view) usersRolesActions.push("View");
        if (role.permissions.usersRoles.create) usersRolesActions.push("Create");
        if (role.permissions.usersRoles.edit) usersRolesActions.push("Edit");
        if (role.permissions.usersRoles.delete) usersRolesActions.push("Deactivate");
        if (usersRolesActions.length > 0) {
            permissions.push({
                module: "Users",
                resource: "User & role management",
                actions: usersRolesActions.join(", ")
            });
        }

        // Properties
        const propertiesActions = [];
        if (role.permissions.properties.view) propertiesActions.push("View");
        if (role.permissions.properties.create) propertiesActions.push("Create");
        if (role.permissions.properties.edit) propertiesActions.push("Edit");
        if (role.permissions.properties.delete) propertiesActions.push("Delete");
        if (propertiesActions.length > 0) {
            permissions.push({
                module: "Properties",
                resource: "Property list & details",
                actions: propertiesActions.join(", ")
            });
        }

        return permissions;
    };

    const filteredRoles = roles.filter((role) => {
        const searchTerm = searchQuery.toLowerCase();
        return (
            role.name.toLowerCase().includes(searchTerm) ||
            role.description.toLowerCase().includes(searchTerm)
        );
    });

    const totalPages = Math.ceil(filteredRoles.length / rowsPerPage);
    const paginatedRoles = filteredRoles.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
    );

    return (
        <div className="flex h-screen overflow-hidden bg-gray-50">
            <LeftSidebar
                collapsed={sidebarCollapsed}
                setCollapsed={setSidebarCollapsed}
                isMobile={isMobile}
                mobileMenuOpen={mobileMenuOpen}
                setMobileMenuOpen={setMobileMenuOpen}
                activeItem="roles"
                tenantId={tenantId || undefined}
            />

            <div
                className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : (isMobile ? "ml-0" : "ml-64")
                    }`}
            >
                {/* Header Component */}
                <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
                    <div className="flex items-center justify-between gap-2 sm:gap-4">
                        <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-0.5">
                                ADMINISTRATION
                            </p>
                            <h1 className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 mb-0.5 truncate">
                                Roles & Permissions
                            </h1>
                            <p className="text-sm text-gray-600 hidden sm:block">
                                Define reusable roles and assign resources & actions the users can perform.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6">
                    {notification && (
                        <BadgeNotificationDisplay
                            message={notification.message}
                            variant={notification.variant}
                            onDismiss={dismissNotification}
                        />
                    )}
                    <div className="space-y-4 sm:space-y-6">
                        {/* Roles Table Section */}
                        <div className="bg-white rounded-lg shadow-sm p-3 sm:p-4 md:p-6">
                            <div className="mb-4">
                                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-end gap-4 mb-4">
                                    <Button
                                        className="bg-orange-500 hover:bg-orange-600 w-full sm:w-auto shrink-0"
                                        onClick={() => setShowCreateForm(!showCreateForm)}
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Add new role
                                    </Button>
                                </div>

                                {/* Create Role Form - Inline */}
                                {showCreateForm && (
                                    <div className="bg-orange-50 border border-orange-100 rounded-lg p-6 mb-4" data-test-id="create-role-form">
                                        <div className="mb-4">
                                            <h3 className="text-xl font-bold text-gray-900">Create new role</h3>
                                            <p className="text-sm text-gray-700 leading-relaxed mt-1" style={{ lineHeight: '1.6' }}>
                                                Define name, description, scope and the resources/actions this role can access.
                                            </p>
                                        </div>

                                        <div className="space-y-4">
                                            {/* Row 1: Role name and Role key */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Role name
                                                    </label>
                                                    <Input
                                                        placeholder="Staff – Supervisor"
                                                        value={newRole.roleName}
                                                        onChange={(e) => setNewRole({ ...newRole, roleName: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Role key (optional)
                                                    </label>
                                                    <Input
                                                        placeholder="STAFF_SUPERVISOR"
                                                        value={newRole.roleKey}
                                                        onChange={(e) => setNewRole({ ...newRole, roleKey: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                </div>
                                            </div>

                                            {/* Row 2: Description */}
                                            <div>
                                                <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                    Description
                                                </label>
                                                <Textarea
                                                    placeholder="e.g. Can manage jobs for their team, view calendar and update job status but cannot manage users."
                                                    value={newRole.description}
                                                    onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                                                    className="bg-white min-h-[80px]"
                                                />
                                            </div>

                                            {/* Row 3: Scope and Status */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Scope
                                                    </label>
                                                    <Select
                                                        value={newRole.scope}
                                                        onValueChange={(value) => setNewRole({ ...newRole, scope: value })}
                                                    >
                                                        <SelectTrigger className="bg-white">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="Contractor">Contractor (this tenant only)</SelectItem>
                                                            <SelectItem value="Property admin">Property admin</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Status
                                                    </label>
                                                    <Select
                                                        value={newRole.status}
                                                        onValueChange={(value) => setNewRole({ ...newRole, status: value })}
                                                    >
                                                        <SelectTrigger className="bg-white">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="Active">Active</SelectItem>
                                                            <SelectItem value="Inactive">Inactive</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </div>

                                            {/* Resources & actions section */}
                                            <div className="mt-6">
                                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 mb-3">
                                                    <h4 className="text-base font-bold text-gray-900">Resources & actions</h4>
                                                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                                                        <button
                                                            type="button"
                                                            className="shrink-0 w-full sm:w-auto"
                                                            style={{
                                                                border: '2px solid #F97316',
                                                                color: '#F97316',
                                                                backgroundColor: 'transparent',
                                                                padding: '6px 16px',
                                                                fontSize: '14px',
                                                                fontWeight: '500',
                                                                borderRadius: '6px',
                                                                cursor: 'pointer',
                                                                transition: 'all 0.2s'
                                                            }}
                                                            onMouseEnter={(e) => {
                                                                e.currentTarget.style.backgroundColor = '#fff7f0';
                                                                e.currentTarget.style.borderColor = '#EA580C';
                                                                e.currentTarget.style.color = '#EA580C';
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.currentTarget.style.backgroundColor = 'transparent';
                                                                e.currentTarget.style.borderColor = '#F97316';
                                                                e.currentTarget.style.color = '#F97316';
                                                            }}
                                                            onClick={() => {
                                                                setNewRole({
                                                                    ...newRole,
                                                                    permissions: {
                                                                        jobs: { view: true, create: true, edit: true, delete: true },
                                                                        jobCalendar: { view: true, create: true, edit: true, delete: true },
                                                                        usersRoles: { view: true, create: true, edit: true, delete: true },
                                                                        properties: { view: true, create: true, edit: true, delete: true },
                                                                    }
                                                                });
                                                            }}
                                                        >
                                                            Select all
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="shrink-0 w-full sm:w-auto"
                                                            style={{
                                                                border: '2px solid #F97316',
                                                                color: '#F97316',
                                                                backgroundColor: 'transparent',
                                                                padding: '6px 16px',
                                                                fontSize: '14px',
                                                                fontWeight: '500',
                                                                borderRadius: '6px',
                                                                cursor: 'pointer',
                                                                transition: 'all 0.2s'
                                                            }}
                                                            onMouseEnter={(e) => {
                                                                e.currentTarget.style.backgroundColor = '#fff7f0';
                                                                e.currentTarget.style.borderColor = '#EA580C';
                                                                e.currentTarget.style.color = '#EA580C';
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.currentTarget.style.backgroundColor = 'transparent';
                                                                e.currentTarget.style.borderColor = '#F97316';
                                                                e.currentTarget.style.color = '#F97316';
                                                            }}
                                                            onClick={() => {
                                                                setNewRole({
                                                                    ...newRole,
                                                                    permissions: {
                                                                        jobs: { view: false, create: false, edit: false, delete: false },
                                                                        jobCalendar: { view: false, create: false, edit: false, delete: false },
                                                                        usersRoles: { view: false, create: false, edit: false, delete: false },
                                                                        properties: { view: false, create: false, edit: false, delete: false },
                                                                    }
                                                                });
                                                            }}
                                                        >
                                                            Unselect all
                                                        </button>
                                                    </div>
                                                </div>
                                                <p className="text-sm text-gray-700 mb-3" style={{ lineHeight: '1.6' }}>
                                                    Tick which modules and actions belong to this role. You can refine later from role details.
                                                </p>

                                                {/* Permissions Table */}
                                                <div className="border border-gray-200 rounded-lg overflow-hidden bg-white overflow-x-auto">
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow className="bg-gray-50">
                                                                <TableHead className="min-w-[140px] sm:w-[200px]">
                                                                    <span className="text-xs sm:text-sm">Module / feature</span>
                                                                </TableHead>
                                                                <TableHead className="text-center w-16 sm:w-24">
                                                                    <span className="text-xs sm:text-sm">View</span>
                                                                </TableHead>
                                                                <TableHead className="text-center w-16 sm:w-24">
                                                                    <span className="text-xs sm:text-sm">Create</span>
                                                                </TableHead>
                                                                <TableHead className="text-center w-16 sm:w-24">
                                                                    <span className="text-xs sm:text-sm">Edit</span>
                                                                </TableHead>
                                                                <TableHead className="text-center w-16 sm:w-24">
                                                                    <span className="text-xs sm:text-sm">Delete</span>
                                                                </TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            <TableRow>
                                                                <TableCell className="font-medium text-xs sm:text-sm">Jobs</TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox

                                                                        checked={newRole.permissions.jobs.view}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobs: { ...newRole.permissions.jobs, view: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.jobs.create}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobs: { ...newRole.permissions.jobs, create: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.jobs.edit}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobs: { ...newRole.permissions.jobs, edit: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.jobs.delete}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobs: { ...newRole.permissions.jobs, delete: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                            </TableRow>
                                                            <TableRow>
                                                                <TableCell className="font-medium text-xs sm:text-sm">Job calendar</TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.jobCalendar.view}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobCalendar: { ...newRole.permissions.jobCalendar, view: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.jobCalendar.create}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobCalendar: { ...newRole.permissions.jobCalendar, create: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.jobCalendar.edit}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobCalendar: { ...newRole.permissions.jobCalendar, edit: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.jobCalendar.delete}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    jobCalendar: { ...newRole.permissions.jobCalendar, delete: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                            </TableRow>
                                                            <TableRow>
                                                                <TableCell className="font-medium text-xs sm:text-sm">Users & roles</TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.usersRoles.view}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    usersRoles: { ...newRole.permissions.usersRoles, view: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.usersRoles.create}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    usersRoles: { ...newRole.permissions.usersRoles, create: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.usersRoles.edit}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    usersRoles: { ...newRole.permissions.usersRoles, edit: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.usersRoles.delete}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    usersRoles: { ...newRole.permissions.usersRoles, delete: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                            </TableRow>
                                                            <TableRow>
                                                                <TableCell className="font-medium text-xs sm:text-sm">Properties</TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.properties.view}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    properties: { ...newRole.permissions.properties, view: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.properties.create}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    properties: { ...newRole.permissions.properties, create: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.properties.edit}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    properties: { ...newRole.permissions.properties, edit: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-center">
                                                                    <Checkbox
                                                                        checked={newRole.permissions.properties.delete}
                                                                        onCheckedChange={(checked) =>
                                                                            setNewRole({
                                                                                ...newRole,
                                                                                permissions: {
                                                                                    ...newRole.permissions,
                                                                                    properties: { ...newRole.permissions.properties, delete: !!checked }
                                                                                }
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                            </TableRow>
                                                        </TableBody>
                                                    </Table>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex justify-end gap-3 mt-6">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowCreateForm(false);
                                                    setEditingRoleId(null);
                                                }}
                                                style={{
                                                    backgroundColor: '#828385',
                                                    color: '#ffffff',
                                                    padding: '8px 24px',
                                                    fontSize: '14px',
                                                    fontWeight: '500',
                                                    borderRadius: '6px',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    transition: 'background-color 0.2s'
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b7280'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#828385'}
                                            >
                                                Cancel
                                            </button>
                                            <Button
                                                className="bg-orange-500 hover:bg-orange-600"
                                                onClick={handleSaveRole}
                                            >
                                                {editingRoleId ? "Update role" : "Save role"}
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {/* Search and Filters */}
                                <div className="flex flex-col gap-3">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <Input
                                            placeholder="Search by role name, description..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="pl-10 h-9 w-full"
                                        />
                                    </div>
                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm text-gray-600 whitespace-nowrap">Rows:</span>
                                            <Select
                                                value={rowsPerPage.toString()}
                                                onValueChange={(value) => setRowsPerPage(Number(value))}
                                            >
                                                <SelectTrigger className="w-20 h-9">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="10">10</SelectItem>
                                                    <SelectItem value="25">25</SelectItem>
                                                    <SelectItem value="50">50</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="flex items-center justify-center gap-1 sm:ml-auto">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                                disabled={currentPage === 1}
                                                className="h-9 w-9"
                                            >
                                                <ChevronLeft className="w-4 h-4" />
                                            </Button>
                                            <span className="text-sm text-gray-600 px-2 whitespace-nowrap min-w-[60px] text-center">
                                                {currentPage} / {totalPages}
                                            </span>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                                disabled={currentPage === totalPages}
                                                className="h-9 w-9"
                                            >
                                                <ChevronRight className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Table */}
                            {isLoadingRoles ? (
                                <div className="flex items-center justify-center h-64">
                                    <div className="text-center">
                                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                                        <p className="mt-4 text-gray-600">Loading roles...</p>
                                    </div>
                                </div>
                            ) : roles.length === 0 ? (
                                <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border border-gray-200">
                                    <div className="text-center">
                                        <p className="text-gray-600">No roles found. Create your first role!</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="min-w-[150px]">
                                                    <span className="text-xs sm:text-sm">Role name</span>
                                                </TableHead>
                                                <TableHead className="hidden md:table-cell">
                                                    <span className="text-xs sm:text-sm">Description</span>
                                                </TableHead>
                                                <TableHead className="hidden lg:table-cell">
                                                    <span className="text-xs sm:text-sm">Scope</span>
                                                </TableHead>
                                                <TableHead className="hidden sm:table-cell">
                                                    <span className="text-xs sm:text-sm">Assigned users</span>
                                                </TableHead>
                                                <TableHead>
                                                    <span className="text-xs sm:text-sm">Status</span>
                                                </TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {paginatedRoles.map((role) => (
                                                <TableRow
                                                    key={role.id}
                                                    className={`cursor-pointer ${selectedRole?.id === role.id
                                                        ? "bg-orange-50 hover:bg-orange-100"
                                                        : "hover:bg-gray-50"
                                                        }`}
                                                    onClick={() =>
                                                        setSelectedRole(selectedRole?.id === role.id ? null : role)
                                                    }
                                                >
                                                    <TableCell className="font-medium text-gray-900">
                                                        <div>
                                                            <div className="text-sm sm:text-base">{role.name}</div>
                                                            <div className="text-xs text-gray-600 mt-1 md:hidden line-clamp-2">{role.description}</div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-gray-900 text-sm hidden md:table-cell">
                                                        {role.description}
                                                    </TableCell>
                                                    <TableCell className="hidden lg:table-cell">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                role.scope === "Contractor"
                                                                    ? "bg-orange-50 text-orange-600 border-orange-200 text-xs"
                                                                    : "bg-orange-50 text-orange-600 border-orange-200 text-xs"
                                                            }
                                                        >
                                                            {role.scope}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-gray-900 text-sm hidden sm:table-cell">
                                                        {role.assignedUsers}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                role.status === "Active"
                                                                    ? "bg-green-50 text-green-600 border-green-200"
                                                                    : "bg-gray-50 text-gray-700 border-gray-200"
                                                            }
                                                        >
                                                            {role.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center justify-end gap-1 sm:gap-2">
                                                            <button
                                                                className="p-1.5 hover:bg-gray-100 rounded-full transition-colors group relative hidden sm:flex"
                                                                title="View role details"
                                                                onClick={() => handleViewRoleDetails(role)}
                                                            >
                                                                <Eye className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                                                            </button>
                                                            <button
                                                                className="p-1.5 sm:p-2 bg-orange-100 hover:bg-orange-200 rounded-full transition-colors group relative"
                                                                title="Edit role"
                                                                onClick={() => handleEditRole(role)}
                                                            >
                                                                <Edit className="w-3 h-3 sm:w-4 sm:h-4 text-orange-500" />
                                                            </button>
                                                            <button
                                                                className="p-1.5 sm:p-2 bg-teal-100 hover:bg-teal-200 rounded-full transition-colors group relative hidden md:flex"
                                                                title="Activate / deactivate role"
                                                                onClick={() => handleToggleRoleStatus(role)}
                                                            >
                                                                <Clock className="w-4 h-4 text-teal-600" />
                                                            </button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}

                            {/* Resources & Actions Section */}
                            {selectedRole && (
                                <div className="mt-6" data-test-id="resources-actions-section">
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
                                </div>
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default function RolesPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
            <RolesPageContent />
        </Suspense>
    );
}


