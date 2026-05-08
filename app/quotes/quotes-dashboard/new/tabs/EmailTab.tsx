/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useQuoteForm } from "../components/QuotesFormContext";
import { toast } from "react-toastify";

const CustomEditor = dynamic(() => import("@/shared/components/CustomEditor"), {
  ssr: false,
  loading: () => <p>Loading editor...</p>,
});

export function EmailTab() {
  const [busy, setBusy] = useState<"none" | "preview">("none");
  const [pdfTemplates, setPdfTemplates] = useState<{ id: string; name: string }[]>([]);

  const {
    activeTab,
    tenantId,
    address,
    jobType,
    jobTypes,
    notes,
    startDate,
    problems,
    solutions,
    emailAddressQuoteTo,

    emailTo,
    setEmailTo,
    emailSubject,
    setEmailSubject,
    setEmailAddressQuoteTo,
    emailTemplate,
    setEmailTemplate,
    emailBody,
    setEmailBody,
    emailErrors,
    setEmailErrors,

    autoFillEmailBodyIfReady,
  } = useQuoteForm();

  useEffect(() => {
    autoFillEmailBodyIfReady();
  }, [autoFillEmailBodyIfReady]);

  useEffect(() => {
    if (!tenantId) return;
    const fetchTemplates = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/quote-templates?tenantId=${tenantId}`);
        if (res.ok) {
          const data = await res.json();
          setPdfTemplates(Array.isArray(data) ? data.map((t: any) => ({ id: t.id, name: t.name })) : []);
        }
      } catch {
        setPdfTemplates([]);
      }
    };
    fetchTemplates();
  }, [tenantId]);

  if (activeTab !== "email") return null;

  // ✅ auto-fill ONLY editor when user lands on Email tab

  const handlePreviewPdf = async () => {
    if (!emailTemplate?.trim()) {
      toast.error("Please select a template first.");
      return;
    }
    if (!tenantId?.trim()) {
      toast.error("Tenant is required.");
      return;
    }
    try {
      setBusy("preview");

      const payload = {
        templateId: emailTemplate,
        tenantId,
        address: address || undefined,
        jobType: jobType || jobTypes?.[0] || undefined,
        notes: notes || undefined,
        clientName: emailAddressQuoteTo || undefined,
        startDate: startDate?.toISOString?.() || undefined,
        problems: (problems || []).map((p) => ({ name: p.name || "", description: p.description || "" })),
        solutions: (solutions || []).map((s) => ({
          name: s.name || "",
          method: s.method || "",
          additionalDetails: s.additionalDetails || "",
          items: (s.items || []).map((it) => ({
            name: it.name || "",
            unitPrice: it.unitPrice || "0",
            cost: it.cost || "0",
            hours: it.hours || "1",
          })),
          extras: (s.extras || []).map((e) => ({ name: e.name || "", quantity: e.quantity || "1" })),
        })),
      };

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${apiUrl}/quote-templates/preview-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(await res.text());

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
    } catch (e: any) {
      toast.error(e?.message || "PDF preview failed");
    } finally {
      setBusy("none");
    }
  };

  return (
    <div className="flex-1 p-4">
      <div className="border rounded-md bg-white px-3 py-3 space-y-3">
        <div className="text-sm font-semibold text-gray-800 mb-1">Email</div>

        {/* To */}
        <label className="block text-sm text-gray-700">
          To <span className="text-red-500">*</span>
          <input
            type="email"
            className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
            placeholder="example@email.com"
            value={emailTo}
            onChange={(e) => {
              setEmailTo(e.target.value);
              setEmailErrors((p: any) => ({ ...p, emailTo: "" }));
            }}
          />
          {emailErrors?.emailTo ? <p className="mt-1 text-xs text-red-600">{emailErrors.emailTo}</p> : null}
        </label>

        {/* Subject */}
        <label className="block text-sm text-gray-700">
          Subject <span className="text-red-500">*</span>
          <input
            className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
            placeholder="Enter"
            value={emailSubject}
            onChange={(e) => {
              setEmailSubject(e.target.value);
              setEmailErrors((p: any) => ({ ...p, emailSubject: "" }));
            }}
          />
          {emailErrors?.emailSubject ? <p className="mt-1 text-xs text-red-600">{emailErrors.emailSubject}</p> : null}
        </label>

        {/* Address Quote to */}
        <label className="block text-sm text-gray-700">
          Address Quote to <span className="text-red-500">*</span>
          <input
            className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
            placeholder="Enter"
            value={emailAddressQuoteTo}
            onChange={(e) => {
              setEmailAddressQuoteTo(e.target.value);
              setEmailErrors((p: any) => ({ ...p, emailAddressQuoteTo: "" }));
            }}
          />
          {emailErrors?.emailAddressQuoteTo ? <p className="mt-1 text-xs text-red-600">{emailErrors.emailAddressQuoteTo}</p> : null}
        </label>

        {/* Template */}
        <label className="block text-sm text-gray-700">
          Template <span className="text-red-500">*</span>
          <select
            className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
            value={emailTemplate}
            onChange={(e) => {
              setEmailTemplate(e.target.value);
              setEmailErrors((p: any) => ({ ...p, emailTemplate: "" }));
            }}
          >
            <option value="">Select</option>
            {pdfTemplates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
            ))}
            {pdfTemplates.length === 0 && (
              <option disabled>No templates found</option>
            )}
          </select>
          {emailErrors?.emailTemplate ? <p className="mt-1 text-xs text-red-600">{emailErrors.emailTemplate}</p> : null}
        </label>

        {/* Editor */}
        {/* <label className="block text-sm text-gray-700">
          Email Body <span className="text-red-500">*</span>
          <div className="mt-1 border rounded">
            <CustomEditor
              value={emailBody}
              onChange={(v: string) => {
                setEmailBody(v);
                setEmailErrors((p: any) => ({ ...p, emailBody: "" }));
              }}
            />
          </div>
          {emailErrors?.emailBody ? <p className="mt-1 text-xs text-red-600">{emailErrors.emailBody}</p> : null}
        </label> */}

        {/* Preview */}
        <button
          type="button"
          onClick={handlePreviewPdf}
          disabled={busy !== "none"}
          className="w-full bg-blue-600 text-white rounded py-2 text-sm disabled:opacity-60"
        >
          {busy === "preview" ? "Generating..." : "Preview PDF"}
        </button>
      </div>
    </div>
  );
}
