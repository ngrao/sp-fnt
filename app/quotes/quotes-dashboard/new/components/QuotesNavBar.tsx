/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Lightbulb, LogOut, Mail, NotebookText, TriangleAlert, ArrowLeft } from "lucide-react";
import { toast } from "react-toastify";
import { useQuoteForm, MainTab } from "./QuotesFormContext";

import { createQuote } from "../api/saveQuoteDraft";
import { saveAllProblems } from "../api/quoteJobType";
import { uploadQuotePhotos, updateQuoteDescription } from "../api/quotePhotos";

export function BottomNav() {
  const [savingRemote, setSavingRemote] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  const {
    activeTab,
    quotesStep,
    canGoBack,
    goBack,
    navigate,
    logout,

    // Quotes
    validateQuotesStep,
    addJobType,
    jobType,
    jobTypes,

    // Quote form fields
    tenantId,
    propertyId,
    address,
    pdfTemplate,
    startDate,
    duration,

    // JobType completion gating
    areAllJobTypesComplete,

    // Problem/Solution validation (new bulk validators)
    validateAllProblems,
    validateAllSolutions,

    // Quote-level problems & solutions arrays
    problems,
    solutions,

    // Email
    validateEmailStep,
    sendEmailFromNav,

    // Draft (we'll store created quoteId here)
    draftId,
    setDraftId,

    // Selected quote (for editing existing)
    selectedQuoteId,

    // Quote-level photos & description
    quotePhotos,
    setQuotePhotos,
    quoteDescription,

    setLinkedSolution,

    save,
  } = useQuoteForm();

  // Use selectedQuoteId (editing existing) or draftId (creating new)
  const activeQuoteId = selectedQuoteId || draftId;

  const showLogout = activeTab === "quotes" && quotesStep === "start";
  const handlePrimaryAction = async () => {
    /**
     * EMAIL TAB → SEND
     */
    if (activeTab === "email") {
      const ok = validateEmailStep();
      if (!ok) return;

      try {
        setSendingEmail(true);
        await sendEmailFromNav();
        toast.success("Email sent successfully!");
        navigate({ activeTab: "quotes", quotesStep: "start" });
      } catch (e: any) {
        toast.error(e?.message || "Failed to send email");
      } finally {
        setSendingEmail(false);
      }
      return;
    }

    /**
     * QUOTES TAB
     */
    if (activeTab === "quotes") {
      // start -> form
      if (quotesStep === "start") {
        navigate({ quotesStep: "form" });
        return;
      }

      // form -> summary (CREATE QUOTE IN DB)
      if (quotesStep === "form") {
        const ok = validateQuotesStep();
        if (!ok) return;

        addJobType(jobType);

        try {
          setSavingRemote(true);

          if (!tenantId) throw new Error("Missing tenantId");
          if (!propertyId) throw new Error("Missing propertyId (required by backend)");

          // Build jobTypes list including the current selection (state may not have flushed yet)
          const allJobTypes = jobTypes.includes(jobType) ? [...jobTypes] : [...jobTypes, jobType];

          // Create quote in DB directly from context values
          const created = await createQuote({
            tenantId,
            propertyId,
            address,
            pdfTemplate,
            jobTypes: allJobTypes,
            startDate: startDate?.toISOString?.() || startDate,
            duration,
          });

          const quoteId = created?.id;
          if (!quoteId) throw new Error("Create quote did not return an id");

          setDraftId(quoteId);
          toast.success("Quote saved to database");
          navigate({ quotesStep: "summary" });
        } catch (e: any) {
          console.error(e, "<<< create quote error");
          toast.error(e?.message || "Failed to save quote");
        } finally {
          setSavingRemote(false);
        }
        return;
      }

      // summary/edit -> email (validate completeness + save quote photos & description)
      if (quotesStep === "summary" || quotesStep === "edit") {
        if (problems.length === 0) {
          toast.error("Please add at least one Problem.");
          return;
        }

        if (solutions.length === 0) {
          toast.error("Please add at least one Solution.");
          return;
        }

        if (!areAllJobTypesComplete()) {
          toast.error("Please complete all Problems and Solutions before continuing.");
          return;
        }

        if (!activeQuoteId) {
          toast.error("No quote found. Please create a quote first.");
          return;
        }

        try {
          setSavingRemote(true);

          // Save quote photos if any were added
          if (quotePhotos.length > 0) {
            await uploadQuotePhotos(activeQuoteId, quotePhotos);
            setQuotePhotos([]); // Clear local files after successful upload
          }

          // Save quote description if provided
          if (quoteDescription.trim()) {
            await updateQuoteDescription(activeQuoteId, quoteDescription);
          }

          toast.success("Quote details saved");
          navigate({ activeTab: "email" });
        } catch (e: any) {
          console.error(e, "<<< save quote photos/description error");
          toast.error(e?.message || "Failed to save quote details");
        } finally {
          setSavingRemote(false);
        }
        return;
      }
    }

    /**
     * PROBLEMS TAB → save all problems to DB
     */
    if (activeTab === "problems") {
      const ok = validateAllProblems();
      if (!ok) return;

      if (!activeQuoteId) {
        toast.error("No quote found. Please create a quote first.");
        return;
      }

      try {
        setSavingRemote(true);

        const filesMap = new Map<number, File[]>();
        problems.forEach((p, i) => {
          if (p.files.length) filesMap.set(i, p.files);
        });

        await saveAllProblems({
          quoteId: activeQuoteId,
          problems: problems.map((p) => ({
            name: p.name,
            description: p.description,
          })),
          filesMap,
        });

        toast.success("Problems saved to database");
        navigate({ activeTab: "quotes", quotesStep: selectedQuoteId ? "edit" : "summary" });
      } catch (e: any) {
        console.error(e, "<<< save problems error");
        toast.error(e?.message || "Failed to save problems");
      } finally {
        setSavingRemote(false);
      }
      return;
    }

    /**
     * SOLUTIONS TAB → create Solution via API and tag solutionId to quote
     */
    if (activeTab === "solutions") {
      const ok = validateAllSolutions();
      if (!ok) return;

      if (!activeQuoteId) {
        toast.error("No quote found. Please create a quote first.");
        return;
      }

      const s = solutions[0];
      if (!s?.name?.trim()) {
        toast.error("Solution name is required.");
        return;
      }

      try {
        setSavingRemote(true);
        const baseUrl = process.env.NEXT_PUBLIC_API_URL!;

        // Create (or recreate) the Solution record
        const solRes = await fetch(`${baseUrl}/solutions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantId,
            name: s.name.trim(),
            method: s.method?.trim() || null,
            additionalDetails: s.additionalDetails?.trim() || null,
            items: (s.items || [])
              .filter((it: any) => it.name?.trim())
              .map((it: any) => ({
                name: `${it.name || ""}${it.description ? ` — ${it.description}` : ""}`.trim(),
                quantity: it.hours || "1",
                unitPrice: it.unitPrice || "0",
              })),
            extras: (s.extras || [])
              .filter((ex: any) => ex.name?.trim())
              .map((ex: any) => ({
                name: String(ex.name ?? "").trim(),
                quantity: String(ex.quantity ?? "1").trim(),
              })),
          }),
        });

        if (!solRes.ok) {
          const txt = await solRes.text().catch(() => "");
          throw new Error(`Create solution failed (${solRes.status}): ${txt}`);
        }
        const solData = await solRes.json();

        // Tag the solution to the quote
        const tagRes = await fetch(
          `${baseUrl}/quotes/${encodeURIComponent(activeQuoteId)}/solution`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ solutionId: solData.id }),
          }
        );
        if (!tagRes.ok) {
          const txt = await tagRes.text().catch(() => "");
          throw new Error(`Tag solution to quote failed (${tagRes.status}): ${txt}`);
        }

        // Update context so QuotesTab shows the new solution immediately
        setLinkedSolution(solData);

        toast.success("Solution saved and linked to quote");
        navigate({ activeTab: "quotes", quotesStep: selectedQuoteId ? "edit" : "summary" });
      } catch (e: any) {
        console.error(e, "<<< save solution error");
        toast.error(e?.message || "Failed to save solution");
      } finally {
        setSavingRemote(false);
      }
      return;
    }

    save();
  };

  const go = (tab: MainTab | "back" | "logout" | "save") => {
    if (tab === "save") return void handlePrimaryAction();

    if (tab === "logout") return void logout();

    if (tab === "back") {
      if (showLogout) logout();
      else goBack();
      return;
    }

    navigate({ activeTab: tab as MainTab });
  };

  const primaryLabel = useMemo(() => {
    if (activeTab === "email") return sendingEmail ? "Sending..." : "Send Email";
    return savingRemote ? "Saving..." : "Save";
  }, [activeTab, savingRemote, sendingEmail]);

  const navItems: Array<{
    key: MainTab | "back" | "logout" | "save";
    label: string;
    Icon: any;
    action?: boolean;
    disabled?: boolean;
  }> = [
    {
      key: "back",
      label: showLogout ? "Log Out" : "Back",
      Icon: showLogout ? LogOut : ArrowLeft,
      disabled: !showLogout && !canGoBack,
    },
    { key: "quotes", label: "Quotes", Icon: NotebookText },
    { key: "problems", label: "Problems", Icon: TriangleAlert },
    { key: "solutions", label: "Solutions", Icon: Lightbulb },
    { key: "email", label: "Email", Icon: Mail },
    {
      key: "save",
      label: primaryLabel,
      Icon: ArrowRight,
      action: true,
      disabled: savingRemote || sendingEmail,
    },
  ];

  const activeKey: any = ["quotes", "problems", "solutions", "email"].includes(activeTab) ? activeTab : "quotes";

  return (
    <div className="bottom-0 left-0 right-0 z-50 w-full">
      <div className="h-3 bg-gradient-to-t from-black/10 to-transparent" />

      <div className="border-t border-black/10 bg-white">
        <div className="mx-auto px-2 pb-[calc(env(safe-area-inset-bottom,0px)+6px)] pt-2">
          <div className="flex items-center justify-between">
            {navItems.map(({ key, label, Icon, action, disabled }) => {
              const isActive = key === activeKey;
              const shouldHighlight = key === "quotes" || key === "problems" || key === "solutions" || key === "email" ? isActive : false;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => go(key)}
                  disabled={disabled}
                  className={[
                    "flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition",
                    disabled ? "opacity-40" : "active:scale-[0.98]",
                  ].join(" ")}
                >
                  <div
                    className={[
                      "flex h-10 w-10 items-center justify-center rounded-full transition",
                      shouldHighlight
                        ? "bg-[#F97316] text-white shadow-sm"
                        : action
                        ? "bg-black/5 text-[#111827]"
                        : "bg-transparent text-[#6B7280]",
                    ].join(" ")}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div
                    className={["text-[11px] leading-none", shouldHighlight ? "font-semibold text-[#111827]" : "text-[#6B7280]"].join(" ")}
                  >
                    {label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
