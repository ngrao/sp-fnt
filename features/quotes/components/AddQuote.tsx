// components/AddQuote.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";
import Button from "@/features/invoices/components/Button";
import { PropertySelect } from "@/features/invoices/components/PropertySelect";
import AddPropertyModal from "@/features/invoices/components/AddPropertyModal";
import { ContactSelect } from "@/features/invoices/components/SelectContact";
import { Property } from "@/features/invoices/types";
import { CalendarQuoteEvent } from "@/app/quotes/page";
import { DateTimePicker } from "@/shared/components/DateTimePicker";
import { CalendarUI } from "@/features/invoices/components/Calendar";
import moment from "moment";

type QuoteProblem = {
  id?: string;
  name: string;        // Changed from title to match schema
  description: string;
  photo?: File | null;
  photoUrl?: string;
};

type QuoteSolutionItem = {
  id?: string;
  name: string;
  quantity: string;
  unitPrice: string;
  hours: string;
  cost: string;
};

type QuoteExtraItem = {
  id?: string;
  name: string;
  quantity: string;
};

interface AddQuoteProps {
  tenantId: string;
  showQuoteModal: boolean;
  setShowQuoteModal: (v: boolean) => void;
  selectedEvent?: CalendarQuoteEvent | null;
  setSelectedEvent?: (e: CalendarQuoteEvent | null) => void;
  editingQuote?: any;  // Add support for editing existing quote
  onSave: (data: any) => void;
  isGoogleLoaded: boolean;
  calendarDateTime?: string;
  editMode?: 'quote' | 'single-visit' | 'all-visits';
  currentVisitId?: string;
  showWeekends: boolean;
}
function formatDate(date: Date | undefined) {
  if (!date) {
    return ""
  }

  return date.toLocaleDateString("en-CA")
}
export default function AddQuote({
  tenantId,
  showQuoteModal,
  setShowQuoteModal,
  selectedEvent,
  setSelectedEvent,
  editingQuote,  // New prop for edit mode
  onSave,
  isGoogleLoaded,
  calendarDateTime,
  editMode = 'quote',
  currentVisitId,
  showWeekends
}: AddQuoteProps) {
  const services = useTenantSettingsStore(state => state.services);
  const tenantExtras = useTenantSettingsStore(state => state.extras);
  const tenantItems = useTenantSettingsStore(state => state.items);
  const quoteSettings = useTenantSettingsStore(state => state.quoteSettings);
  const jobSettings = useTenantSettingsStore(state => state.jobSettings);
  const show = (flag: string | number | null | undefined) => flag !== 'No';

  const [quoteForm, setQuoteForm] = useState({
    address: "",
    contactId: "",
    propertyId: "",
    jobType: "",
    status: "Draft",
    assignedTo: "",
    alertBefore: "",
    template: "",  // Now pdfTemplate to match schema
    startDate: new Date(),
    duration: "",
    notes: "",
    problems: [{ name: "", description: "", photo: null }] as QuoteProblem[],
    // Solution fields
    solutionName: "",
    solutionMethod: "",
    additionalDetails: "",
    items: [{ name: "", quantity: "", unitPrice: "", hours: "", cost: "" }] as QuoteSolutionItem[],
    // Extras
    extras: [{ name: "", quantity: "" }] as QuoteExtraItem[],
    // Job-related fields (shown when status is Approved)
    fixedPriceEnabled: false,
    fixedPrice: "",
    keyLabel: "No Key",
    assignTo: "",
    subContractorId: "",
    confirmStatus: "Confirmed",
    mustDone: "No",
    callEnabled: "No",
    callBefore: "1 hour before",
    callNumber: "",
    alertEnabled: "No",
    jobAlertBefore: "1 hour before",
    alertThrough: "Via Email",
    priority: "normal",
    jobDuration: "",
    thisVisitNotes: [] as { id: string; text: string }[],
    everyVisitNotes: [] as { id: string; text: string }[],
    // Job start datetime (used when status is Approved)
    jobDateTime: new Date(),
    // Repeat event fields
    repeatEnabled: false,
    repeatType: "daily" as "daily" | "weekly" | "monthly",
    repeatInterval: 1,
    repeatDays: [] as string[],
    repeatDayOfMonth: 1,
    repeatPosition: "first" as "first" | "second" | "last",
    repeatEnds: "never" as "never" | "after" | "by",
    repeatEndsAfter: 10,
    repeatEndsBy: "",
  });
  const [contactId, setContactId] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [extraDropdownOpen, setExtraDropdownOpen] = useState<number | null>(null);
  const [extraSearch, setExtraSearch] = useState<Record<number, string>>({});
  const [extraDropdownRect, setExtraDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const [itemDropdownOpen, setItemDropdownOpen] = useState<number | null>(null);
  const [itemSearch, setItemSearch] = useState<Record<number, string>>({});
  const [itemDropdownRect, setItemDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const [calendarDateTimeStr, setCalendarDateTimeStr] = useState('');

  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const weekDays = showWeekends ? ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] : ["mon", "tue", "wed", "thu", "fri"];

  // Teams state for "Who will do the quote?" dropdown
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [subcontractors, setSubcontractors] = useState<{ id: string; name: string }[]>([]);
  // PDF templates list
  const [pdfTemplates, setPdfTemplates] = useState<{ id: string; name: string }[]>([]);
  // Solutions list for dropdown
  const [solutionsList, setSolutionsList] = useState<any[]>([]);
  const [selectedSolutionId, setSelectedSolutionId] = useState<string>('');

  // Fetch teams for the tenant
  useEffect(() => {
    const fetchTeams = async () => {
      if (!tenantId) return;
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/teams?tenantId=${tenantId}`);
        if (res.ok) {
          const data = await res.json();
          setTeams(data || []);
        }
      } catch (error) {
        console.error("Error fetching teams:", error);
      }
    };
    fetchTeams();
  }, [tenantId]);

  // Whenever teams load, default assignTo to Unassigned if not already set to a real team ID
  useEffect(() => {
    if (!teams.length) return;
    const unassigned = teams.find(t => t.name === 'Unassigned');
    if (!unassigned) return;
    setQuoteForm(prev =>
      (!prev.assignTo || prev.assignTo === 'Unassigned')
        ? { ...prev, assignTo: unassigned.id }
        : prev
    );
  }, [teams]);

  // Fetch users with quote permission for the tenant
  useEffect(() => {
    const fetchUsers = async () => {
      if (!tenantId) return;
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/users/tenant/${tenantId}/by-permission?module=quote`);
        if (res.ok) {
          const data = await res.json();
          setUsers(data || []);
        }
      } catch (error) {
        console.error("Error fetching users:", error);
      }
    };
    fetchUsers();
  }, [tenantId]);

  useEffect(() => {
    const fetchSubcontractors = async () => {
      if (!tenantId) return;
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/users/tenant/${tenantId}/list?userType=subcontractor`);
        if (res.ok) {
          const data = await res.json();
          setSubcontractors(data || []);
        }
      } catch (error) {
        console.error("Error fetching subcontractors:", error);
      }
    };
    fetchSubcontractors();
  }, [tenantId]);

  // Fetch PDF templates for the tenant
  useEffect(() => {
    const fetchPdfTemplates = async () => {
      if (!tenantId) return;
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/quote-templates?tenantId=${tenantId}`);
        if (res.ok) {
          const data = await res.json();
          setPdfTemplates(Array.isArray(data) ? data.map((t: any) => ({ id: t.id, name: t.name })) : []);
        }
      } catch (error) {
        console.error("Error fetching PDF templates:", error);
      }
    };
    fetchPdfTemplates();
  }, [tenantId]);

  // Fetch solutions for the tenant
  useEffect(() => {
    const fetchSolutions = async () => {
      if (!tenantId) return;
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/solutions?tenantId=${tenantId}`);
        if (res.ok) {
          const data = await res.json();
          setSolutionsList(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Error fetching solutions:", error);
      }
    };
    fetchSolutions();
  }, [tenantId]);

  // Autofill solution section from a saved solution
  const applySolution = (solutionId: string) => {
    setSelectedSolutionId(solutionId);
    if (!solutionId) return;
    const sol = solutionsList.find((s) => s.id === solutionId);
    if (!sol) return;
    setQuoteForm((prev) => ({
      ...prev,
      solutionName: sol.name ?? '',
      solutionMethod: sol.method ?? '',
      additionalDetails: sol.additionalDetails ?? '',
      items: sol.items?.length > 0
        ? sol.items.map((i: any) => ({
            id: i.id,
            name: i.name ?? '',
            quantity: String(i.quantity ?? ''),
            unitPrice: String(i.unitPrice ?? ''),
            hours: '',
            cost: '',
          }))
        : [{ name: '', quantity: '', unitPrice: '', hours: '', cost: '' }],
      extras: (sol.extras ?? []).map((e: any) => ({
        id: e.id,
        name: e.name ?? '',
        quantity: String(e.quantity ?? ''),
      })),
    }));
  };

  // Populate from selected event OR editingQuote
  // useEffect(() => {
  //   if (selectedEvent && selectedEvent.id) {
  //     // Edit mode
  //     setQuoteForm({
  //       address: selectedEvent.address || "",
  //       contactId: selectedEvent.contactId || "",
  //       propertyId: selectedEvent.propertyId || "",
  //       jobType: selectedEvent.jobType || "",
  //       assignedTo: selectedEvent.assignedTo || "Unassigned",
  //       alertBefore: selectedEvent.alertBefore || "3 days",
  //       template: selectedEvent.pdfTemplate || "PDF Template Quote",
  //       startDate: selectedEvent.startDate ? selectedEvent.startDate.slice(0, 10) : "",
  //       endDate: selectedEvent.endDate ? selectedEvent.endDate.slice(0, 10) : "",
  //       notes: selectedEvent.notes || "",
  //       problems: selectedEvent.problems?.map((p: any) => ({
  //         name: p.name || "",
  //         description: p.description || "",
  //         photo: null,  // Files need separate handling for edit
  //       })) || [{ name: "", description: "", photo: null }],
  //     });
  //     setContactId(selectedEvent.contactId || "");
  //     setPropertyId(selectedEvent.propertyId || "");
  //   } else if (selectedEvent) {
  //     // Create from calendar event
  //     const eventDate = new Date(selectedEvent.date);
  //     const startDate = eventDate.toISOString().slice(0, 10);
  //     const endDate = new Date(eventDate.getTime() + 24 * 60 * 60 * 1000 * 3)
  //       .toISOString()
  //       .slice(0, 10);

  //     setQuoteForm({
  //       address: selectedEvent.location || "",
  //       contactId: selectedEvent.contact || "",
  //       propertyId: selectedEvent.property || "",
  //       jobType: selectedEvent.status || "",
  //       assignedTo: "Unassigned",
  //       alertBefore: "3 days",
  //       template: "PDF Template Quote",
  //       startDate,
  //       endDate,
  //       notes: selectedEvent.description || "",
  //       problems: [{ name: "", description: "", photo: null }],
  //     });
  //   }
  // }, [selectedEvent, editingQuote]);

  useEffect(() => {
      const loadForEdit = async () => {
      if (!selectedEvent?.id) return;          // create mode

      try {
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
          const res = await fetch(`${apiUrl}/quotes/calendar-quote/${selectedEvent.id}`);
          if (!res.ok) throw new Error('Failed to load job');
          const data = await res.json();

          // Expect shape from backend:
          // {
          //   id, tenantId, jobType, customerName, description, priority,
          //   fixedPrice, fixedPriceInclGst, keyLabel, assignTo, confirmStatus,
          //   property: { id, address },
          //   contact: { id },
          //   visits: [{ id, startsAt, endsAt, durationMinutes, repeatEnabled, ... }],
          //   items: [{ title, quantity, unitPrice }]
          // }

          // const visit = selectedEvent.visitId
          //     ? data.visits.find((v: any) => v.id === selectedEvent.visitId)
          //     : data.visits[0];

          // const datetime = visit ? new Date(visit.startsAt) : new Date();

          const visit = selectedEvent.visitId
                ? data.visits.find((v: any) => v.id === selectedEvent.visitId)
                : data.visits[0];

          setSelectedContact(
              data.contact ? data.contact : null,
          );
          setSelectedProperty(
              data.property ? data.property : null,
          );
          setContactId(data.contact?.id || '');
          setPropertyId(data.property?.id || '');
          console.log("visit")
          // console.log(visit)
          console.log("data data data ......")
          console.log(data)
          // Fetch linked solution by solutionId if present
          let sol: any = null;
          if (data.solutionId) {
            try {
              const solRes = await fetch(`${apiUrl}/solutions/${data.solutionId}`);
              if (solRes.ok) {
                sol = await solRes.json();
                setSelectedSolutionId(data.solutionId);
              }
            } catch {
              // ignore, fall back to empty
            }
          }

          setQuoteForm({
              address: data.address || "",
              contactId: data.contactId || "",
              propertyId: data.propertyId || "",
              jobType: data.jobType || "",
              status: data.status || "Draft",
              assignedTo: data.assignedTo || "Unassigned",
              alertBefore: data.alertBefore || "3 days",
              template: data.pdfTemplate,
              startDate: data.startDate ? new Date(data.startDate) : new Date(),
              notes: data.notes || "",
              duration: visit?.durationMinutes
                ? `${visit.durationMinutes} min`
                : quoteForm.duration,
              problems: data.problems?.map((p: any) => ({
                name: p.name || "",
                description: p.description || "",
                photo: null,
                photoUrl: p.files?.[0]?.path || undefined,
              })) || [{ name: "", description: "", photo: null }],
              // Solution fields — prefer linked Solution, fall back to old quoteSolutions
              solutionName: sol?.name || data.quoteSolutions?.[0]?.name || "",
              solutionMethod: sol?.method || data.quoteSolutions?.[0]?.method || "",
              additionalDetails: sol?.additionalDetails || data.quoteSolutions?.[0]?.additionalDetails || "",
              items: sol?.items?.length
                ? sol.items.map((item: any) => ({
                    name: item.name || "",
                    quantity: String(item.quantity ?? ""),
                    unitPrice: String(item.unitPrice ?? ""),
                    hours: "",
                    cost: "",
                  }))
                : data.items?.map((item: any) => ({
                    name: item.desc || "",
                    quantity: item.qty?.toString() || "",
                    unitPrice: item.unitPrice?.toString() || "",
                    hours: "",
                    cost: "",
                  })) || [{ name: "", quantity: "", unitPrice: "", hours: "", cost: "" }],
              // Extras
              extras: sol?.extras?.length
                ? sol.extras.map((extra: any) => ({
                    name: extra.name || "",
                    quantity: String(extra.quantity ?? "1"),
                  }))
                : data.extras?.map((extra: any) => ({
                    name: extra.name || "",
                    quantity: extra.qty?.toString() || "",
                  })) || [{ name: "", quantity: "" }],
              // Job-related fields — restored from linked job when editing an Approved quote
              ...(() => {
                const job = data.Job?.[0];
                const jv = job?.visits?.[0];
                return {
                  fixedPriceEnabled: job?.fixedPriceInclGst || false,
                  fixedPrice: job?.fixedPrice ? String(job.fixedPrice) : "",
                  keyLabel: job?.keyLabel || "No Key",
                  assignTo: job?.assignTo || "",
                  subContractorId: jv?.userId || visit?.userId || "",
                  confirmStatus: job?.confirmStatus || "Confirmed",
                  mustDone: job?.mustDone || "No",
                  callEnabled: job?.callEnabled || "No",
                  callBefore: job?.callBefore || "1 hour before",
                  callNumber: job?.callNumber || "",
                  alertEnabled: job?.alertEnabled || "No",
                  jobAlertBefore: job?.alertBefore || "1 hour before",
                  alertThrough: job?.alertThrough || "Via Email",
                  priority: job?.priority || "normal",
                  jobDuration: jv?.durationMinutes ? `${jv.durationMinutes} min` : "",
                  thisVisitNotes: [],
                  everyVisitNotes: [],
                  jobDateTime: jv?.startsAt ? new Date(jv.startsAt) : (data.startDate ? new Date(data.startDate) : new Date()),
                  repeatEnabled: jv?.repeatEnabled || false,
                  repeatType: (jv?.repeatType || "daily") as "daily" | "weekly" | "monthly",
                  repeatInterval: jv?.repeatInterval || 1,
                  repeatDays: jv?.repeatDays || [],
                  repeatDayOfMonth: jv?.repeatDayOfMonth || 1,
                  repeatPosition: (jv?.repeatPosition || "first") as "first" | "second" | "last",
                  repeatEnds: (jv?.repeatEnds || "never") as "never" | "after" | "by",
                  repeatEndsAfter: jv?.repeatEndsAfter || 10,
                  repeatEndsBy: jv?.repeatEndsBy ? new Date(jv.repeatEndsBy).toISOString().slice(0, 10) : "",
                };
              })(),
          });
          setCalendarDateTimeStr(data.calendarDateTime)
          setErrors({});
      } catch (err) {
          console.error('Failed to load job for edit:', err);
      }
    };

    if (selectedEvent && selectedEvent.id) {
        loadForEdit();
    }
  }, [selectedEvent]);

  useEffect(() => {
    if (showQuoteModal && !selectedEvent?.id) {
      const quoteDef = quoteSettings?.defaultQuoteLengthMinutes ?? 35;
      const jobDef = jobSettings?.defaultJobLengthMinutes ?? 35;
      setQuoteForm(prev => {
        const updated = { ...prev };
        if (!prev.duration.trim()) updated.duration = `${quoteDef} min`;
        if (!prev.jobDuration.trim()) updated.jobDuration = `${jobDef} min`;
        return updated;
      });
    }
  }, [showQuoteModal, selectedEvent?.id, quoteSettings?.defaultQuoteLengthMinutes, jobSettings?.defaultJobLengthMinutes]);

  // Initialize startDate from calendarDateTime when creating a new quote
  useEffect(() => {
    if (calendarDateTime && !selectedEvent?.id) {
      const dateFromCalendar = new Date(calendarDateTime);
      if (!isNaN(dateFromCalendar.getTime())) {
        setQuoteForm(prev => ({
          ...prev,
          startDate: dateFromCalendar,
        }));
      }
    }
  }, [calendarDateTime, selectedEvent?.id]);

  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {};
    if (!quoteForm.jobType.trim()) newErrors.jobType = "Job type required";
    if (!quoteForm.startDate || !(quoteForm.startDate instanceof Date)) newErrors.startDate = "Start date required";
    // if (!quoteForm.endDate || !(quoteForm.endDate instanceof Date)) newErrors.endDate = "End date required";
    if (!propertyId) newErrors.propertyId = "Property required";
    if (quoteForm.problems.length === 0 ||
        quoteForm.problems.some(p => !p.name.trim() || !p.description.trim())) {
      newErrors.problems = "All problems need name and description";
    }
    if (quoteForm.status === "Approved" && (!quoteForm.assignTo || quoteForm.assignTo === "Unassigned")) {
      newErrors.assignTo = "Assign To is required when status is Approved";
    }
    if (!quoteForm.template) newErrors.template = "PDF template is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [quoteForm, propertyId]);

  const addProblem = () => {
    setQuoteForm(prev => ({
      ...prev,
      problems: [...prev.problems, { name: "", description: "", photo: null }],
    }));
  };

  const updateProblem = (index: number, field: keyof QuoteProblem, value: string | File | null) => {
    setQuoteForm(prev => ({
      ...prev,
      problems: prev.problems.map((prob, i) =>
        i === index ? { ...prob, [field]: value } : prob
      ),
    }));
    // Clear problem error when user types
    if (field === 'name' || field === 'description') {
      setErrors(prev => ({ ...prev, problems: '' }));
    }
  };

  const removeProblem = (index: number) => {
    setQuoteForm(prev => ({
      ...prev,
      problems: prev.problems.filter((_, i) => i !== index),
    }));
  };

  const toggleRepeat = () => {
    setQuoteForm(prev => ({ ...prev, repeatEnabled: !prev.repeatEnabled }));
  };

  const toggleFixedPrice = () => {
    setQuoteForm(prev => ({ ...prev, fixedPriceEnabled: !prev.fixedPriceEnabled }));
  };

  // Notes handlers
  const genNoteId = () => Date.now().toString(36) + Math.random().toString(36).substring(2, 7);

  const addEveryVisitNote = () => {
    setQuoteForm(prev => ({ ...prev, everyVisitNotes: [...prev.everyVisitNotes, { id: genNoteId(), text: "" }] }));
  };
  const updateEveryVisitNote = (index: number, value: string) => {
    setQuoteForm(prev => ({
      ...prev,
      everyVisitNotes: prev.everyVisitNotes.map((n, i) => (i === index ? { ...n, text: value } : n)),
    }));
  };
  const removeEveryVisitNote = (index: number) => {
    setQuoteForm(prev => ({
      ...prev,
      everyVisitNotes: prev.everyVisitNotes.filter((_, i) => i !== index),
    }));
  };

  const addThisVisitNote = () => {
    setQuoteForm(prev => ({ ...prev, thisVisitNotes: [...prev.thisVisitNotes, { id: genNoteId(), text: "" }] }));
  };
  const updateThisVisitNote = (index: number, value: string) => {
    setQuoteForm(prev => ({
      ...prev,
      thisVisitNotes: prev.thisVisitNotes.map((n, i) => (i === index ? { ...n, text: value } : n)),
    }));
  };
  const removeThisVisitNote = (index: number) => {
    setQuoteForm(prev => ({
      ...prev,
      thisVisitNotes: prev.thisVisitNotes.filter((_, i) => i !== index),
    }));
  };

  const updateRepeatField = (field: string, value: any) => {
    setQuoteForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addItem = () => {
    setQuoteForm(prev => ({
      ...prev,
      items: [...prev.items, { name: "", quantity: "", unitPrice: "", hours: "", cost: "" }],
    }));
  };

  const updateItem = (index: number, field: keyof QuoteSolutionItem, value: string) => {
    setQuoteForm(prev => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }));
  };

  const removeItem = (index: number) => {
    setQuoteForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // Extra management functions
  const addExtra = () => {
    setQuoteForm(prev => ({
      ...prev,
      extras: [...prev.extras, { name: "", quantity: "" }],
    }));
  };

  const updateExtra = (index: number, field: keyof QuoteExtraItem, value: string) => {
    setQuoteForm(prev => ({
      ...prev,
      extras: prev.extras.map((extra, i) => (i === index ? { ...extra, [field]: value } : extra)),
    }));
  };

  const removeExtra = (index: number) => {
    setQuoteForm(prev => ({
      ...prev,
      extras: prev.extras.filter((_, i) => i !== index),
    }));
  };

  const handleSaveQuote = async () => {
    if (!validateForm()) return;

    setSubmitError('');
    setIsSubmitting(true);

    try {
      // Prepare FormData for file uploads
      const datetime = new Date(quoteForm.startDate ? quoteForm.startDate : '')
      const datetimeValue = datetime.toISOString()
      const formData = new FormData();
      formData.append('tenantId', tenantId);
      formData.append('propertyId', propertyId);
      formData.append('contactId', contactId);
      formData.append('address', quoteForm.address);
      formData.append('jobType', quoteForm.jobType);
      formData.append('assignedTo', quoteForm.assignedTo);
      formData.append('alertBefore', moment(quoteForm.alertBefore).format('YYYY-MM-DD'));
      formData.append('pdfTemplate', quoteForm.template);
      formData.append('startDate', quoteForm.startDate.toISOString());
      const defaultQuoteDuration = `${quoteSettings?.defaultQuoteLengthMinutes ?? 35} min`;
      const defaultJobDuration = `${jobSettings?.defaultJobLengthMinutes ?? 35} min`;
      formData.append('quoteDuration', quoteForm.duration.trim() || defaultQuoteDuration);
      formData.append('notes', quoteForm.notes || '');
      formData.append('solutionName', quoteForm.solutionName || '');
      formData.append('solutionMethod', quoteForm.solutionMethod || '');
      formData.append('additionalDetails', quoteForm.additionalDetails || '');
      formData.append('status', quoteForm.status || 'Draft');
      formData.append('calendarDateTime', datetimeValue);
      formData.append('showWeekends', String(showWeekends));

      // Add job-related fields when status is Approved
      if (quoteForm.status === 'Approved') {
        formData.append('jobDateTime', quoteForm.jobDateTime.toISOString());
        formData.append('fixedPriceEnabled', String(quoteForm.fixedPriceEnabled));
        formData.append('fixedPrice', quoteForm.fixedPrice);
        formData.append('keyLabel', quoteForm.keyLabel);
        formData.append('assignTo', quoteForm.assignTo);
        formData.append('subContractorId', quoteForm.subContractorId || '');
        formData.append('confirmStatus', quoteForm.confirmStatus);
        formData.append('mustDone', quoteForm.mustDone);
        formData.append('callEnabled', quoteForm.callEnabled);
        formData.append('callBefore', quoteForm.callBefore);
        formData.append('callNumber', quoteForm.callNumber);
        formData.append('alertEnabled', quoteForm.alertEnabled);
        formData.append('jobAlertBefore', quoteForm.jobAlertBefore);
        formData.append('alertThrough', quoteForm.alertThrough);
        formData.append('priority', quoteForm.priority);
        // Merged visitNotes array matching AddJob format
        const visitNotes = [
          ...quoteForm.thisVisitNotes.filter(n => n.text.trim()).map(n => ({ clientId: n.id, noteType: 'thisVisit', text: n.text.trim() })),
          ...quoteForm.everyVisitNotes.filter(n => n.text.trim()).map(n => ({ clientId: n.id, noteType: 'everyVisit', text: n.text.trim() })),
        ];
        formData.append('visitNotes', JSON.stringify(visitNotes));
        formData.append('jobDuration', (quoteForm.jobDuration || quoteForm.duration || '').trim() || defaultJobDuration);

        // Repeat event fields
        formData.append('repeatEnabled', String(quoteForm.repeatEnabled));
        if (quoteForm.repeatEnabled) {
          formData.append('repeatType', quoteForm.repeatType);
          formData.append('repeatInterval', String(quoteForm.repeatInterval));
          formData.append('repeatDays', JSON.stringify(quoteForm.repeatDays));
          formData.append('repeatDayOfMonth', String(quoteForm.repeatDayOfMonth));
          formData.append('repeatPosition', quoteForm.repeatPosition);
          formData.append('repeatEnds', quoteForm.repeatEnds);
          if (quoteForm.repeatEnds === 'after') {
            formData.append('repeatEndsAfter', String(quoteForm.repeatEndsAfter));
          }
          if (quoteForm.repeatEnds === 'by' && quoteForm.repeatEndsBy) {
            formData.append('repeatEndsBy', quoteForm.repeatEndsBy);
          }
        }
      }

      // Add problems data and files
      quoteForm.problems.forEach((problem, index) => {
        formData.append(`problems[${index}][name]`, problem.name);
        formData.append(`problems[${index}][description]`, problem.description);
        if (problem.photo) {
          formData.append(`problems[${index}][photo]`, problem.photo);
        }
      });

      // Resolve solution: use selected saved solution, or auto-create a new one
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      let resolvedSolutionId = selectedSolutionId || '';

      if (!resolvedSolutionId && quoteForm.solutionName.trim()) {
        // New solution typed by user — persist it first, then link to the quote
        const validSolItems = quoteForm.items.filter(i => i.name.trim());
        const validSolExtras = quoteForm.extras.filter(e => e.name.trim());
        try {
          const solRes = await fetch(`${apiUrl}/solutions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tenantId,
              name: quoteForm.solutionName.trim(),
              method: quoteForm.solutionMethod || '',
              additionalDetails: quoteForm.additionalDetails || '',
              items: validSolItems.map(i => ({
                name: i.name,
                quantity: i.quantity || '1',
                unitPrice: i.unitPrice || '0',
              })),
              extras: validSolExtras.map(e => ({
                name: e.name,
                quantity: e.quantity || '1',
              })),
            }),
          });
          if (solRes.ok) {
            const solData = await solRes.json();
            resolvedSolutionId = solData.id;
          }
        } catch (solErr) {
          console.error('Failed to auto-create solution:', solErr);
        }
      }

      if (resolvedSolutionId) {
        formData.append('solutionId', resolvedSolutionId);
      }

      // For edit mode
      if (editingQuote?.id) {
        formData.append('id', editingQuote.id);
      }
      // formData.append('thisVisitNotes', JSON.stringify(quoteForm.thisVisitNotes) || '');
      // formData.append('everyVisitNotes', JSON.stringify(quoteForm.everyVisitNotes) || '');
      const method = (selectedEvent && selectedEvent.id) ? 'PUT' : 'POST';
      const url = (selectedEvent && selectedEvent.id) 
        ? `${apiUrl}/quotes/${selectedEvent.id}` 
        : `${apiUrl}/quotes`;

      const res = await fetch(url, {
        method,
        body: formData,  // No Content-Type header - let browser set multipart boundary
      });

      if (!res.ok) {
        const text = await res.text();
        let message = 'Failed to save quote';
        try { message = JSON.parse(text)?.message || message; } catch { /* HTML error page */ }
        throw new Error(message);
      }

      const result = await res.json();
      setShowQuoteModal(false);
      if (setSelectedEvent) setSelectedEvent(null);
      onSave(result);
    } catch (error) {
      console.error('Save error:', error);
      setSubmitError(error instanceof Error ? error.message : 'Failed to save. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ---------------- HANDLE VISIT UPDATE ---------------- */
  const handleVisitUpdate = async (saveMode?: 'single-visit' | 'all-visits') => {
    if (!currentVisitId || !selectedEvent?.id) {
      alert('No visit selected');
      return;
    }

    setIsSubmitting(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

      // Use the startDate from form as the new datetime
      const datetime = quoteForm.startDate.toISOString();

      // Calculate duration (difference between endDate and startDate in hours)
      // const durationMs = quoteForm.endDate.getTime() - quoteForm.startDate.getTime();
      // const durationHours = Math.round(durationMs / (1000 * 60 * 60));
      // const duration = durationHours > 0 ? `${durationHours}h` : '1h';

      // Use saveMode parameter or fall back to editMode prop
      const effectiveMode = saveMode || editMode;

      const endpoint = effectiveMode === 'single-visit'
        ? `/quotes/visits/${currentVisitId}/update`
        : `/quotes/visits/${currentVisitId}/update-all`;

      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          quoteId: selectedEvent.id,
          datetime,
          duration: quoteForm.duration,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update visit(s)');
      }

      const result = await res.json();
      console.log('Visit update successful:', result);

      setShowQuoteModal(false);
      if (setSelectedEvent) setSelectedEvent(null);
      onSave(result);
    } catch (error) {
      console.error('Error updating visit(s):', error);
      setSubmitError(error instanceof Error ? error.message : 'Failed to update. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ---------------- DETERMINE WHICH SAVE TO USE ---------------- */
  const handleSave = () => {
    handleSaveQuote();
  };

  if (!showQuoteModal) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold">
            {selectedEvent?.id ? 'Edit Quote' : 'New Quote'}
          </h3>
          <Button
            variant="ghost"
            onClick={() => {
              setShowQuoteModal(false);
              if (setSelectedEvent) setSelectedEvent(null);
            }}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Property Selection with Add New Property Button */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700"></label>
              
              <button
                type="button"
                onClick={() => setShowPropertyModal(true)}
                className="text-blue-500 text-sm hover:underline justify-end"
              >
                + Add New Property
              </button>
            </div>
            
          </div>

          {/* Rest of your exact form layout */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="w-full">
                <PropertySelect
                  tenantId={tenantId}
                  selectedContact={selectedContact}
                  value={selectedProperty}
                  onChange={(p: any) => {
                    setSelectedProperty(p);
                    setPropertyId(p?.id || '');
                    setContactId(p?.contact?.id || '');
                    setSelectedContact(p?.contact || null);
                    setQuoteForm(prev => ({
                      ...prev,
                      propertyId: p?.id || '',
                      contactId: p?.contact?.id || '',
                      address: p?.address || '',
                    }));
                  }}
                  onAddNew={() => setShowPropertyModal(true)}
                />
                {errors.propertyId && <p className="text-xs text-red-600 mt-1">{errors.propertyId}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Service *
                </label>
                <select
                  value={quoteForm.jobType}
                  onChange={(e) =>
                    setQuoteForm(prev => ({ ...prev, jobType: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select job service</option>
                  {services.map(s => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
                {errors.jobType && (
                  <p className="text-xs text-red-600 mt-1">{errors.jobType}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status *
                </label>
                <select
                  value={quoteForm.status}
                  onChange={(e) =>
                    setQuoteForm(prev => ({ ...prev, status: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Draft">Draft</option>
                  <option value="Inprogress">Inprogress</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* 3-column grid for assignedTo, alertBefore, template */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Who will do the quote?
                </label>
                <select
                  value={quoteForm.assignedTo}
                  onChange={(e) =>
                    setQuoteForm(prev => ({ ...prev, assignedTo: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select User</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                        
                </select>
              </div>

              <div>
                {/* <label className="block text-sm font-medium text-gray-700 mb-2">
                  Remind On
                </label> */}
                {/* <select
                  value={quoteForm.alertBefore}
                  onChange={(e) =>
                    setQuoteForm(prev => ({ ...prev, alertBefore: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option>3 days</option>
                  <option>2 days</option>
                  <option>1 day</option>
                  <option>Same day</option>
                </select> */}
                <CalendarUI
                  label="Remind On"
                  placeholder="yyyy/mm/dd"
                  updateDateValue={(date: string) => setQuoteForm(prev => ({ ...prev, alertBefore: date }))}
                  defaultValue={quoteForm.alertBefore}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  PDF Template to be used <span className="text-red-500">*</span>
                </label>
                <select
                  value={quoteForm.template}
                  onChange={(e) => {
                    setQuoteForm(prev => ({ ...prev, template: e.target.value }));
                    setErrors(prev => ({ ...prev, template: "" }));
                  }}
                  className={`w-full px-3 py-2 border rounded-md ${errors.template ? "border-red-500" : "border-gray-300"}`}
                >
                  <option value="">— Select a template —</option>
                  {pdfTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                  ))}
                  {pdfTemplates.length === 0 && (
                    <option disabled>No templates found — create one in Quote Templates</option>
                  )}
                </select>
                {errors.template && (
                  <p className="text-xs text-red-600 mt-1">{errors.template}</p>
                )}
              </div>
            </div>

            {/* Date range */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="w-full">
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date & Time *</label>
                <DateTimePicker
                  value={quoteForm.startDate}
                  onChange={(date: Date | undefined) => {
                    if (date) {
                      setQuoteForm(prev => ({
                        ...prev,
                        startDate: date,
                        // Keep jobDateTime in sync with startDate as its default
                        jobDateTime: prev.jobDateTime.getTime() === prev.startDate.getTime() ? date : prev.jobDateTime,
                      }));
                      setErrors(prev => ({ ...prev, startDate: "" }));
                    }
                  }}
                />
                {errors.startDate && (
                  <p className="text-xs text-red-600 mt-1">{errors.startDate}</p>
                )}
              </div>
              <div className="w-full">
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration *</label>
                <input
                  type="text"
                  value={quoteForm.duration}
                  onChange={(e) => {
                    setQuoteForm(prev => ({ ...prev, duration: e.target.value }));
                    setErrors(prev => ({ ...prev, duration: "" }));
                  }}
                  placeholder="e.g., 35 min"
                  className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                />
                {errors.duration && <p className="text-xs text-red-600 mt-1">{errors.duration}</p>}
              </div>
              {/* <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date & Time *</label>
                <DateTimePicker
                  value={quoteForm.endDate}
                  onChange={(date: Date | undefined) => {
                    if (date) {
                      setQuoteForm(prev => ({ ...prev, endDate: date }));
                      setErrors(prev => ({ ...prev, endDate: "" }));
                    }
                  }}
                />
                {errors.endDate && (
                  <p className="text-xs text-red-600 mt-1">{errors.endDate}</p>
                )}
              </div> */}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={quoteForm.notes}
                onChange={(e) =>
                  setQuoteForm(prev => ({ ...prev, notes: e.target.value }))
                }
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                placeholder="Additional notes..."
              />
            </div>

          </div>

          {/* Job Configuration - Only show when status is Approved */}
          {quoteForm.status === "Approved" && (
            <div className="space-y-4 border-t pt-4 mt-2">
              <h4 className="text-sm font-semibold text-gray-900">Job Configuration</h4>

              {/* Job Start Date & Time + Duration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Job Start Date & Time *</label>
                  <DateTimePicker
                    value={quoteForm.jobDateTime}
                    onChange={(date: any) =>
                      setQuoteForm(prev => ({ ...prev, jobDateTime: date }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration *</label>
                  <input
                    type="text"
                    value={quoteForm.jobDuration}
                    onChange={(e) => setQuoteForm(prev => ({ ...prev, jobDuration: e.target.value }))}
                    placeholder="e.g., 35 min"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
              </div>

              {/* Repeat Event Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <label className="text-sm font-medium text-gray-700">Repeat Event</label>
                  <button
                    type="button"
                    onClick={toggleRepeat}
                    className={`relative w-10 h-5 rounded-full transition-all ${quoteForm.repeatEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}
                  >
                    <span className={`block w-4 h-4 bg-white rounded-full shadow absolute top-0.5 transition-transform ${quoteForm.repeatEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>

                {quoteForm.repeatEnabled && (
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                    {/* Row 1: Type + Interval */}
                    <div className="grid grid-cols-5 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
                        <select
                          value={quoteForm.repeatType}
                          onChange={(e) => updateRepeatField("repeatType", e.target.value as "daily" | "weekly" | "monthly")}
                          className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Every</label>
                        <select
                          value={quoteForm.repeatInterval}
                          onChange={(e) => updateRepeatField("repeatInterval", parseInt(e.target.value))}
                          className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                        >
                          <option value={1}>1</option>
                          <option value={2}>2</option>
                          <option value={3}>3</option>
                          <option value={4}>4</option>
                          <option value={5}>5</option>
                        </select>
                      </div>
                      <div className={quoteForm.repeatType === "weekly" ? "block" : "hidden"}>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Days</label>
                        <div className="flex flex-wrap gap-1">
                          {weekDays.map(day => (
                            <label key={day} className="text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={quoteForm.repeatDays.includes(day)}
                                onChange={(e) => {
                                  const newDays = e.target.checked
                                    ? [...quoteForm.repeatDays, day]
                                    : quoteForm.repeatDays.filter(d => d !== day);
                                  updateRepeatField("repeatDays", newDays);
                                }}
                                className="mr-1"
                              />
                              {day.toUpperCase()}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className={quoteForm.repeatType === "monthly" ? "block" : "hidden"}>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Day</label>
                        <select
                          value={quoteForm.repeatDayOfMonth}
                          onChange={(e) => updateRepeatField("repeatDayOfMonth", parseInt(e.target.value))}
                          className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                        >
                          {[1, 15, "last"].map(day => (
                            <option key={day} value={day}>{day === "last" ? "Last" : day}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-1">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Preview</label>
                        <div className="text-xs text-gray-600 bg-white p-2 rounded border">
                          {(() => {
                            const type = quoteForm.repeatType;
                            const interval = quoteForm.repeatInterval;
                            const days = quoteForm.repeatDays.join(", ") || "Mon";
                            return `${type} every ${interval} ${type}${interval > 1 ? 's' : ''}${type === 'weekly' ? ` (${days})` : ''}`;
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Stop Condition */}
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Ends</label>
                        <select
                          value={quoteForm.repeatEnds}
                          onChange={(e) => updateRepeatField("repeatEnds", e.target.value as "never" | "after" | "by")}
                          className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                        >
                          <option value="never">Never</option>
                          <option value="after">After</option>
                          <option value="by">By date</option>
                        </select>
                      </div>
                      <div className={quoteForm.repeatEnds === "after" ? "block" : "hidden"}>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Occurrences</label>
                        <input
                          type="number"
                          min={1}
                          value={quoteForm.repeatEndsAfter}
                          onChange={(e) => updateRepeatField("repeatEndsAfter", parseInt(e.target.value) || 1)}
                          className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                        />
                      </div>
                      <div className={quoteForm.repeatEnds === "by" ? "block" : "hidden"}>
                        <CalendarUI label="Date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => updateRepeatField("repeatEndsBy", date)} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Fixed Price Section */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-start mb-3">
                  <h4 className="font-medium text-gray-900 text-sm">Fixed Price (incl GST)</h4>
                  <button type="button" onClick={toggleFixedPrice} className={`ml-5 relative w-10 h-5 rounded-full ${quoteForm.fixedPriceEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}>
                    <span className={`block w-4 h-4 bg-white rounded-full shadow absolute top-0.5 ${quoteForm.fixedPriceEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                {quoteForm.fixedPriceEnabled && (
                  <>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">$</label>
                        <input
                          type="text"
                          value={quoteForm.fixedPrice}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, fixedPrice: e.target.value }))}
                          placeholder="$0.00"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        />
                      </div>
                      {show(jobSettings?.showKey) && (
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Key *</label>
                        <input
                          type="text"
                          value={quoteForm.keyLabel}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, keyLabel: e.target.value }))}
                          placeholder="No Key"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        />
                      </div>
                      )}
                    </div>
                  </>
                  )}
                    {show(jobSettings?.showMustBeDone) && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Must be done at this time?</label>
                        <select
                          value={quoteForm.mustDone}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, mustDone: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Sub Contractor</label>
                        <select
                          value={quoteForm.subContractorId || ""}
                          onChange={(e) =>
                            setQuoteForm(prev => ({ ...prev, subContractorId: e.target.value }))
                          }
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        >
                          <option value="">Select sub contractor</option>
                          {subcontractors.map((sc) => (
                            <option key={sc.id} value={sc.id}>
                              {sc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    )}
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Assign to *</label>
                        <select
                          value={quoteForm.assignTo}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, assignTo: e.target.value }))}
                          className={`w-full px-2 py-1.5 border rounded-md text-sm ${errors.assignTo ? "border-red-500" : "border-gray-300"}`}
                        >
                          <option value="">Select Team</option>
                            {teams.map((team) => (
                              <option key={team.id} value={team.id}>
                                {team.name}
                              </option>
                            ))}
                        </select>
                        {errors.assignTo && <p className="mt-1 text-xs text-red-600">{errors.assignTo}</p>}
                      </div>
                      
                      {show(jobSettings?.showConfirm) && (
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Confirm date? *</label>
                        <select
                          value={quoteForm.confirmStatus}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, confirmStatus: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        >
                          <option>Confirmed</option>
                          <option>Tentative</option>
                        </select>
                      </div>
                      )}
                    </div>
                    {/* Call fields */}
                    {show(jobSettings?.showCall) && (
                    <div className="grid grid-cols-3 gap-3 mt-3 mb-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Call</label>
                        <select
                          value={quoteForm.callEnabled}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, callEnabled: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option>No</option>
                          <option>Yes</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Call before</label>
                        <select
                          value={quoteForm.callBefore}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, callBefore: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option>1 hour before</option>
                          <option>1 day before</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Call number</label>
                        <input
                          type="tel"
                          value={quoteForm.callNumber}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, callNumber: e.target.value }))}
                          placeholder="0400 123 456"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>
                    )}
                    {/* Alert fields */}
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Alert</label>
                        <select
                          value={quoteForm.alertEnabled}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, alertEnabled: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option>No</option>
                          <option>Yes</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Alert Before</label>
                        <select
                          value={quoteForm.jobAlertBefore}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, jobAlertBefore: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option>1 hour before</option>
                          <option>1 day before</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Alert through</label>
                        <select
                          value={quoteForm.alertThrough}
                          onChange={(e) => setQuoteForm(prev => ({ ...prev, alertThrough: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option>Via Email</option>
                          <option>Via Phone</option>
                        </select>
                      </div>
                    </div>
                    {/* Every Visit Notes */}
                    {show(jobSettings?.showFieldNotes) && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs text-gray-600">Every visit notes</label>
                        <button
                          type="button"
                          onClick={addEveryVisitNote}
                          className="text-blue-500 text-xs hover:underline"
                        >
                          + New every visit note
                        </button>
                      </div>
                      {quoteForm.everyVisitNotes.map((note, idx) => (
                        <div key={note.id} className="flex items-start gap-1 mb-1">
                          <textarea
                            value={note.text}
                            onChange={(e) => updateEveryVisitNote(idx, e.target.value)}
                            placeholder={`Every visit note ${idx + 1}`}
                            rows={2}
                            className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => removeEveryVisitNote(idx)}
                            className="text-red-500 hover:text-red-700 text-sm mt-1"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    )}
                    {/* This Visit Notes */}
                    {show(jobSettings?.showFieldNotes) && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs text-gray-600">This visit only notes</label>
                        <button
                          type="button"
                          onClick={addThisVisitNote}
                          className="text-blue-500 text-xs hover:underline"
                        >
                          + New this visit only note
                        </button>
                      </div>
                      {quoteForm.thisVisitNotes.map((note, idx) => (
                        <div key={note.id} className="flex items-start gap-1 mb-1">
                          <textarea
                            value={note.text}
                            onChange={(e) => updateThisVisitNote(idx, e.target.value)}
                            placeholder={`This visit note ${idx + 1}`}
                            rows={2}
                            className="flex-1 px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => removeThisVisitNote(idx)}
                            className="text-red-500 hover:text-red-700 text-sm mt-1"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    )}
                  
                
              </div>
            </div>
          )}

          {/* Problems Section - YOUR EXACT LAYOUT */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold text-gray-900">
                {quoteSettings?.redefineProblemAs || 'Problem'}
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={addProblem}
                className="border-blue-500 text-blue-600 hover:bg-blue-50"
              >
                + Add another {quoteSettings?.redefineProblemAs || 'Problem'}
              </Button>
            </div>

            <div className="space-y-3">
              {quoteForm.problems.map((problem, index) => (
                <div key={problem.id || index} className="border rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        {quoteSettings?.redefineProblemAs || 'Problem'} Name 
                      </label>
                      <input
                        type="text"
                        value={problem.name} 
                        onChange={(e) =>
                          updateProblem(index, "name", e.target.value)  
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                        placeholder="Problem title"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        value={problem.description}
                        onChange={(e) =>
                          updateProblem(index, "description", e.target.value)
                        }
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                        placeholder="Enter description here..."
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        updateProblem(index, "photo", file);
                      }}
                      className="hidden"
                      id={`photo-${index}`}
                    />
                    <label
                      htmlFor={`photo-${index}`}
                      className="flex items-center gap-2 px-3 py-2 border border-dashed border-gray-300 rounded-md cursor-pointer hover:border-blue-400 text-sm text-gray-600 hover:bg-gray-50"
                    >
                      {problem.photo ? (
                        <img
                          src={URL.createObjectURL(problem.photo)}
                          alt="Preview"
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : problem.photoUrl ? (
                        <img
                          src={problem.photoUrl}
                          alt="Preview"
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : (
                        "📷 Choose file"
                      )}
                    </label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeProblem(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      Delete
                    </Button>
                  </div>
                  {quoteForm.problems.length > 1 && index === 0 && (
                    <div className="mt-2 p-2 bg-blue-50 border rounded text-xs text-blue-800">
                      {quoteForm.problems.length} problems added
                    </div>
                  )}
                  {errors.problems && index === 0 && (
                    <p className="text-xs text-red-600 mt-1">{errors.problems}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Solution Section */}
          <div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold text-gray-900">
                {quoteSettings?.redefineSolutionAs || 'Solution'}
              </h4>
              {/* Solutions dropdown — autofills all fields when selected */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-500 whitespace-nowrap">Load from saved:</label>
                <select
                  value={selectedSolutionId}
                  onChange={(e) => applySolution(e.target.value)}
                  className="text-xs border border-gray-300 rounded-md px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400 min-w-[160px]"
                >
                  <option value="">— Select a {quoteSettings?.redefineSolutionAs || 'Solution'} —</option>
                  {solutionsList.map((sol) => (
                    <option key={sol.id} value={sol.id}>
                      {sol.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Left: Solution details */}
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="grid grid-cols-1 gap-3 mb-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Name</label>
                      <input
                        type="text"
                        value={quoteForm.solutionName}
                        onChange={(e) => setQuoteForm(prev => ({ ...prev, solutionName: e.target.value }))}
                        placeholder="Solution name"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Method</label>
                      <textarea
                        value={quoteForm.solutionMethod}
                        onChange={(e) => setQuoteForm(prev => ({ ...prev, solutionMethod: e.target.value }))}
                        placeholder="Describe the method"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Additional Details</label>
                      <textarea
                        value={quoteForm.additionalDetails}
                        onChange={(e) => setQuoteForm(prev => ({ ...prev, additionalDetails: e.target.value }))}
                        placeholder="Any additional details"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Items */}
              {show(jobSettings?.showItems) && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium text-gray-900 text-sm">Items</h4>
                    <button
                      type="button"
                      onClick={addItem}
                      className="text-blue-500 text-xs hover:underline"
                    >
                      + Add Item
                    </button>
                  </div>
                  <div className="border rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-3 py-2 border-b">
                      <div className="grid grid-cols-3 gap-2 text-xs font-medium text-gray-700">
                        <span>Item</span>
                        <span>Qty</span>
                        <span>Unit Price</span>
                      </div>
                    </div>
                    {quoteForm.items.map((item, index) => (
                      <div key={item.id || index} className="p-3 grid grid-cols-3 gap-2 items-center">
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search items…"
                            value={itemDropdownOpen === index ? (itemSearch[index] ?? item.name) : item.name}
                            onFocus={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setItemDropdownRect({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
                              setItemDropdownOpen(index);
                              setItemSearch(prev => ({ ...prev, [index]: '' }));
                            }}
                            onChange={(e) => setItemSearch(prev => ({ ...prev, [index]: e.target.value }))}
                            onBlur={() => setTimeout(() => setItemDropdownOpen(null), 150)}
                            className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                          />
                          {itemDropdownOpen === index && itemDropdownRect && (
                            <ul
                              style={{ position: 'fixed', top: itemDropdownRect.top + 4, left: itemDropdownRect.left, width: itemDropdownRect.width, zIndex: 9999 }}
                              className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto text-sm"
                            >
                              {tenantItems
                                .filter(t => t.name.toLowerCase().includes((itemSearch[index] ?? '').toLowerCase()))
                                .map(t => (
                                  <li
                                    key={t.id}
                                    onMouseDown={() => {
                                      updateItem(index, "name", t.name);
                                      updateItem(index, "unitPrice", String(t.price));
                                      setItemDropdownOpen(null);
                                    }}
                                    className="px-3 py-2 cursor-pointer hover:bg-blue-50 hover:text-blue-700 flex justify-between"
                                  >
                                    <span>{t.name}</span>
                                    <span className="text-gray-400">${Number(t.price).toFixed(2)}</span>
                                  </li>
                                ))
                              }
                              {tenantItems.filter(t => t.name.toLowerCase().includes((itemSearch[index] ?? '').toLowerCase())).length === 0 && (
                                <li className="px-3 py-2 text-gray-400 italic">No items found</li>
                              )}
                            </ul>
                          )}
                        </div>
                        <input
                          type="text"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, "quantity", e.target.value)}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        />
                        <div className="flex">
                          <input
                            type="text"
                            placeholder="Unit Price"
                            value={item.unitPrice}
                            onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
                            className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="text-red-500 ml-5 hover:text-red-700 text-sm"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              )}
            </div>
          </div>

          {/* Extra Section */}
          {show(jobSettings?.showExtras) && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold text-gray-900">
                Extras
              </h4>
              <button
                type="button"
                onClick={addExtra}
                className="text-blue-500 text-xs hover:underline"
              >
                + Add Extra
              </button>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-3 py-2 border-b">
                <div className="grid grid-cols-2 gap-2 text-xs font-medium text-gray-700">
                  <span>Extra Name</span>
                  <span>Quantity</span>
                </div>
              </div>
              {quoteForm.extras.map((extra, index) => (
                <div key={extra.id || index} className="p-3 grid grid-cols-2 gap-2 items-center">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search extras…"
                      value={extraDropdownOpen === index ? (extraSearch[index] ?? extra.name) : extra.name}
                      onFocus={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setExtraDropdownRect({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
                        setExtraDropdownOpen(index);
                        setExtraSearch(prev => ({ ...prev, [index]: '' }));
                      }}
                      onChange={(e) => setExtraSearch(prev => ({ ...prev, [index]: e.target.value }))}
                      onBlur={() => setTimeout(() => setExtraDropdownOpen(null), 150)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                    />
                    {extraDropdownOpen === index && extraDropdownRect && (
                      <ul
                        style={{ position: 'fixed', top: extraDropdownRect.top + 4, left: extraDropdownRect.left, width: extraDropdownRect.width, zIndex: 9999 }}
                        className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto text-sm"
                      >
                        {tenantExtras
                          .filter(e => e.name.toLowerCase().includes((extraSearch[index] ?? '').toLowerCase()))
                          .map(e => (
                            <li
                              key={e.id}
                              onMouseDown={() => {
                                updateExtra(index, "name", e.name);
                                setExtraDropdownOpen(null);
                              }}
                              className="px-3 py-2 cursor-pointer hover:bg-blue-50 hover:text-blue-700"
                            >
                              {e.name}
                            </li>
                          ))
                        }
                        {tenantExtras.filter(e => e.name.toLowerCase().includes((extraSearch[index] ?? '').toLowerCase())).length === 0 && (
                          <li className="px-3 py-2 text-gray-400 italic">No extras found</li>
                        )}
                      </ul>
                    )}
                  </div>
                  <div className="flex">
                    <input
                      type="text"
                      placeholder="Qty"
                      value={extra.quantity}
                      onChange={(e) => updateExtra(index, "quantity", e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeExtra(index)}
                      className="text-red-500 ml-5 hover:text-red-700 text-sm"
                    >
                      ×
                    </button>
                  </div>
                  
                </div>
              ))}
            </div>
          </div>
          )}
         </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-3 border-t">
            {submitError && (
              <p className="w-full text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                {submitError}
              </p>
            )}
            <button
              onClick={() => {
                setShowQuoteModal(false);
                if (setSelectedEvent) setSelectedEvent(null);
              }}
              disabled={isSubmitting}
              className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors flex-1 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSubmitting}
              className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors flex-1 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : selectedEvent?.id ? 'Update' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      <AddPropertyModal
        open={showPropertyModal}
        onClose={() => setShowPropertyModal(false)}
        tenantId={tenantId}
        onSuccess={(result) => {
          setSelectedProperty(result as Property);
          setSelectedContact(result.contact || null);
          setPropertyId(result.id);
          setContactId(result.contact?.id || '');
          setQuoteForm(prev => ({
            ...prev,
            propertyId: result.id,
            contactId: result.contact?.id || '',
            address: result.address || '',
          }));
        }}
      />
    </div>
  );
}
