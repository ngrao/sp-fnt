/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import {
  LayoutGrid,
  Phone,
  Briefcase,
  FileText,
  FileSpreadsheet,
  Building2,
  LineChart,
  Calendar,
  LogOut,
  Menu,
  User,
  Settings,
  ChevronDown,
  ChevronRight,
  Users,
  Shield,
  MapPin,
  UsersRound,
  Tag
} from "lucide-react";
import { useUserStore } from "@/shared/store/useUserStore";
import { useRouter } from "next/navigation";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui";
import Image from "next/image";

interface RolePermissions {
  jobs: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  jobCalendar: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  usersRoles: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  properties: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  quotes: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  invoices: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  reports: { view: boolean; create: boolean; edit: boolean; delete: boolean };
}

interface Role {
  id: string;
  name: string;
  roleKey?: string;
  scope?: string;
  permissions?: RolePermissions;
}

const getDefaultSidebarItems = (isPropertyAdmin: boolean = false) => {
  const items = [{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }];

  if (isPropertyAdmin) {
    // Property Admin can see Dashboard and Property only
    items.push({ label: "Property", icon: Building2, key: "property", href: "/contractor-dashboard", isActive: false });
  } else {
    // All other roles see full menu
    items.push(
      { label: "Property", icon: Building2, key: "property", href: "/contractor-dashboard", isActive: false },
      { label: "Quote", icon: FileText, key: "quote", href: "/quotes", isActive: false },
      { label: "Jobs", icon: Briefcase, key: "jobs", href: "/calendar", isActive: false },
      { label: "Invoice", icon: FileSpreadsheet, key: "invoice", href: "/invoices", isActive: false },
      { label: "Reports", icon: LineChart, key: "reports", href: "/reports", isActive: false },
      { label: "Roster", icon: Calendar, key: "calendar", href: "/calendarsd", isActive: false }
    );
  }

  return items;
};

/**
 * Get sidebar items based on role permissions
 * Only shows modules that the user has view permission for
 * Strict matching - only show items if user has explicit permission
 */
const getSidebarItemsByPermissions = (permissions: RolePermissions | null | undefined): any[] => {
  if (!permissions) {
    return [{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }];
  }

  const items = [{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }];

  // Properties module - show only if properties view is explicitly enabled
  if (permissions.properties?.view) {
    items.push({ label: "Property", icon: Building2, key: "property", href: "/properties", isActive: false });
  }

  // Quotes module - show only if quotes view is explicitly enabled
  if (permissions.quotes?.view) {
    items.push({ label: "Quotes", icon: FileText, key: "quotes", href: "/quotes", isActive: false });
  }

  // Jobs module - show only if jobs view is explicitly enabled
  if (permissions.jobs?.view) {
    items.push({ label: "Jobs", icon: Briefcase, key: "jobs", href: "/calendar", isActive: false });
  }

  // Invoices module - show only if invoices view is explicitly enabled
  if (permissions.invoices?.view) {
    items.push({ label: "Invoice", icon: FileSpreadsheet, key: "invoice", href: "/invoices", isActive: false });
  }

  // Reports module - show only if reports view is explicitly enabled
  if (permissions.reports?.view) {
    items.push({ label: "Reports", icon: LineChart, key: "reports", href: "/reports", isActive: false });
  }

  // Calendar/Job Calendar module - show only if jobCalendar view is explicitly enabled
  if (permissions.jobCalendar?.view) {
    items.push({ label: "Roster ", icon: Calendar, key: "calendar", href: "/calendardd", isActive: false });
  }

  return items;
};

const havePermission = (permissions: string[], permission: string) => {
  return permissions.includes(permission);
};

