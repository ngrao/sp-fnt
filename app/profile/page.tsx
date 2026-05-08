'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Building2, Info, Palette } from 'lucide-react';
import { LeftSidebar } from '@/shared/components';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import CompanyDetails from '@/features/profile/CompanyDetails';
import CompanyPhotos from '@/features/profile/CompanyPhotos';
import ServicesOffered from '@/features/profile/ServicesOffered';
import ServiceArea from '@/features/profile/ServiceArea';
import Feedback from '@/features/profile/Feedback';
import InsurancesAndLicences from '@/features/profile/InsurancesAndLicences';
import AccountIntegration from '@/features/profile/AccountIntegration';
import ServicePrice from '@/features/profile/ServicePrice';
import Items from '@/features/profile/Items';
import Extras from '@/features/profile/Extras';
import Keys from '@/features/profile/Keys';
import JobCalendarCustomisation from '@/features/profile/JobCalendarCustomisation';
import JobAppCustomisations from '@/features/profile/JobAppCustomisation';
import QuoteCustomisation from '@/features/profile/QuoteCustomisation';
import RosterCustomisation from '@/features/profile/RosterCustomisation';
import OverdueInvoiceCustomisation from '@/features/profile/OverdueInvoiceCustomisation';
import ScopeOfWorks from '@/features/profile/ScopeOfWorks';

type Tab = 'profile' | 'account' | 'customize';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'profile', label: 'Profile', icon: <Building2 size={14} /> },
  { id: 'account', label: 'Account Information', icon: <Info size={14} /> },
  { id: 'customize', label: 'Customize', icon: <Palette size={14} /> },
];

function ProfileContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get('tenantId');

  const [activeTab, setActiveTab] = useState<Tab>('profile');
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

              {activeTab === 'profile' && (
                <div className="space-y-6">
                  <CompanyDetails tenantId={tenantId} />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <CompanyPhotos tenantId={tenantId} />
                    <ServicesOffered tenantId={tenantId} />
                  </div>
                  <ServiceArea tenantId={tenantId} />
                  <Feedback tenantId={tenantId} />
                  <InsurancesAndLicences tenantId={tenantId} />
                </div>
              )}

              {activeTab === 'account' && (
                <div className="space-y-6">
                  <AccountIntegration tenantId={tenantId} />
                  <ServicePrice tenantId={tenantId} />
                  <Items tenantId={tenantId} />
                </div>
              )}

              {activeTab === 'customize' && (
                <div className="space-y-6">
                  <Extras tenantId={tenantId} />
                  <Keys tenantId={tenantId} />
                  <JobCalendarCustomisation tenantId={tenantId} />
                  <JobAppCustomisations tenantId={tenantId} />
                  <QuoteCustomisation tenantId={tenantId} />
                  <RosterCustomisation tenantId={tenantId} />
                  <OverdueInvoiceCustomisation tenantId={tenantId} />
                  <ScopeOfWorks tenantId={tenantId} />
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
