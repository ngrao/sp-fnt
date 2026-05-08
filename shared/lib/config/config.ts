import { id } from "date-fns/locale";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    loginPassword: "/auth/loginpassword",
    verifyLoginOtp: "/auth/verify-login-otp",
    signup: "/auth/signup",
    verifySignup: "/auth/verify",
    resetPassword: "/auth/login",
    verifyResetOtp: "/auth/change-password",
    refreshToken: "/auth/refresh-token",
    logout: "/auth/logout",
    activate: "/auth/activate",
  },
  tenants: {
    create: "/tenants",
    list: "/tenants",
    getById: "/tenants",
    update: "/tenants",
    delete: "/tenants",
    validatePromocode: "/tenants/validate-promocode",
  },
  users: {
    profile: "/users/profile",
    update: "/users/profile",
    list: "/users",
    getById: "/users",
    deleteByUsername: "/users/by-username",
    cleanupInactive: "/users/cleanup-inactive",
  },
  reports: {
    dashboard: "/reports/dashboard",
    contractors: "/reports/contractors",
    properties: "/reports/properties",
  },
  properties: {
    list: "/properties",
    getById: "/properties",
    summary: "/properties/summary",
  },
  jobs: {
    list: "/jobs",
    getById: "/jobs",
    byId: (id: string) => `/jobs/${id}`,
    visit: (id: string) => `/jobs/${id}/visit`,
    create: "/jobs",
    update: "/jobs",
    delete: "/jobs",
    userJobs: "/jobs/user-job-events"
  },
  teams: {
    teams: "/teams",
  },
  quotes: {
    list: "/quotes",
    getById: "/quotes",
    create: "/quotes",
    update: "/quotes",
    delete: "/quotes",
  },
  invoices: {
    list: "/invoices",
    getById: "/invoices",
    create: "/invoices",
    update: "/invoices",
    delete: "/invoices",
  },
  payments: {
    createCustomer: "/payments/create-customer",
    createSubscription: "/payments/create-subscription",
    createCustomerAndSubscription: "/payments/create-customer-and-subscription",
    createIntent: "/payments/create-intent",
  },
};

// Helper function to build full API URLs
export const buildApiUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`;
};

// Helper function to get full endpoint URLs
export const getApiEndpoint = (category: keyof typeof API_ENDPOINTS, endpoint: string): string => {
  const categoryEndpoints = API_ENDPOINTS[category] as Record<string, string>;
  return buildApiUrl(categoryEndpoints[endpoint]);
};
