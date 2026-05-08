"use client";

import React, { useState, Suspense, useEffect, useRef } from "react";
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
    ArrowUpDown,
    Filter,
    Search,
    Eye,
    Edit,
    Clock,
    Link as LinkIcon,
    Mail,
    ChevronLeft,
    ChevronRight,
    Plus
} from "lucide-react";
import UsersListTable, { UsersListTableRef } from "@/features/admin/components/UsersListTable";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";

interface User {
    id: string;
    name: string;
    title: string;
    email: string;
    mobile: string;
    scope: string;
    roles: string[];
    status: "Active" | "Inactive";
    createdAt?: Date;
}

interface Role {
    id: string;
    name: string;
    description?: string;
    scope?: string;
    permissionsJson?: any;
    perms?: any;
}

const mockUsers: User[] = [
    {
        id: "1",
        name: "Jane Smith",
        title: "Contractor Admin, Staff – Supervisor",
        email: "jane.smith@contractor.com",
        mobile: "+61 400 555 111",
        scope: "Contractor",
        roles: ["Contractor Admin", "Staff – Supervisor"],
        status: "Active",
    },
    {
        id: "2",
        name: "Mark Lee",
        title: "Staff – Field worker",
        email: "mark.lee@example.com",
        mobile: "+61 400 555 222",
        scope: "Contractor",
        roles: ["Staff – Field"],
        status: "Active",
    },
];

const mockPermissions = [
    {
        module: "Jobs",
        resource: "Jobs list & details",
        permissions: "View, Create, Edit, Delete",
        roles: "Contractor Admin, Staff – Supervisor",
    },
    {
        module: "Calendar",
        resource: "Job calendar",
        permissions: "View, Assign",
        roles: "Contractor Admin",
    },
    {
        module: "Users",
        resource: "User & role management",
        permissions: "View, Create, Edit, Deactivate",
        roles: "Contractor Admin",
    },
];

const userTypes = [
    {
        id: "employee",
        name: "Employee"
    },
    {
        id: "subcontractor",
        name: "Sub Contractor"
    },
    {
        id: "client",
        name: "Client"
    },
];

function UsersPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tenantId = searchParams.get("tenantId");
    const { notification, show: showNotification, hide: dismissNotification } = useBadgeNotification();
    const usersTableRef = useRef<UsersListTableRef>(null);

    // Helper function to transform and sort users (newest first)
    const transformAndSortUsers = (data: any[]) => {
        const transformedUsers = data.map((userTenant: any) => ({
            id: userTenant.user.id,
            name: userTenant.user.email.split('@')[0],
            title: userTenant.role.name,
            email: userTenant.user.email,
            mobile: userTenant.user.phone || "-",
            scope: "Contractor",
            roles: [userTenant.role.name],
            status: (userTenant.user.status === 'active' ? 'Active' : 'Inactive') as "Active" | "Inactive",
            createdAt: new Date(userTenant.user.createdAt),
        }));

        // Sort by creation date (newest first) - reverse the order
        return transformedUsers.reverse();
    };

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [editingUserId, setEditingUserId] = useState<string | null>(null);
    const [roles, setRoles] = useState<Role[]>([]);
    const [isLoadingRoles, setIsLoadingRoles] = useState(false);
    const [isSavingUser, setIsSavingUser] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [tenantUsers, setTenantUsers] = useState<User[]>([]);
    const [isLoadingUsers, setIsLoadingUsers] = useState(false);
    const [permissions, setPermissions] = useState<any[]>([]);
    const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
    const [sortBy, setSortBy] = useState<string>("createdAt");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
    const [filterMenu, setFilterMenu] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<string | null>(null);
    const [roleFilter, setRoleFilter] = useState<string | null>(null);
    const [newUser, setNewUser] = useState({
        firstName: "",
        lastName: "",
        userType: "",
        email: "",
        username: "",
        mobile: "",
        roleId: "",
        password: "",
        pin: "",
        defaultPage: "",
        inviteToSamePage: false,
    });

    /**
     * Action 1: View user details - select user and scroll to permissions
     */
    const handleViewUserDetails = (user: User) => {
        setSelectedUser(user);
        setTimeout(() => {
            const element = document.querySelector('[data-test-id="user-permissions-section"]');
            element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    /**
     * Action 2: Edit user - load user data into form
     */
    const handleEditUser = async (user: User) => {
        try {
            setEditingUserId(user.id);

            // Fetch complete user data from backend
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
            const response = await fetch(`${apiUrl}/users/${user.id}`);

            if (response.ok) {
                const completeUserData = await response.json();
                console.log("Fetched user data:", completeUserData);

                const ut = tenantId
                    ? (completeUserData.userTenants || []).find((ut: any) => ut.tenantId === tenantId)
                    : (completeUserData.userTenants || [])[0];
                const roleId = ut?.roleId || ut?.role?.id || completeUserData.roleId || "";

                setNewUser({
                    firstName: completeUserData.firstName || "",
                    lastName: completeUserData.lastName || "",
                    userType: completeUserData.userType || "",
                    email: completeUserData.email || "",
                    username: completeUserData.username || "",
                    mobile: completeUserData.phone || "",
                    roleId,
                    password: "",
                    pin: "",
                    defaultPage: completeUserData.defaultPage || "",
                    inviteToSamePage: completeUserData.inviteToSamePage || false,
                });

                setShowCreateForm(true);
                setTimeout(() => {
                    const element = document.querySelector('[data-test-id="create-user-form"]');
                    element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
            } else {
                showNotification("Failed to load user data", "error", 3000);
            }
        } catch (error) {
            console.error("Error loading user data:", error);
            showNotification("Error loading user data", "error", 3000);
        }
    };

    /**
     * Action 3: Toggle user status (activate/deactivate)
     */
    const handleToggleUserStatus = async (user: User) => {
        try {
            if (!tenantId) {
                showNotification("Tenant ID is missing", "error", 3000);
                return;
            }

            const newStatus = user.status === "Active" ? "inactive" : "active";

            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
            const response = await fetch(`${apiUrl}/users/${user.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "x-tenant-id": tenantId,
                },
                body: JSON.stringify({ status: newStatus }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                showNotification(errorData.message || "Failed to update user status", "error", 3000);
                throw new Error(errorData.message || "Failed to update user status");
            }

            const updatedUserData = await response.json();
            console.log("User status updated:", updatedUserData);

            showNotification(`User "${user.name}" ${newStatus === "active" ? "activated" : "deactivated"} successfully!`, "success", 3000);

            // Refresh users list
            // await fetchUsers();
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to update user status";
            showNotification(message, "error", 3000);
            console.error("Error updating user status:", error);
        }
    };

    /**
     * Action 4: Send reset password/PIN link
     */
    const handleSendResetLink = async (user: User) => {
        try {
            if (!tenantId) {
                showNotification("Tenant ID is missing", "error", 3000);
                return;
            }

            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
            const response = await fetch(`${apiUrl}/users/${user.id}/send-reset-link`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-tenant-id": tenantId,
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                showNotification(errorData.message || "Failed to send reset link", "error", 3000);
                throw new Error(errorData.message || "Failed to send reset link");
            }

            showNotification(`Password reset link sent to ${user.email}!`, "success", 3000);
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to send reset link";
            showNotification(message, "error", 3000);
            console.error("Error sending reset link:", error);
        }
    };

    /**
     * Action 5: Delete user
     */
    const handleDeleteUser = async (user: User) => {
        // if (!confirm(`Are you sure you want to delete user "${user.name || user.email}"?`)) {
        //     return;
        // }

        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
            const response = await fetch(`${apiUrl}/users/${user.id}`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                showNotification(errorData.message || "Failed to delete user", "error", 3000);
                throw new Error(errorData.message || "Failed to delete user");
            }

            showNotification(`User "${user.name || user.email}" deleted successfully!`, "success", 3000);

            // Clear selection if deleted user was selected
            if (selectedUser?.id === user.id) {
                setSelectedUser(null);
            }

            // Refresh users list
            usersTableRef.current?.refresh();
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to delete user";
            showNotification(message, "error", 3000);
            console.error("Error deleting user:", error);
        }
    };

    const fetchUsers = async () => {
        if (!tenantId) return;
        try {
            setIsLoadingUsers(true);
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
            const usersResponse = await fetch(`${apiUrl}/users/tenant/${tenantId}`);
            if (usersResponse.ok) {
                const data = await usersResponse.json();
                const transformedUsers = transformAndSortUsers(data);
                setTenantUsers(transformedUsers);
                if (transformedUsers.length > 0 && !selectedUser) {
                    setSelectedUser(transformedUsers[0]);
                }
            }
        } catch (error) {
            console.error("Error fetching users:", error);
        } finally {
            setIsLoadingUsers(false);
        }
    };

    // Fetch roles from backend
    useEffect(() => {
        const fetchRoles = async () => {
            setIsLoadingRoles(true);
            try {
                const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

                if (tenantId) {
                    // Admin flow: fetch roles by tenantId
                    console.log(`Fetching roles for tenant: ${tenantId}`);
                    const response = await fetch(`${apiUrl}/roles/tenant/${tenantId}`);
                    if (response.ok) {
                        const data = await response.json();
                        console.log("Roles fetched successfully:", data);
                        setRoles(Array.isArray(data) ? data : data.roles || data.data || []);
                    } else {
                        setRoles([]);
                    }
                } else {
                    // No tenantId: fetch roles from logged-in user's permissions endpoint
                    // Roles will be populated when a user is selected via the permissions API
                    console.log("No tenantId — roles will be fetched per user selection");
                    setRoles([]);
                }
            } catch (error) {
                console.error("Error fetching roles:", error);
                setRoles([]);
            } finally {
                setIsLoadingRoles(false);
            }
        };

        fetchRoles();
    }, [tenantId]);

    // Helper to parse permission codes into display format
    const parsePermissionCodes = (permsData: { code: string; roleName: string }[]) => {
        const moduleMap: Record<string, { actions: Set<string>; roles: Set<string> }> = {};
        for (const { code, roleName } of permsData) {
            const [module, action] = code.split('.');
            if (!module || !action) continue;
            if (!moduleMap[module]) moduleMap[module] = { actions: new Set(), roles: new Set() };
            moduleMap[module].actions.add(action.charAt(0).toUpperCase() + action.slice(1));
            moduleMap[module].roles.add(roleName);
        }
        return Object.entries(moduleMap).map(([module, { actions, roles: roleNames }]) => ({
            module: module.charAt(0).toUpperCase() + module.slice(1),
            resource: module.charAt(0).toUpperCase() + module.slice(1),
            permissions: Array.from(actions).join(', '),
            roles: Array.from(roleNames).join(', '),
        }));
    };

    // Fetch permissions when a user is selected
    useEffect(() => {
        console.log("selected user ", selectedUser)
        const fetchUserPermissions = async () => {
            if (!selectedUser) {
                setPermissions([]);
                return;
            }

            setIsLoadingPermissions(true);
            try {
                const userRole = selectedUser.roles[0];

                // If we have roles loaded (tenantId flow), use local lookup
                if (roles.length > 0 && userRole) {
                    const role = roles.find(r => r.name === userRole);
                    if (role?.perms && Array.isArray(role.perms)) {
                        const permsData = role.perms
                            .filter((rp: any) => rp.permission?.code)
                            .map((rp: any) => ({ code: rp.permission.code, roleName: userRole }));
                        setPermissions(parsePermissionCodes(permsData));
                    } else {
                        setPermissions([]);
                    }
                } else {
                    // No tenantId / no roles loaded — fetch permissions by userId from backend
                    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
                    const response = await fetch(`${apiUrl}/users/${selectedUser.id}/permissions`);
                    if (response.ok) {
                        const result = await response.json();
                        if (result.success && Array.isArray(result.data)) {
                            setPermissions(parsePermissionCodes(result.data));
                        } else {
                            setPermissions([]);
                        }
                    } else {
                        setPermissions([]);
                    }
                }
            } catch (error) {
                console.error("Error fetching user permissions:", error);
                setPermissions([]);
            } finally {
                setIsLoadingPermissions(false);
            }
        };

        fetchUserPermissions();
    }, [selectedUser, tenantUsers, roles]);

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

    // Sorting function
    const handleSort = (column: string, direction?: "asc" | "desc") => {
        if (sortBy === column && !direction) {
            setSortDir(sortDir === "asc" ? "desc" : "asc");
        } else {
            setSortBy(column);
            setSortDir(direction || "asc");
        }
        setCurrentPage(1);
    };

    // Filtering and sorting logic
    let filteredAndSortedUsers = tenantUsers.filter((user) => {
        // Search filter
        const matchesSearch = searchQuery === "" ||
            user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.mobile.includes(searchQuery);

        // Status filter
        const matchesStatus = !statusFilter || user.status === statusFilter;

        // Role filter
        const matchesRole = !roleFilter || user.roles.includes(roleFilter);

        return matchesSearch && matchesStatus && matchesRole;
    });

    // Sorting
    filteredAndSortedUsers.sort((a, b) => {
        let compareA: any = a[sortBy as keyof User];
        let compareB: any = b[sortBy as keyof User];

        // Handle array values (roles)
        if (Array.isArray(compareA)) compareA = compareA.join(", ");
        if (Array.isArray(compareB)) compareB = compareB.join(", ");

        // Case-insensitive string comparison
        if (typeof compareA === "string") {
            compareA = compareA.toLowerCase();
            compareB = compareB.toLowerCase();
        }

        if (compareA < compareB) return sortDir === "asc" ? -1 : 1;
        if (compareA > compareB) return sortDir === "asc" ? 1 : -1;
        return 0;
    });

    const totalPages = Math.ceil(filteredAndSortedUsers.length / rowsPerPage);
    const paginatedUsers = filteredAndSortedUsers.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
    );

    const selectedUserData = (user: User) => {
        console.log("row clicked .....")
        setSelectedUser(selectedUser?.id === user.id ? null : user)
    }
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
                className={`flex flex-col transition-all duration-300 min-w-0 overflow-x-hidden ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : (isMobile ? "ml-0" : "ml-64")}`}
                style={{ width: sidebarCollapsed ? (isMobile ? "100%" : "calc(100% - 4rem)") : (isMobile ? "100%" : "calc(100% - 16rem)") }}
            >
                {/* Header Component */}
                <ContractorTopNavBar
                    isMobile={isMobile}
                    onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
                    sidebarCollapsed={sidebarCollapsed}
                    title="Administration"
                    subtitle="Users"
                />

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

                        {/* Users Table Section */}
                        <div className="bg-white rounded-lg shadow-sm p-3 sm:p-4 md:p-6 overflow-x-auto">
                            <div className="mb-4">
                                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-end gap-4 mb-4">
                                    <Button
                                        className="bg-orange-500 hover:bg-orange-600 w-full sm:w-auto shrink-0"
                                        onClick={() => setShowCreateForm(!showCreateForm)}
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Add new user
                                    </Button>
                                </div>

                                {/* Create User Form - Inline */}
                                {showCreateForm && (
                                    <div className=" border rounded-lg p-6 mb-4" data-test-id="create-user-form">
                                        <div className="mb-4">
                                            <h3 className="text-xl font-bold text-gray-900">Create new user</h3>
                                            <p className="text-sm text-gray-700 leading-relaxed mt-1" style={{ lineHeight: '1.6' }}>
                                                Capture basic details. Roles and permissions can be assigned after saving.
                                            </p>
                                        </div>

                                        <div className="space-y-4">
                                            {/* Row 1: Full name and Email */}
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        First Name
                                                    </label>
                                                    <Input
                                                        placeholder="Jane"
                                                        value={newUser.firstName}
                                                        onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Last Name
                                                    </label>
                                                    <Input
                                                        placeholder="Smith"
                                                        value={newUser.lastName}
                                                        onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Email (login) <span className="text-gray-400 font-normal">— optional</span>
                                                    </label>
                                                    <Input
                                                        type="email"
                                                        placeholder="user@contractor.com"
                                                        value={newUser.email}
                                                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                </div>
                                            </div>

                                            {/* Row 2: Username and Mobile */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Username
                                                    </label>
                                                    <Input
                                                        placeholder="jane.smith"
                                                        value={newUser.username}
                                                        onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Mobile
                                                    </label>
                                                    <Input
                                                        placeholder=""
                                                        value={newUser.mobile}
                                                        onChange={(e) => setNewUser({ ...newUser, mobile: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                </div>
                                            </div>

                                            {/* Row 3: User role and Password */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        User Role
                                                    </label>
                                                    {/* <Select
                                                        value={newUser.roleId}
                                                        onValueChange={(value) => setNewUser({ ...newUser, roleId: value })}
                                                        disabled={isLoadingRoles}
                                                    >
                                                        <SelectTrigger className="bg-white">
                                                            <SelectValue placeholder={isLoadingRoles ? "Loading roles..." : roles.length === 0 ? "No roles available" : "Select a role"} />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {roles.length > 0 ? (
                                                                roles.map((role) => (
                                                                    <SelectItem key={role.id} value={role.id}>
                                                                        {role.name}
                                                                    </SelectItem>
                                                                ))
                                                            ) : (
                                                                <div className="p-2 text-center text-gray-500 text-sm">
                                                                    {isLoadingRoles ? "Loading..." : "No roles found"}
                                                                </div>
                                                            )}
                                                        </SelectContent>
                                                    </Select> */}
                                                    <select
                                                        name="role"
                                                        value={newUser.roleId}
                                                        onChange={(e) => setNewUser({ ...newUser, roleId: e.target.value })}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                                                    >
                                                        <option>Select Role</option>
                                                        {roles.length > 0 ? (
                                                                roles.map((role) => (
                                                                    <option key={role.id} value={role.id}>
                                                                        {role.name}
                                                                    </option>
                                                                ))
                                                            ) : (
                                                                <option></option>
                                                        )}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        User Type
                                                    </label>
                                                    {/* <Select
                                                        value={newUser.userType}
                                                        onValueChange={(value) => setNewUser({ ...newUser, userType: value })}
                                                        disabled={isLoadingRoles}
                                                    >
                                                        <SelectTrigger className="bg-white">
                                                            <SelectValue placeholder={"Select a User Type"} />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {userTypes.map((userTypeOption) => (
                                                                    <SelectItem key={userTypeOption.id} value={userTypeOption.id}>
                                                                        {userTypeOption.name}
                                                                    </SelectItem>
                                                                ))
                                                            }
                                                        </SelectContent>
                                                    </Select> */}
                                                    <select
                                                        name="userType"
                                                        value={newUser.userType}
                                                        onChange={(e) => setNewUser({ ...newUser, userType: e.target.value })}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                                                    >
                                                        <option>Select User Type</option>
                                                        { userTypes.map((userTypeOption) => (
                                                                <option key={userTypeOption.id} value={userTypeOption.id}>
                                                                    {userTypeOption.name}
                                                                </option>
                                                            ))
                                                        }
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Row 4: PIN (left aligned, single column) */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Password
                                                    </label>
                                                    <Input
                                                        type="password"
                                                        placeholder={editingUserId ? "Leave blank to keep current" : "Set initial password"}
                                                        value={newUser.password}
                                                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                                                        className="bg-white"
                                                    />
                                                    {editingUserId && (
                                                        <p className="text-xs text-gray-500 mt-1">Leave blank to keep the current password</p>
                                                    )}
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        PIN
                                                    </label>
                                                    <Input
                                                        type="password"
                                                        placeholder={editingUserId ? "Leave blank to keep current" : "4-6 digit PIN"}
                                                        maxLength={6}
                                                        value={newUser.pin}
                                                        onChange={(e) => setNewUser({ ...newUser, pin: e.target.value.replace(/\D/g, '') })}
                                                        className="bg-white"
                                                    />
                                                    {editingUserId && (
                                                        <p className="text-xs text-gray-500 mt-1">Leave blank to keep the current PIN</p>
                                                    )}
                                                </div>
                                                {/* <div>
                                                    <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                                                        Default Page
                                                    </label>
                                                    <select
                                                        name="defaultPage"
                                                        value={newUser.defaultPage}
                                                        onChange={(e) => setNewUser({ ...newUser, defaultPage: e.target.value })}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                                                    >
                                                        <option>Select User Type</option>
                                                        <option value={'jobapp'}>JobApp</option>
                                                        <option value={'quoteapp'}>QuoteApp</option>
                                                            
                                                    </select>
                                                </div> */}
                                            </div>
                                            {newUser.userType == 'subcontractor' ? (
                                            <div className="mb-4">
                                                <label className="flex items-center">
                                                <input
                                                    type="checkbox"
                                                    checked={newUser.inviteToSamePage}
                                                    onChange={(e) => setNewUser({ ...newUser, inviteToSamePage: e.target.checked })}
                                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                                />
                                                <span className="ml-2 text-sm text-gray-600">
                                                    Invite this user to SamePage
                                                </span>
                                                </label>
                                            </div>
                                            ) : null}
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex justify-end gap-3 mt-6">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowCreateForm(false);
                                                    setSaveError(null);
                                                    setEditingUserId(null);
                                                    setNewUser({
                                                        firstName: "",
                                                        lastName: "",
                                                        userType: "",
                                                        email: "",
                                                        username: "",
                                                        mobile: "",
                                                        roleId: "",
                                                        password: "",
                                                        pin: "",
                                                        defaultPage: "",
                                                        inviteToSamePage: false,
                                                    });
                                                }}
                                                disabled={isSavingUser}
                                                style={{
                                                    backgroundColor: '#828385',
                                                    color: '#ffffff',
                                                    padding: '8px 24px',
                                                    fontSize: '14px',
                                                    fontWeight: '500',
                                                    borderRadius: '6px',
                                                    border: 'none',
                                                    cursor: isSavingUser ? 'not-allowed' : 'pointer',
                                                    transition: 'background-color 0.2s'
                                                }}
                                                onMouseEnter={(e) => !isSavingUser && (e.currentTarget.style.backgroundColor = '#6b7280')}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#828385'}
                                            >
                                                Cancel
                                            </button>
                                            <Button
                                                className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400"
                                                onClick={async () => {
                                                    // Validate form
                                                    if (!newUser.firstName.trim()) {
                                                        setSaveError("First name is required");
                                                        return;
                                                    }
                                                    if (!newUser.lastName.trim()) {
                                                        setSaveError("Last name is required");
                                                        return;
                                                    }
                                                    // email is optional — skip required check
                                                    if (!newUser.userType) {
                                                        setSaveError("User Type is required");
                                                        return;
                                                    }
                                                    if (!newUser.roleId) {
                                                        setSaveError("User role is required");
                                                        return;
                                                    }

                                                    // For new users, validate password and PIN
                                                    if (!editingUserId) {
                                                        if (!newUser.password.trim()) {
                                                            setSaveError("Password is required");
                                                            return;
                                                        }
                                                        if (newUser.password.length < 6) {
                                                            setSaveError("Password must be at least 6 characters");
                                                            return;
                                                        }
                                                        if (!newUser.pin.trim() || newUser.pin.length < 4) {
                                                            setSaveError("PIN must be at least 4 digits");
                                                            return;
                                                        }
                                                    }

                                                    // Save user
                                                    setIsSavingUser(true);
                                                    setSaveError(null);

                                                    try {
                                                        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

                                                        // Prepare request based on create or edit mode
                                                        const method = editingUserId ? "PATCH" : "POST";
                                                        const url = editingUserId
                                                            ? `${apiUrl}/users/${editingUserId}`
                                                            : `${apiUrl}/users`;

                                                        const response = await fetch(url, {
                                                            method,
                                                            headers: {
                                                                "Content-Type": "application/json",
                                                            },
                                                            body: JSON.stringify(
                                                                editingUserId
                                                                    ? {
                                                                        // Update: send all non-empty fields
                                                                        ...(newUser.firstName && { firstName: newUser.firstName }),
                                                                        ...(newUser.lastName && { lastName: newUser.lastName }),
                                                                        ...(newUser.userType && { userType: newUser.userType }),
                                                                        ...(newUser.email && { email: newUser.email }),
                                                                        ...(newUser.mobile && { phone: newUser.mobile }),
                                                                        ...(newUser.username?.trim() && { username: newUser.username.trim() }),
                                                                        ...(newUser.roleId && { roleId: newUser.roleId }),
                                                                        ...(newUser.defaultPage && { defaultPage: newUser.defaultPage }),
                                                                        // Only send password/pin if user actually typed something
                                                                        ...(newUser.password?.trim() && { password: newUser.password.trim() }),
                                                                        ...(newUser.pin?.trim() && { pin: newUser.pin.trim() }),
                                                                    }
                                                                    : {
                                                                        // Create: send all fields
                                                                        firstName: newUser.firstName,
                                                                        lastName: newUser.lastName,
                                                                        userType: newUser.userType,
                                                                        ...(newUser.email?.trim() && { email: newUser.email.trim() }),
                                                                        phone: newUser.mobile,
                                                                        username: newUser.username,
                                                                        password: newUser.password,
                                                                        pin: newUser.pin,
                                                                        tenantId: tenantId,
                                                                        roleId: newUser.roleId,
                                                                        defaultPage: newUser.defaultPage,
                                                                    }
                                                            ),
                                                        });

                                                        if (response.ok) {
                                                            const result = await response.json();
                                                            console.log(editingUserId ? "User updated successfully:" : "User created successfully:", result);

                                                            // Reset form
                                                            setNewUser({
                                                                firstName: "",
                                                                lastName: "",
                                                                userType: "",
                                                                email: "",
                                                                username: "",
                                                                mobile: "",
                                                                roleId: "",
                                                                password: "",
                                                                pin: "",
                                                                defaultPage: "",
                                                                inviteToSamePage: false,
                                                            });

                                                            // Show success message
                                                            showNotification(
                                                                editingUserId
                                                                    ? `User ${result.email} updated successfully!`
                                                                    : `User ${result.email} created successfully!`,
                                                                "success",
                                                                3000
                                                            );

                                                            setShowCreateForm(false);
                                                            setEditingUserId(null);

                                                            // Refresh users list table
                                                            usersTableRef.current?.refresh();
                                                        } else {
                                                            const error = await response.json();
                                                            showNotification(error.message || `Failed to ${editingUserId ? "update" : "create"} user`, "error", 3000);
                                                            console.error(`Error ${editingUserId ? "updating" : "creating"} user:`, error);
                                                        }
                                                    } catch (error) {
                                                        console.error(`Error ${editingUserId ? "updating" : "saving"} user:`, error);
                                                        showNotification(`An error occurred while ${editingUserId ? "updating" : "saving"} the user`, "error", 3000);
                                                    } finally {
                                                        setIsSavingUser(false);
                                                    }
                                                }}
                                                disabled={isSavingUser}
                                            >
                                                {isSavingUser ? "Saving..." : editingUserId ? "Update user" : "Save user"}
                                            </Button>
                                        </div>

                                        {/* Error message */}
                                        {saveError && (
                                            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                                                {saveError}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Search and Filters */}
                                {/* <div className="flex flex-col gap-3">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <Input
                                            placeholder="Search by name, email..."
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
                                </div> */}
                            </div>

                            {/* Table */}
                            <div className="overflow-x-auto border border-gray-200 rounded-lg">
                                <UsersListTable
                                    ref={usersTableRef}
                                    tenantId={tenantId}
                                    selectedUser={(user) => selectedUserData(user)}
                                    onViewUser={(user) => handleViewUserDetails(user)}
                                    onEditUser={(user) => handleEditUser(user)}
                                    onDeleteUser={(user) => handleDeleteUser(user)}
                                />
                                {/* <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="min-w-[180px]">
                                                <div className="flex items-center gap-1 sm:gap-2 cursor-pointer" onClick={() => handleSort("name")}>
                                                    <span className="text-xs sm:text-sm">Name</span>
                                                    <ArrowUpDown className={`w-3 h-3 sm:w-4 sm:h-4 ${sortBy === "name" ? "text-orange-500" : ""}`} />
                                                    <div className="relative">
                                                        <button
                                                            className="p-1"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFilterMenu(filterMenu === "name" ? null : "name");
                                                            }}
                                                        >
                                                            <Filter className="w-3 h-3 sm:w-4 sm:h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </TableHead>
                                            <TableHead className="hidden lg:table-cell">
                                                <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleSort("email")}>
                                                    <span>Email</span>
                                                    <ArrowUpDown className={`w-4 h-4 ${sortBy === "email" ? "text-orange-500" : ""}`} />
                                                    <div className="relative">
                                                        <button
                                                            className="p-1"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFilterMenu(filterMenu === "email" ? null : "email");
                                                            }}
                                                        >
                                                            <Filter className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </TableHead>
                                            <TableHead className="hidden md:table-cell">
                                                <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleSort("mobile")}>
                                                    <span>Mobile</span>
                                                    <ArrowUpDown className={`w-4 h-4 ${sortBy === "mobile" ? "text-orange-500" : ""}`} />
                                                    <div className="relative">
                                                        <button
                                                            className="p-1"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFilterMenu(filterMenu === "mobile" ? null : "mobile");
                                                            }}
                                                        >
                                                            <Filter className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </TableHead>
                                            <TableHead className="hidden xl:table-cell">
                                                <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleSort("scope")}>
                                                    <span>Scope</span>
                                                    <ArrowUpDown className={`w-4 h-4 ${sortBy === "scope" ? "text-orange-500" : ""}`} />
                                                    <div className="relative">
                                                        <button
                                                            className="p-1"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFilterMenu(filterMenu === "scope" ? null : "scope");
                                                            }}
                                                        >
                                                            <Filter className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </TableHead>
                                            <TableHead className="hidden sm:table-cell">
                                                <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleSort("roles")}>
                                                    <span className="text-xs sm:text-sm">Roles</span>
                                                    <ArrowUpDown className={`w-3 h-3 sm:w-4 sm:h-4 ${sortBy === "roles" ? "text-orange-500" : ""}`} />
                                                    <div className="relative">
                                                        <button
                                                            className="p-1"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFilterMenu(filterMenu === "roles" ? null : "roles");
                                                            }}
                                                        >
                                                            <Filter className="w-3 h-3 sm:w-4 sm:h-4" />
                                                        </button>
                                                        {filterMenu === "roles" && (
                                                            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                                                <button
                                                                    className="w-full text-left px-3 py-2 hover:bg-gray-100"
                                                                    onClick={() => {
                                                                        setRoleFilter(null);
                                                                        setFilterMenu(null);
                                                                    }}
                                                                >
                                                                    All Roles
                                                                </button>
                                                                {roles.map((role) => (
                                                                    <button
                                                                        key={role.id}
                                                                        className={`w-full text-left px-3 py-2 hover:bg-gray-100 ${roleFilter === role.name ? "bg-orange-50" : ""}`}
                                                                        onClick={() => {
                                                                            setRoleFilter(roleFilter === role.name ? null : role.name);
                                                                            setFilterMenu(null);
                                                                            setCurrentPage(1);
                                                                        }}
                                                                    >
                                                                        {role.name}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableHead>
                                            <TableHead>
                                                <div className="flex items-center gap-1 sm:gap-2 cursor-pointer" onClick={() => handleSort("status")}>
                                                    <span className="text-xs sm:text-sm">Status</span>
                                                    <ArrowUpDown className={`w-3 h-3 sm:w-4 sm:h-4 ${sortBy === "status" ? "text-orange-500" : ""}`} />
                                                    <div className="relative">
                                                        <button
                                                            className="p-1"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFilterMenu(filterMenu === "status" ? null : "status");
                                                            }}
                                                        >
                                                            <Filter className="w-3 h-3 sm:w-4 sm:h-4" />
                                                        </button>
                                                        {filterMenu === "status" && (
                                                            <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                                                <button
                                                                    className="w-full text-left px-3 py-2 hover:bg-gray-100"
                                                                    onClick={() => {
                                                                        setStatusFilter(null);
                                                                        setFilterMenu(null);
                                                                    }}
                                                                >
                                                                    All Status
                                                                </button>
                                                                <button
                                                                    className={`w-full text-left px-3 py-2 hover:bg-gray-100 ${statusFilter === "Active" ? "bg-orange-50" : ""}`}
                                                                    onClick={() => {
                                                                        setStatusFilter("Active");
                                                                        setFilterMenu(null);
                                                                        setCurrentPage(1);
                                                                    }}
                                                                >
                                                                    Active
                                                                </button>
                                                                <button
                                                                    className={`w-full text-left px-3 py-2 hover:bg-gray-100 ${statusFilter === "Inactive" ? "bg-orange-50" : ""}`}
                                                                    onClick={() => {
                                                                        setStatusFilter("Inactive");
                                                                        setFilterMenu(null);
                                                                        setCurrentPage(1);
                                                                    }}
                                                                >
                                                                    Inactive
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {paginatedUsers.map((user, index) => (
                                            <TableRow
                                                key={user.id}
                                                className={`cursor - pointer ${selectedUser?.id === user.id
                                                    ? "bg-orange-50 hover:bg-orange-100"
                                                    : "hover:bg-gray-50"
                                                    } `}
                                                onClick={() => setSelectedUser(selectedUser?.id === user.id ? null : user)}
                                            >
                                                <TableCell>
                                                    <div>
                                                        <div className="font-medium text-gray-900 text-sm sm:text-base">{user.name}</div>
                                                        <div className="text-xs sm:text-sm text-blue-600 truncate max-w-[200px]">{user.title}</div>
                                                        <div className="text-xs text-gray-500 mt-1 lg:hidden">{user.email}</div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="hidden lg:table-cell">
                                                    <a href={`mailto:${user.email} `} className="text-gray-900 hover:underline text-sm">
                                                        {user.email}
                                                    </a>
                                                </TableCell>
                                                <TableCell className="hidden md:table-cell text-gray-900 text-sm">{user.mobile}</TableCell>
                                                <TableCell className="hidden xl:table-cell">
                                                    <span className="text-orange-600 font-medium text-sm">{user.scope}</span>
                                                </TableCell>
                                                <TableCell className="hidden sm:table-cell">
                                                    <span className="text-blue-600 text-xs sm:text-sm truncate max-w-[150px] block">{user.roles.join(", ")}</span>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant="outline"
                                                        className={
                                                            user.status === "Active"
                                                                ? "bg-cyan-50 text-cyan-700 border-cyan-200 text-xs"
                                                                : "bg-gray-50 text-gray-700 border-gray-200 text-xs"
                                                        }
                                                    >
                                                        {user.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center justify-end gap-1 sm:gap-2">
                                                        <button
                                                            className="p-1.5 hover:bg-gray-100 rounded-full transition-colors group relative hidden sm:flex"
                                                            title="View user details"
                                                            onClick={() => handleViewUserDetails(user)}
                                                        >
                                                            <Eye className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                                                        </button>
                                                        <button
                                                            className="p-1.5 sm:p-2 bg-orange-100 hover:bg-orange-200 rounded-full transition-colors group relative"
                                                            title="Edit user"
                                                            onClick={() => handleEditUser(user)}
                                                        >
                                                            <Edit className="w-3 h-3 sm:w-4 sm:h-4 text-orange-500" />
                                                        </button>
                                                        <button
                                                            className="p-1.5 sm:p-2 bg-teal-100 hover:bg-teal-200 rounded-full transition-colors group relative hidden md:flex"
                                                            title="Activate / deactivate user"
                                                            onClick={() => handleToggleUserStatus(user)}
                                                        >
                                                            <Clock className="w-4 h-4 text-teal-600" />
                                                        </button>
                                                        <button
                                                            className="p-1.5 hover:bg-gray-100 rounded-full transition-colors group relative"
                                                            title="Send reset password / pin link"
                                                            onClick={() => handleSendResetLink(user)}
                                                        >
                                                            <Mail className="w-4 h-4 text-gray-600" />
                                                        </button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table> */}
                            </div>

                            {/* Resources & Permissions Section */}
                            {selectedUser && (
                                <div className="mt-6" data-test-id="user-permissions-section">
                                    <div className="overflow-x-auto border border-gray-200 rounded-lg">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead colSpan={4} className="bg-white">
                                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 py-2">
                                                            <div>
                                                                <h2 className="text-xs text-gray-500 uppercase tracking-wide font-light mb-1">
                                                                    RESOURCES & PERMISSIONS
                                                                </h2>
                                                                <h3 className="text-xl font-bold text-gray-900">
                                                                    {selectedUser.name}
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
                                                    <TableHead className="text-xs sm:text-sm hidden md:table-cell">Resource</TableHead>
                                                    <TableHead className="text-xs sm:text-sm">Permissions</TableHead>
                                                    <TableHead className="text-xs sm:text-sm hidden lg:table-cell">From roles</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {isLoadingPermissions ? (
                                                    <TableRow>
                                                        <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                                                            Loading permissions...
                                                        </TableCell>
                                                    </TableRow>
                                                ) : permissions.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                                                            No permissions found for this user's role
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    permissions.map((permission, index) => (
                                                        <TableRow key={index}>
                                                            <TableCell className="font-medium text-gray-900 text-xs sm:text-sm">
                                                                {permission.module}
                                                            </TableCell>
                                                            <TableCell className="text-gray-900 text-xs sm:text-sm hidden md:table-cell">{permission.resource}</TableCell>
                                                            <TableCell className="text-gray-900 text-xs sm:text-sm">{permission.permissions}</TableCell>
                                                            <TableCell className="text-blue-600 text-xs sm:text-sm hidden lg:table-cell">{permission.roles}</TableCell>
                                                        </TableRow>
                                                    ))
                                                )}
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

export default function UsersPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
            <UsersPageContent />
        </Suspense>
    );
}
