"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
// import { useQuoteForm } from "./quotes-dashboard/new/components/QuotesFormContext";
import { PermissionData } from "@/shared/lib/permissionUtils";
import { useUserStore } from "@/shared/store/useUserStore";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { Button } from "@/shared/ui/button";

function Quote() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get("tenantId");
  // const { activeTab } = useQuoteForm();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSidebarItem, setActiveSidebarItem] = useState("invoice");

  // State for user permissions
  const [userPermissions, setUserPermissions] = useState<PermissionData[]>([]);

  // Check if mobile and handle responsive behavior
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

  // Fetch user permissions
  const user = useUserStore((state) => state.user);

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

  const goTodashboard = () => {
    if (!tenantId) return;

    router.push(`/quotes/quotes-dashboard?tenantId=${tenantId}&tab=quotes-dashboard`);
  };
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
          <div className="min-h-screen bg-gray-100 pb-16 flex flex-col">
            <div className="flex items-end flex-wrap justify-end">
              <Button onClick={goTodashboard} className="w-1/4 mt-2 mb-2 h-11 bg-[#F97316] hover:bg-[#ea580c] text-white rounded-md">
                Quotes App
              </Button>
            </div>
          </div>
        </div>
      </div>
  );
}

export default function Quotes() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Quote />
    </Suspense>
  );
}
