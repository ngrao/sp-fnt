"use client";
import React, { useEffect, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/shared/store/useUserStore";
import LeftSidebar from "@/shared/components/LeftSidebar";
import TopNavBar from "@/shared/components/TopNavBar";
import StatsCard from "@/features/dashboard/components/StatsCard";
import JobsBarChartCustom from "@/features/dashboard/components/BarChart";
import PieChart from "@/features/dashboard/components/PieChart";
import SuperAdminRecentActivity from "@/features/dashboard/components/SuperAdminRecentActivity";
import { cardContainer } from "@/shared/lib/ui";
import { ContractorTable } from "@/features/admin/components";
import ReviewDetails from "@/app/(auth)/signup/steps/ReviewDetails";
import UserDetails from "@/app/(auth)/signup/steps/UserDetails";
import CompanyDetails from "@/app/(auth)/signup/steps/CompanyDetails";
import PlanDetails from "@/app/(auth)/signup/steps/PlanDetails";
import PaymentDetails from "@/app/(auth)/signup/steps/PaymentDetails";
import { ArrowLeft } from "lucide-react";
import { API_BASE_URL, API_ENDPOINTS } from "@/shared/lib/config/config";

interface TenantData {
  id: string;
  name: string;
  companyName?: string;
  email?: string;
  phone?: string;
  abn?: string;
  plan?: string;
  status?: string;
  contactName?: string;
  contactEmail?: string;
  billingContact?: string;
  mobile?: string;
}

// Dashboard page
export default function DashboardPage() {
  const router = useRouter();
  const { user } = useUserStore();
  const [isLoading, setIsLoading] = React.useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(true);
  const [isMobile, setIsMobile] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [editStep, setEditStep] = useState(5); // 1=UserDetails, 2=CompanyDetails, 3=PlanDetails, 4=PaymentDetails, 5=ReviewDetails

  // Form state for ReviewDetails and step components
  const [editForm, setEditForm] = useState({
    // User/Account Details (Step 1)
    tenantId: '',
    userName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    otp: Array(6).fill(''),
    pin: Array(4).fill(''),
    confirmPin: Array(4).fill(''),
    otpMethod: 'email',
    // Company Details (Step 2)
    companyName: '',
    abn: '',
    primaryContact: '',
    contactEmail: '',
    phone: '',
    billingContact: '',
    // Plan Details (Step 3)
    plan: 'free',
    status: 'active',
    // Payment Details (Step 4)
    paymentMethod: '',
    cardholder: '',
    cardNumber: '',
    expiry: '',
    cvc: '',
    // Additional fields for PaymentDetails
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'Australia'
  });

  const [contractorStats, setContractorStats] = React.useState({
    total: 0,
    active: 0,
    inactive: 0,
    newThisWeek: 0
  });
  const [jobStats, setJobStats] = React.useState({
    total: 0,
    completed: 0,
    pending: 0
  });
  const [quoteStats, setQuoteStats] = React.useState({
    total: 0,
    approved: 0,
    declined: 0
  });
  const [invoiceStats, setInvoiceStats] = React.useState({
    total: 0,
    totalAmount: 0,
    paid: 0,
    overdue: 0
  });

  // Check authorization - only super admin can access this page
  useEffect(() => {
    setIsLoading(true);

    // Check if user is loaded from store
    if (!user) {
      // Try to get from localStorage
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          if (!parsedUser?.isSuperAdmin) {
            router.push('/contractor-dashboard');
          }
        } catch (error) {
          router.push('/contractor-dashboard');
        }
      } else {
        // Not logged in
        router.push('/login');
      }
      setIsLoading(false);
      return;
    }

    // Check if user is super admin
    if (!user.isSuperAdmin) {
      // Not a super admin, redirect to contractor dashboard
      router.push('/contractor-dashboard');
      return;
    }

    setIsLoading(false);
  }, [user, router]);

  // Check if mobile and handle responsive behavior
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

  // Fetch contractor stats and calculate job and quote stats from tenant data
  const fetchContractorStats = useCallback(async () => {
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_BASE_URL}/tenants`);
      const data = await response.json();

      if (Array.isArray(data)) {
        // Contractor stats
        const active = data.filter((c: any) => c.status?.toLowerCase() === 'active').length;
        const inactive = data.filter((c: any) => c.status?.toLowerCase() === 'inactive').length;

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
          newThisWeek: newThisWeek
        });

        // Calculate total jobs from all contractors
        const totalJobs = data.reduce((sum: number, contractor: any) => sum + (contractor.jobs || 0), 0);
        const estimatedCompleted = Math.floor(totalJobs * 0.7);
        const estimatedPending = totalJobs - estimatedCompleted;

        setJobStats({
          total: totalJobs,
          completed: estimatedCompleted,
          pending: estimatedPending
        });

        // Calculate total quotes from all contractors
        const totalQuotes = data.reduce((sum: number, contractor: any) => sum + (contractor.quotes || 0), 0);
        const estimatedApproved = Math.floor(totalQuotes * 0.72);
        const estimatedDeclined = totalQuotes - estimatedApproved;

        setQuoteStats({
          total: totalQuotes,
          approved: estimatedApproved,
          declined: estimatedDeclined
        });

        // Calculate total invoices from all contractors
        const totalInvoices = data.reduce((sum: number, contractor: any) => sum + (contractor.invoices || 0), 0);

        // Calculate total invoice amount (assuming $1k per invoice on average)
        const totalAmount = totalInvoices * 1000;
        const paidAmount = Math.floor(totalAmount * 0.85); // 85% paid
        const overdueAmount = totalAmount - paidAmount;

        setInvoiceStats({
          total: totalInvoices,
          totalAmount: totalAmount,
          paid: paidAmount,
          overdue: overdueAmount
        });
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  }, []);

  useEffect(() => {
    fetchContractorStats();
  }, [fetchContractorStats]);

  // Fetch tenant details when editing
  const fetchTenantDetails = useCallback(async (tenantId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.list}/${tenantId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch tenant details');
      }
      const data = await response.json();

      // Map tenant data to form structure
      setEditForm({
        // User/Account Details (Step 1)
        tenantId: tenantId,
        userName: data.name || '',
        email: data.email || '',
        mobile: data.mobile || data.phone || '',
        password: '',
        confirmPassword: '',
        otp: Array(6).fill(''),
        pin: Array(4).fill(''),
        confirmPin: Array(4).fill(''),
        otpMethod: 'email',
        // Company Details (Step 2)
        companyName: data.companyName || '',
        abn: data.abn || '',
        primaryContact: data.contactName || '',
        contactEmail: data.contactEmail || data.email || '',
        phone: data.phone || '',
        billingContact: data.billingContact || '',
        // Plan Details (Step 3)
        plan: data.plan || 'free',
        status: data.status || 'active',
        // Payment Details (Step 4)
        paymentMethod: data.paymentMethod || '',
        cardholder: data.cardholder || '',
        cardNumber: data.cardNumber || '',
        expiry: data.expiry || '',
        cvc: '',
        // Additional fields
        address: data.address || '',
        city: data.city || '',
        state: data.state || '',
        postalCode: data.postalCode || '',
        country: data.country || 'Australia'
      });
    } catch (error) {
      console.error('Error fetching tenant details:', error);
      setSubmitError('Failed to load tenant details');
    }
  }, []);

  // Handle edit tenant from ContractorTable
  const handleEditTenant = (tenantId: string) => {
    setSelectedTenantId(tenantId);
    setIsEditMode(true);
    fetchTenantDetails(tenantId);
  };

  // Handle back from edit mode
  const handleBackFromEdit = () => {
    setIsEditMode(false);
    setSelectedTenantId(null);
    setSubmitError('');
    setEditStep(5); // Reset to ReviewDetails
    fetchContractorStats(); // Refresh stats after edit
  };

  // Handle edit step from ReviewDetails
  const handleEditStep = (stepNumber: number) => {
    setEditStep(stepNumber);
  };

  // Handle going back to ReviewDetails from a step form
  const handleBackToReview = () => {
    setEditStep(5);
  };

  // Handle next from step forms (go back to review and save if editing)
  const handleStepNext = async () => {
    // If editing existing tenant, save changes immediately
    if (editForm.tenantId && selectedTenantId) {
      setIsSubmitting(true);
      setSubmitError('');

      try {
        const updateData = {
          // User/Account Details
          name: editForm.userName,
          email: editForm.email,
          mobile: editForm.mobile,
          // Company Details
          companyName: editForm.companyName,
          abn: editForm.abn,
          contactName: editForm.primaryContact,
          contactEmail: editForm.contactEmail,
          phone: editForm.phone,
          billingContact: editForm.billingContact,
          // Plan Details
          plan: editForm.plan,
          status: editForm.status,
          // Address Details
          address: editForm.address,
          city: editForm.city,
          state: editForm.state,
          postalCode: editForm.postalCode,
          country: editForm.country,
        };

        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.update}/${selectedTenantId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updateData),
        });

        if (!response.ok) {
          throw new Error('Failed to update tenant');
        }

        // Success - go back to review
        setEditStep(5);
      } catch (error) {
        console.error('Error updating tenant:', error);
        setSubmitError(error instanceof Error ? error.message : 'Failed to update tenant');
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Not editing, just go back to review
      setEditStep(5);
    }
  };

  // Handle submit for tenant update
  const handleTenantUpdate = async () => {
    if (!selectedTenantId) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const updateData = {
        // User/Account Details
        name: editForm.userName,
        email: editForm.email,
        mobile: editForm.mobile,
        // Company Details
        companyName: editForm.companyName,
        abn: editForm.abn,
        contactName: editForm.primaryContact,
        contactEmail: editForm.contactEmail,
        phone: editForm.phone,
        billingContact: editForm.billingContact,
        // Plan Details
        plan: editForm.plan,
        status: editForm.status,
        // Address Details
        address: editForm.address,
        city: editForm.city,
        state: editForm.state,
        postalCode: editForm.postalCode,
        country: editForm.country,
      };

      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.update}/${selectedTenantId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error('Failed to update tenant');
      }

      // Success - go back to dashboard
      handleBackFromEdit();
    } catch (error) {
      console.error('Error updating tenant:', error);
      setSubmitError(error instanceof Error ? error.message : 'Failed to update tenant');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading while checking authorization
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f7f8fa]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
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
      />
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : (isMobile ? 'ml-0' : 'ml-64')
          }`}
      >
        <TopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-4"
        >
          {/* Dashboard Content - Hidden when editing */}
          <div className="dashboardContent">
            {/* Main Dashboard Grid: Stats Cards + Charts + Recent Activity */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
              {/* Left Section: Stats Cards + Charts (75% width) */}
              {!isEditMode && (
              <div className="xl:col-span-9 space-y-6">
                {/* Stats Cards Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatsCard
                    label="Contractors"
                    value={`${contractorStats.total}+`}
                    sublabel={`Active ${contractorStats.active}, Inactive ${contractorStats.inactive}`}
                    icon="contractors"
                  />
                  <StatsCard
                    label="Jobs"
                    value={jobStats.total.toLocaleString()}
                    sublabel={`Completed ${jobStats.completed}, Pending ${jobStats.pending}`}
                    icon="jobs"
                  />
                  <StatsCard
                    label="Quotes"
                    value={quoteStats.total.toLocaleString()}
                    sublabel={`Approved ${quoteStats.approved}, Declined ${quoteStats.declined}`}
                    icon="quotes"
                  />
                  <StatsCard
                    label="Invoices"
                    value={`$${(invoiceStats.totalAmount / 1000).toFixed(0)}k`}
                    sublabel={`Paid $${(invoiceStats.paid / 1000).toFixed(0)}k, Overdue $${(invoiceStats.overdue / 1000).toFixed(0)}k`}
                    icon="invoices"
                  />
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Jobs Bar Chart */}
                  <JobsBarChartCustom />

                  {/* Pie Chart */}
                  <PieChart
                    active={contractorStats.active}
                    suspended={contractorStats.inactive}
                    newThisWeek={contractorStats.newThisWeek}
                  />
                </div>
              </div>
              )}
              {/* Profile Edit Details - Shown when editing */}
              {isEditMode && selectedTenantId && (
                <div className="profileEditDetails xl:col-span-9 space-y-6">
                  <div className="w-full max-w-4xl mx-auto">
                    {/* Back Button Header */}
                    <div className="flex items-center mb-6">
                      <button
                        onClick={editStep === 5 ? handleBackFromEdit : handleBackToReview}
                        className="flex items-center text-gray-600 hover:text-gray-800 mr-4"
                      >
                        <ArrowLeft className="h-5 w-5 mr-2" />
                        {editStep === 5 ? 'Back to Dashboard' : 'Back to Review'}
                      </button>
                      <h2 className="text-xl font-semibold text-gray-900">
                        {editStep === 1 && 'Edit Account Details'}
                        {editStep === 2 && 'Edit Company Details'}
                        {editStep === 3 && 'Edit Plan Details'}
                        {editStep === 4 && 'Edit Payment Details'}
                        {editStep === 5 && 'Edit Contractor Details'}
                      </h2>
                    </div>

                    {/* Step 1: User/Account Details */}
                    {editStep === 1 && (
                      <UserDetails
                        form={editForm as any}
                        setForm={setEditForm as any}
                        onNext={handleStepNext}
                        errors={{}}
                        otpSent={true}
                        otpVerified={true}
                        setOtpVerified={() => {}}
                        handleValidateOtp={() => {}}
                      />
                    )}

                    {/* Step 2: Company Details */}
                    {editStep === 2 && (
                      <CompanyDetails
                        form={editForm}
                        setForm={setEditForm}
                        onNext={handleStepNext}
                        onBack={handleBackToReview}
                        errors={{}}
                      />
                    )}

                    {/* Step 3: Plan Details */}
                    {editStep === 3 && (
                      <PlanDetails
                        form={editForm}
                        setForm={setEditForm}
                        onNext={handleStepNext}
                        onBack={handleBackToReview}
                        errors={{}}
                      />
                    )}

                    {/* Step 4: Payment Details */}
                    {editStep === 4 && (
                      <PaymentDetails
                        form={editForm}
                        setForm={setEditForm}
                        onNext={handleStepNext}
                        onBack={handleBackToReview}
                        errors={{}}
                      />
                    )}

                    {/* Step 5: Review Details */}
                    {editStep === 5 && (
                      <ReviewDetails
                        form={editForm}
                        setForm={setEditForm}
                        onNext={handleBackFromEdit}
                        onBack={handleBackFromEdit}
                        handleSubmit={handleTenantUpdate}
                        isSubmitting={isSubmitting}
                        submitError={submitError}
                        setSubmitError={setSubmitError}
                        onEditStep={handleEditStep}
                      />
                    )}
                  </div>
                  
                </div>
                )}

              {/* Right Section: Recent Activity Panel (25% width) - Hidden on mobile, shown on xl */}
              <div className="xl:col-span-3 hidden xl:block">
                <SuperAdminRecentActivity />
              </div>
            </div>

            {/* Mobile/Tablet Recent Activity - Shown below charts on smaller screens */}
            <div className="xl:hidden mb-6">
              <SuperAdminRecentActivity />
            </div>

            {/* Mobile-only Simple Active/Suspended Stats */}
            {isMobile && (
              <div className={`${cardContainer} p-4 mb-4`}>
                <h2 className="text-base font-semibold mb-3 text-gray-900">Active VS Suspended</h2>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-xl font-bold text-blue-600">{contractorStats.active}</div>
                    <div className="text-xs text-gray-600">Active</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-gray-600">{contractorStats.newThisWeek}</div>
                    <div className="text-xs text-gray-600">New this week</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-red-600">{contractorStats.inactive}</div>
                    <div className="text-xs text-gray-600">Suspended</div>
                  </div>
                </div>
              </div>
            )}

          </div>
          

          
          

          {/* Contractors Table - Hidden when editing */}
          {/* {!isEditMode && ( */}
          <ContractorTable
            onContractorChange={fetchContractorStats}
            onEditTenant={handleEditTenant}
          />
          {/*  )} */}
        </main>
      </div>
    </div>
  );
}
