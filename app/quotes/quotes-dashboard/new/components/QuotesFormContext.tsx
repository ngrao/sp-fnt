/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { toast } from "react-toastify";
import { filesToDataUrls } from "@/shared/utils/files";
import { useUserStore } from "@/shared/store";
import { useRouter } from "next/navigation";

export type MainTab = "quotes" | "problems" | "solutions" | "email";
export type ProblemsStep = "list" | "form"; // you can keep, but we'll always use "form" in this refactor
export type QuotesStep = "start" | "form" | "create-property" | "summary" | "edit";

export type QuoteErrors = {
  address?: string;
  jobType?: string;
  pdfTemplate?: string;
};

export type ProblemsErrors = {
  perProblem: Array<{
    problemName?: string;
    problemDescription?: string;
    problemFiles?: string;
  }>;
};

export type SolutionsErrors = {
  perSolution: Array<{
    solutionTemplate?: string;
    solutionName?: string;
    method?: string;
    additionalDetails?: string;
    items?: string;
    itemErrors?: Array<{
      name?: string;
      description?: string;
      unitPrice?: string;
      hours?: string;
      cost?: string;
    }>;
    extras?: string;
    extraErrors?: Array<{
      name?: string;
      quantity?: string;
    }>;
  }>;
};

export type EmailErrors = {
  emailTo?: string;
  emailSubject?: string;
  emailAddressQuoteTo?: string;
  emailTemplate?: string;
  emailBody?: string;
};

export type PropertyOption = {
  id: string;
  address: string;
  name: string;
};

export type Item = {
  name: string;
  description: string;
  fixedPrice: boolean;
  unitPrice: string; // digits string
  hours: string; // digits string
  cost: string; // digits string
};

export type Extra = {
  name: string;
  quantity: string;
};

export type QuotePhotoRecord = {
  id: string;
  path: string;
  originalName: string;
};

export type JobTypeProblem = {
  name: string;
  description: string;
  files: File[];
};

export type JobTypeSolution = {
  template: string;
  name: string;
  method: string;
  additionalDetails: string;
  similarWork?: string;
  similarWork2?: string;
  items: Item[];
  extras: Extra[];
};

export type JobTypeDetails = {
  problem: JobTypeProblem;
  solution: JobTypeSolution;
};

type NavSnapshot = {
  activeTab: MainTab;
  quotesStep: QuotesStep;
};

