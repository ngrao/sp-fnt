/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Suspense, useEffect, useState } from "react";
import { useQuoteForm, QuoteFormProvider } from "./new/components/QuotesFormContext";
import { Header } from "./new/components/QuotesHeader";
import { BottomNav } from "./new/components/QuotesNavBar";
import { EmailTab } from "./new/tabs/EmailTab";
import { ProblemsTab } from "./new/tabs/ProblemsTab";
import { QuotesTab } from "./new/tabs/QuotesTab";
import { SolutionsTab } from "./new/tabs/SolutionsTab";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import React from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { PermissionData } from "@/shared/lib/permissionUtils";
import { useUserStore } from "@/shared/store/useUserStore";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";

function InnerPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get("tenantId");
  const { activeTab } = useQuoteForm();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSidebarItem, setActiveSidebarItem] = useState("quotes");

  // State for user permissions
  const [userPermissions, setUserPermissions] = useState<PermissionData[]>([]);

  // Check if mobile and handle responsive behavior
  React.useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      console.log("📱 isMobile check:", mobile, window.innerWidth);
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
      console.log(isMobile, "<<< isMobile check");
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Fetch user permissions
  const user = useUserStore((state) => state.user);
  const clearAuth = useUserStore((state) => state.clearAuth);
  const { quoteSettings } = useTenantSettingsStore();

  function isMobilePwa() {
    if (typeof window === "undefined") return false;

    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      // iOS Safari
      (navigator as any).standalone === true;

    const mobile = window.innerWidth < 768;
    return standalone && mobile;
  }

  // console.log(activeSidebarItem, "activeSidebarItem");
  useEffect(() => {
    const fetchUserPermissions = async () => {
      try {
        console.log("📌 Dashboard: Current user from store:", user);
        if (!user?.id) {
          console.log("⚠️ No user ID found, userPermissions will remain empty");
          setUserPermissions([]);
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const userEndpoint = `${apiUrl}/users/${user.id}`;
        console.log(`📌 Fetching permissions from: ${userEndpoint}`);

        const response = await fetch(userEndpoint);

        if (!response.ok) {
          console.error(`❌ API returned ${response.status}: ${response.statusText}`);
          throw new Error("Failed to fetch user");
        }

        const userData = await response.json();
        console.log("📌 User data from API:", userData);

        // Get the user's role
        if (userData.userTenants && userData.userTenants.length > 0) {
          const userTenant = userData.userTenants[0];
          console.log("📌 User tenant:", userTenant);
          console.log("📌 User role:", userTenant.role);

          if (userTenant.role && userTenant.role.permissionsJson) {
            let permissions = userTenant.role.permissionsJson;
            console.log("📌 Raw Permissions JSON:", permissions);
            console.log("📌 Permissions type:", typeof permissions);
            console.log("📌 Is array?:", Array.isArray(permissions));

            // If permissions is a string, parse it
            if (typeof permissions === "string") {
              console.log("📌 Permissions is a string, parsing...");
              try {
                permissions = JSON.parse(permissions);
                console.log("📌 Parsed permissions:", permissions);
              } catch (e) {
                console.error("❌ Failed to parse permissions JSON:", e);
                setUserPermissions([]);
                return;
              }
            }

            // Handle both array and object formats
            if (Array.isArray(permissions)) {
              console.log("✅ Permissions is array format, setting directly");
              console.log("✅ Permissions array:", permissions);
              setUserPermissions(permissions);
            } else if (typeof permissions === "object" && permissions !== null) {
              // Convert object format to array format
              console.log("⚙️ Converting object format to array format");
              const permissionsArray: PermissionData[] = [];
              Object.keys(permissions).forEach((module) => {
                const modulePermissions = permissions[module];
                if (typeof modulePermissions === "object") {
                  const actions = [];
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
              console.log("✅ Converted permissions:", permissionsArray);
              setUserPermissions(permissionsArray);
            } else {
              console.warn("⚠️ Permissions JSON is neither array nor object:", permissions);
              setUserPermissions([]);
            }
          } else {
            console.warn("⚠️ User tenant or permissions not found");
            setUserPermissions([]);
          }
        } else {
          console.warn("⚠️ User has no tenants");
          setUserPermissions([]);
        }
      } catch (error) {
        console.error("❌ Error fetching user permissions:", error);
        setUserPermissions([]);
      }
    };

    fetchUserPermissions();
  }, [user]);

  /* ---- Auto logout on inactivity ---- */
  useEffect(() => {
    if ((quoteSettings?.enableAutoLogout as string) !== 'Yes') return;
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
  }, [quoteSettings, clearAuth, router]);

  return (
    <div className="h-[100dvh] overflow-hidden bg-[#f7f8fa]">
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

      <div
        className={[
          "h-[100dvh] flex flex-col min-h-0 transition-all duration-300",
          
        ].join(" ")}
      >
        {/* ✅ Top nav fixed */}
        <div className="shrink-0 sticky top-0 z-50 bg-[#f7f8fa]">
          <ContractorTopNavBar
            isMobile={isMobile}
            onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            sidebarCollapsed={sidebarCollapsed}
            title="Quotes"
            subtitle="Apps"
          />

          {/* ✅ Hide QuotesHeader in MOBILE PWA */}
          {<Header />}
        </div>

        {/* ✅ ONLY this area scrolls */}
        <main className="flex-1 min-h-0 overflow-y-auto bg-white pb-[calc(92px+env(safe-area-inset-bottom,0px))]">
          <div className={activeTab === "quotes" ? "block" : "hidden"}>
            <QuotesTab />
          </div>
          <div className={activeTab === "problems" ? "block" : "hidden"}>
            <ProblemsTab />
          </div>
          <div className={activeTab === "solutions" ? "block" : "hidden"}>
            <SolutionsTab />
          </div>
          <div className={activeTab === "email" ? "block" : "hidden"}>
            <EmailTab />
          </div>
        </main>

        {/* ✅ Bottom nav fixed. Hide when sidebar open on mobile */}
        <BottomNav />
      </div>
    </div>
  );
}

export default function NewQuotePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <QuoteFormProvider>
        <InnerPage />
      </QuoteFormProvider>
    </Suspense>
  );
}
