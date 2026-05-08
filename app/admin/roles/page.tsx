"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useBadgeNotification } from "@/shared/hooks/useBadgeNotification";
import { BadgeNotificationDisplay } from "@/shared/components/BadgeNotificationDisplay";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import RolesTable from "@/features/admin/components/RolesTable";

function RolesPageContent() {
    const searchParams = useSearchParams();
    const tenantId = searchParams.get("tenantId");
    const { notification, show: showNotification, hide: dismissNotification } = useBadgeNotification();

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
                <ContractorTopNavBar
                    isMobile={isMobile}
                    onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
                    sidebarCollapsed={sidebarCollapsed}
                    title="Administration"
                    subtitle="Roles & Permissions"
                />

                <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6">
                    {notification && (
                        <BadgeNotificationDisplay
                            message={notification.message}
                            variant={notification.variant}
                            onDismiss={dismissNotification}
                        />
                    )}
                    <div className="space-y-4 sm:space-y-6">
                        <div className="bg-white rounded-lg shadow-sm p-3 sm:p-4 md:p-6">
                            <RolesTable
                                tenantId={tenantId || undefined}
                                onNotification={showNotification}
                            />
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
