"use client";

import { useMemo, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

import DashboardHeader from "./components/DashboardHeader";
import BottomTabs from "./components/BottomTabs";
import JobsTab from "./tabs/JobsTab";
import TeamsTab from "./tabs/TeamsTab";
import ExtrasTab from "./tabs/ExtrasTab";
import { LeftSidebar } from "@/shared/components";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { PermissionData } from "@/shared/lib";
import { useUserStore } from "@/shared/store";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";

type DashboardTabKey = "jobs" | "teams" | "extras";

// IMPORTANT: match this to your ContractorTopNavBar real height
const TOP_NAV_HEIGHT = 56; // px
const HEADER_HEIGHT = 40; // px (adjust if your DashboardHeader is taller)

function JobDashboardPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const tenantId = searchParams.get("tenantId");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSidebarItem, setActiveSidebarItem] = useState("Jobs");

  const [userPermissions, setUserPermissions] = useState<PermissionData[]>([]);
  const user = useUserStore((state) => state.user);
  const clearAuth = useUserStore((state) => state.clearAuth);
  const { jobAppSettings } = useTenantSettingsStore();

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    const fetchUserPermissions = async () => {
      try {
        if (!user?.id) {
          setUserPermissions([]);
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const userEndpoint = `${apiUrl}/users/${user.id}`;

        const response = await fetch(userEndpoint);
        if (!response.ok) throw new Error("Failed to fetch user");

        const userData = await response.json();

        if (userData.userTenants && userData.userTenants.length > 0) {
          const userTenant = userData.userTenants[0];

          if (userTenant.role && userTenant.role.permissionsJson) {
            let permissions = userTenant.role.permissionsJson;

            if (typeof permissions === "string") {
              try {
                permissions = JSON.parse(permissions);
              } catch {
                setUserPermissions([]);
                return;
              }
            }

            if (Array.isArray(permissions)) {
              setUserPermissions(permissions);
              return;
            }

            if (typeof permissions === "object" && permissions !== null) {
              const permissionsArray: PermissionData[] = [];
              Object.keys(permissions).forEach((module) => {
                const modulePermissions = permissions[module];
                if (typeof modulePermissions === "object") {
                  const actions: string[] = [];
                  if (modulePermissions.view) actions.push("View");
                  if (modulePermissions.create) actions.push("Create");
                  if (modulePermissions.edit) actions.push("Edit");
                  if (modulePermissions.delete) actions.push("Delete");

                  permissionsArray.push({
                    module: module.charAt(0).toUpperCase() + module.slice(1),
                    resource: module,
                    permissions: actions.join(", "),
                    roles: "",
                  });
                }
              });
              setUserPermissions(permissionsArray);
              return;
            }
          }
        }

        setUserPermissions([]);
      } catch {
        setUserPermissions([]);
      }
    };

    fetchUserPermissions();
  }, [user]);

  /* ---- Auto logout on inactivity ---- */
  useEffect(() => {
    if ((jobAppSettings?.enableAutoLogout as string) !== 'Yes') return;
    const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
    let timer: ReturnType<typeof setTimeout>;

    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        clearAuth();
        router.push('/login');
      }, TIMEOUT_MS);
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach(e => window.addEventListener(e, reset));
    reset();

    return () => {
      clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, reset));
    };
  }, [jobAppSettings, clearAuth, router]);

  /* ---- Track user location on page load ---- */
  useEffect(() => {
    if (!user?.id || !tenantId) return;
    if (!navigator.geolocation) return;
    if ((jobAppSettings?.enforceLocationTracking as string) !== 'Yes') return;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
          await fetch(`${apiUrl}/location-track`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: user.id,
              tenantId,
              username: user.name || user.email,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            }),
          });
        } catch (err) {
          console.error("Error tracking location:", err);
        }
      },
      (err) => {
        console.warn("Geolocation permission denied or unavailable:", err.message);
      },
    );
  }, [user, tenantId, jobAppSettings]);

  const activeTab = useMemo((): DashboardTabKey => {
    const tab = (searchParams.get("tab") || "jobs").toLowerCase();
    if (tab === "teams") return "teams";
    if (tab === "extras") return "extras";
    return "jobs";
  }, [searchParams]);

  const headerTitle = useMemo(() => {
    if (activeTab === "teams") return "Teams";
    if (activeTab === "extras") return "Extras";
    return "Jobs";
  }, [activeTab]);

  // if (!tenantId) {
  //   return <div className="p-4 text-sm text-red-600">Missing tenantId in URL.</div>;
  // }

  return (
    <div className="h-[100dvh] bg-[#F3F4F6] overflow-hidden">
      {/* <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        isMobile={isMobile}
        colorScheme="blue"
        activeItem={activeSidebarItem}
        tenantId={tenantId || undefined}
      /> */}

      {/* IMPORTANT: this wrapper must be h-dvh + overflow-hidden so page doesn't scroll */}
      <div
        className={`h-[100dvh] flex flex-col min-h-0 transition-all duration-300`}
      >
        {/* Fixed top nav */}
        <div className="shrink-0">
          <ContractorTopNavBar
            isMobile={isMobile}
            onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            sidebarCollapsed={sidebarCollapsed}
            title="Job"
            subtitle="App"
          />
        </div>

        {/* Fixed header under top nav */}
        <div className="shrink-0">
          <DashboardHeader title={headerTitle} />
        </div>

        {/* ONLY scrollable area */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+88px)] bg-[#F3F4F6]">
          <div style={{ display: activeTab === "jobs" ? "block" : "none" }}><JobsTab /></div>
          <div style={{ display: activeTab === "teams" ? "block" : "none" }}><TeamsTab /></div>
          <div style={{ display: activeTab === "extras" ? "block" : "none" }}><ExtrasTab /></div>
        </div>

        {/* Fixed bottom tabs */}
        <div className="shrink-0">
          <BottomTabs />
        </div>
      </div>
    </div>
  );
}

export default function JobDashboard() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <JobDashboardPage />
    </Suspense>
  );
}
