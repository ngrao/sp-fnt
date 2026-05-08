import { CalendarEvent } from "@/app/calendar/page";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";
import Button from "@/features/invoices/components/Button";
import { PropertySelect } from "@/features/invoices/components/PropertySelect";
import AddPropertyModal from "@/features/invoices/components/AddPropertyModal";
import { Property } from "@/features/invoices/types";
import { DateTimePicker } from "@/shared/components/DateTimePicker";
import { useEffect, useState, useCallback } from "react";
import { useJsApiLoader } from "@react-google-maps/api";

const GOOGLE_MAPS_LIBRARIES: ('places' | 'drawing')[] = ['places', 'drawing'];
import { CalendarUI } from "@/features/invoices/components/Calendar";

type JobItem = { id?: string; name: string; quantity: string; price: string };
type JobExtra = { id?: string; name: string; quantity: string };
type VisitNote = { id: string; text: string };

const genNoteId = () => Date.now().toString(36) + Math.random().toString(36).substring(2, 7);

export default function AddJob({
  tenantId,
  showEventModal,
  setShowEventModal,
  selectedEvent,
  setSelectedEvent,
  onSave,
  editMode,
  visitId,
  showWeekends,
  workWeekDays = 5,
}: {
  tenantId: string,
  showEventModal: boolean;
  setShowEventModal: (v: boolean) => void;
  selectedEvent: CalendarEvent | null;
  setSelectedEvent: (e: CalendarEvent | null) => void;
  onSave: (data: any) => void;
  editMode?: 'job' | 'single-visit' | 'all-visits';
  visitId?: string;
  showWeekends: boolean;
  workWeekDays?: number;
}) {
  const services = useTenantSettingsStore(state => state.services);
  const tenantExtras = useTenantSettingsStore(state => state.extras);
  const jobSettings = useTenantSettingsStore(state => state.jobSettings);
  const show = (flag: string | number | null | undefined) => flag !== 'No';
  const tenantItems = useTenantSettingsStore(state => state.items);
  const tenantKeys = useTenantSettingsStore(state => state.keys);
  const [keyDropdownOpen, setKeyDropdownOpen] = useState(false);
  const [keySearch, setKeySearch] = useState('');
  const [keyDropdownRect, setKeyDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const [itemDropdownOpen, setItemDropdownOpen] = useState<number | null>(null);
  const [itemSearch, setItemSearch] = useState<Record<number, string>>({});
  const [itemDropdownRect, setItemDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const [extraDropdownOpen, setExtraDropdownOpen] = useState<number | null>(null);
  const [extraSearch, setExtraSearch] = useState<Record<number, string>>({});
  const [extraDropdownRect, setExtraDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);

  const [eventForm, setEventForm] = useState({
    jobType: "",
    time: "",
    duration: "",
    description: "",
    contactId: "",
    propertyId: "",
    priority: "medium" as "low" | "medium" | "high",
    date: new Date(),
    datetime: new Date(),
    
    // Fixed Price section
    fixedPrice: "",
    keyLabel: "No Key",
    assignTo: "Unassigned",
    subContractorId: "",
    confirmStatus: "Confirmed",
    fixedPriceEnabled: false,
    
    // 👈 NEW Repeat fields ONLY (remove old ones)
    repeatEnabled: false,
    repeatType: "daily" as "daily" | "weekly" | "monthly" | "seasonal",
    repeatInterval: 1,
    repeatDays: [] as string[],
    repeatDayOfMonth: 1,
    repeatPosition: "first" as "first" | "second" | "last",
    repeatEnds: "never" as "never" | "after" | "by",
    repeatEndsAfter: 10,
    repeatEndsBy: "",
    repeatSeasons: [{ interval: 1, days: [] as string[], months: [] as string[] }] as { interval: number; days: string[]; months: string[] }[],
    
    autofillEnabled: false,
    items: [{ name: "", quantity: "", price: "" }] as JobItem[],
    extras: [{ name: "", quantity: "" }] as JobExtra[],

    // New fields
    tentativeDate: "",
    callEnabled: "No",
    callBefore: "1 hour before",
    callNumber: "",
    mustDone: "No",
    alertEnabled: "No",
    alertBefore: "1 hour before",
    alertThrough: "Via Email",
    thisVisitNotes: [] as VisitNote[],
    everyVisitNotes: [] as VisitNote[],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  // Job Photos state
  const [jobPhotos, setJobPhotos] = useState<File[]>([]);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);

  // Saved general job photos from DB (edit mode, noteId === null)
  const [savedJobPhotos, setSavedJobPhotos] = useState<{ id: string; url: string }[]>([]);

  // Saved note photos from DB (for edit mode): noteId → [{id, url}]
  const [savedPhotosByNoteId, setSavedPhotosByNoteId] = useState<Record<string, { id: string; url: string }[]>>({});

  // Autofill state
  const [autofillLoading, setAutofillLoading] = useState(false);

  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const { isLoaded: googleMapsLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries: GOOGLE_MAPS_LIBRARIES,
  });
  const [submitting, setSubmitting] = useState(false);

  // Teams state for "Who will do the quote?" dropdown
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [subcontractors, setSubcontractors] = useState<{ id: string; name: string }[]>([]);
  const weekDays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].slice(0, workWeekDays);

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
          // Auto-select "Unassigned" team for new events
          if (!selectedEvent?.jobId) {
            const unassigned = (data || []).find((t: { id: string; name: string }) => t.name === 'Unassigned');
            if (unassigned) {
              setEventForm(prev => ({ ...prev, assignTo: unassigned.id }));
            }
          }
        }
      } catch (error) {
        console.error("Error fetching teams:", error);
      }
    };
    fetchTeams();
  }, [tenantId]);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!tenantId) return;
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/users/tenant/${tenantId}/list`);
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

  // Format helpers (unchanged)
  const formatDateTimeForInput = (date: Date) => {
    const sydneyDate = new Date(date.toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
    const minutes = sydneyDate.getMinutes();
    const roundedMinutes = minutes < 15 ? 0 : minutes < 45 ? 30 : 0;
    const hourAdjustment = minutes >= 45 ? 1 : 0;

    sydneyDate.setMinutes(roundedMinutes);
    sydneyDate.setHours(sydneyDate.getHours() + hourAdjustment);
    sydneyDate.setSeconds(0);
    sydneyDate.setMilliseconds(0);

    const year = sydneyDate.getFullYear();
    const month = String(sydneyDate.getMonth() + 1).padStart(2, "0");
    const day = String(sydneyDate.getDate()).padStart(2, "0");
    const hours = String(sydneyDate.getHours()).padStart(2, "0");
    const formattedMinutes = String(sydneyDate.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${formattedMinutes}`;
  };

  const formatTimeForDisplay = (date: Date) => {
    return date.toLocaleTimeString("en-AU", {
      timeZone: "Australia/Sydney",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Update form when selectedEvent changes (unchanged + new fields)
//   useEffect(() => {
//     if (selectedEvent) {
//       let eventDateTime = new Date(selectedEvent.date.toLocaleString("en-US", { timeZone: "Australia/Sydney" }));

//       if (selectedEvent.time) {
//         const timeStr = selectedEvent.time;
//         const [time, period] = timeStr.split(" ");
//         const [hours, minutes] = time.split(":");
//         let hour24 = parseInt(hours);

//         if (period && period.toUpperCase() === "PM" && hour24 !== 12) {
//           hour24 += 12;
//         } else if (period && period.toUpperCase() === "AM" && hour24 === 12) {
//           hour24 = 0;
//         }

//         eventDateTime = new Date(selectedEvent.date);
//         eventDateTime.setHours(hour24, parseInt(minutes) || 0, 0, 0);
//       }

//       setEventForm({
//         location: selectedEvent.location || "",
//         jobType: selectedEvent.status || "",
//         status: selectedEvent.status || "",
//         time: selectedEvent.time || "",
//         duration: selectedEvent.duration || "",
//         description: selectedEvent.description || "",
//         contactId: contactId || "",
//         propertyId: propertyId || "",
//         priority: (selectedEvent.priority || "medium") as "low" | "medium" | "high",
//         date: selectedEvent.date || new Date(),
//         datetime: eventDateTime,
        
//         // New fields with defaults
//         fixedPrice: "",
//         keyLabel: "No Key",
//         assignTo: "Unassigned",
//         confirmStatus: "Confirmed",
//         fixedPriceEnabled: false,
//         repeatEnabled: false,
//         repeatType: "daily" as "daily" | "weekly" | "monthly",
//         repeatInterval: 1,
//         repeatDays: [] as string[],
//         repeatDayOfMonth: 1,
//         repeatPosition: "first" as "first" | "second" | "last",
//         repeatEnds: "never" as "never" | "after" | "by",
//         repeatEndsAfter: 10,
//         repeatEndsBy: "",
//         autofillEnabled: false,
//         items: [{ name: "", amount: "", price: "" }],
//       });
//       setErrors({});
//     } else {
//       const sydneyNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
//       const minutes = sydneyNow.getMinutes();
//       const roundedMinutes = minutes < 15 ? 0 : minutes < 45 ? 30 : 0;
//       const hourAdjustment = minutes >= 45 ? 1 : 0;

//       sydneyNow.setMinutes(roundedMinutes);
//       sydneyNow.setHours(sydneyNow.getHours() + hourAdjustment);
//       sydneyNow.setSeconds(0);
//       sydneyNow.setMilliseconds(0);

//       setEventForm({
//             location: "",
//             jobType: "",
//             status: "",
//             time: "",
//             duration: "",
//             description: "",
//             contactId: "",
//             propertyId: "",
//             priority: "medium",
//             date: sydneyNow,
//             datetime: sydneyNow,
            
//             // Fixed Price section
//             fixedPrice: "",
//             keyLabel: "No Key",
//             assignTo: "Unassigned",
//             confirmStatus: "Confirmed",
//             fixedPriceEnabled: false,
            
//             // 👈 Updated Repeat fields (matches new repeat section)
//             repeatEnabled: false,
//             repeatType: "daily" as "daily" | "weekly" | "monthly",
//             repeatInterval: 1,
//             repeatDays: [] as string[],
//             repeatDayOfMonth: 1,
//             repeatPosition: "first" as "first" | "second" | "last",
//             repeatEnds: "never" as "never" | "after" | "by",
//             repeatEndsAfter: 10,
//             repeatEndsBy: "",
            
//             autofillEnabled: false,
//             items: [{ name: "", amount: "", price: "" }],
//             });
//       setErrors({});
//     }
//   }, [selectedEvent]);

  useEffect(() => {
    const loadForEdit = async () => {
        if (!selectedEvent?.jobId) return;          // create mode

        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
            const res = await fetch(`${apiUrl}/jobs/calendar-job/${selectedEvent.jobId}`);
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

            const visit = selectedEvent.visitId
                ? data.visits.find((v: any) => v.id === selectedEvent.visitId)
                : data.visits[0];

            const datetime = visit ? new Date(visit.startsAt) : new Date();

            setSelectedProperty(
                data.property ? data.property : null,
            );
            console.log("visit")
            console.log(visit)
            // visit.jobData holds visit-level overrides saved by "this visit only" updates.
            // Always prefer visit-level values over job-level defaults.
            const vd: any = visit?.jobData || {};

            setEventForm({
                jobType: vd.jobType || data.jobType || '',
                time: formatTimeForDisplay(datetime),
                duration: visit?.durationMinutes
                ? `${visit.durationMinutes} min`
                : eventForm.duration,
                description: vd.description || data.description || '',
                contactId: data.contact?.id || '',
                propertyId: data.property?.id || '',
                priority: ((vd.priority || data.priority || 'medium')) as 'low' | 'medium' | 'high',
                date: datetime,
                datetime,

                fixedPrice: vd.fixedPrice ? String(vd.fixedPrice) : data.fixedPrice ? String(data.fixedPrice) : '',
                keyLabel: vd.keyLabel || data.keyLabel || 'No Key',
                assignTo: visit?.teamId || vd.assignTo || data.assignTo || 'Unassigned',
                subContractorId: visit?.userId || '',
                confirmStatus: vd.confirmStatus || data.confirmStatus || 'Confirmed',
                fixedPriceEnabled: vd.fixedPriceEnabled !== undefined ? !!vd.fixedPriceEnabled : !!data.fixedPriceInclGst,

                repeatEnabled: !!visit?.repeatEnabled,
                repeatType: (visit?.repeatType || 'daily') as 'daily' | 'weekly' | 'monthly' | 'seasonal',
                repeatInterval: visit?.repeatInterval || 1,
                repeatDays: visit?.repeatDays || [],
                repeatDayOfMonth: visit?.repeatDayOfMonth || 1,
                repeatPosition: (visit?.repeatPosition || 'first') as 'first' | 'second' | 'last',
                repeatEnds: (visit?.repeatEnds || 'never') as 'never' | 'after' | 'by',
                repeatEndsAfter: visit?.repeatEndsAfter || 10,
                repeatEndsBy: visit?.repeatEndsBy
                ? new Date(visit.repeatEndsBy).toISOString().slice(0, 10)
                : '',
                repeatSeasons: visit?.repeatSeasons || [{ interval: 1, days: [], months: [] }],

                autofillEnabled: false,
                items: (visit?.jobItems || []).map((it: any) => ({
                    id: it.id,
                    name: it.title,
                    quantity: it.quantity ? String(it.quantity) : '',
                    price: it.unitPrice ? String(it.unitPrice) : '',
                })) as JobItem[],
                extras: (visit?.jobExtras || []).map((ex: any) => ({
                    id: ex.id,
                    name: ex.name || '',
                    quantity: ex.qty ? String(ex.qty) : '',
                })) as JobExtra[],

                tentativeDate: vd.tentativeDate || data.tentativeDate || '',
                callEnabled: vd.callEnabled || data.callEnabled || 'No',
                callBefore: vd.callBefore || data.callBefore || '1 hour before',
                callNumber: vd.callNumber || data.callNumber || '',
                mustDone: vd.mustDone || data.mustDone || 'No',
                alertEnabled: vd.alertEnabled || data.alertEnabled || 'No',
                alertBefore: vd.alertBefore || data.alertBefore || '1 hour before',
                alertThrough: vd.alertThrough || data.alertThrough || 'Via Email',
                thisVisitNotes: ((visit?.visitNotes || []) as any[])
                    .filter((n: any) => n.noteType === 'thisVisit')
                    .map((n: any) => ({ id: n.id, text: n.text })) as VisitNote[],
                everyVisitNotes: ((visit?.visitNotes || []) as any[])
                    .filter((n: any) => n.noteType === 'everyVisit' || n.noteType === 'jobNote')
                    .map((n: any) => ({ id: n.id, text: n.text })) as VisitNote[],
            });

            // Load existing note photos from DB
            const savedPhotos: Record<string, { id: string; url: string }[]> = {};
            for (const n of (visit?.visitNotes || []) as any[]) {
                if (n.photos?.length) {
                    savedPhotos[n.id] = n.photos.map((p: any) => ({
                        id: p.id,
                        url: p.path.startsWith('http') ? p.path : `${apiUrl}${p.path}`,
                    }));
                }
            }
            setSavedPhotosByNoteId(savedPhotos);

            // Load existing general job photos (not tied to a note)
            try {
                const photoRes = await fetch(`${apiUrl}/jobs/${selectedEvent.jobId}/photos`);
                if (photoRes.ok) {
                    const allPhotos: any[] = await photoRes.json();
                    const generalPhotos = allPhotos
                        .filter((p: any) => !p.noteId)
                        .map((p: any) => ({
                            id: p.id,
                            url: p.path.startsWith('http') ? p.path : `${apiUrl}${p.path}`,
                        }));
                    setSavedJobPhotos(generalPhotos);
                }
            } catch {
                // non-fatal
            }

            setErrors({});
        } catch (err) {
            console.error('Failed to load job for edit:', err);
        }
    };

    if (selectedEvent && selectedEvent.jobId) {
        loadForEdit();
    } else if (selectedEvent && !selectedEvent.jobId) {
        // Create mode: use the calendar slot date/time as default
        let eventDateTime = new Date(selectedEvent.date);

        // If time is provided, parse and apply it
        if (selectedEvent.time) {
            const timeStr = selectedEvent.time;
            const [time, period] = timeStr.split(" ");
            const [hours, minutes] = time.split(":");
            let hour24 = parseInt(hours);

            if (period && period.toUpperCase() === "PM" && hour24 !== 12) {
                hour24 += 12;
            } else if (period && period.toUpperCase() === "AM" && hour24 === 12) {
                hour24 = 0;
            }

            eventDateTime.setHours(hour24, parseInt(minutes) || 0, 0, 0);
        }

        setEventForm(prev => ({
            ...prev,
            date: eventDateTime,
            datetime: eventDateTime,
            time: selectedEvent.time || formatTimeForDisplay(eventDateTime),
        }));
    }
    }, [selectedEvent]);

  useEffect(() => {
    if (showEventModal && !selectedEvent?.jobId) {
      const def = jobSettings?.defaultJobLengthMinutes ?? 35;
      setEventForm(prev =>
        !prev.duration.trim() ? { ...prev, duration: `${def} min` } : prev
      );
    }
  }, [showEventModal, selectedEvent?.jobId, jobSettings?.defaultJobLengthMinutes]);

  // Validation
  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!eventForm.propertyId) newErrors.propertyId = "Property is required";
    if (!eventForm.jobType.trim()) newErrors.jobType = "Job type is required";
    if (!eventForm.datetime) newErrors.datetime = "Date & time is required";
    if (!eventForm.duration.trim()) newErrors.duration = "Duration is required";
    // if (!eventForm.assignTo || eventForm.assignTo === "Unassigned") newErrors.assignTo = "Assign to is required";
    if (!eventForm.confirmStatus.trim()) newErrors.confirmStatus = "Confirm date is required";
    if (eventForm.fixedPriceEnabled && !eventForm.keyLabel.trim()) newErrors.keyLabel = "Key is required";
    if (eventForm.callNumber && !/^04\d{2}\s?\d{3}\s?\d{3}$/.test(eventForm.callNumber.trim())) {
      newErrors.callNumber = "Call number must start with 04 (e.g. 0491 570 159)";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [eventForm]);

  // Items handlers
  const addItem = () => {
    setEventForm(prev => ({
      ...prev,
      items: [...prev.items, { name: "", quantity: "", price: "" }],
    }));
  };

  const updateItem = (index: number, field: keyof JobItem, value: string) => {
    setEventForm(prev => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }));
  };

  const removeItem = (index: number) => {
    setEventForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // Extras handlers
  const addExtra = () => {
    setEventForm(prev => ({
      ...prev,
      extras: [...prev.extras, { name: "", quantity: "" }],
    }));
  };

  const updateExtra = (index: number, field: keyof JobExtra, value: string) => {
    setEventForm(prev => ({
      ...prev,
      extras: prev.extras.map((extra, i) => (i === index ? { ...extra, [field]: value } : extra)),
    }));
  };

  const removeExtra = (index: number) => {
    setEventForm(prev => ({
      ...prev,
      extras: prev.extras.filter((_, i) => i !== index),
    }));
  };

  // Per-note pending photos: noteId -> File[]
  const [pendingPhotosByNoteId, setPendingPhotosByNoteId] = useState<Record<string, File[]>>({});

  const addNotePhoto = (noteId: string, files: FileList | null) => {
    if (!files) return;
    setPendingPhotosByNoteId(prev => ({
      ...prev,
      [noteId]: [...(prev[noteId] || []), ...Array.from(files)],
    }));
  };
  const removeNotePhoto = (noteId: string, index: number) => {
    setPendingPhotosByNoteId(prev => ({
      ...prev,
      [noteId]: (prev[noteId] || []).filter((_, i) => i !== index),
    }));
  };

  const removeSavedNotePhoto = async (noteId: string, photoId: string, jobId: string) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    try {
      await fetch(`${apiUrl}/jobs/${jobId}/photos/${photoId}`, { method: 'DELETE' });
      setSavedPhotosByNoteId(prev => ({
        ...prev,
        [noteId]: (prev[noteId] || []).filter(p => p.id !== photoId),
      }));
    } catch (err) {
      console.error('Failed to delete note photo:', err);
    }
  };

  const removeSavedJobPhoto = async (photoId: string, jobId: string) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    try {
      await fetch(`${apiUrl}/jobs/${jobId}/photos/${photoId}`, { method: 'DELETE' });
      setSavedJobPhotos(prev => prev.filter(p => p.id !== photoId));
    } catch (err) {
      console.error('Failed to delete job photo:', err);
    }
  };

  // Notes handlers
  const addEveryVisitNote = () => {
    setEventForm(prev => ({ ...prev, everyVisitNotes: [...prev.everyVisitNotes, { id: genNoteId(), text: '' }] }));
  };
  const updateEveryVisitNote = (index: number, text: string) => {
    setEventForm(prev => ({
      ...prev,
      everyVisitNotes: prev.everyVisitNotes.map((n, i) => (i === index ? { ...n, text } : n)),
    }));
  };
  const removeEveryVisitNote = (index: number) => {
    const note = eventForm.everyVisitNotes[index];
    setPendingPhotosByNoteId(prev => { const next = { ...prev }; delete next[note.id]; return next; });
    setEventForm(prev => ({
      ...prev,
      everyVisitNotes: prev.everyVisitNotes.filter((_, i) => i !== index),
    }));
  };

  const addThisVisitNote = () => {
    setEventForm(prev => ({ ...prev, thisVisitNotes: [...prev.thisVisitNotes, { id: genNoteId(), text: '' }] }));
  };
  const updateThisVisitNote = (index: number, text: string) => {
    setEventForm(prev => ({
      ...prev,
      thisVisitNotes: prev.thisVisitNotes.map((n, i) => (i === index ? { ...n, text } : n)),
    }));
  };
  const removeThisVisitNote = (index: number) => {
    const note = eventForm.thisVisitNotes[index];
    setPendingPhotosByNoteId(prev => { const next = { ...prev }; delete next[note.id]; return next; });
    setEventForm(prev => ({
      ...prev,
      thisVisitNotes: prev.thisVisitNotes.filter((_, i) => i !== index),
    }));
  };

  // Job photo handlers
  const onPickJobPhotos = (picked: FileList | null) => {
    if (!picked) return;
    setJobPhotos(prev => [...prev, ...Array.from(picked)]);
  };

  const onDropJobPhotos: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    onPickJobPhotos(e.dataTransfer.files);
  };

  const onDragOverJobPhotos: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
  };

  const removeJobPhoto = (index: number) => {
    setJobPhotos(prev => prev.filter((_, i) => i !== index));
  };

  // Generate preview URLs for job photos
  useEffect(() => {
    const urls = jobPhotos.map(file => URL.createObjectURL(file));
    setPhotoPreviewUrls(urls);
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [jobPhotos]);

  // Auto-populate keyLabel when property changes
  useEffect(() => {
    const matched = tenantKeys.find(k => k.propertyId === eventForm.propertyId);
    setEventForm(prev => ({ ...prev, keyLabel: matched ? matched.key : '' }));
  }, [eventForm.propertyId, tenantKeys]);

  // Toggle handlers
  const toggleFixedPrice = () => {
    setEventForm(prev => ({ ...prev, fixedPriceEnabled: !prev.fixedPriceEnabled }));
  };

  const toggleRepeat = () => {
    setEventForm(prev => ({ ...prev, repeatEnabled: !prev.repeatEnabled }));
  };

const updateRepeatField = (field: string, value: any) => {
  setEventForm(prev => ({
    ...prev,
    [field]: value
  }));
};

  const toggleAutofill = () => {
    setEventForm(prev => ({ ...prev, autofillEnabled: !prev.autofillEnabled }));
  };

  const runAutofill = async () => {
    if (!eventForm.propertyId || !eventForm.jobType) {
      alert('Please select a Property and Job Type before using Autofill.');
      return;
    }

    try {
      setAutofillLoading(true);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(
        `${apiUrl}/jobs/autofill?propertyId=${encodeURIComponent(eventForm.propertyId)}&jobType=${encodeURIComponent(eventForm.jobType)}`
      );

      if (!res.ok) throw new Error('Failed to fetch autofill data');

      const data = await res.json();
      if (!data) {
        alert('No previous job found for this Property and Job Type.');
        return;
      }

      // Parse notes arrays (backward compat: string[] → VisitNote[])
      const parseNotes = (val: string): VisitNote[] => {
        try {
          const parsed = JSON.parse(val || '[]');
          const arr = Array.isArray(parsed) ? parsed : [val];
          return arr.map((n: any) => typeof n === 'string' ? { id: genNoteId(), text: n } : n);
        } catch {
          return val ? [{ id: genNoteId(), text: val }] : [];
        }
      };

      setEventForm(prev => ({
        ...prev,
        fixedPrice: data.fixedPrice || prev.fixedPrice,
        fixedPriceEnabled: true,
        keyLabel: data.keyLabel || prev.keyLabel,
        assignTo: data.assignTo || prev.assignTo,
        subContractorId: data.subContractorId ?? prev.subContractorId,
        confirmStatus: data.confirmStatus || prev.confirmStatus,
        mustDone: data.mustDone || prev.mustDone,
        callEnabled: data.callEnabled || prev.callEnabled,
        callBefore: data.callBefore || prev.callBefore,
        callNumber: data.callNumber || prev.callNumber,
        alertEnabled: data.alertEnabled || prev.alertEnabled,
        alertBefore: data.alertBefore || prev.alertBefore,
        alertThrough: data.alertThrough || prev.alertThrough,
        description: data.description || prev.description,
        priority: (data.priority || prev.priority) as 'low' | 'medium' | 'high',
        // duration: data.duration || prev.duration,
        everyVisitNotes: parseNotes(data.everyVisitNotes),
        // thisVisitNotes: parseNotes(data.thisVisitNotes),
        // items: data.items?.length ? data.items : prev.items,
        // extras: data.extras?.length ? data.extras : prev.extras,
        autofillEnabled: true
      }));
    } catch (err) {
      console.error('Autofill error:', err);
      alert('Failed to autofill. Please try again.');
    } finally {
      setAutofillLoading(false);
    }
  };

  // 👈 FIXED: Working save handler
//   const handleSaveEvent = useCallback(async () => {
//     if (!validateForm()) return;

//     const jobData = {
//       // Job data
//         address: eventForm.location,
//         jobType: eventForm.jobType,
//         datetime: eventForm.datetime,
//         duration: eventForm.duration,
//         contactId: eventForm.contactId,
//         propertyId: eventForm.propertyId,
//         description: eventForm.description,
//         priority: eventForm.priority,
//         keyLabel: eventForm.keyLabel,
//         assignTo: eventForm.assignTo,
//         confirmStatus: eventForm.confirmStatus,
//         fixedPrice: eventForm.fixedPrice,
//         fixedPriceEnabled: eventForm.fixedPriceEnabled,
        
//         // 👈 NEW Repeat fields (replace old ones)
//         repeatEnabled: eventForm.repeatEnabled,
//         repeatType: eventForm.repeatType,
//         repeatInterval: eventForm.repeatInterval,
//         repeatDays: eventForm.repeatDays,
//         repeatDayOfMonth: eventForm.repeatDayOfMonth,
//         repeatPosition: eventForm.repeatPosition,
//         repeatEnds: eventForm.repeatEnds,
//         repeatEndsAfter: eventForm.repeatEndsAfter,
//         repeatEndsBy: eventForm.repeatEndsBy,
        
//         autofillEnabled: eventForm.autofillEnabled,
//         items: eventForm.items,
//     };

//     // Call parent callback
//     // onSave?.(jobData);
//     const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
//     const payload =  {
//         tenantId,
//         ...jobData

//     }
//     console.log(payload)
//     const response = await fetch(`${apiUrl}/jobs`, {
//         method: 'POST',
//         headers: {
//             'Content-Type': 'application/json',
//         },
//         body: JSON.stringify(payload),
//     });

//     if (!response.ok) {
//         const errorData = await response.json();
//         throw new Error(errorData.message || 'Failed to add job');
//     }

//     const result = await response.json();
//     console.log("jobData")
//     console.log(jobData)

//     // Close modal
//     setShowEventModal(false);
//     setSelectedEvent(null);
//     onSave({})
//   }, [eventForm, validateForm, onSave, setShowEventModal, setSelectedEvent]);
const handleSaveEvent = useCallback(async (saveMode?: 'single-visit' | 'all-visits') => {
  if (!validateForm()) return;

  setSubmitError('');
  try {
    setSubmitting(true);
    const datetime = new Date(eventForm.datetime);
    const datetimeValue = datetime.toISOString();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const effectiveMode = saveMode || editMode;
    const defaultDuration = `${jobSettings?.defaultJobLengthMinutes ?? 35} min`;
    const durationVal = eventForm.duration.trim() || defaultDuration;

    // Build merged visitNotes array with clientId for photo linking
    const allVisitNotes = [
      ...eventForm.thisVisitNotes.map(n => ({ clientId: n.id, noteType: 'thisVisit', text: n.text })),
      ...eventForm.everyVisitNotes.map(n => ({ clientId: n.id, noteType: 'everyVisit', text: n.text })),
    ];

    // Helper to build FormData for a given set of scalar fields
    const buildFormData = (fields: Record<string, any>): FormData => {
      const fd = new FormData();
      for (const [key, val] of Object.entries(fields)) {
        if (val === null || val === undefined) continue;
        fd.append(key, String(val));
      }
      // Structured notes with clientIds (for photo linking after save)
      fd.append('visitNotes', JSON.stringify(allVisitNotes));
      // General job photos
      for (const f of jobPhotos) fd.append('photos', f);
      // Per-note photos: fieldname = notePhoto_{clientId}
      for (const [clientId, files] of Object.entries(pendingPhotosByNoteId)) {
        for (const f of files) fd.append(`notePhoto_${clientId}`, f);
      }
      return fd;
    };

    let url: string;
    let method: string;
    let fd: FormData;

    if (effectiveMode === 'single-visit' && visitId) {
      url = `${apiUrl}/jobs/visits/${visitId}`;
      method = 'PUT';
      fd = buildFormData({
        tenantId,
        jobId: selectedEvent?.jobId,
        jobType: eventForm.jobType,
        datetime: datetimeValue,
        duration: durationVal,
        propertyId: eventForm.propertyId,
        description: eventForm.description,
        priority: eventForm.priority,
        keyLabel: eventForm.keyLabel,
        assignTo: eventForm.assignTo,
        subContractorId: eventForm.subContractorId || undefined,
        confirmStatus: eventForm.confirmStatus,
        fixedPrice: eventForm.fixedPrice,
        fixedPriceEnabled: String(eventForm.fixedPriceEnabled),
        tentativeDate: eventForm.tentativeDate,
        callEnabled: eventForm.callEnabled,
        callBefore: eventForm.callBefore,
        callNumber: eventForm.callNumber,
        mustDone: eventForm.mustDone,
        alertEnabled: eventForm.alertEnabled,
        alertBefore: eventForm.alertBefore,
        alertThrough: eventForm.alertThrough,
      });
      fd.append('items', JSON.stringify(eventForm.items));
      fd.append('extras', JSON.stringify(eventForm.extras));
    } else if (effectiveMode === 'all-visits' && visitId) {
      url = `${apiUrl}/jobs/visits/${visitId}/update-all`;
      method = 'PUT';
      fd = buildFormData({
        tenantId,
        jobId: selectedEvent?.jobId,
        jobType: eventForm.jobType,
        datetime: datetimeValue,
        duration: durationVal,
        propertyId: eventForm.propertyId,
        description: eventForm.description,
        priority: eventForm.priority,
        keyLabel: eventForm.keyLabel,
        assignTo: eventForm.assignTo,
        subContractorId: eventForm.subContractorId || undefined,
        confirmStatus: eventForm.confirmStatus,
        fixedPrice: eventForm.fixedPrice,
        fixedPriceEnabled: String(eventForm.fixedPriceEnabled),
        tentativeDate: eventForm.tentativeDate,
        callEnabled: eventForm.callEnabled,
        callBefore: eventForm.callBefore,
        callNumber: eventForm.callNumber,
        mustDone: eventForm.mustDone,
        alertEnabled: eventForm.alertEnabled,
        alertBefore: eventForm.alertBefore,
        alertThrough: eventForm.alertThrough,
      });
      fd.append('items', JSON.stringify(eventForm.items));
      fd.append('extras', JSON.stringify(eventForm.extras));
    } else {
      // Regular job create/update
      const isEdit = !!selectedEvent?.jobId;
      url = isEdit
        ? `${apiUrl}/jobs/calendar-job/${selectedEvent!.jobId}`
        : `${apiUrl}/jobs`;
      method = isEdit ? 'PUT' : 'POST';
      fd = buildFormData({
        tenantId,
        jobType: eventForm.jobType,
        datetime: datetimeValue,
        duration: durationVal,
        contactId: eventForm.contactId || '',
        propertyId: eventForm.propertyId,
        description: eventForm.description,
        priority: eventForm.priority,
        keyLabel: eventForm.keyLabel,
        assignTo: eventForm.assignTo,
        subContractorId: eventForm.subContractorId || undefined,
        confirmStatus: eventForm.confirmStatus,
        fixedPrice: eventForm.fixedPrice,
        fixedPriceEnabled: String(eventForm.fixedPriceEnabled),
        repeatEnabled: String(eventForm.repeatEnabled),
        repeatType: eventForm.repeatType,
        repeatInterval: String(eventForm.repeatInterval),
        repeatDayOfMonth: String(eventForm.repeatDayOfMonth),
        repeatPosition: eventForm.repeatPosition,
        repeatEnds: eventForm.repeatEnds,
        repeatEndsAfter: String(eventForm.repeatEndsAfter),
        repeatEndsBy: eventForm.repeatEndsBy,
        tentativeDate: eventForm.tentativeDate,
        callEnabled: eventForm.callEnabled,
        callBefore: eventForm.callBefore,
        callNumber: eventForm.callNumber,
        mustDone: eventForm.mustDone,
        alertEnabled: eventForm.alertEnabled,
        alertBefore: eventForm.alertBefore,
        alertThrough: eventForm.alertThrough,
        showWeekends: String(showWeekends),
      });
      fd.append('items', JSON.stringify(eventForm.items));
      fd.append('extras', JSON.stringify(eventForm.extras));
      fd.append('repeatDays', JSON.stringify(eventForm.repeatDays));
      fd.append('repeatSeasons', JSON.stringify(eventForm.repeatSeasons));
    }

    const res = await fetch(url, { method, body: fd });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to save job');
    }

    const result = await res.json();
    console.log('Saved successfully:', result);

    setJobPhotos([]);
    setSavedJobPhotos([]);
    setPendingPhotosByNoteId({});
    setShowEventModal(false);
    setSelectedEvent(null);
    onSave(result);
  } catch (error) {
    console.error('Error saving:', error);
    setSubmitError(error instanceof Error ? error.message : 'Failed to save. Please try again.');
  } finally {
    setSubmitting(false);
  }
}, [eventForm, validateForm, selectedEvent, tenantId, onSave, setShowEventModal, setSelectedEvent, editMode, visitId, jobPhotos, pendingPhotosByNoteId, showWeekends]);

  if (!showEventModal) return null;

  return (
    <>

      <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full h-[85vh] overflow-y-auto shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b bg-gray-50">
            <h3 className="text-lg font-semibold text-gray-900">Item details</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowEventModal(false);
                setSelectedEvent(null);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="text-2xl">×</span>
            </Button>
          </div>

        <div className="p-4 space-y-4">
          {/* Property Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              {/* <label className="block text-sm font-medium text-gray-700">Property</label> */}
              {/* <label className="block text-sm font-medium text-gray-700"></label> */}
              <div className="w-full">
                <PropertySelect
                  tenantId={tenantId}
                  selectedContact={null}
                  value={selectedProperty}
                  onChange={(p: any) => {
                      setSelectedProperty(p);
                      const matchedKey = p ? tenantKeys.find((k: { propertyId: string; key: string }) => k.propertyId === p.id) : null;
                      setEventForm(prev => ({
                        ...prev,
                        propertyId: p?.id || '',
                        contactId: p?.contact?.id || '',
                        keyLabel: matchedKey ? matchedKey.key : '',
                      }));
                  }}
                />
                {errors.propertyId && <p className="text-xs text-red-600 mt-1">{errors.propertyId}</p>}
              </div>
              <button
                type="button"
                onClick={() => setShowPropertyModal(true)}
                className="w-full text-blue-500 text-sm hover:underline justify-end"
              >
                + Add New Property
              </button>
            </div>
            
            
          </div>
          {/* Basic Information Section */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Service <span className="text-red-500">*</span></label>
              <select
                value={eventForm.jobType}
                onChange={(e) => {
                  setEventForm(prev => ({ ...prev, jobType: e.target.value }));
                  setErrors(prev => ({ ...prev, jobType: "" }));
                }}
                className={`w-full px-2 py-1.5 border rounded-md text-sm focus:ring-blue-500 focus:border-blue-500 ${errors.jobType ? 'border-red-500' : 'border-gray-300'}`}
              >
                <option value="">Select job service</option>
                {services.map(s => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
              {errors.jobType && <p className="text-xs text-red-600 mt-1">{errors.jobType}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time <span className="text-red-500">*</span></label>
                <DateTimePicker
                    value={eventForm.datetime}
                    onChange={(date: any) =>
                      setEventForm({ ...eventForm, datetime: date,
                        date: date,
                        time: formatTimeForDisplay(date),
                      })
                    }
                />
              {errors.datetime && <p className="text-xs text-red-600 mt-1">{errors.datetime}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration <span className="text-red-500">*</span></label>
              <input
                type="text"
                maxLength={255}
                value={eventForm.duration}
                onChange={(e) => {
                  setEventForm(prev => ({ ...prev, duration: e.target.value }));
                  setErrors(prev => ({ ...prev, duration: "" }));
                }}
                placeholder="e.g., 35 min"
                className={`w-full px-2 py-1.5 border rounded-md text-sm focus:ring-blue-500 focus:border-blue-500 ${errors.duration ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.duration && <p className="text-xs text-red-600 mt-1">{errors.duration}</p>}
            </div>
          </div>

          

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={eventForm.description}
              onChange={(e) => setEventForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Job description and notes"
              rows={3}
              maxLength={500}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Hide repeat section when editing visits */}
          {!editMode || editMode === 'job' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-gray-700">Repeat Event</label>
                <button
                onClick={toggleRepeat}
                className={`relative w-10 h-5 rounded-full transition-all ${eventForm.repeatEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}
                >
                <span className={`block w-4 h-4 bg-white rounded-full shadow absolute top-0.5 transition-transform ${eventForm.repeatEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
            </div>

            {/* Repeat Options - Only show when enabled */}
            {eventForm.repeatEnabled && (
                <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                {/* Row 1: Type + Interval */}
                <div className="grid grid-cols-5 gap-3">
                    {/* Repeat Type */}
                    <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
                    <select
                        value={eventForm.repeatType}
                        onChange={(e) => updateRepeatField("repeatType", e.target.value as "daily" | "weekly" | "monthly" | "seasonal")}
                        className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs focus:ring-1 focus:ring-blue-500"
                    >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="seasonal">Seasonal</option>
                    </select>
                    </div>

                    {/* Interval */}
                    <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Every</label>
                    <select
                        value={eventForm.repeatInterval}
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

                    {/* Days (Weekly only) */}
                    <div className={eventForm.repeatType === "weekly" ? "block" : "hidden"}>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Days</label>
                    <div className="flex flex-wrap gap-1">
                        {weekDays.map(day => (
                        <label key={day} className="text-xs cursor-pointer">
                            <input
                            type="checkbox"
                            checked={eventForm.repeatDays.includes(day)}
                            onChange={(e) => {
                                const newDays = e.target.checked
                                ? [...eventForm.repeatDays, day]
                                : eventForm.repeatDays.filter(d => d !== day);
                                updateRepeatField("repeatDays", newDays);
                            }}
                            className="mr-1"
                            />
                            {day.toUpperCase()}
                        </label>
                        ))}
                    </div>
                    </div>

                    {/* Day of Month (Monthly only) */}
                    <div className={eventForm.repeatType === "monthly" ? "block" : "hidden"}>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Day</label>
                    <select
                        value={eventForm.repeatDayOfMonth}
                        onChange={(e) => updateRepeatField("repeatDayOfMonth", parseInt(e.target.value))}
                        className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                    >
                        {[1, 15, "last"].map(day => (
                        <option key={day} value={day}>{day === "last" ? "Last" : day}</option>
                        ))}
                    </select>
                    </div>

                    {/* Preview */}
                    <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Preview</label>
                    <div className="text-xs text-gray-600 bg-white p-2 rounded border">
                        {(() => {
                        const type = eventForm.repeatType;
                        const interval = eventForm.repeatInterval;
                        const days = eventForm.repeatDays.join(", ") || "Mon";
                        if (type === 'seasonal') {
                            return eventForm.repeatSeasons.map((s, i) =>
                                `S${i + 1}: every ${s.interval} wk(s) on ${s.days.join(", ") || "—"} during ${s.months.join(", ") || "—"}`
                            ).join(" | ");
                        }
                        return `${type} every ${interval} ${type}${interval > 1 ? 's' : ''}${type === 'weekly' ? ` (${days})` : ''}`;
                        })()}
                    </div>
                    </div>
                </div>

                {/* Seasonal Options */}
                {eventForm.repeatType === "seasonal" && (
                    <div className="space-y-3">
                    {eventForm.repeatSeasons.map((season, idx) => (
                        <div key={idx} className="border border-blue-100 bg-blue-50 rounded-md p-3 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-blue-700">Season {idx + 1}</span>
                            {idx > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                const next = eventForm.repeatSeasons.filter((_, i) => i !== idx);
                                updateRepeatField("repeatSeasons", next);
                                }}
                                className="text-xs text-red-500 hover:text-red-700"
                            >
                                Remove
                            </button>
                            )}
                        </div>

                        {/* Repeat every N weeks on days */}
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                            Repeat every
                            <input
                                type="number"
                                min={1}
                                value={season.interval}
                                onChange={(e) => {
                                const next = eventForm.repeatSeasons.map((s, i) =>
                                    i === idx ? { ...s, interval: parseInt(e.target.value) || 1 } : s
                                );
                                updateRepeatField("repeatSeasons", next);
                                }}
                                className="mx-1 w-12 px-1 py-0.5 border border-gray-300 rounded text-xs text-center"
                            />
                            weeks on
                            </label>
                            <div className="flex flex-wrap gap-2 mt-1">
                            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => {
                                const val = day.toLowerCase();
                                const checked = season.days.includes(val);
                                return (
                                <label key={val} className="flex items-center gap-1 text-xs cursor-pointer">
                                    <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                        const newDays = e.target.checked
                                        ? [...season.days, val]
                                        : season.days.filter((d: string) => d !== val);
                                        const next = eventForm.repeatSeasons.map((s, i) =>
                                        i === idx ? { ...s, days: newDays } : s
                                        );
                                        updateRepeatField("repeatSeasons", next);
                                    }}
                                    className="rounded"
                                    />
                                    {day}
                                </label>
                                );
                            })}
                            </div>
                        </div>

                        {/* During the months */}
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">During the months</label>
                            <div className="flex flex-wrap gap-2">
                            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((month) => {
                                const checked = season.months.includes(month);
                                return (
                                <label key={month} className="flex items-center gap-1 text-xs cursor-pointer">
                                    <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                        const newMonths = e.target.checked
                                        ? [...season.months, month]
                                        : season.months.filter((m: string) => m !== month);
                                        const next = eventForm.repeatSeasons.map((s, i) =>
                                        i === idx ? { ...s, months: newMonths } : s
                                        );
                                        updateRepeatField("repeatSeasons", next);
                                    }}
                                    className="rounded"
                                    />
                                    {month}
                                </label>
                                );
                            })}
                            </div>
                        </div>
                        </div>
                    ))}

                    {/* Add Season button */}
                    <button
                        type="button"
                        onClick={() => updateRepeatField("repeatSeasons", [
                        ...eventForm.repeatSeasons,
                        { interval: 1, days: [], months: [] },
                        ])}
                        className="text-xs text-blue-500 hover:text-blue-800 border border-blue-300 rounded px-3 py-1"
                    >
                        + Add Season
                    </button>
                    </div>
                )}

                {/* Row 2: Stop Condition */}
                <div className="grid grid-cols-3 gap-3">
                    <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Ends</label>
                    <select
                        value={eventForm.repeatEnds}
                        onChange={(e) => updateRepeatField("repeatEnds", e.target.value as "never" | "after" | "by")}
                        className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                    >
                        <option value="never">Never</option>
                        <option value="after">After</option>
                        <option value="by">By date</option>
                    </select>
                    </div>

                    {/* Ends After */}
                    <div className={eventForm.repeatEnds === "after" ? "block" : "hidden"}>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Occurrences</label>
                    <input
                        type="number"
                        min={1}
                        value={eventForm.repeatEndsAfter}
                        onChange={(e) => updateRepeatField("repeatEndsAfter", parseInt(e.target.value) || 1)}
                        className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                    />
                    </div>

                    {/* Ends By */}
                    <div className={eventForm.repeatEnds === "by" ? "block" : "hidden"}>
                    {/* <label className="block text-xs font-medium text-gray-700 mb-1">Date</label> */}
                    {/* <input
                        type="date"
                        value={eventForm.repeatEndsBy}
                        onChange={(e) => updateRepeatField("repeatEndsBy", e.target.value)}
                        className="w-full px-2 py-2 border border-gray-300 rounded-md text-xs"
                    /> */}
                    <CalendarUI label="Date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => {updateRepeatField("repeatEndsBy", date); console.log(date)}} />
                    </div>
                </div>
                </div>
            )}
            </div>
          ) : null}

          {/* Rest of form (Fixed Price, Files, Items) - all wired up similarly */}
          <div className="grid grid-cols-1 gap-6">
            {/* Left: Autofill + Fixed Price - all fields connected */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-3">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Autofill details from matching Address and Job Type</h4>
                  <button onClick={toggleAutofill} className={`relative w-10 h-5 rounded-full ${eventForm.autofillEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}>
                    <span className={`block w-4 h-4 bg-white rounded-full shadow absolute top-0.5 ${eventForm.autofillEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                  <button
                    type="button"
                    onClick={runAutofill}
                    disabled={autofillLoading}
                    className="text-blue-500 text-sm hover:underline disabled:opacity-50"
                  >
                    {autofillLoading ? 'Loading...' : 'Start Autofill'}
                  </button>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-start mb-3">
                  <h4 className="font-medium text-gray-900 text-sm">Fixed Price (incl GST)</h4>
                  <button onClick={toggleFixedPrice} className={`ml-5 relative w-10 h-5 rounded-full ${eventForm.fixedPriceEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}>
                    <span className={`block w-4 h-4 bg-white rounded-full shadow absolute top-0.5 ${eventForm.fixedPriceEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                
                  <>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      {eventForm.fixedPriceEnabled && (
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">$</label>
                        <input
                          type="text"
                          maxLength={255}
                          value={eventForm.fixedPrice}
                          onChange={(e) => setEventForm(prev => ({ ...prev, fixedPrice: e.target.value }))}
                          placeholder="$0.00"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        />
                      </div>
                      )}
                      {show(jobSettings?.showKey) && (
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Key</label>
                        <input
                          type="text"
                          value={eventForm.keyLabel}
                          onChange={(e) => setEventForm(prev => ({ ...prev, keyLabel: e.target.value }))}
                          placeholder="No key mapped to selected property"
                          className={`w-full px-2 py-1.5 border rounded-md text-sm focus:ring-blue-500 focus:border-blue-500 ${errors.keyLabel ? 'border-red-500' : 'border-gray-300'}`}
                        />
                        {errors.keyLabel && <p className="text-xs text-red-600 mt-1">{errors.keyLabel}</p>}
                      </div>
                      )}
                    </div>
                  </>
                  
                    {show(jobSettings?.showMustBeDone) && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Must be done at this time?</label>
                        <select
                          value={eventForm.mustDone}
                          onChange={(e) => setEventForm(prev => ({ ...prev, mustDone: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Sub Contractor</label>
                        <select
                          value={eventForm.subContractorId || ""}
                          onChange={(e) =>
                            setEventForm(prev => ({ ...prev, subContractorId: e.target.value }))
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
                        <label className="block text-xs text-gray-600 mb-1">Assign to <span className="text-red-500">*</span></label>
                        <select
                          value={eventForm.assignTo}
                          onChange={(e) => {
                            setEventForm(prev => ({ ...prev, assignTo: e.target.value }));
                            setErrors(prev => ({ ...prev, assignTo: "" }));
                          }}
                          className={`w-full px-2 py-1.5 border rounded-md text-sm ${errors.assignTo ? 'border-red-500' : 'border-gray-300'}`}
                        >
                          <option value="">Select Team</option>
                          {teams.map((team) => (
                            <option key={team.id} value={team.id}>
                              {team.name}
                            </option>
                          ))}
                        </select>
                        {errors.assignTo && <p className="text-xs text-red-600 mt-1">{errors.assignTo}</p>}
                      </div>
                      {show(jobSettings?.showConfirm) && (
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Confirm date? <span className="text-red-500">*</span></label>
                        <select
                          value={eventForm.confirmStatus}
                          onChange={(e) => {
                            setEventForm(prev => ({ ...prev, confirmStatus: e.target.value }));
                            setErrors(prev => ({ ...prev, confirmStatus: "" }));
                          }}
                          className={`w-full px-2 py-1.5 border rounded-md text-sm ${errors.confirmStatus ? 'border-red-500' : 'border-gray-300'}`}
                        >
                          <option value={'Confirmed'}>Confirmed</option>
                          <option value={'Tentative'}>Tentative</option>
                        </select>
                        {errors.confirmStatus && <p className="text-xs text-red-600 mt-1">{errors.confirmStatus}</p>}
                      </div>
                      )}
                      
                    </div>
                    {/* New fields from screenshot - added to fixedPriceEnabled section */}
                    {show(jobSettings?.showCall) && (
                    <div className="grid grid-cols-3 gap-3 mb-3 mt-3">


                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Call</label>
                        <select 
                          value={eventForm.callEnabled || 'No'} 
                          onChange={(e) => setEventForm(prev => ({ ...prev, callEnabled: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value={'No'}>No</option>
                          <option value={'Yes'}>Yes</option>
                        </select>
                      </div>
                      
                      {/* Call before dropdown */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Call before</label>
                        <select 
                          value={eventForm.callBefore || '1 hour before'} 
                          onChange={(e) => setEventForm(prev => ({ ...prev, callBefore: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="1 hour before">1 hour before</option>
                          <option value="1 day before">1 day before</option>
                        </select>
                      </div>

                      {/* Call number input */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Call number</label>
                        <input
                          type="tel"
                          maxLength={255}
                          value={eventForm.callNumber || ''}
                          onChange={(e) => {
                            setEventForm(prev => ({ ...prev, callNumber: e.target.value }));
                            setErrors(prev => ({ ...prev, callNumber: "" }));
                          }}
                          placeholder="0400 123 456"
                          className={`w-full px-2 py-1.5 border rounded-md text-sm focus:ring-blue-500 focus:border-blue-500 ${errors.callNumber ? 'border-red-500' : 'border-gray-300'}`}
                        />
                        {errors.callNumber && <p className="text-xs text-red-600 mt-1">{errors.callNumber}</p>}
                      </div>
                    </div>
                    )}
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      
                      
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Alert</label>
                        <select 
                          value={eventForm.alertEnabled || 'No'} 
                          onChange={(e) => setEventForm(prev => ({ ...prev, alertEnabled: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="No">No</option>
                          <option value="Yes">Yes</option>
                        </select>
                      </div>
                      
                      {/* Call before dropdown */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Alert Before</label>
                        <select 
                          value={eventForm.alertBefore || '1 hour before'} 
                          onChange={(e) => setEventForm(prev => ({ ...prev, alertBefore: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="1 hour before">1 hour before</option>
                          <option value="1 day before">1 day before</option>
                        </select>
                      </div>

                      {/* Call number input */}
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Alert through</label>
                        <select 
                          value={eventForm.alertThrough || 'Via Email'} 
                          onChange={(e) => setEventForm(prev => ({ ...prev, alertThrough: e.target.value }))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="Via Email">Via Email</option>
                          <option value="Via Phone">Via Phone</option>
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
                      {eventForm.everyVisitNotes.map((note, idx) => (
                        <div key={note.id} className="mb-2">
                          <div className="flex items-start gap-1">
                            <textarea
                              value={note.text}
                              onChange={(e) => updateEveryVisitNote(idx, e.target.value)}
                              placeholder={`Every visit note ${idx + 1}`}
                              rows={2}
                              maxLength={500}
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
                          {/* Per-note image attachment */}
                          <div className="mt-1 ml-0.5">
                            <label className="inline-flex items-center gap-1 text-xs text-blue-500 cursor-pointer hover:underline">
                              📎 Attach photos
                              <input type="file" multiple accept="image/*" className="hidden"
                                onChange={(e) => addNotePhoto(note.id, e.target.files)} />
                            </label>
                            {((savedPhotosByNoteId[note.id] || []).length > 0 || (pendingPhotosByNoteId[note.id] || []).length > 0) && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {(savedPhotosByNoteId[note.id] || []).map((p) => (
                                  <div key={p.id} className="relative w-12 h-12">
                                    <img src={p.url} alt="" className="w-12 h-12 object-cover rounded border border-gray-200" />
                                    <button type="button"
                                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center leading-none"
                                      onClick={() => removeSavedNotePhoto(note.id, p.id, selectedEvent?.jobId || '')}>×</button>
                                  </div>
                                ))}
                                {(pendingPhotosByNoteId[note.id] || []).map((f, i) => (
                                  <div key={`pending-${i}`} className="relative w-12 h-12">
                                    <img src={URL.createObjectURL(f)} alt="" className="w-12 h-12 object-cover rounded border border-gray-200" />
                                    <button type="button"
                                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center leading-none"
                                      onClick={() => removeNotePhoto(note.id, i)}>×</button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    )}



                 
              </div>
            </div>
            

            {/* Right: Upload + Items */}
            <div className="space-y-4">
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
                {eventForm.thisVisitNotes.map((note, idx) => (
                  <div key={note.id} className="mb-2">
                    <div className="flex items-start gap-1">
                      <textarea
                        value={note.text}
                        onChange={(e) => updateThisVisitNote(idx, e.target.value)}
                        placeholder={`This visit note ${idx + 1}`}
                        rows={2}
                        maxLength={500}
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
                    {/* Per-note image attachment */}
                    <div className="mt-1 ml-0.5">
                      <label className="inline-flex items-center gap-1 text-xs text-blue-500 cursor-pointer hover:underline">
                        📎 Attach photos
                        <input type="file" multiple accept="image/*" className="hidden"
                          onChange={(e) => addNotePhoto(note.id, e.target.files)} />
                      </label>
                      {((savedPhotosByNoteId[note.id] || []).length > 0 || (pendingPhotosByNoteId[note.id] || []).length > 0) && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(savedPhotosByNoteId[note.id] || []).map((p) => (
                            <div key={p.id} className="relative w-12 h-12">
                              <img src={p.url} alt="" className="w-12 h-12 object-cover rounded border border-gray-200" />
                              <button type="button"
                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center leading-none"
                                onClick={() => removeSavedNotePhoto(note.id, p.id, selectedEvent?.jobId || '')}>×</button>
                            </div>
                          ))}
                          {(pendingPhotosByNoteId[note.id] || []).map((f, i) => (
                            <div key={`pending-${i}`} className="relative w-12 h-12">
                              <img src={URL.createObjectURL(f)} alt="" className="w-12 h-12 object-cover rounded border border-gray-200" />
                              <button type="button"
                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center leading-none"
                                onClick={() => removeNotePhoto(note.id, i)}>×</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              )}
              <div>
                <div
                  onDrop={onDropJobPhotos}
                  onDragOver={onDragOverJobPhotos}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 cursor-pointer"
                >
                  <div className="text-2xl mb-2">🖼️</div>
                  <div className="text-sm text-gray-700">
                    Drag your file(s) or{" "}
                    <label className="text-blue-600 underline cursor-pointer">
                      browse
                      <input
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.svg,.zip"
                        className="hidden"
                        onChange={(e) => onPickJobPhotos(e.target.files)}
                      />
                    </label>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Max 10 MB files are allowed</div>
                </div>

                <div className="text-xs text-gray-500 mt-1">Only support .jpg, .png and .svg and zip files</div>

                {(savedJobPhotos.length > 0 || photoPreviewUrls.length > 0) && (
                  <div className="mt-2">
                    <div className="text-sm font-medium mb-1">Photo(s):</div>
                    <div className="flex gap-2 flex-wrap">
                      {savedJobPhotos.map((p) => (
                        <div key={p.id} className="relative">
                          <img src={p.url} alt="Job photo" className="w-24 h-24 object-cover rounded border" />
                          <button
                            type="button"
                            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                            onClick={() => selectedEvent?.jobId && removeSavedJobPhoto(p.id, selectedEvent.jobId)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {photoPreviewUrls.map((url, idx) => (
                        <div key={idx} className="relative">
                          <img src={url} alt={`Job photo ${idx + 1}`} className="w-24 h-24 object-cover rounded border" />
                          <button
                            type="button"
                            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                            onClick={() => removeJobPhoto(idx)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {show(jobSettings?.showItems) && (
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-medium text-gray-900 text-sm">Items</h4>
                  <button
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
                      <span>Quantity</span>
                      <span>Unit Price</span>
                    </div>
                  </div>
                  {eventForm.items.map((item, index) => (
                    <div key={item.id || index} className="p-3 grid grid-cols-3 gap-2">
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
                                    setEventForm(prev => ({
                                      ...prev,
                                      items: prev.items.map((it, i) => i === index ? { ...it, name: t.name, price: String(t.price) } : it),
                                    }));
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
                        type="number"
                        placeholder="Quantity"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, "quantity", e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                      />
                      <div className="flex items-center">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Unit Price"
                          value={item.price}
                          onChange={(e) => updateItem(index, "price", e.target.value)}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        />
                        <button
                          onClick={() => removeItem(index)}
                          className="ml-1 text-red-500 hover:text-red-700 text-sm"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              )}
              {/* Extras section */}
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
                  {eventForm.extras.map((extra, index) => (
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
                          type="number"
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
          </div>
          {/* Action Buttons */}
          <div className="flex gap-3 pt-3 border-t justify-end">
            {submitError && (
              <p className="w-full text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                {submitError}
              </p>
            )}
            <button
              onClick={() => {
                setShowEventModal(false);
                setSelectedEvent(null);
              }}
              className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            {selectedEvent?.jobId && visitId ? (
              <>
                <button
                  disabled={submitting}
                  onClick={() => handleSaveEvent('single-visit')}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Update Single Visit
                </button>
                <button
                disabled={submitting}
                  onClick={() => handleSaveEvent('all-visits')}
                  className="bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Update All Visits
                </button>
              </>
            ) : (
              <button
                disabled={submitting}
                onClick={() => handleSaveEvent()}
                className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
              >
                Save
              </button>
            )}
            {/* <button className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors flex-1">
              Delete
            </button> */}
          </div>
        </div>
      </div>

      <AddPropertyModal
        open={showPropertyModal}
        onClose={() => setShowPropertyModal(false)}
        tenantId={tenantId}
        onSuccess={(result) => {
          setSelectedProperty(result as Property);
          setEventForm(prev => ({
            ...prev,
            propertyId: result.id,
            contactId: result.contact?.id || ''
          }));
        }}
      />
    </div>
    </>
  );
}