const getSidebarItemsByPermissionsNew = (permissions: string[]): any[] => {
  if (!permissions) {
    return [{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }];
  }
  const items = [{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }];

  // Properties module - show only if properties view is explicitly enabled
  if (havePermission(permissions, "property.manage")) {
    items.push({ label: "Property", icon: Building2, key: "property", href: "/properties", isActive: false });
  }

  // Quotes module - show only if quotes view is explicitly enabled
  if (havePermission(permissions, "quote.manage")) {
    items.push({ label: "Quote", icon: FileText, key: "quote", href: "/quotes", isActive: false });
  }

  // Jobs module - show only if jobs view is explicitly enabled
  if (havePermission(permissions, "job.manage")) {
    items.push({ label: "Jobs", icon: Briefcase, key: "jobs", href: "/calendar", isActive: false });
  }

  // items.push({ label: "Quote Dashboard", icon: FileText, key: "quotes-dashboard", href: "/quotes-dashboard", isActive: false });

  // Invoices module - show only if invoices view is explicitly enabled
  if (havePermission(permissions, "invoice.manage")) {
    items.push({ label: "Invoice", icon: FileSpreadsheet, key: "invoice", href: "/invoices", isActive: false });
  }

  // Reports module - show only if reports view is explicitly enabled
  if (havePermission(permissions, "report.manage")) {
    items.push({ label: "Reports", icon: LineChart, key: "reports", href: "/reports", isActive: false });
  }

  // Calendar/Job Calendar module - show only if jobCalendar view is explicitly enabled
  if (havePermission(permissions, "roster.manage")) {
    items.push({ label: "Roster ", icon: Calendar, key: "calendar", href: "/roster", isActive: false });
  }

  // if (havePermission(permissions, 'user.manage')) {
  //   items.push({ label: "Administration", icon: Users, key: "users", href: "/admin/users", isActive: false });
  // }

  return items;
};

interface LeftSidebarProps {
  collapsed: boolean;
  setCollapsed: (c: boolean) => void;
  mobileMenuOpen?: boolean;
  setMobileMenuOpen?: (open: boolean) => void;
  isMobile?: boolean;
  colorScheme?: "blue" | "teal";
  activeItem?: string;
  tenantId?: string;
}

