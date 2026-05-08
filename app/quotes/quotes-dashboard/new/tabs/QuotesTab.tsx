/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useCallback } from "react";
import { API_BASE_URL, API_ENDPOINTS } from "@/shared/lib/config/config";
import { NotebookTextIcon, PenIcon, PinIcon, ImageIcon, XIcon } from "lucide-react";
import { PropertiesLoader } from "../components/PropertyLoader";
import { AddressMap } from "../components/AddressMap";
import AddPropertyModal from "@/features/invoices/components/AddPropertyModal";
import { useQuoteForm } from "../components/QuotesFormContext";
import { DateTimePicker } from "@/shared/components/DateTimePicker";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";

export function QuotesTab() {
  const sp = useSearchParams();
  const tenantIdFromUrl = sp.get("tenantId") || "";

  const services = useTenantSettingsStore((s) => s.services);

  const [pdfTemplates, setPdfTemplates] = useState<{ id: string; name: string }[]>([]);

  const {
    tenantId,
    setTenantId,

    selectedQuoteId,
    setSelectedQuoteId,

    activeTab,
    quotesStep,
    setQuotesStep,

    address,
    setAddress,

    propertyId,
    setPropertyId,

    properties,
    propertiesLoading,
    propertiesError,
    isCreatePropertyOpen,
    setIsCreatePropertyOpen,
    reloadProperties,

    jobType,
    setJobType,
    jobTypes,

    pdfTemplate,
    setPdfTemplate,

    startDate,
    setStartDate,

    duration,
    setDuration,

    quoteErrors,

    setActiveJobType,
    navigate,

    // Quote-level photos
    quotePhotos,
    setQuotePhotos,
    quoteDescription,
    setQuoteDescription,
    setQuotePhotoRecords,
    notes,
    setNotes,

    linkedSolution,
    setLinkedSolution,

    // Quote-level problems array
    problems,
    updateProblem,
    addProblem,

    // Quote-level solutions array
    updateSolution,
    addSolution,
    updateSolutionItems,
    updateSolutionExtras,
  } = useQuoteForm();

  // Today's quotes for summary view
  const [todayQuotes, setTodayQuotes] = useState<any[]>([]);
  const [todayQuotesLoading, setTodayQuotesLoading] = useState(false);

  const fetchTodayQuotes = useCallback(async () => {
    if (!tenantId) return;
    setTodayQuotesLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.quotes.list}?tenantId=${encodeURIComponent(tenantId)}`);
      if (!res.ok) throw new Error("Failed to fetch quotes");
      const data = await res.json();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const filtered = (data || []).filter((q: any) => {
        const created = new Date(q.createdAt);
        created.setHours(0, 0, 0, 0);
        return created.getTime() === today.getTime();
      });
      setTodayQuotes(filtered);
    } catch (err) {
      console.error("Error fetching today quotes:", err);
      setTodayQuotes([]);
    } finally {
      setTodayQuotesLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    if (quotesStep === "summary" || quotesStep === "start") {
      fetchTodayQuotes();
    }
  }, [quotesStep, fetchTodayQuotes]);

  useEffect(() => {
    if (!tenantId) return;
    fetch(`${API_BASE_URL}/quote-templates?tenantId=${tenantId}`)
      .then(r => r.ok ? r.json() : [])
      .then(data => setPdfTemplates(Array.isArray(data) ? data.map((t: any) => ({ id: t.id, name: t.name })) : []))
      .catch(() => {});
  }, [tenantId]);

  const [loadingQuoteId, setLoadingQuoteId] = useState<string | null>(null);

  const handleSelectQuote = async (quoteId: string) => {
    try {
      setLoadingQuoteId(quoteId);
      const res = await fetch(`${API_BASE_URL}/quotes/calendar-quote/${quoteId}`);
      if (!res.ok) throw new Error("Failed to fetch quote details");
      const quote = await res.json();

      // Populate quote-level fields
      setAddress(quote.address || quote.property?.address || "");
      setPropertyId(quote.propertyId || "");
      setJobType(quote.jobType || "");
      setPdfTemplate(quote.pdfTemplate || "");
      setQuoteDescription(quote.quoteDescription || "");
      setNotes(quote.notes || "");

      // Fetch linked solution (with items & extras) by solutionId
      if (quote.solutionId) {
        try {
          const solRes = await fetch(`${API_BASE_URL}/solutions/${quote.solutionId}`);
          if (solRes.ok) {
            const sol = await solRes.json();
            setLinkedSolution(sol);

            // Populate SolutionsTab form fields from the linked solution
            setTimeout(() => {
              updateSolution(0, {
                name: sol.name || "",
                method: sol.method || "",
                additionalDetails: sol.additionalDetails || "",
                template: "",
                similarWork: "",
                similarWork2: "",
              });

              if (sol.items?.length) {
                updateSolutionItems(0, () =>
                  sol.items.map((it: any) => ({
                    name: it.name || "",
                    description: it.name || "",
                    fixedPrice: false,
                    unitPrice: String(it.unitPrice ?? ""),
                    hours: String(it.quantity ?? "1"),
                    cost: String(Number(it.quantity ?? 1) * Number(it.unitPrice ?? 0)),
                  }))
                );
              }

              if (sol.extras?.length) {
                updateSolutionExtras(0, () =>
                  sol.extras.map((ex: any) => ({
                    name: ex.name || "",
                    quantity: String(ex.quantity ?? "1"),
                  }))
                );
              }
            }, 0);
          } else {
            setLinkedSolution(null);
          }
        } catch {
          setLinkedSolution(null);
        }
      } else {
        setLinkedSolution(null);
      }

      // Start date from first visit
      if (quote.visits?.[0]?.startsAt) {
        setStartDate(new Date(quote.visits[0].startsAt));
      }
      if (quote.visits?.[0]?.durationMinutes) {
        const mins = quote.visits[0].durationMinutes;
        setDuration(mins >= 60 ? `${Math.floor(mins / 60)} hr${mins >= 120 ? 's' : ''}` : `${mins} min`);
      }

      // Populate photos (existing records, not File objects)
      if (quote.photos?.length) {
        setQuotePhotoRecords(quote.photos.map((p: any) => ({
          id: p.id,
          path: p.path,
          originalName: p.originalName,
        })));
      }

      // Populate problems
      if (quote.problems?.length) {
        quote.problems.forEach((p: any, idx: number) => {
          if (idx > 0) addProblem();
          // Use setTimeout to ensure state updates after addProblem
          setTimeout(() => {
            updateProblem(idx, {
              name: p.name || "",
              description: p.description || "",
              files: [], // existing files are on server, not File objects
            });
          }, 0);
        });
      }

      // Populate solutions
      if (quote.quoteSolutions?.length) {
        quote.quoteSolutions.forEach((s: any, idx: number) => {
          if (idx > 0) addSolution();
          setTimeout(() => {
            updateSolution(idx, {
              template: s.template || "",
              name: s.name || "",
              method: s.method || "",
              additionalDetails: s.additionalDetails || "",
              similarWork: s.similarWork || "",
              similarWork2: s.similarWork2 || "",
            });

            // Populate items for this solution
            const solutionItems = (quote.items || []).filter((it: any) => !it.jobType || it.jobType === s.jobType);
            if (solutionItems.length > 0) {
              updateSolutionItems(idx, () =>
                solutionItems.map((it: any) => ({
                  name: it.desc || "",
                  description: it.desc || "",
                  fixedPrice: false,
                  unitPrice: String(it.unitPrice || ""),
                  hours: "1",
                  cost: String(Number(it.qty || 1) * Number(it.unitPrice || 0)),
                }))
              );
            }

            // Populate extras for this solution
            const solutionExtras = (quote.extras || []).filter((ex: any) => !ex.jobType || ex.jobType === s.jobType);
            if (solutionExtras.length > 0) {
              updateSolutionExtras(idx, () =>
                solutionExtras.map((ex: any) => ({
                  name: ex.name || "",
                  quantity: String(ex.qty || "1"),
                }))
              );
            }
          }, 0);
        });
      }

      setSelectedQuoteId(quoteId);
      setQuotesStep("edit");
    } catch (err) {
      console.error("Error loading quote:", err);
    } finally {
      setLoadingQuoteId(null);
    }
  };

  const [notesOpen, setNotesOpen] = useState(true);
  const [quotePhotosOpen, setQuotePhotosOpen] = useState(true);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);

  const helperText = useMemo(() => "Only support .jpg, .png and .svg and zip files", []);

  const onPickQuotePhotos = (picked: FileList | null) => {
    if (!picked) return;
    const next = Array.from(picked);
    setQuotePhotos((prev) => [...prev, ...next]);
  };

  const onDropQuotePhotos: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    onPickQuotePhotos(e.dataTransfer.files);
  };

  const onDragOverQuotePhotos: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
  };

  const removeQuotePhoto = (index: number) => {
    setQuotePhotos((prev) => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    const urls = quotePhotos.map((file) => URL.createObjectURL(file));
    setPhotoPreviewUrls(urls);

    return () => {
      urls.forEach((url: string) => URL.revokeObjectURL(url));
    };
  }, [quotePhotos]);

  useEffect(() => {
    if (!tenantId && tenantIdFromUrl) setTenantId(tenantIdFromUrl);
  }, [tenantId, tenantIdFromUrl, setTenantId]);


  if (activeTab !== "quotes") return null;

  return (
    <>
      {/* {quotesStep === "start" && (
        <div className="bg-white">
          <div className="flex-1 flex items-center justify-center bg-white">
            <div className="w-full max-w-md px-4">
              <div className="border rounded-lg bg-white p-6 shadow-sm text-center">
                <div className="flex justify-center mb-4">
                  <div className="h-14 w-14 rounded-full border flex items-center justify-center">
                    <NotebookTextIcon />
                  </div>
                </div>

                <button className="bg-orange-500 text-white px-4 py-2 rounded text-sm" onClick={() => setQuotesStep("form")}>
                  Create a new Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      )} */}

      {quotesStep === "form" && (
        <div className="flex-1 p-4">
          <div className="space-y-4">
            <PropertiesLoader />

            <label className="block text-sm text-gray-700">
              Address <span className="text-red-500">*</span>
              <select
                className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
                value={propertyId || ""}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  setPropertyId(selectedId);
                  const selectedProperty = properties.find((p: any) => p.id === selectedId);
                  setAddress(selectedProperty?.address || "");
                }}
                disabled={propertiesLoading}
              >
                <option value="">{propertiesLoading ? "Loading..." : "Select"}</option>
                {properties.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.address}
                  </option>
                ))}
              </select>
              {quoteErrors?.address && <p className="mt-1 text-xs text-red-600">{quoteErrors.address}</p>}
              {propertiesError && <div className="text-xs text-red-600 mt-1">{propertiesError}</div>}
            </label>

            <button
              type="button"
              className="w-full bg-orange-500 text-white rounded py-2 text-sm"
              onClick={() => setIsCreatePropertyOpen(true)}
            >
              Create New Property
            </button>

            <label className="block text-sm text-gray-700">
              Job Type <span className="text-red-500">*</span>
              <select
                className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
              >
                <option value="">Select</option>
                {services.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
              {quoteErrors?.jobType && <p className="mt-1 text-xs text-red-600">{quoteErrors.jobType}</p>}
            </label>

            <label className="block text-sm text-gray-700">
              PDF Template <span className="text-red-500">*</span>
              <select
                className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
                value={pdfTemplate}
                onChange={(e) => setPdfTemplate(e.target.value)}
              >
                <option value="">Select</option>
                {pdfTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                ))}
                {pdfTemplates.length === 0 && (
                  <option disabled>No templates found — create one in Quote Templates</option>
                )}
              </select>
              {quoteErrors?.pdfTemplate && <p className="mt-1 text-xs text-red-600">{quoteErrors.pdfTemplate}</p>}
            </label>
            <label className="block text-sm text-gray-700">
              Start Date <span className="text-red-500">*</span>
              <DateTimePicker
                value={startDate}
                onChange={(date: Date | undefined) => {
                  if (date) {
                    setStartDate(date)
                  }
                }}
              />
            </label>
            <label className="block text-sm text-gray-700">
              Duration <span className="text-red-500">*</span>
              <input
                  type="text"
                  value={duration}
                  onChange={(e) => {
                    setDuration( e.target.value );
                  }}
                  placeholder="e.g., 1 hr, 2 hrs"
                  className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                />
            </label>
          </div>
        </div>
      )}

      {(quotesStep === "start" || quotesStep === "summary") && (
        <div className="flex-1 p-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Today&apos;s Quotes</h3>

            {todayQuotesLoading ? (
              <div className="text-sm text-gray-400 text-center py-4">Loading...</div>
            ) : todayQuotes.length === 0 ? (
              <div className="text-sm text-gray-400 text-center py-4">No quotes created today</div>
            ) : (
              todayQuotes.map((q: any) => (
                <div
                  key={q.id}
                  className="border rounded bg-white px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleSelectQuote(q.id)}
                >
                  <div>
                    <div className="text-sm font-medium text-gray-800">
                      {q.propertyName || q.address || "—"}
                    </div>
                    <div className="text-xs text-gray-500">{q.jobType || "—"}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {loadingQuoteId === q.id && (
                      <span className="text-xs text-gray-400">Loading...</span>
                    )}
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${
                        q.status === "approved"
                          ? "bg-green-100 text-green-700"
                          : q.status === "draft"
                          ? "bg-gray-100 text-gray-600"
                          : q.status === "sent"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>
                </div>
              ))
            )}

            <button type="button" onClick={() => setQuotesStep("form")} className="w-full bg-blue-600 text-white rounded py-2 text-sm">
              Create a new Quote
            </button>
          </div>
        </div>
      )}

      {quotesStep === "edit" && (
        <div className="flex-1 p-4">
          <div className="max-w-[900px] mx-auto space-y-3">
            {/* Address row */}
            <div className="border rounded bg-white px-3 py-2 text-sm flex items-center gap-2">
              <span className="text-gray-500">
                <PinIcon />
              </span>
              <div className="truncate">{address || "Select an address"}</div>
            </div>

            {/* Map card */}
            <div className="border rounded bg-white overflow-hidden">
              <AddressMap address={address} />
            </div>

            {/* Notes card */}
            <section className="border rounded bg-white">
              <div className="flex items-center justify-between px-3 py-2 border-b">
                <div className="flex items-center gap-2">
                  <button type="button" className="text-gray-600 hover:text-gray-900" title="Edit notes">
                    <PenIcon />
                  </button>
                  <div className="font-medium text-sm">Notes</div>
                </div>

                <button
                  type="button"
                  className="text-gray-600 hover:text-gray-900"
                  onClick={() => setNotesOpen((v) => !v)}
                  aria-label="Toggle notes"
                >
                  {notesOpen ? "➖" : "➕"}
                </button>
              </div>

              {notesOpen && (
                <div className="p-3 text-sm text-gray-700">
                  {notes
                    ? <p className="whitespace-pre-wrap">{notes}</p>
                    : <p className="text-gray-400 italic">No notes for this quote.</p>
                  }
                </div>
              )}
            </section>

            {/* Quote Photos Section */}
            <section className="border rounded bg-white">
              <div className="flex items-center justify-between px-3 py-2 border-b">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-gray-600" />
                  <div className="font-medium text-sm">Quote Photos</div>
                </div>

                <button
                  type="button"
                  className="text-gray-600 hover:text-gray-900"
                  onClick={() => setQuotePhotosOpen((v) => !v)}
                  aria-label="Toggle quote photos"
                >
                  {quotePhotosOpen ? "➖" : "➕"}
                </button>
              </div>

              {quotePhotosOpen && (
                <div className="p-3 space-y-3">
                  {/* Upload */}
                  <div>
                    <div className="text-sm text-gray-700 mb-1">
                      Upload Photo(s)
                    </div>

                    <div onDrop={onDropQuotePhotos} onDragOver={onDragOverQuotePhotos} className="border border-dashed rounded p-6 bg-white text-center">
                      <div className="text-2xl mb-2">🖼️</div>
                      <div className="text-sm text-gray-700">
                        Drag your file(s) or{" "}
                        <label className="text-blue-600 underline cursor-pointer">
                          browse
                          <input type="file" multiple accept=".jpg,.jpeg,.png,.svg,.zip" className="hidden" onChange={(e) => onPickQuotePhotos(e.target.files)} />
                        </label>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">Max 10 MB files are allowed</div>
                    </div>

                    <div className="text-xs text-gray-500 mt-1">{helperText}</div>
                    {photoPreviewUrls.length > 0 && (
                      <div className="mt-2">
                        <div className="text-sm font-medium mb-1">Photo(s):</div>
                        <div className="flex gap-2 flex-wrap">
                          {photoPreviewUrls.map((url: string, idx: number) => (
                            <div key={idx} className="relative">
                              <img src={url} alt={`Quote photo ${idx + 1}`} className="w-24 h-24 object-cover rounded border" />
                              <button
                                type="button"
                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                                onClick={() => removeQuotePhoto(idx)}
                              >
                                <XIcon className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {quotePhotos.length > 0 && (
                      <div className="mt-2 text-xs text-gray-700">{quotePhotos.length} file(s) selected</div>
                    )}
                  </div>

                  {/* Quote Description */}
                  <label className="block text-sm text-gray-700">
                    Quote Description
                    <textarea
                      className="w-full border rounded px-3 py-2 text-sm min-h-[90px] text-gray-700"
                      value={quoteDescription}
                      onChange={(e) => setQuoteDescription(e.target.value)}
                      placeholder="Describe the quote..."
                    />
                  </label>
                </div>
              )}
            </section>

            {/* Problems Summary */}
            <section className="border rounded bg-white">
              <div className="flex items-center justify-between px-3 py-2 border-b">
                <div className="font-medium text-sm">Problems ({problems.length})</div>
                <button
                  type="button"
                  className="text-sm text-blue-500 hover:text-blue-800"
                  onClick={() => navigate({ activeTab: "problems" })}
                >
                  + Add / Edit
                </button>
              </div>
              <div className="p-3 space-y-2">
                {problems.length === 0 || (problems.length === 1 && !problems[0].name && !problems[0].description) ? (
                  <div className="text-sm text-gray-400 text-center py-2">No problems added yet</div>
                ) : (
                  problems.map((p, idx) => (
                    (p.name || p.description) && (
                      <div key={idx} className="border rounded p-2 text-sm">
                        <div className="font-medium text-gray-800">{p.name || `Problem ${idx + 1}`}</div>
                        {p.description && <div className="text-gray-500 text-xs mt-1 line-clamp-2">{p.description}</div>}
                        {p.files.length > 0 && <div className="text-xs text-gray-400 mt-1">{p.files.length} photo(s)</div>}
                      </div>
                    )
                  ))
                )}
              </div>
            </section>

            {/* Solutions Summary */}
            <section className="border rounded bg-white">
              <div className="flex items-center justify-between px-3 py-2 border-b">
                <div className="font-medium text-sm">
                  Solution{linkedSolution ? ` — ${linkedSolution.name}` : ""}
                </div>
                <button
                  type="button"
                  className="text-sm text-blue-500 hover:text-blue-800"
                  onClick={() => navigate({ activeTab: "solutions" })}
                >
                  + Add / Edit
                </button>
              </div>
              <div className="p-3 space-y-2">
                {!linkedSolution ? (
                  <div className="text-sm text-gray-400 text-center py-2">No solution linked to this quote</div>
                ) : (
                  <div className="space-y-3">
                    {/* Solution header info */}
                    <div className="border rounded p-2 text-sm">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-gray-800">{linkedSolution.name}</span>
                        {linkedSolution.isFixedPrice && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">Fixed Price</span>
                        )}
                        {linkedSolution.totalPrice != null && (
                          <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">
                            ${Number(linkedSolution.totalPrice).toFixed(2)}
                          </span>
                        )}
                        {linkedSolution.hours != null && (
                          <span className="text-xs text-gray-400">{linkedSolution.hours}h</span>
                        )}
                      </div>
                      {linkedSolution.method && (
                        <div className="text-gray-500 text-xs mt-1 whitespace-pre-wrap">{linkedSolution.method}</div>
                      )}
                      {linkedSolution.additionalDetails && (
                        <div className="text-gray-500 text-xs mt-1 whitespace-pre-wrap">{linkedSolution.additionalDetails}</div>
                      )}
                    </div>

                    {/* Items */}
                    {linkedSolution.items?.length > 0 && (
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Items ({linkedSolution.items.length})</div>
                        <div className="border rounded overflow-hidden">
                          <table className="w-full text-xs">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="text-left px-2 py-1 font-medium text-gray-600">Name</th>
                                <th className="text-right px-2 py-1 font-medium text-gray-600">Qty</th>
                                <th className="text-right px-2 py-1 font-medium text-gray-600">Unit Price</th>
                                <th className="text-right px-2 py-1 font-medium text-gray-600">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {linkedSolution.items.map((item: any, i: number) => (
                                <tr key={i} className="border-t">
                                  <td className="px-2 py-1 text-gray-700">{item.name}</td>
                                  <td className="px-2 py-1 text-right text-gray-600">{Number(item.quantity)}</td>
                                  <td className="px-2 py-1 text-right text-gray-600">${Number(item.unitPrice).toFixed(2)}</td>
                                  <td className="px-2 py-1 text-right text-gray-700 font-medium">
                                    ${(Number(item.quantity) * Number(item.unitPrice)).toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Extras */}
                    {linkedSolution.extras?.length > 0 && (
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Extras ({linkedSolution.extras.length})</div>
                        <div className="border rounded overflow-hidden">
                          <table className="w-full text-xs">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="text-left px-2 py-1 font-medium text-gray-600">Name</th>
                                <th className="text-right px-2 py-1 font-medium text-gray-600">Qty</th>
                              </tr>
                            </thead>
                            <tbody>
                              {linkedSolution.extras.map((extra: any, i: number) => (
                                <tr key={i} className="border-t">
                                  <td className="px-2 py-1 text-gray-700">{extra.name}</td>
                                  <td className="px-2 py-1 text-right text-gray-600">{Number(extra.quantity)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            <button type="button" className="w-full border rounded py-2 text-sm bg-white" onClick={() => setQuotesStep("summary")}>
              Back to Summary
            </button>
          </div>
        </div>
      )}

      <AddPropertyModal
        open={isCreatePropertyOpen}
        onClose={() => setIsCreatePropertyOpen(false)}
        tenantId={tenantId}
        onSuccess={(result) => {
          setPropertyId(result.id);
          setAddress(result.address ?? "");
          if (tenantId) reloadProperties(tenantId);
          setIsCreatePropertyOpen(false);
        }}
      />
    </>
  );
}