type QuoteFormContextValue = {
  // tenant
  tenantId: string;
  setTenantId: (v: string) => void;

  // selected quote (for editing existing quotes)
  selectedQuoteId: string | null;
  setSelectedQuoteId: (v: string | null) => void;

  // nav
  activeTab: MainTab;
  quotesStep: QuotesStep;
  setQuotesStep: (s: QuotesStep) => void;
  navigate: (next: Partial<NavSnapshot>) => void;
  goBack: () => void;
  canGoBack: boolean;

  // Quotes
  address: string;
  setAddress: (v: string) => void;

  jobType: string;
  setJobType: (v: string) => void;

  startDate: Date;
  setStartDate: (v: Date) => void;

  duration: string;
  setDuration: (v: string) => void;

  jobTypes: string[];
  addJobType: (jt: string) => void;

  pdfTemplate: string;
  setPdfTemplate: (v: string) => void;

  quoteErrors: QuoteErrors;
  setQuoteErrors: React.Dispatch<React.SetStateAction<QuoteErrors>>;
  validateQuotesStep: () => boolean;

  activeJobType: string;
  setActiveJobType: (jt: string) => void;

  properties: PropertyOption[];
  propertiesLoading: boolean;
  propertiesError: string | null;
  reloadProperties: (tenantId: string) => Promise<void>;

  propertyId: string;
  setPropertyId: (v: string) => void;

  isCreatePropertyOpen: boolean;
  setIsCreatePropertyOpen: (v: boolean) => void;

  // jobTypeDetails (kept for backward compat)
  jobTypeDetails: Record<string, JobTypeDetails>;
  ensureJobTypeInitialized: (jt: string) => void;

  // ── Quote-level photos ──
  quotePhotos: File[];
  setQuotePhotos: React.Dispatch<React.SetStateAction<File[]>>;
  quotePhotoRecords: QuotePhotoRecord[];
  setQuotePhotoRecords: React.Dispatch<React.SetStateAction<QuotePhotoRecord[]>>;
  quoteDescription: string;
  setQuoteDescription: (v: string) => void;

  notes: string;
  setNotes: (v: string) => void;

  // Solution linked to the loaded quote
  linkedSolution: any | null;
  setLinkedSolution: (s: any | null) => void;

  // ── Quote-level problems (multiple) ──
  problems: JobTypeProblem[];
  addProblem: () => void;
  removeProblem: (index: number) => void;
  updateProblem: (index: number, patch: Partial<JobTypeProblem>) => void;
  updateProblemFiles: (index: number, updater: (prev: File[]) => File[]) => void;

  problemsErrors: ProblemsErrors;
  setProblemsErrors: React.Dispatch<React.SetStateAction<ProblemsErrors>>;
  validateAllProblems: () => boolean;

  // ── Quote-level solutions (multiple) ──
  solutions: JobTypeSolution[];
  addSolution: () => void;
  removeSolution: (index: number) => void;
  updateSolution: (index: number, patch: Partial<JobTypeSolution>) => void;
  updateSolutionItems: (solutionIndex: number, updater: (prev: Item[]) => Item[]) => void;
  updateSolutionExtras: (solutionIndex: number, updater: (prev: Extra[]) => Extra[]) => void;

  solutionsErrors: SolutionsErrors;
  setSolutionsErrors: React.Dispatch<React.SetStateAction<SolutionsErrors>>;
  validateAllSolutions: () => boolean;

  // Completion helpers
  areAllJobTypesComplete: () => boolean;

  // Email (user fills fields, only body auto-filled)
  emailTo: string;
  setEmailTo: (v: string) => void;

  emailSubject: string;
  setEmailSubject: (v: string) => void;

  emailAddressQuoteTo: string;
  setEmailAddressQuoteTo: (v: string) => void;

  emailTemplate: string;
  setEmailTemplate: (v: string) => void;

  emailBody: string;
  setEmailBody: (v: string) => void;

  emailErrors: EmailErrors;
  setEmailErrors: React.Dispatch<React.SetStateAction<EmailErrors>>;
  validateEmailStep: () => boolean;

  // auto-fill only editor (call when entering email tab)
  autoFillEmailBodyIfReady: () => Promise<void>;

  // Send email from navbar
  sendEmailFromNav: () => Promise<void>;

  // Draft
  draftId: string | null;
  setDraftId: (v: string | null) => void;

  buildDraftPayload: () => any;

  // generic actions
  save: () => void;
  logout: () => void;
};

const QuoteFormContext = createContext<QuoteFormContextValue | null>(null);

const emptyProblem = (): JobTypeProblem => ({ name: "", description: "", files: [] });

const emptySolution = (): JobTypeSolution => ({
  template: "",
  name: "",
  method: "",
  additionalDetails: "",
  similarWork: "",
  similarWork2: "",
  items: [{ name: "", description: "", fixedPrice: false, unitPrice: "", hours: "", cost: "" }],
  extras: [{ name: "", quantity: "1.00" }],
});

