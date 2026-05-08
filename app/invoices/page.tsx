"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useUserStore } from "@/shared/store/useUserStore";
import { PermissionData, canCreate } from "@/shared/lib/permissionUtils";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import ContractorStatsCard from "@/features/dashboard/components/ContractorStatsCard";
import RecentActivity from "@/features/dashboard/components/RecentActivity";
import { cardContainer } from "@/shared/lib/ui";
import AgingByClientTable from "@/features/invoices/components/AgingByClient";
import InvoicesTable from "@/features/invoices/components/invoices";
import StatsCard from "@/features/invoices/components/StatsCard";

function InvoiceDashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get('tenantId');
  
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(true);
  const [isMobile, setIsMobile] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [activeTab, setActiveTab] = useState("Properties");

  // Get active sidebar item from URL or default to dashboard
  const [activeSidebarItem, setActiveSidebarItem] = useState("invoice");

  

  // State for dynamic stats
  const [invoiceStats, setInvoiceStats] = useState({
    invoiced: 0,
    paid: 0,
    outstanding: 0,
    due: 0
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
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch user permissions
  const user = useUserStore((state) => state.user);

  useEffect(() => {
    const fetchUserPermissions = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
        // const response = await fetch(`${apiUrl}/users/${user.id}`);
        const accessToken = localStorage.getItem('accessToken');
        const res = await fetch(`${apiUrl}/auth/get-permissions?tenantId=${tenantId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
         // string[]

        console.log
        if (res.ok) {
          const { permissions } = await res.json();
          const canCreateInvoice = permissions.includes('invoices.create');
          console.log("permissions")
          console.log(permissions)
          setUserPermissions(permissions)
        } else {
          setUserPermissions([]);
        }
      } catch (error) {
        console.error("Error fetching user role:", error);
        setUserPermissions([]);
      }
    }

    fetchUserPermissions();

    fetchUserPermissions();
  }, [user]);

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
        className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : (isMobile ? 'ml-0' : 'ml-64')
          }`}
      >
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          sidebarCollapsed={sidebarCollapsed}
          title="Invoices"
          subtitle="Home"
        />
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-4"
        >

          {/* Main Dashboard Grid: Stats Cards + Charts + Recent Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
            {/* Left Section: Stats Cards + Charts (75% width) */}
            <div className="xl:col-span-9 space-y-6">
              {/* Stats Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                  label="Total Invoiced"
                  value={`$${invoiceStats.invoiced}`}
                  sublabel={`All services in range`}
                />
                <StatsCard
                  label="Total Paid"
                  value={`$${invoiceStats.paid}`}
                  sublabel={``}
                />
                <StatsCard
                  label="Total Outstanding"
                  value={`$${invoiceStats.outstanding}`}
                  sublabel={``}
                />
                <StatsCard
                  label="Total Overdue"
                  value={`$${invoiceStats.due}`}
                  sublabel={`Across all services`}
                />
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
                <div className={`${cardContainer} flex flex-col w-full mb-6`}>
                  <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                      <span className="text-sm font-semibold text-gray-900">Aging by Client</span>
                  </div>
                  <AgingByClientTable tenantId={tenantId || undefined} userPermissions={userPermissions} />
                </div>
                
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
          
          {/* Records Tabbed Interface */}
          <div className="mt-2">
            <div className={cardContainer + " p-0"}>
              {/* Header */}
              <div className="p-4 pb-0">
              </div>

              {/* Tab Navigation with View All and Search */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-200 px-3 sm:px-4 gap-2 sm:gap-0 p-4">
                {/* Right side - Add Button (conditional), View All and Search */}
                <div className="flex justify-between w-full">
                  <div> Invoices </div>
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-start">
                    <button
                      onClick={() => {
                        const queryParams = tenantId ? `?tenantId=${tenantId}` : '';
                        router.push(`/invoices/add${queryParams}`);
                      }}
                      disabled={!canCreate(userPermissions, "invoice")}
                      style={{
                        backgroundColor: !canCreate(userPermissions, "invoice") ? '#d1d5db' : '#F97316',
                        color: 'white',
                        padding: '8px 24px',
                        fontSize: '14px',
                        fontWeight: '500',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: !canCreate(userPermissions, "invoice") ? 'not-allowed' : 'pointer',
                        transition: 'background-color 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                      onMouseEnter={(e) => {
                        if (canCreate(userPermissions, "invoice")) {
                          e.currentTarget.style.backgroundColor = '#EA580C';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (canCreate(userPermissions, "invoice")) {
                          e.currentTarget.style.backgroundColor = '#F97316';
                        }
                      }}
                      title={!canCreate(userPermissions, "invoice") ? "No permission to create invoices" : "Add new invoice"}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                      </svg>
                      Add
                    </button>
                    
                    {/* <div className="relative flex items-center flex-1 sm:flex-initial" style={{ maxWidth: '200px' }}>
                      <input type="text" placeholder="Search" className="w-full px-2 sm:px-3 py-1.5 pr-8 rounded border border-gray-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-300" />
                      <svg className="absolute right-2 sm:right-2.5 top-1/2 transform -translate-y-1/2 text-gray-400" width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                      </svg>
                    </div> */}
                  </div>
                </div>
              </div>

              {/* Invoice Table */}
              <div className="p-0 overflow-x-auto">
                <InvoicesTable tenantId={tenantId || undefined} userPermissions={userPermissions} />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function InvoiceDashboard() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <InvoiceDashboardContent />
    </Suspense>
  );
}
