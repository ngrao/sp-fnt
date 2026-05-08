'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Building2, Info, Palette } from 'lucide-react';
import { LeftSidebar } from '@/shared/components';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import { SalesReport } from '@/features/reports/SalesReport';
import { EmployeeStatistics } from '@/features/reports/EmployeeStatistics';
import { JobStatistics } from '@/features/reports/JobStatistics';
import { QuoteStatistics } from '@/features/reports/QuoteStatistics';

type Tab = 'sales' | 'jobstatistics' | 'quotestatistics' | 'employeestatistics';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'sales', label: 'Sales', icon: <Building2 size={14} /> },
  { id: 'jobstatistics', label: 'Job Statistics', icon: <Info size={14} /> },
  { id: 'quotestatistics', label: 'Quote Statistics', icon: <Palette size={14} /> },
  { id: 'employeestatistics', label: 'Employee Statistics', icon: <Palette size={14} /> },
];

function ProfileContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get('tenantId');

  const [activeTab, setActiveTab] = useState<Tab>('sales');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="profile"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />

      <div className={`flex-1 flex flex-col min-h-0 transition-all duration-300 ${
        sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : 'ml-64'
      }`}>
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Company Profile"
          subtitle="View and manage your business details"
        />

        <div className="flex-1 overflow-y-auto">
          {/* Tab bar */}
          <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6">
            <div className="max-w-5xl mx-auto flex items-center gap-1">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab content */}
          <div className="p-6">
            <div className="max-w-5xl mx-auto">

              {activeTab === 'sales' && (
                <div className="space-y-6">
                  <SalesReport tenantId={tenantId || null} />
                </div>
              )}

              {activeTab === 'jobstatistics' && (
                <div className="space-y-6">
                  <JobStatistics tenantId={tenantId || null} />
                </div>
              )}

              {activeTab === 'quotestatistics' && (
                <div className="space-y-6">
                  <QuoteStatistics tenantId={tenantId || null} />
                </div>
              )}
              {activeTab === 'employeestatistics' && (
                <div className="space-y-6">
                  <EmployeeStatistics  tenantId={tenantId || null} />
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen text-gray-400">Loading…</div>}>
      <ProfileContent />
    </Suspense>
  );
}