export function QuoteFormProvider({ children, initialTenantId = "" }: { children: ReactNode; initialTenantId?: string }) {
  // tenant
  const clearAuth = useUserStore((state) => state.clearAuth);
  const router = useRouter();

  const [tenantId, setTenantId] = useState(initialTenantId);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);

  // nav
  const [activeTab, setActiveTab] = useState<MainTab>("quotes");
  const [quotesStep, setQuotesStep] = useState<QuotesStep>("start");
  const [navHistory, setNavHistory] = useState<NavSnapshot[]>([]);
  const [isCreatePropertyOpen, setIsCreatePropertyOpen] = useState(false);

  // Properties
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [propertyId, setPropertyId] = useState<string>("");
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [propertiesError, setPropertiesError] = useState<string | null>(null);

  const pushHistory = () => setNavHistory((p) => [...p, { activeTab, quotesStep }]);

  const navigate = (next: Partial<NavSnapshot>) => {
    pushHistory();
    if (next.activeTab) setActiveTab(next.activeTab);
    if (next.quotesStep) setQuotesStep(next.quotesStep);
  };

  const goBack = () => {
    setNavHistory((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      setActiveTab(last.activeTab);
      setQuotesStep(last.quotesStep);
      return prev.slice(0, -1);
    });
  };

  const canGoBack = !(activeTab === "quotes" && quotesStep === "start") && navHistory.length > 0;

  // Quotes
  const [address, setAddress] = useState("");
  const [jobType, setJobType] = useState("");
  const [startDate, setStartDate] = useState(new Date());
  const [duration, setDuration] = useState('1 hr');
  const [jobTypes, setJobTypes] = useState<string[]>([]);
  const [pdfTemplate, setPdfTemplate] = useState("");
  const [activeJobType, _setActiveJobType] = useState("");
  const [quoteErrors, setQuoteErrors] = useState<QuoteErrors>({});

  // jobType details storage (kept for backward compat)
  const [jobTypeDetails, setJobTypeDetails] = useState<Record<string, JobTypeDetails>>({});

  const validateQuotesStep = () => {
    const next: QuoteErrors = {};
    if (!address.trim()) next.address = "Address is required";
    if (!jobType.trim()) next.jobType = "Job Type is required";
    if (!pdfTemplate.trim()) next.pdfTemplate = "PDF Template is required";
    setQuoteErrors(next);
    return Object.keys(next).length === 0;
  };

  const reloadProperties = async (tenantId: string) => {
    try {
      setPropertiesLoading(true);
      setPropertiesError(null);

      const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
      const res = await fetch(`${baseUrl}/properties?tenantId=${encodeURIComponent(tenantId)}`, {
        method: "GET",
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Failed to load properties (${res.status}): ${text}`);
      }

      const data = await res.json();
      setProperties(
        (data || []).map((p: any) => ({
          id: p.id,
          address: p.address,
          name: p.name,
        }))
      );
    } catch (e: any) {
      setProperties([]);
      setPropertiesError(e?.message || "Failed to load properties");
    } finally {
      setPropertiesLoading(false);
    }
  };

  const ensureJobTypeInitialized = (jt: string) => {
    if (!jt) return;
    setJobTypeDetails((prev) => {
      if (prev[jt]) return prev;
      return {
        ...prev,
        [jt]: { problem: emptyProblem(), solution: emptySolution() },
      };
    });
  };

  const setActiveJobType = (jt: string) => {
    _setActiveJobType(jt);
    ensureJobTypeInitialized(jt);
  };

  const addJobType = (jt: string) => {
    const clean = (jt || "").trim();
    if (!clean) return;

    setJobTypes((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    // Initialize storage immediately so edit screen always works
    ensureJobTypeInitialized(clean);
  };

  // ── Quote-level photos ──
  const [quotePhotos, setQuotePhotos] = useState<File[]>([]);
  const [quotePhotoRecords, setQuotePhotoRecords] = useState<QuotePhotoRecord[]>([]);
  const [quoteDescription, setQuoteDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [linkedSolution, setLinkedSolution] = useState<any | null>(null);

  // ── Quote-level problems (multiple) ──
  const [problems, setProblems] = useState<JobTypeProblem[]>([emptyProblem()]);

  const addProblem = () => {
    setProblems((prev) => [...prev, emptyProblem()]);
  };

  const removeProblem = (index: number) => {
    setProblems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateProblem = (index: number, patch: Partial<JobTypeProblem>) => {
    setProblems((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  };

  const updateProblemFiles = (index: number, updater: (prev: File[]) => File[]) => {
    setProblems((prev) =>
      prev.map((p, i) => (i === index ? { ...p, files: updater(p.files) } : p))
    );
  };

  // ── Quote-level solutions (multiple) ──
  const [solutions, setSolutions] = useState<JobTypeSolution[]>([emptySolution()]);

  const addSolution = () => {
    setSolutions((prev) => [...prev, emptySolution()]);
  };

  const removeSolution = (index: number) => {
    setSolutions((prev) => prev.filter((_, i) => i !== index));
  };

  const updateSolution = (index: number, patch: Partial<JobTypeSolution>) => {
    setSolutions((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const updateSolutionItems = (solutionIndex: number, updater: (prev: Item[]) => Item[]) => {
    setSolutions((prev) =>
      prev.map((s, i) => (i === solutionIndex ? { ...s, items: updater(s.items) } : s))
    );
  };

  const updateSolutionExtras = (solutionIndex: number, updater: (prev: Extra[]) => Extra[]) => {
    setSolutions((prev) =>
      prev.map((s, i) => (i === solutionIndex ? { ...s, extras: updater(s.extras) } : s))
    );
  };

  // Validation
  const [problemsErrors, setProblemsErrors] = useState<ProblemsErrors>({ perProblem: [] });
  const [solutionsErrors, setSolutionsErrors] = useState<SolutionsErrors>({ perSolution: [] });

  const isNumberLike = (v: string) => {
    const n = Number(String(v).replace(/[$,\s]/g, ""));
    return Number.isFinite(n) && n >= 0;
  };

  const validateAllProblems = () => {
    const perProblem: ProblemsErrors["perProblem"] = [];
    let valid = true;

    for (const p of problems) {
      const e: ProblemsErrors["perProblem"][number] = {};
      if (!p.name.trim()) { e.problemName = "Problem name is required"; valid = false; }
      if (!p.description.trim()) { e.problemDescription = "Problem description is required"; valid = false; }
      if (!p.files || p.files.length === 0) { e.problemFiles = "Please upload at least one photo"; valid = false; }
      perProblem.push(e);
    }

    setProblemsErrors({ perProblem });
    return valid;
  };

  const validateAllSolutions = () => {
    const perSolution: SolutionsErrors["perSolution"] = [];
    let valid = true;

    for (const sol of solutions) {
      const e: SolutionsErrors["perSolution"][number] = {};

      if (!sol.name?.trim()) { e.solutionName = "Solution name is required"; valid = false; }
      if (!sol.method?.trim()) { e.method = "Method is required"; valid = false; }
      if (!sol.additionalDetails?.trim()) { e.additionalDetails = "Additional details are required"; valid = false; }

      // Items
      if (!sol.items || sol.items.length === 0) {
        e.items = "Add at least one item";
        valid = false;
      } else {
        const itemErrs: NonNullable<SolutionsErrors["perSolution"][number]["itemErrors"]> = [];
        sol.items.forEach((it) => {
          const ie: any = {};
          if (!it.name?.trim()) ie.name = "Required";
          if (!it.description?.trim()) ie.description = "Required";
          if (!String(it.unitPrice ?? "").trim()) ie.unitPrice = "Required";
          else if (!isNumberLike(it.unitPrice)) ie.unitPrice = "Invalid";
          if (!String(it.hours ?? "").trim()) ie.hours = "Required";
          else if (!isNumberLike(it.hours)) ie.hours = "Invalid";
          if (!String(it.cost ?? "").trim()) ie.cost = "Required";
          else if (!isNumberLike(it.cost)) ie.cost = "Invalid";
          itemErrs.push(ie);
        });
        if (itemErrs.some((x) => Object.keys(x).length > 0)) { e.itemErrors = itemErrs; valid = false; }
      }

      // Extras
      if (!sol.extras || sol.extras.length === 0) {
        e.extras = "Add at least one extra";
        valid = false;
      } else {
        const extraErrs: NonNullable<SolutionsErrors["perSolution"][number]["extraErrors"]> = [];
        sol.extras.forEach((ex) => {
          const ee: any = {};
          if (!ex.name?.trim()) ee.name = "Required";
          if (!String(ex.quantity ?? "").trim()) ee.quantity = "Required";
          extraErrs.push(ee);
        });
        if (extraErrs.some((x) => Object.keys(x).length > 0)) { e.extraErrors = extraErrs; valid = false; }
      }

      perSolution.push(e);
    }

    setSolutionsErrors({ perSolution });
    return valid;
  };

  const areAllJobTypesComplete = () => {
    if (problems.length === 0 || solutions.length === 0) return false;

    for (const p of problems) {
      if (!p.name.trim() || !p.description.trim() || !p.files?.length) return false;
    }

    for (const sol of solutions) {
      if (!sol.name.trim() || !sol.method.trim() || !sol.additionalDetails.trim()) return false;
      if (!sol.items?.length) return false;
      for (const it of sol.items) {
        if (!it.name.trim() || !it.description.trim()) return false;
        if (!isNumberLike(it.unitPrice) || !isNumberLike(it.hours) || !isNumberLike(it.cost)) return false;
      }
      if (!sol.extras?.length) return false;
      for (const ex of sol.extras) {
        if (!ex.name.trim() || !String(ex.quantity).trim()) return false;
      }
    }

    return true;
  };

  // Email fields
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailAddressQuoteTo, setEmailAddressQuoteTo] = useState("");
  const [emailTemplate, setEmailTemplate] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailErrors, setEmailErrors] = useState<EmailErrors>({});

  const validateEmailStep = () => {
    const next: EmailErrors = {};
    const isValidEmail = /\S+@\S+\.\S+/.test((emailTo || "").trim());

    if (!emailTo.trim()) next.emailTo = "Email is required";
    else if (!isValidEmail) next.emailTo = "Enter a valid email";

    if (!emailSubject.trim()) next.emailSubject = "Subject is required";
    if (!emailAddressQuoteTo.trim()) next.emailAddressQuoteTo = "Address quote to is required";
    if (!emailTemplate.trim()) next.emailTemplate = "Template is required";
    if (!emailBody.trim()) next.emailBody = "Email body is required";

    setEmailErrors(next);
    return Object.keys(next).length === 0;
  };

  // Draft
  const [draftId, setDraftId] = useState<string | null>(null);

  const buildDraftPayload = () => {
    return {
      quotes: {
        tenantId,
        propertyId,
        address,
        pdfTemplate,
        jobTypes,
        problems: problems.map((p) => ({ name: p.name, description: p.description })),
        solutions: solutions.map((s) => ({
          template: s.template,
          name: s.name,
          method: s.method,
          additionalDetails: s.additionalDetails,
          similarWork: s.similarWork || "",
          similarWork2: s.similarWork2 || "",
          items: s.items,
          extras: s.extras,
        })),
        startDate,
        duration
      },
      email: {
        to: emailTo,
        subject: emailSubject,
        addressQuoteTo: emailAddressQuoteTo,
        template: emailTemplate,
        bodyHtml: emailBody,
      },
    };
  };

  // Auto-fill ONLY editor when entering Email tab
  const autoFillEmailBodyIfReady = async () => {
    // only on Email tab
    if (activeTab !== "email") return;

    // don't overwrite user edits
    if ((emailBody || "").trim().length > 0) return;

    // only if all completed
    if (!areAllJobTypesComplete()) return;

    // Build a simple HTML email for editor preview with BASE64 images (no external URLs)
    const sections: string[] = [];

    for (let pIdx = 0; pIdx < problems.length; pIdx++) {
      const p = problems[pIdx];
      const images = await filesToDataUrls((p.files || []).filter((f) => f.type.startsWith("image/")));

      const imgHtml =
        images.length > 0
          ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
              ${images
                .map(
                  (src) => `<img src="${src}" alt="problem" style="width:120px;height:auto;border-radius:8px;border:1px solid #e5e7eb;" />`
                )
                .join("")}
            </div>`
          : "";

      sections.push(`
        <div style="margin-top:18px; padding:12px; border:1px solid #e5e7eb; border-radius:10px;">
          <h3 style="margin:0 0 8px 0;">Problem ${pIdx + 1}: ${p.name || ""}</h3>
          <div style="margin-top:4px; white-space:pre-wrap;">${p.description || ""}</div>
          ${imgHtml}
        </div>
      `);
    }

    for (let sIdx = 0; sIdx < solutions.length; sIdx++) {
      const s = solutions[sIdx];

      const itemsHtml =
        (s.items || [])
          .map(
            (it) =>
              `<tr>
                <td style="border:1px solid #e5e7eb; padding:6px;">${it.name}</td>
                <td style="border:1px solid #e5e7eb; padding:6px;">${it.description}</td>
                <td style="border:1px solid #e5e7eb; padding:6px; text-align:right;">${it.unitPrice}</td>
                <td style="border:1px solid #e5e7eb; padding:6px; text-align:right;">${it.hours}</td>
                <td style="border:1px solid #e5e7eb; padding:6px; text-align:right;">${it.cost}</td>
              </tr>`
          )
          .join("") || "";

      const extrasHtml = (s.extras || []).map((ex) => `<li>${ex.name} (x${ex.quantity})</li>`).join("") || "";

      sections.push(`
        <div style="margin-top:18px; padding:12px; border:1px solid #e5e7eb; border-radius:10px;">
          <h3 style="margin:0 0 8px 0;">Solution ${sIdx + 1}: ${s.name || ""} (${s.template || ""})</h3>
          <div style="margin-top:6px;"><b>Method:</b><br/>${s.method || ""}</div>
          <div style="margin-top:6px;"><b>Additional details:</b><br/>${s.additionalDetails || ""}</div>

          <div style="margin-top:10px;">
            <b>Items</b>
            <table style="border-collapse:collapse; width:100%; margin-top:6px; font-size:12px;">
              <thead>
                <tr>
                  <th style="border:1px solid #e5e7eb; padding:6px; text-align:left;">Name</th>
                  <th style="border:1px solid #e5e7eb; padding:6px; text-align:left;">Description</th>
                  <th style="border:1px solid #e5e7eb; padding:6px; text-align:right;">Unit</th>
                  <th style="border:1px solid #e5e7eb; padding:6px; text-align:right;">Hours</th>
                  <th style="border:1px solid #e5e7eb; padding:6px; text-align:right;">Cost</th>
                </tr>
              </thead>
              <tbody>${itemsHtml}</tbody>
            </table>
          </div>

          <div style="margin-top:10px;">
            <b>Extras</b>
            <ul style="margin:6px 0 0 18px; padding:0;">${extrasHtml}</ul>
          </div>
        </div>
      `);
    }

    const html = `
      <div style="font-family: Arial, sans-serif; color:#111827;">
        <p>Hello ${emailAddressQuoteTo || ""},</p>
        <p>Please find the quote details below.</p>

        <div style="margin-top:12px;">
          <div><b>Address:</b> ${address || ""}</div>
          <div><b>PDF Template:</b> ${pdfTemplate || ""}</div>
        </div>

        ${sections.join("")}

        <p style="margin-top:18px;">Thanks,<br/>Team</p>
      </div>
    `.trim();

    setEmailBody(html);
    setEmailErrors((prev) => ({ ...prev, emailBody: "" }));
  };

  // Send email from navbar — uses the same full template+PDF flow as the create API
  const sendEmailFromNav = async () => {
    const ok = validateEmailStep();
    if (!ok) throw new Error("Fix email fields");

    const quoteId = selectedQuoteId || draftId;
    if (!quoteId) throw new Error("No quote found. Please create the quote first.");

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    const res = await fetch(`${apiUrl}/quotes/${encodeURIComponent(quoteId)}/send-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId }),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(txt || "Failed to send email");
    }
  };

  const save = () => {
    toast.success("Saved locally");
  };

  const logout = () => {
    clearAuth();
    router.push("/login");
    toast.success("User Logout");
  };

  return (
    <QuoteFormContext.Provider
      value={{
        tenantId,
        setTenantId,

        selectedQuoteId,
        setSelectedQuoteId,

        activeTab,
        quotesStep,
        setQuotesStep,
        navigate,
        goBack,
        canGoBack,

        address,
        setAddress,

        jobType,
        setJobType,

        startDate,
        setStartDate,

        duration,
        setDuration,

        jobTypes,
        addJobType,

        pdfTemplate,
        setPdfTemplate,

        propertyId,
        setPropertyId,

        isCreatePropertyOpen,
        setIsCreatePropertyOpen,
        properties,
        propertiesLoading,
        propertiesError,
        reloadProperties,

        quoteErrors,
        setQuoteErrors,
        validateQuotesStep,

        activeJobType,
        setActiveJobType,

        jobTypeDetails,
        ensureJobTypeInitialized,

        // Quote-level photos
        quotePhotos,
        setQuotePhotos,
        quotePhotoRecords,
        setQuotePhotoRecords,
        quoteDescription,
        setQuoteDescription,
        notes,
        setNotes,
        linkedSolution,
        setLinkedSolution,

        // Quote-level problems
        problems,
        addProblem,
        removeProblem,
        updateProblem,
        updateProblemFiles,

        problemsErrors,
        setProblemsErrors,
        validateAllProblems,

        // Quote-level solutions
        solutions,
        addSolution,
        removeSolution,
        updateSolution,
        updateSolutionItems,
        updateSolutionExtras,

        solutionsErrors,
        setSolutionsErrors,
        validateAllSolutions,

        areAllJobTypesComplete,

        emailTo,
        setEmailTo,
        emailSubject,
        setEmailSubject,
        emailAddressQuoteTo,
        setEmailAddressQuoteTo,
        emailTemplate,
        setEmailTemplate,
        emailBody,
        setEmailBody,
        emailErrors,
        setEmailErrors,
        validateEmailStep,
        autoFillEmailBodyIfReady,
        sendEmailFromNav,

        draftId,
        setDraftId,
        buildDraftPayload,

        save,
        logout,
      }}
    >
      {children}
    </QuoteFormContext.Provider>
  );
}

export function useQuoteForm() {
  const ctx = useContext(QuoteFormContext);
  if (!ctx) throw new Error("useQuoteForm must be used inside QuoteFormProvider");
  return ctx;
}
