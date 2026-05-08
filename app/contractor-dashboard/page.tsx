/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import InvoicesTable from "@/features/admin/components/InvoicesTable";
import JobsTable from "@/features/admin/components/JobsTable";
import PropertiesTable from "@/features/admin/components/PropertiesTable";
import QuotesTable from "@/features/admin/components/QuotesTable";
import { BarChart, ContractorStatsCard, PieChart, RecentActivity } from "@/features/dashboard/components";
// import NewQuotePage from "../quotes-dashboard";
import { LeftSidebar } from "@/shared/components";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { PermissionData, cardContainer, canCreate } from "@/shared/lib";
import { useUserStore } from "@/shared/store";
// import { BarChart, PieChart } from "lucide-react";
import Home from "@/features/auth/page";

function ContractorDashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get("tenantId");
  const tabParam = searchParams.get("tab");

  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(true);
  const [isMobile, setIsMobile] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [activeTab, setActiveTab] = useState("Properties");

  // Get active sidebar item from URL or default to dashboard
  const [activeSidebarItem, setActiveSidebarItem] = useState("dashboard");

  // Set active tab based on URL parameter
  React.useEffect(() => {
    if (tabParam) {
      // Map sidebar keys to tab names
      const tabMap: { [key: string]: string } = {
        property: "Properties",
        jobs: "Jobs",
        quote: "Quotes",
        Auth: "auth",
        invoice: "Invoices",
      };

      const mappedTab = tabMap[tabParam];
      if (mappedTab) {
        setActiveTab(mappedTab);
        setActiveSidebarItem(tabParam);
      } else {
        setActiveSidebarItem("dashboard");
      }
    } else {
      setActiveSidebarItem("dashboard");
    }
  }, [tabParam]);

  // State for dynamic stats
  const [propertyStats, setPropertyStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    newThisWeek: 0,
  });

  const [jobStats, setJobStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
  });

  const [quoteStats, setQuoteStats] = useState({
    total: 0,
    approved: 0,
    declined: 0,
  });

  const [invoiceStats, setInvoiceStats] = useState({
    totalAmount: 0,
    paid: 0,
    overdue: 0,
  });

  const [contractorStats, setContractorStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    newThisWeek: 0,
  });

  // State for user permissions
  const [userPermissions, setUserPermissions] = useState<string[]>([]);

  // Check if mobile and handle responsive behavior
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

  // Fetch user permissions
  const user = useUserStore((state) => state.user);

  useEffect(() => {
    // const fetchUserPermissions = async () => {
    //   try {
    //     console.log("📌 Dashboard: Current user from store:", user);
    //     if (!user?.id) {
    //       console.log("⚠️ No user ID found, userPermissions will remain empty");
    //       setUserPermissions([]);
    //       return;
    //     }

    //     const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    //     const userEndpoint = `${apiUrl}/users/${user.id}`;
    //     console.log(`📌 Fetching permissions from: ${userEndpoint}`);

    //     const response = await fetch(userEndpoint);

    //     if (!response.ok) {
    //       console.error(`❌ API returned ${response.status}: ${response.statusText}`);
    //       throw new Error("Failed to fetch user");
    //     }

    //     const userData = await response.json();
    //     console.log("📌 User data from API:", userData);

    //     // Get the user's role
    //     if (userData.userTenants && userData.userTenants.length > 0) {
    //       const userTenant = userData.userTenants[0];
    //       console.log("📌 User tenant:", userTenant);
    //       console.log("📌 User role:", userTenant.role);

    //       if (userTenant.role && userTenant.role.permissionsJson) {
    //         let permissions = userTenant.role.permissionsJson;
    //         console.log("📌 Raw Permissions JSON:", permissions);
    //         console.log("📌 Permissions type:", typeof permissions);
    //         console.log("📌 Is array?:", Array.isArray(permissions));

    //         // If permissions is a string, parse it
    //         if (typeof permissions === "string") {
    //           console.log("📌 Permissions is a string, parsing...");
    //           try {
    //             permissions = JSON.parse(permissions);
    //             console.log("📌 Parsed permissions:", permissions);
    //           } catch (e) {
    //             console.error("❌ Failed to parse permissions JSON:", e);
    //             setUserPermissions([]);
    //             return;
    //           }
    //         }

    //         // Handle both array and object formats
    //         if (Array.isArray(permissions)) {
    //           console.log("✅ Permissions is array format, setting directly");
    //           console.log("✅ Permissions array:", permissions);
    //           setUserPermissions(permissions);
    //         } else if (typeof permissions === "object" && permissions !== null) {
    //           // Convert object format to array format
    //           console.log("⚙️ Converting object format to array format");
    //           const permissionsArray: PermissionData[] = [];
    //           Object.keys(permissions).forEach((module) => {
    //             const modulePermissions = permissions[module];
    //             if (typeof modulePermissions === "object") {
    //               const actions = [];
    //               if (modulePermissions.view) actions.push("View");
    //               if (modulePermissions.create) actions.push("Create");
    //               if (modulePermissions.edit) actions.push("Edit");
    //               if (modulePermissions.delete) actions.push("Delete");

    //               permissionsArray.push({
    //                 module: module.charAt(0).toUpperCase() + module.slice(1),
    //                 resource: module,
    //                 permissions: actions.join(", "),
    //                 roles: '',
    //               });
    //             }
    //           });
    //           console.log("✅ Converted permissions:", permissionsArray);
    //           setUserPermissions(permissionsArray);
    //         } else {
    //           console.warn("⚠️ Permissions JSON is neither array nor object:", permissions);
    //           setUserPermissions([]);
    //         }
    //       } else {
    //         console.warn("⚠️ User tenant or permissions not found");
    //         setUserPermissions([]);
    //       }
    //     } else {
    //       console.warn("⚠️ User has no tenants");
    //       setUserPermissions([]);
    //     }
    //   } catch (error) {
    //     console.error("❌ Error fetching user permissions:", error);
    //     setUserPermissions([]);
    //   }
    // };
    const fetchUserPermissions = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
        // const response = await fetch(`${apiUrl}/users/${user.id}`);
        const accessToken = localStorage.getItem("accessToken");
        const res = await fetch(`${apiUrl}/auth/get-permissions?tenantId=${tenantId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        // string[]

        if (res.ok) {
          const { permissions } = await res.json();
          console.log("permissions");
          console.log(permissions);
          setUserPermissions(permissions);
        } else {
          setUserPermissions([]);
        }
      } catch (error) {
        console.error("Error fetching user role:", error);
        setUserPermissions([]);
      }
    };

    fetchUserPermissions();
  }, [user]);

  // Fetch properties data and calculate stats
  const fetchPropertyStats = React.useCallback(async () => {
    if (!tenantId) return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const response = await fetch(`${apiUrl}/properties?tenantId=${tenantId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch properties");
      }

      const data = await response.json();

      if (Array.isArray(data)) {
        // Since Property model doesn't have status field, consider all properties as active
        // In the future, you can add a status field to the database
        const active = data.length; // All properties are considered active
        const inactive = 0; // No inactive properties without status field

        // Calculate new properties this week (last 7 days)
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const newThisWeek = data.filter((p: any) => {
          if (!p.createdAt) return false;
          const createdDate = new Date(p.createdAt);
          return createdDate >= oneWeekAgo;
        }).length;

        setPropertyStats({
          total: data.length,
          active: active,
          inactive: inactive,
          newThisWeek: newThisWeek,
        });
      }
    } catch (error) {
      console.error("Error fetching property stats:", error);
    }
  }, [tenantId]);

  useEffect(() => {
    fetchPropertyStats();
  }, [fetchPropertyStats]);

  // Listen for refresh triggers from add/edit pages
  useEffect(() => {
    const refresh = searchParams.get("refresh");
    if (refresh === "properties") {
      fetchPropertyStats();
      // Clean up the URL parameter
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.delete("refresh");
      router.replace(`/contractor-dashboard?${newParams.toString()}`);
    }
  }, [searchParams, fetchPropertyStats, router]);

  // Fetch jobs data and calculate stats
  useEffect(() => {
    const fetchJobStats = async () => {
      if (!tenantId) return;

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const response = await fetch(`${apiUrl}/jobs?tenantId=${tenantId}`);

        if (!response.ok) {
          throw new Error("Failed to fetch jobs");
        }

        const data = await response.json();

        if (Array.isArray(data)) {
          // Calculate completed and pending jobs
          const completed = data.filter((j: any) => j.jobStatus?.toLowerCase() === "completed").length;
          const pending = data.filter(
            (j: any) => j.jobStatus?.toLowerCase() === "scheduled" || j.jobStatus?.toLowerCase() === "in-progress"
          ).length;

          setJobStats({
            total: data.length,
            completed: completed,
            pending: pending,
          });
        }
      } catch (error) {
        console.error("Error fetching job stats:", error);
      }
    };

    fetchJobStats();
  }, [tenantId]);

  // Fetch quotes data and calculate stats
  useEffect(() => {
    const fetchQuoteStats = async () => {
      if (!tenantId) return;

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const response = await fetch(`${apiUrl}/quotes?tenantId=${tenantId}`);

        if (!response.ok) {
          throw new Error("Failed to fetch quotes");
        }

        const data = await response.json();

        if (Array.isArray(data)) {
          // Calculate approved and declined quotes
          const approved = data.filter((q: any) => q.status?.toLowerCase() === "approved").length;
          const declined = data.filter((q: any) => q.status?.toLowerCase() === "rejected").length;

          setQuoteStats({
            total: data.length,
            approved: approved,
            declined: declined,
          });
        }
      } catch (error) {
        console.error("Error fetching quote stats:", error);
      }
    };

    fetchQuoteStats();
  }, [tenantId]);

  // Fetch invoices data and calculate stats
  useEffect(() => {
    const fetchInvoiceStats = async () => {
      if (!tenantId) return;

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const response = await fetch(`${apiUrl}/invoices?tenantId=${tenantId}`);

        if (!response.ok) {
          throw new Error("Failed to fetch invoices");
        }

        const data = await response.json();

        if (Array.isArray(data)) {
          // Calculate total amount, paid amount, and overdue amount
          const totalAmount = data.reduce((sum: number, inv: any) => sum + (inv.invoiceAmount || 0), 0);
          const paidAmount = data
            .filter((inv: any) => inv.status?.toLowerCase() === "paid")
            .reduce((sum: number, inv: any) => sum + (inv.invoiceAmount || 0), 0);
          const overdueAmount = data
            .filter((inv: any) => inv.status?.toLowerCase() === "overdue")
            .reduce((sum: number, inv: any) => sum + (inv.invoiceAmount || 0), 0);

          setInvoiceStats({
            totalAmount: totalAmount,
            paid: paidAmount,
            overdue: overdueAmount,
          });
        }
      } catch (error) {
        console.error("Error fetching invoice stats:", error);
      }
    };

    fetchInvoiceStats();
  }, [tenantId]);

  // Fetch contractors data for pie chart (same as main dashboard)
  useEffect(() => {
    const fetchContractorStats = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const response = await fetch(`${apiUrl}/tenants`);

        if (!response.ok) {
          throw new Error("Failed to fetch contractors");
        }

        const data = await response.json();

        if (Array.isArray(data)) {
          // Calculate active and inactive contractors
          const active = data.filter((c: any) => c.status?.toLowerCase() === "active").length;
          const inactive = data.filter((c: any) => c.status?.toLowerCase() === "inactive").length;

          // Calculate new contractors this week (last 7 days)
          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
          const newThisWeek = data.filter((c: any) => {
            if (!c.createdAt) return false;
            const createdDate = new Date(c.createdAt);
            return createdDate >= oneWeekAgo;
          }).length;

          setContractorStats({
            total: data.length,
            active: active,
            inactive: inactive,
            newThisWeek: newThisWeek,
          });
        }
      } catch (error) {
        console.error("Error fetching contractor stats:", error);
      }
    };

    fetchContractorStats();
  }, []);
  const navigateToView = () => {
    if(activeTab == 'Quotes') {
       window.location.href = `/quotes?tenantId=${tenantId}`;
    } else if(activeTab == 'Jobs') {
       window.location.href = `/calendar?tenantId=${tenantId}`;
    } else if(activeTab == 'Properties') {
       window.location.href = `/properties?tenantId=${tenantId}`;
    } else if(activeTab == 'Invoices') {
       window.location.href = `/invoices?tenantId=${tenantId}`;
    }
  }
  const navigateToDetailView = () => {
    if(activeTab == 'Quotes') {
       window.location.href = `/quotes/details?tenantId=${tenantId}`;
    } else if(activeTab == 'Jobs') {
       window.location.href = `/calendar/details?tenantId=${tenantId}`;
    }
  }
  
  return (
    <div className="flex h-screen overflow-hidden bg-[#f7f8fa]">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        isMobile={isMobile}
        colorScheme="blue"
        activeItem={activeSidebarItem}
        tenantId={tenantId || undefined}
      />
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : isMobile ? "ml-0" : "ml-64"
        }`}
      >
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-4">
          {/* Main Dashboard Grid: Stats Cards + Charts + Recent Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
            {/* Left Section: Stats Cards + Charts (75% width) */}
            <div className="xl:col-span-9 space-y-6">
              {/* Stats Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <ContractorStatsCard
                  label="Properties"
                  value={propertyStats.total}
                  sublabel={`Active: ${propertyStats.active}, Inactive: ${propertyStats.inactive}`}
                />
                <ContractorStatsCard
                  label="Quotes"
                  value={quoteStats.total}
                  sublabel={`Approved: ${quoteStats.approved}, Declined: ${quoteStats.declined}`}
                />
                <ContractorStatsCard
                  label="Jobs"
                  value={jobStats.total}
                  sublabel={`Completed: ${jobStats.completed}, Pending: ${jobStats.pending}`}
                />
                <ContractorStatsCard
                  label="Invoices"
                  value={`$${invoiceStats.totalAmount.toLocaleString()}`}
                  sublabel={`Paid: $${invoiceStats.paid.toLocaleString()}, Overdue: $${invoiceStats.overdue.toLocaleString()}`}
                />
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Jobs Bar Chart */}
                <BarChart color="#93c5fd" />

                {/* Pie Chart - Showing Property Stats (Active vs Inactive) */}
                <PieChart
                  active={propertyStats.active}
                  suspended={propertyStats.inactive}
                  newThisWeek={propertyStats.newThisWeek}
                  title="Active VS Inactive Properties"
                  labels={{
                    active: "Active",
                    suspended: "Inactive",
                    newThisWeek: "New this week",
                  }}
                />
              </div>
            </div>

            {/* Right Section: Recent Activity Panel (25% width) - Hidden on mobile, shown on xl */}
            <div className="xl:col-span-3 hidden xl:block">
              <RecentActivity colorScheme="blue" />
            </div>
          </div>

          {/* Mobile/Tablet Recent Activity - Shown below charts on smaller screens */}
          <div className="xl:hidden mb-6">
            <RecentActivity colorScheme="blue" />
          </div>

          {/* Mobile-only Simple Stats */}
          {isMobile && (
            <div className={`${cardContainer} p-4 mb-4`}>
              <h2 className="text-base font-semibold mb-3 text-gray-900">Quick Stats</h2>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-xl font-bold text-blue-600">{propertyStats.total}</div>
                  <div className="text-xs text-gray-600">Properties</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-blue-600">{quoteStats.total}</div>
                  <div className="text-xs text-gray-600">Quotes</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-blue-600">{jobStats.total}</div>
                  <div className="text-xs text-gray-600">Jobs</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-green-600">${invoiceStats.totalAmount.toLocaleString()}</div>
                  <div className="text-xs text-gray-600">Invoices</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-green-600">${invoiceStats.totalAmount.toLocaleString()}</div>
                </div>
              </div>
            </div>
          )}
          {/* Records Tabbed Interface */}
          <div className="mt-2">
            <div className={cardContainer + " p-0"}>
              {/* Header */}
              <div className="p-4 pb-0"></div>

              {/* Tab Navigation with View All and Search */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-200 px-3 sm:px-4 gap-2 sm:gap-0 p-4">
                <div className="flex gap-2 overflow-x-auto w-full sm:w-auto">
                  {["Properties", "Quotes", "Jobs", "Invoices"].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      style={{
                        backgroundColor: activeTab === tab ? "#F97316" : "transparent",
                        color: activeTab === tab ? "white" : "#6b7280",
                        padding: "8px 24px",
                        fontSize: "14px",
                        fontWeight: "500",
                        borderRadius: "6px",
                        border: "none",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        if (activeTab !== tab) {
                          e.currentTarget.style.backgroundColor = "#f3f4f6";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (activeTab !== tab) {
                          e.currentTarget.style.backgroundColor = "transparent";
                        }
                      }}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Right side - Add Button (conditional), View All and Search */}
                <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-start">
                  {activeTab === "Properties" && (
                    <button
                      onClick={() => {
                        const queryParams = tenantId ? `?tenantId=${tenantId}` : "";
                        router.push(`/contractor-dashboard/properties/add${queryParams}`);
                      }}
                      disabled={!canCreate(userPermissions, "property")}
                      style={{
                        backgroundColor: !canCreate(userPermissions, "property") ? "#d1d5db" : "#F97316",
                        color: "white",
                        padding: "8px 24px",
                        fontSize: "14px",
                        fontWeight: "500",
                        borderRadius: "6px",
                        border: "none",
                        cursor: !canCreate(userPermissions, "property") ? "not-allowed" : "pointer",
                        transition: "background-color 0.2s",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                      onMouseEnter={(e) => {
                        if (canCreate(userPermissions, "property")) {
                          e.currentTarget.style.backgroundColor = "#EA580C";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (canCreate(userPermissions, "property")) {
                          e.currentTarget.style.backgroundColor = "#F97316";
                        }
                      }}
                      title={!canCreate(userPermissions, "property") ? "No permission to create properties" : "Add new property"}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                      </svg>
                      Add
                    </button>
                  )}
                  <button
                    style={{
                      backgroundColor: "#F97316",
                      color: "white",
                      padding: "8px 24px",
                      fontSize: "14px",
                      fontWeight: "500",
                      borderRadius: "6px",
                      border: "none",
                      cursor: "pointer",
                      transition: "background-color 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "#EA580C";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "#F97316";
                    }}
                    onClick={navigateToView}
                  >
                   { (activeTab === "Quotes" || activeTab === "Jobs")? 'Calendar View' : 'View all'}
                  </button>
                  { (activeTab === "Quotes"  || activeTab === "Jobs") && (
                    <button
                      style={{
                        backgroundColor: "#F97316",
                        color: "white",
                        padding: "8px 24px",
                        fontSize: "14px",
                        fontWeight: "500",
                        borderRadius: "6px",
                        border: "none",
                        cursor: "pointer",
                        transition: "background-color 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#EA580C";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "#F97316";
                      }}
                      onClick={navigateToDetailView}
                    >
                    Detail View
                    </button>
                  )}
                  {/* <div className="relative flex items-center flex-1 sm:flex-initial" style={{ maxWidth: "200px" }}>
                    <input
                      type="text"
                      placeholder="Search"
                      className="w-full px-2 sm:px-3 py-1.5 pr-8 rounded border border-gray-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-300"
                    />
                    <svg
                      className="absolute right-2 sm:right-2.5 top-1/2 transform -translate-y-1/2 text-gray-400"
                      width="12"
                      height="12"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
                      />
                    </svg>
                  </div> */}
                </div>
              </div>

              {/* Tab Content */}
              <div className="p-0 overflow-x-auto">
                <div style={{ display: activeTab === "Properties" ? "block" : "none" }}>
                  <PropertiesTable
                    tenantId={tenantId || undefined}
                    onPropertyChange={fetchPropertyStats}
                    userPermissions={userPermissions}
                  />
                </div>
                <div style={{ display: activeTab === "Jobs" ? "block" : "none" }}><JobsTable tenantId={tenantId || undefined} userPermissions={userPermissions} /></div>
                <div style={{ display: activeTab === "Quotes" ? "block" : "none" }}><QuotesTable tenantId={tenantId || undefined} userPermissions={userPermissions} /></div>
                <div style={{ display: activeTab === "Invoices" ? "block" : "none" }}><InvoicesTable tenantId={tenantId || undefined} userPermissions={userPermissions} /></div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function ContractorDashboard() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ContractorDashboardContent />
    </Suspense>
  );
}