export default function LeftSidebar({
  collapsed,
  setCollapsed,
  mobileMenuOpen = false,
  setMobileMenuOpen = () => {},
  isMobile = false,
  colorScheme = "blue",
  activeItem: externalActiveItem,
  tenantId,
}: LeftSidebarProps) {
  const [internalActiveItem, setInternalActiveItem] = useState<string>("dashboard");
  const [adminExpanded, setAdminExpanded] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [userPermissions, setUserPermissions] = useState<RolePermissions | null>(null);
  const [sidebarItems, setSidebarItems] = useState([
    { label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true },
  ]);
  const [canAccessAdmin, setCanAccessAdmin] = useState<boolean>(false);
  const activeItem = externalActiveItem || internalActiveItem;

  const user = useUserStore((state) => state.user);
  const clearAuth = useUserStore((state) => state.clearAuth);
  const router = useRouter();

  // Fetch user's role to determine sidebar items and permissions
  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        if (!user?.id) {
          setSidebarItems([{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }]);
          return;
        }

        // Super admin with no contractor selected → superadmin menu
        if (user.isSuperAdmin && !tenantId) {
          const superAdminItems = [
            { label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/dashboard", isActive: true },
            { label: "Invoice", icon: FileSpreadsheet, key: "invoice", href: "/admin/invoices", isActive: false },
            { label: "Reports", icon: LineChart, key: "reports", href: "/admin/reports", isActive: false },
            // { label: "Roster", icon: Calendar, key: "calendar", href: "/roster", isActive: false },
            { label: "Promocodes", icon: Tag, key: "promocodes", href: "/admin/promocodes", isActive: false },
          ];
          setSidebarItems(superAdminItems);
          setCanAccessAdmin(true);
          return;
        }

        // Super admin viewing a specific contractor → contractor menu + Dashboard back to /dashboard
        if (user.isSuperAdmin && tenantId) {
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
          const accessToken = localStorage.getItem("accessToken");
          const res = await fetch(`${apiUrl}/auth/get-permissions?tenantId=${tenantId}&userId=${user.id}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (res.ok) {
            const { permissions } = await res.json();
            const contractorItems = getSidebarItemsByPermissionsNew(permissions ?? []);
            // Override Dashboard to point back to the superadmin dashboard
            contractorItems[0] = { ...contractorItems[0], href: "/dashboard" };
            setSidebarItems(contractorItems);
          } else {
            setSidebarItems([{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/dashboard", isActive: true }]);
          }
          setCanAccessAdmin(false); // show Administration submenu for the contractor
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
        const accessToken = localStorage.getItem("accessToken");
        // Build query params: tenantId and/or userId
        const params = new URLSearchParams();
        if (tenantId) params.set("tenantId", tenantId);
        if (user?.id) params.set("userId", user.id);
        const permQuery = params.toString() ? `?${params.toString()}` : '';
        const res = await fetch(`${apiUrl}/auth/get-permissions${permQuery}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        // string[]

        console.log;
        if (res.ok) {
          const { permissions } = await res.json();
          console.log("permissions", permissions);
          if (permissions.length) {
            const items = getSidebarItemsByPermissionsNew(permissions);
            setSidebarItems(items);

            // Check if user has admin access (user.manage permission)
            const hasAdminAccess = permissions.includes("user.manage");
            // Note: canAccessAdmin=false causes the admin section to render (!canAccessAdmin)
            // For super admins this is set to true (admin added inline), so keep inverted logic
            setCanAccessAdmin(!hasAdminAccess);
          } else {
            // No permissions found - show only dashboard
            setSidebarItems([{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }]);
            setCanAccessAdmin(true); // hide admin section
          }
          // const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
          // const response = await fetch(`${apiUrl}/users/${user.id}`);
          // const userData = await response.json();

          // if (userData.userTenants && userData.userTenants.length > 0) {
          //   const role = userData.userTenants[0].role;
          //   setUserRole(role);

          //   // Get permissions from the role - check both role.permissions and role.permissionsJson
          //   let permissions = role.permissions || role.permissionsJson;

          //   // If permissions is a string (JSON), parse it
          //   if (typeof permissions === "string") {
          //     try {
          //       permissions = JSON.parse(permissions);
          //     } catch (e) {
          //       console.warn("Failed to parse permissions string:", e);
          //       permissions = null;
          //     }
          //   }

          //   setUserPermissions(permissions);

          //   // Check if user can access admin features (users and roles)
          //   const hasAdminAccess = permissions?.usersRoles?.view || false;
          //   setCanAccessAdmin(hasAdminAccess);

          //   // Set sidebar items based on permissions
          //   if (permissions) {
          //     const items = getSidebarItemsByPermissions(permissions);
          //     setSidebarItems(items);
          //   } else {
          //     // No permissions found - show only dashboard
          //     setSidebarItems([{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }]);
          //   }
          // } else {
          //   setSidebarItems([{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }]);
          // }
        } else {
          setSidebarItems([{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }]);
        }
      } catch (error) {
        console.error("Error fetching user role:", error);
        setSidebarItems([{ label: "Dashboard", icon: LayoutGrid, key: "dashboard", href: "/contractor-dashboard", isActive: true }]);
      }
    };

    if (user?.id) {
      fetchUserRole();
    }
  }, [user?.id, user?.isSuperAdmin, tenantId]);

  // Auto-expand Admin Console when on users or roles page
  React.useEffect(() => {
    if (activeItem === "users" || activeItem === "roles") {
      setAdminExpanded(true);
    }
  }, [activeItem]);

  // Get user initials for avatar
  const getUserInitials = () => {
    const displayName = user?.name || user?.userTenants?.[0]?.tenant?.name || "U";
    if (!displayName) return "U";
    const names = displayName.split(" ");
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return displayName.substring(0, 2).toUpperCase();
  };

  // Get display name for user profile
  const getDisplayName = () => {
    return user?.name || user?.userTenants?.[0]?.tenant?.name || "Guest User";
  };

  // Handle navigation
  const handleNavigation = (item: any) => {
    if (!externalActiveItem) {
      setInternalActiveItem(item.key);
    }
    if (isMobile) setMobileMenuOpen(false);

    // Navigate with tenantId and activeItem if available
    const params = new URLSearchParams();
    if (tenantId) params.set("tenantId", tenantId);
    if (item.key !== "dashboard") params.set("tab", item.key);

    const url = params.toString() ? `${item.href}?${params.toString()}` : item.href;
    router.push(url);
  };

  // Handle logout
  const handleLogout = () => {
    clearAuth();
    
    router.push("/login");
  };

  // Define colors based on scheme
  const colors = {
    blue: {
      active: "bg-blue-500 text-white hover:bg-blue-600",
      hover: "text-gray-600 hover:text-white hover:bg-blue-500",
    },
    teal: {
      active: "bg-teal-500 text-white hover:bg-teal-600",
      hover: "text-gray-600 hover:text-white hover:bg-teal-500",
    },
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && mobileMenuOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`sidebar-wrapper flex flex-col border-r transition-all duration-300 z-40 ${
          isMobile
            ? `fixed top-0 left-0 h-full transform ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"} w-64`
            : `fixed top-0 left-0 h-screen ${collapsed ? "w-16" : "w-64"}`
        }`}
      >
        {/* Header */}
        <div className="p-4 pb-6">
          <div className="flex items-center justify-center">
            {!collapsed || isMobile ? (
              <div className="flex items-center justify-between w-full">
                <h2 className="sidebar-header text-lg">
                  <span className="font-normal">Same</span>
                  <span className="font-bold">Page</span>
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (isMobile) {
                      setMobileMenuOpen(false);
                    } else {
                      setCollapsed(!collapsed);
                    }
                  }}
                  className="p-1"
                >
                  <Menu className="w-5 h-5 sidebar-menu-button" />
                </Button>
              </div>
            ) : (
              <button onClick={() => setCollapsed(!collapsed)} className="flex flex-col items-center cursor-pointer group relative">
                {/* <h2 className="text-lg font-bold sidebar-header group-hover:opacity-0 transition-opacity">SP</h2> */}
                <Image
                  src="/icon/icon.png"
                  alt="SP"
                  width={24}
                  height={24}
                />
                <Menu className="w-5 h-5 sidebar-menu-button absolute opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeItem === item.key;

            // return (
            //   <Button
            //     key={item.key}
            //     variant="ghost"
            //     className={`w-full ${
            //       collapsed && !isMobile ? "justify-center px-0" : "justify-start px-3"
            //     } h-auto py-2.5 sidebar-nav-item ${isActive ? "active" : ""}`}
            //     onClick={() => handleNavigation(item)}
            //   >
            //     <Icon className={`w-5 h-5 ${collapsed && !isMobile ? "" : "mr-3"}`} />
            //     {(!collapsed || isMobile) && <span className="text-sm font-medium">{item.label}</span>}
            //   </Button>
            // );
            return (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      key={item.key}
                      variant="ghost"
                      className={`w-full ${
                        collapsed && !isMobile ? "justify-center px-0" : "justify-start px-3"
                      } h-auto py-2.5 sidebar-nav-item ${isActive ? "active" : ""}`}
                      onClick={() => handleNavigation(item)}
                    >
                      <Icon className={`w-5 h-5 ${collapsed && !isMobile ? "" : "mr-3"}`} />
                      {(!collapsed || isMobile) && <span className="text-sm font-medium">{item.label}</span>}
                    </Button>
                  </TooltipTrigger>
                  {
                    collapsed && 
                    <TooltipContent side="right" className="max-w-xs">
                      <p>{item.label}</p>
                    </TooltipContent>
                  }
                  
                </Tooltip>
              </TooltipProvider>
            )
          })}

          {/* Admin Console with Submenu - Only show if user has usersRoles.view permission */}
          {!canAccessAdmin && (
            <div>
              <Button
                variant="ghost"
                className={`w-full ${
                  collapsed && !isMobile ? "justify-center px-0" : "justify-start px-3"
                } h-auto py-2.5 sidebar-nav-item ${
                  activeItem === "admin" || activeItem === "users" || activeItem === "roles" ? "active" : ""
                }`}
                onClick={() => {
                  if (collapsed && !isMobile) {
                    setCollapsed(false);
                    setTimeout(() => setAdminExpanded(true), 100);
                  } else {
                    setAdminExpanded(!adminExpanded);
                  }
                }}
              >
                <Settings className={`w-5 h-5 ${collapsed && !isMobile ? "" : "mr-3"}`} />
                {(!collapsed || isMobile) && (
                  <>
                    <span className="text-sm font-medium flex-1 text-left">Administration</span>
                    {adminExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </>
                )}
              </Button>

              {/* Submenu Items */}
              {adminExpanded && (!collapsed || isMobile) && (
                <div className="ml-4 mt-1 space-y-1">
                  <Button
                    variant="ghost"
                    className={`w-full justify-start px-3 h-auto py-2 text-sm sidebar-nav-item ${activeItem === "users" ? "active" : ""}`}
                    onClick={() => {
                      if (!externalActiveItem) {
                        setInternalActiveItem("users");
                      }
                      if (isMobile) setMobileMenuOpen(false);
                      // Navigate to users page
                      router.push(`/admin/users${tenantId ? `?tenantId=${tenantId}` : ""}`);
                    }}
                  >
                    <Users className="w-4 h-4 mr-3" />
                    <span className="font-medium">Users</span>
                  </Button>

                  <Button
                    variant="ghost"
                    className={`w-full justify-start px-3 h-auto py-2 text-sm sidebar-nav-item ${activeItem === "roles" ? "active" : ""}`}
                    onClick={() => {
                      if (!externalActiveItem) {
                        setInternalActiveItem("roles");
                      }
                      if (isMobile) setMobileMenuOpen(false);
                      // Navigate to roles page
                      router.push(`/admin/roles${tenantId ? `?tenantId=${tenantId}` : ""}`);
                    }}
                  >
                    <Shield className="w-4 h-4 mr-3" />
                    <span className="font-medium">Roles & Permissions</span>
                  </Button>
                  <Button
                    variant="ghost"
                    className={`w-full justify-start px-3 h-auto py-2 text-sm sidebar-nav-item ${activeItem === "teams" ? "active" : ""}`}
                    onClick={() => {
                      if (!externalActiveItem) {
                        setInternalActiveItem("roles");
                      }
                      if (isMobile) setMobileMenuOpen(false);
                      // Navigate to roles page
                      router.push(`/admin/teams${tenantId ? `?tenantId=${tenantId}` : ""}`);
                    }}
                  >
                    <UsersRound className="w-4 h-4 mr-3" />
                    <span className="font-medium">Teams</span>
                  </Button>
                  <Button
                    variant="ghost"
                    className={`w-full justify-start px-3 h-auto py-2 text-sm sidebar-nav-item ${activeItem === "tracking" ? "active" : ""}`}
                    onClick={() => {
                      if (!externalActiveItem) {
                        setInternalActiveItem("tracking");
                      }
                      if (isMobile) setMobileMenuOpen(false);
                      // Navigate to roles page
                      router.push(`/admin/tracking${tenantId ? `?tenantId=${tenantId}` : ""}`);
                    }}
                  >
                    <MapPin className="w-4 h-4 mr-3" />
                    <span className="font-medium">Track my Staff</span>
                  </Button>
                  {(() => {
                    const uType = (user as { userType?: string | null })?.userType;
                    const showForContractorsOnly = !uType || uType === "" || uType.toLowerCase() === "contractor";
                    if (!showForContractorsOnly) return null;
                    return (
                      <Button
                        variant="ghost"
                        className={`w-full justify-start px-3 h-auto py-2 text-sm sidebar-nav-item ${activeItem === "profile" ? "active" : ""}`}
                        onClick={() => {
                          if (!externalActiveItem) {
                            setInternalActiveItem("profile");
                          }
                          if (isMobile) setMobileMenuOpen(false);
                          router.push(`/profile${tenantId ? `?tenantId=${tenantId}` : ""}`);
                        }}
                      >
                        <Users className="w-4 h-4 mr-3" />
                        <span className="font-medium">Profile</span>
                      </Button>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Bottom Section */}
        <div className="mt-auto">
          {/* Logout Button */}
          <div className="p-4">
            <Button
              variant="ghost"
              className={`w-full ${collapsed && !isMobile ? "justify-center px-0" : "justify-start px-3"} sidebar-nav-item py-2.5`}
              onClick={handleLogout}
            >
              <LogOut className={`w-5 h-5 ${collapsed && !isMobile ? "" : "mr-3"}`} />
              {(!collapsed || isMobile) && <span className="text-sm font-medium">Log Out</span>}
            </Button>
          </div>

          {/* User Profile */}
          <div className="p-4">
            {!collapsed || isMobile ? (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-medium text-gray-700">{getUserInitials()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium sidebar-profile truncate capitalize">{getDisplayName()}</p>
                  <p className="text-xs break-words" style={{ color: "#f8f8f8" }}>
                    {user?.email || "No email"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center" title={getDisplayName()}>
                  <span className="text-xs font-medium text-gray-700">{getUserInitials()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
