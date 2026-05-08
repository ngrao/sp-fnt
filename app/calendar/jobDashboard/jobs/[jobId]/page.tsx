/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import DashboardHeader from "../../components/DashboardHeader";
import BottomTabs from "../../components/BottomTabs";
import { API_BASE_URL } from "@/shared/lib/config/config";
import { AddressMap } from "../../components/AddressMap";
import { LeftSidebar } from "@/shared/components";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { PermissionData } from "@/shared/lib";
import { useUserStore } from "@/shared/store";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";

type JobDetailsDto = {
  id: string;
  propertyName: string;
  jobAddress: string;
  jobStatus: string;
  jobType: string;
  serviceType: string;
  jobNotes: string;
  description?: string;
  visitId?: string;
  latestVisit: null | { id: string; startsAt: string; endsAt: string; status: string; durationMinutes?: number };
  thisVisitOnlyNote: string | null;

  everyVisitNotes?: { key: string; label: string; checked: boolean }[];
  fieldNotes?: string;
  invoiceNotes?: string | null;
  nextOccurrenceNotes?: string | null;
  items?: { id?: string; name: string; quantity?: number; qty?: number; price?: number }[];
  extras?: { id?: string; name: string; qty: number }[];

  createdAt: string;
  updatedAt: string;
  status: string
};

function toHHMM(iso?: string | null) {
  if (!iso) return "00:00";
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function combineDateAndTime(baseIso: string | null | undefined, timeHHMM: string) {
  const base = baseIso ? new Date(baseIso) : new Date();
  const [hh, mm] = timeHHMM.split(":").map((x) => parseInt(x, 10));
  base.setHours(Number.isFinite(hh) ? hh : 0, Number.isFinite(mm) ? mm : 0, 0, 0);
  return base.toISOString();
}

type PhotoRecord = { id: string; path: string; noteId?: string | null; noteType?: string | null };

function NotePhotoSection({
  noteId, noteType, jobId, visitId, photos, onUploaded, onDeleted,
}: {
  noteId: string;
  noteType: "thisVisit" | "everyVisit";
  jobId: string;
  visitId: string | null;
  photos: PhotoRecord[];
  onUploaded: (photos: PhotoRecord[]) => void;
  onDeleted: (photoId: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length || !visitId) return;
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("photos", f);
      const params = new URLSearchParams({ noteType, noteId, visitId });
      const res = await fetch(`${API_BASE_URL}/jobs/${jobId}/photos?${params}`, { method: "POST", body: fd });
      if (res.ok) {
        const uploaded: PhotoRecord[] = await res.json();
        onUploaded(uploaded);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (photoId: string) => {
    await fetch(`${API_BASE_URL}/jobs/${jobId}/photos/${photoId}`, { method: "DELETE" });
    onDeleted(photoId);
  };

  const imgSrc = (path: string) =>
    path.startsWith("http") ? path : `${API_BASE_URL}${path}`;

  return (
    <div className="ml-0.5">
      <label className={`inline-flex items-center gap-1 text-[11px] text-blue-500 cursor-pointer hover:underline ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
        📎 {uploading ? "Uploading…" : "Attach photos"}
        <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFiles(e.target.files)} disabled={!visitId} />
      </label>
      {photos.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {photos.map((p) => (
            <div key={p.id} className="relative w-12 h-12 group">
              <img src={imgSrc(p.path)} alt="" className="w-12 h-12 object-cover rounded border border-gray-200" />
              <button
                type="button"
                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[10px] items-center justify-center leading-none hidden group-hover:flex"
                onClick={() => handleDelete(p.id)}
              >×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function JobDetailsPage() {
  const params = useParams<{ jobId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const jobId = params.jobId;
  const tenantId = searchParams.get("tenantId");
  const visitIdParam = searchParams.get("visitId");

  const { jobAppSettings, jobSettings, items: tenantItems, extras: tenantExtras } = useTenantSettingsStore();
  const showPhotos = (jobAppSettings?.autoHidePhotos as string) !== 'Yes';

  const getDefaultTimes = () => {
    const setMidnight = (jobAppSettings?.setDefaultTimesToMidnight as string) === 'Yes';
    const durationMins = (jobSettings?.defaultJobLengthMinutes as number) ?? 35;
    if (setMidnight) return { start: '00:00', end: '00:00' };
    const now = new Date();
    const start = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const endDate = new Date(now.getTime() + durationMins * 60 * 1000);
    const end = `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;
    return { start, end };
  };

  const [data, setData] = useState<JobDetailsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // editable form state
  const [startTime, setStartTime] = useState("00:00");
  const [endTime, setEndTime] = useState("00:00");
  const [notFinished, setNotFinished] = useState(false);
  const [invoiceRaised, setInvoiceRaised] = useState(false);
  const [generatingInvoice, setGeneratingInvoice] = useState(false);
  const [invoiceMsg, setInvoiceMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  type VisitNote = { id: string; text: string };
  type EveryNote = { id: string; key: string; label: string; checked: boolean };
  const genId = () => Date.now().toString(36) + Math.random().toString(36).substring(2, 7);

  // ✅ multi-notes (This visit only notes)
  const [thisVisitNotes, setThisVisitNotes] = useState<VisitNote[]>([{ id: genId(), text: "" }]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSidebarItem, setActiveSidebarItem] = useState("Jobs");
  const [userPermissions, setUserPermissions] = useState<PermissionData[]>([]);

  // Every visit notes (checkbox list)
  const [everyVisitNotes, setEveryVisitNotes] = useState<EveryNote[]>([
    { id: "gear", key: "gear", label: "Take cleaning gear", checked: false },
    { id: "inspect", key: "inspect", label: "Check over all work and fix any imperfections", checked: false },
  ]);

  // Photos indexed by noteId (null key = general visit photos)
  const [photosByNoteId, setPhotosByNoteId] = useState<Record<string, PhotoRecord[]>>({});

  const [fieldNotes, setFieldNotes] = useState("");
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [nextOccurrenceNotes, setNextOccurrenceNotes] = useState("");

  const [items, setItems] = useState<Array<{ id?: string; name: string; quantity?: number; qty?: number; price?: number }>>([]);
  const [extras, setExtras] = useState<Array<{ id?: string; name: string; qty: number }>>([]);
  const [currentVisitId, setCurrentVisitId] = useState<string | null>(null);

  // Item name dropdown
  const [itemDropdownOpen, setItemDropdownOpen] = useState<number | null>(null);
  const [itemSearch, setItemSearch] = useState<Record<number, string>>({});
  const [itemDropdownRect, setItemDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);

  // Extra name dropdown
  const [extraDropdownOpen, setExtraDropdownOpen] = useState<number | null>(null);
  const [extraSearch, setExtraSearch] = useState<Record<number, string>>({});
  const [extraDropdownRect, setExtraDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);

  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Fetch user permissions (unchanged)
  const user = useUserStore((state) => state.user);

  useEffect(() => {
    const fetchUserPermissions = async () => {
      try {
        if (!user?.id) {
          setUserPermissions([]);
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const userEndpoint = `${apiUrl}/users/${user.id}`;

        const response = await fetch(userEndpoint);

        if (!response.ok) throw new Error("Failed to fetch user");

        const userData = await response.json();

        if (userData.userTenants && userData.userTenants.length > 0) {
          const userTenant = userData.userTenants[0];

          if (userTenant.role && userTenant.role.permissionsJson) {
            let permissions = userTenant.role.permissionsJson;

            if (typeof permissions === "string") {
              try {
                permissions = JSON.parse(permissions);
              } catch {
                setUserPermissions([]);
                return;
              }
            }

            if (Array.isArray(permissions)) {
              setUserPermissions(permissions);
            } else if (typeof permissions === "object" && permissions !== null) {
              const permissionsArray: PermissionData[] = [];
              Object.keys(permissions).forEach((module) => {
                const modulePermissions = permissions[module];
                if (typeof modulePermissions === "object") {
                  const actions = [];
                  if (modulePermissions.view) actions.push("View");
                  if (modulePermissions.create) actions.push("Create");
                  if (modulePermissions.edit) actions.push("Edit");
                  if (modulePermissions.delete) actions.push("Delete");

                  permissionsArray.push({
                    module: module.charAt(0).toUpperCase() + module.slice(1),
                    resource: module,
                    permissions: actions.join(", "),
                    roles: "",
                  });
                }
              });
              setUserPermissions(permissionsArray);
            } else {
              setUserPermissions([]);
            }
          } else {
            setUserPermissions([]);
          }
        } else {
          setUserPermissions([]);
        }
      } catch {
        setUserPermissions([]);
      }
    };

    fetchUserPermissions();
  }, [user]);

  // Shared fetch logic — used for initial load and post-save refresh
  const loadVisitData = useCallback(async (isRefresh = false) => {
    if (!tenantId || !visitIdParam) return;

    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const url = `${API_BASE_URL}/jobs/visits/${encodeURIComponent(visitIdParam)}?tenantId=${encodeURIComponent(tenantId)}`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`Failed to load visit (${res.status})`);

      const visitData = await res.json();

      setCurrentVisitId(visitData.visitId);

      const json: JobDetailsDto = {
        id: visitData.jobId,
        propertyName: visitData.propertyName || "Unknown Property",
        jobAddress: visitData.jobAddress || "Unknown Address",
        jobStatus: visitData.status || "scheduled",
        jobType: visitData.jobType || "",
        serviceType: visitData.serviceType || "",
        jobNotes: visitData.description || "",
        description: visitData.description || "",
        visitId: visitData.visitId,
        latestVisit: {
          id: visitData.visitId,
          startsAt: visitData.startsAt,
          endsAt: visitData.endsAt,
          status: visitData.status,
          durationMinutes: visitData.durationMinutes,
        },
        thisVisitOnlyNote: visitData.thisVisitOnlyNote || null,
        everyVisitNotes: visitData.everyVisitNotes || null,
        fieldNotes: visitData.fieldNotes || null,
        invoiceNotes: visitData.invoiceNotes || null,
        nextOccurrenceNotes: visitData.nextOccurrenceNotes || null,
        items: visitData.items || [],
        extras: visitData.extras || [],
        createdAt: visitData.createdAt,
        updatedAt: visitData.updatedAt,
        status: visitData.status,
      };

      setData(json);

      const defaults = getDefaultTimes();
      const s = json.latestVisit?.startsAt
        ? toHHMM(json.latestVisit.startsAt)
        : defaults.start;
      const e = json.latestVisit?.endsAt
        ? toHHMM(json.latestVisit.endsAt)
        : defaults.end;
      setStartTime(s);
      setEndTime(e);

      setNotFinished((json.jobStatus || "").toLowerCase() !== "completed");
      setInvoiceRaised(visitData.invoiceRaised ?? false);

      const rawVisitNotes: any[] = visitData.visitNotes || [];
      const thisNotes = rawVisitNotes.filter((n: any) => n.noteType === 'thisVisit');
      const everyNotes = rawVisitNotes.filter((n: any) => n.noteType === 'everyVisit');

      setThisVisitNotes(
        thisNotes.length
          ? thisNotes.map((n: any) => ({ id: n.id, text: n.text }))
          : [{ id: genId(), text: "" }]
      );

      setEveryVisitNotes(
        everyNotes.length
          ? everyNotes.map((n: any) => ({ id: n.id, key: n.id, label: n.text, checked: false }))
          : [
              { id: "gear", key: "gear", label: "Take cleaning gear", checked: false },
              { id: "inspect", key: "inspect", label: "Check over all work and fix any imperfections", checked: false },
            ]
      );

      const photoRes = await fetch(`${API_BASE_URL}/jobs/${visitData.jobId}/photos?visitId=${visitData.visitId}`);
      if (photoRes.ok) {
        const photos: PhotoRecord[] = await photoRes.json();
        const grouped: Record<string, PhotoRecord[]> = {};
        for (const p of photos) {
          const key = p.noteId || '__general__';
          grouped[key] = [...(grouped[key] || []), p];
        }
        setPhotosByNoteId(grouped);
      }

      setFieldNotes(typeof json.fieldNotes === "string" ? json.fieldNotes : "");
      setInvoiceNotes(typeof json.invoiceNotes === "string" ? json.invoiceNotes : "");
      setNextOccurrenceNotes(typeof json.nextOccurrenceNotes === "string" ? json.nextOccurrenceNotes : "");
      setItems(json.items || []);
      setExtras(json.extras || []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load visit");
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  }, [tenantId, visitIdParam]);

  // Initial load
  useEffect(() => {
    void loadVisitData(false);
  }, [loadVisitData]);

  // Scope-of-works entries (tenant level) + tasks (job level + visit level)
  type SowEntry = { id: string; service: string; scope: string; documentName?: string; documentPath?: string };
  type TaskEntry = { id: string; visitId: string | null; title: string; text?: string; tags?: string; status: string; priority: string; items: { id: string; name: string; quantity: string; price: string }[]; photos: { id: string; path: string; url?: string }[] };
  const [sowEntries, setSowEntries] = useState<SowEntry[]>([]);
  const [jobTasks, setJobTasks] = useState<TaskEntry[]>([]);
  const [sowExpanded, setSowExpanded] = useState(true);

  useEffect(() => {
    if (!tenantId || !jobId) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
    Promise.all([
      fetch(`${apiUrl}/scope-of-works?tenantId=${tenantId}`).then(r => r.ok ? r.json() : []),
      fetch(`${apiUrl}/tasks?tenantId=${tenantId}&jobId=${jobId}`).then(r => r.ok ? r.json() : []),
    ]).then(([sow, tasks]) => {
      setSowEntries(sow);
      setJobTasks(tasks);
    }).catch(() => {});
  }, [tenantId, jobId]);

  const canSave = useMemo(() => {
    if (!data) return false;
    if (saving) return false;
    return true;
  }, [data, saving]);

  const handleSave = async (navigateAfter = false) => {
    if (!tenantId || !jobId || !data || !currentVisitId) return;

    try {
      setSaving(true);
      setSaveMsg(null);

      const startsAt = combineDateAndTime(data.latestVisit?.startsAt ?? data.createdAt, startTime);
      const endsAt = combineDateAndTime(data.latestVisit?.endsAt ?? data.createdAt, endTime);
      const durationMs = new Date(endsAt).getTime() - new Date(startsAt).getTime();
      const durationMinutes = Math.max(Math.round(durationMs / 60000), 0);
      const durationStr = `${durationMinutes / 60} hr`;

      // Use updateSingleVisit endpoint which handles visit-level items/extras
      const url = `${API_BASE_URL}/jobs/visits/${currentVisitId}`;

      // Build visitNotes array matching AddJob format: [{clientId, noteType, text}]
      const visitNotesArr = [
        ...thisVisitNotes
          .filter((n) => n.text.trim())
          .map((n) => ({ clientId: n.id, noteType: 'thisVisit', text: n.text.trim() })),
        ...everyVisitNotes.map((n) => ({ clientId: n.id, noteType: 'everyVisit', text: n.label })),
      ];

      // Send as FormData matching AddJob — backend uses AnyFilesInterceptor
      const fd = new FormData();
      fd.append('tenantId', tenantId);
      fd.append('jobId', jobId);
      fd.append('datetime', startsAt);
      fd.append('duration', durationStr);
      fd.append('status', !notFinished ? 'completed' : data.status);
      fd.append('invoiceNotes', invoiceNotes);
      fd.append('nextOccurrenceNotes', nextOccurrenceNotes);
      fd.append('items', JSON.stringify(items.map((it) => ({
        name: it.name,
        quantity: String(it.quantity ?? it.qty ?? 0),
        price: String(it.price ?? 0),
      }))));
      fd.append('extras', JSON.stringify(extras.map((ex) => ({
        name: ex.name,
        quantity: String(ex.qty ?? 0),
      }))));
      fd.append('visitNotes', JSON.stringify(visitNotesArr));
      fd.append('actualStartTime', startsAt);
      fd.append('actualEndTime', endsAt);

      const res = await fetch(url, { method: "PUT", body: fd });

      if (!res.ok) throw new Error(`Save failed (${res.status})`);

      setSaveMsg("Saved ✅");

      if (navigateAfter) {
        // Manual Save: navigate to job list
        router.push(`/calendar/jobDashboard?tenantId=${encodeURIComponent(tenantId)}&tab=jobs`);
      } else {
        // Auto-save: refresh data in place (shows refreshing overlay)
        await loadVisitData(true);
      }
    } catch (e: any) {
      setSaveMsg(e?.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // Debounced auto-save on blur — avoids rapid saves when tabbing between fields
  const handleBlurSave = useCallback(() => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    blurTimerRef.current = setTimeout(() => {
      if (!saving && data && currentVisitId) {
        handleSave(false); // auto-save: stay on page
      }
    }, 500);
  }, [saving, data, currentVisitId, handleSave]);

  if (!tenantId) return <div className="p-4 text-sm text-red-600">Missing tenantId in URL.</div>;

  return (
    <div className="bg-[#F3F4F6] h-screen overflow-hidden">
      {/* <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        isMobile={isMobile}
        colorScheme="blue"
        activeItem={activeSidebarItem}
        tenantId={tenantId || undefined}
      /> */}
      <div
        className={`h-[100dvh] flex flex-col min-h-0 transition-all duration-300`}
      >
        {/* ✅ TOP fixed */}
        <div className="shrink-0">
          <ContractorTopNavBar
            isMobile={isMobile}
            onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            sidebarCollapsed={sidebarCollapsed}
            title="Jobs"
            subtitle="App"
          />

          {/* ✅ Minimal header for PWA */}
          <DashboardHeader title="Job" />
        </div>

        {/* ✅ Middle scroll only — auto-save on blur */}
        <div
          className="relative flex-1 overflow-y-auto px-3 py-3 pb-28"
          onBlur={handleBlurSave}
          onFocus={() => { if (blurTimerRef.current) { clearTimeout(blurTimerRef.current); blurTimerRef.current = null; } }}
        >
          {/* Saving / Refreshing overlay */}
          {(saving || refreshing) && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/70 backdrop-blur-sm">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-[#F97316]" />
              <span className="mt-2 text-xs text-gray-500">{saving ? "Saving…" : "Refreshing…"}</span>
            </div>
          )}

          {loading ? <div className="text-sm text-[#6B7280]">Loading…</div> : null}
          {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
          {saveMsg ? <div className="rounded-md border border-black/10 bg-white p-2 text-xs text-[#111827]">{saveMsg}</div> : null}

          {data ? (
            <>
              <div className="rounded-md border border-black/10 bg-white overflow-hidden">
                <div className="px-3 py-2 text-[13px] text-[#111827]">
                  <div className="font-medium">{data.jobAddress}</div>
                  <div className="text-[12px] text-[#6B7280]">{data.propertyName}</div>
                </div>

                <div className="border rounded bg-white overflow-hidden">
                  <AddressMap address={data.propertyName} />
                </div>

                <div className="px-3 py-2 flex items-center gap-3 text-[12px] text-[#111827]">
                  <div className="font-medium">{data.jobType}</div>
                  <div className="opacity-70">{data.serviceType}</div>
                </div>
              </div>

              {/* job photos */}
              {showPhotos && (
                <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                  <div className="text-[13px] font-semibold text-[#111827] mb-2">Job Photos</div>
                  <NotePhotoSection
                    noteId="__general__"
                    noteType="thisVisit"
                    jobId={jobId as string}
                    visitId={currentVisitId}
                    photos={photosByNoteId['__general__'] || []}
                    onUploaded={(photos) => setPhotosByNoteId(prev => ({ ...prev, '__general__': [...(prev['__general__'] || []), ...photos] }))}
                    onDeleted={(photoId) => setPhotosByNoteId(prev => ({ ...prev, '__general__': (prev['__general__'] || []).filter(p => p.id !== photoId) }))}
                  />
                </div>
              )}

              {/* Time (editable) */}
              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="text-[13px] font-semibold text-[#111827] mb-2">Time</div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-[11px] text-[#6B7280] mb-1">Start *</div>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="h-9 w-full rounded-md border border-black/10 px-2 text-[12px] text-[#111827]"
                    />
                  </div>

                  <div>
                    <div className="text-[11px] text-[#6B7280] mb-1">End *</div>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="h-9 w-full rounded-md border border-black/10 px-2 text-[12px] text-[#111827]"
                    />
                  </div>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  {/* <div className="h-9 w-24 rounded-md border border-black/10 px-2 flex items-center text-[12px] text-[#111827]">x1 ▾</div> */}

                  <label className="ml-2 flex items-center gap-2 text-[12px] text-[#111827]">
                    <input type="checkbox" className="h-4 w-4" checked={notFinished} onChange={(e) => setNotFinished(e.target.checked)} />
                    Job not finished
                  </label>
                </div>
              </div>

              {/* ✅ This visit only notes (multi) */}
              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[13px] font-semibold text-[#111827]">This visit only notes</div>
                  <button
                    type="button"
                    className="h-6 w-6 rounded-full border border-black/20 flex items-center justify-center text-sm"
                    onClick={() => setThisVisitNotes((prev) => [...prev, { id: genId(), text: "" }])}
                  >
                    +
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {thisVisitNotes.map((note, idx) => (
                    <div key={note.id} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <input
                          value={note.text}
                          onChange={(e) => {
                            setThisVisitNotes((prev) => prev.map((n, i) => i === idx ? { ...n, text: e.target.value } : n));
                          }}
                          className="h-9 w-full rounded-md border border-black/10 px-2 text-[12px] text-[#111827]"
                          placeholder="Enter"
                        />
                        {thisVisitNotes.length > 1 ? (
                          <button
                            type="button"
                            className="text-[12px] text-red-500 shrink-0"
                            onClick={() => setThisVisitNotes((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                      {/* Per-note photo attach */}
                      <NotePhotoSection
                        noteId={note.id}
                        noteType="thisVisit"
                        jobId={jobId as string}
                        visitId={currentVisitId}
                        photos={photosByNoteId[note.id] || []}
                        onUploaded={(photos) => setPhotosByNoteId(prev => ({ ...prev, [note.id]: [...(prev[note.id] || []), ...photos] }))}
                        onDeleted={(photoId) => setPhotosByNoteId(prev => ({ ...prev, [note.id]: (prev[note.id] || []).filter(p => p.id !== photoId) }))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* ✅ Every visit notes (+) */}
              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[13px] font-semibold text-[#111827]">Every visit notes</div>
                  <button
                    type="button"
                    className="h-6 w-6 rounded-full border border-black/20 flex items-center justify-center text-sm"
                    onClick={() => setEveryVisitNotes((prev) => [...prev, { id: genId(), key: genId(), label: "", checked: false }])}
                  >
                    +
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {everyVisitNotes.map((n, idx) => (
                    <div key={n.id} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <input
                          value={n.label}
                          onChange={(e) => setEveryVisitNotes((prev) => prev.map((x, i) => i === idx ? { ...x, label: e.target.value } : x))}
                          className="h-9 w-full rounded-md border border-black/10 px-2 text-[12px] text-[#111827]"
                          placeholder="Enter"
                        />
                        {everyVisitNotes.length > 1 && (
                          <button
                            type="button"
                            className="text-[12px] text-red-500 shrink-0"
                            onClick={() => setEveryVisitNotes((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <NotePhotoSection
                        noteId={n.id}
                        noteType="everyVisit"
                        jobId={jobId as string}
                        visitId={currentVisitId}
                        photos={photosByNoteId[n.id] || []}
                        onUploaded={(photos) => setPhotosByNoteId(prev => ({ ...prev, [n.id]: [...(prev[n.id] || []), ...photos] }))}
                        onDeleted={(photoId) => setPhotosByNoteId(prev => ({ ...prev, [n.id]: (prev[n.id] || []).filter(p => p.id !== photoId) }))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Scope of works */}
              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <button
                  type="button"
                  onClick={() => setSowExpanded(v => !v)}
                  className="flex items-center justify-between w-full mb-3"
                >
                  <span className="text-[13px] font-semibold text-[#111827]">Scope of Works</span>
                  <span className="text-gray-400 text-[11px]">{sowExpanded ? '▲' : '▼'}</span>
                </button>

                {sowExpanded && (() => {
                  const jobType = data.jobType?.trim().toLowerCase();
                  const filteredSow = jobType
                    ? sowEntries.filter(s => s.service.trim().toLowerCase() === jobType)
                    : sowEntries;
                  return (<>
                {/* SOW entries filtered by job type */}
                {filteredSow.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {filteredSow.map(sow => (
                      <div key={sow.id} className="rounded border border-gray-200 bg-gray-50 p-2">
                        <p className="text-[12px] font-semibold text-[#111827]">{sow.service}</p>
                        {sow.scope && <p className="text-[11px] text-gray-600 mt-0.5 whitespace-pre-line">{sow.scope}</p>}
                        {sow.documentPath && (
                          <a
                            href={sow.documentPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 mt-1 text-[11px] text-blue-600 hover:underline"
                          >
                            📄 {sow.documentName || 'View document'}
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Tasks */}
                {jobTasks.length > 0 ? (
                  <div className="space-y-2">
                    {/* Job-level tasks */}
                    {jobTasks.filter(t => !t.visitId).length > 0 && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-1">Job Tasks</p>
                        <div className="space-y-1.5">
                          {jobTasks.filter(t => !t.visitId).map(task => (
                            <div key={task.id} className="rounded border border-gray-200 bg-white p-2">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[12px] font-medium text-[#111827]">{task.title}</p>
                                <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${task.status === 'completed' ? 'bg-green-100 text-green-700' : task.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                                  {task.status}
                                </span>
                              </div>
                              {task.text && <p className="text-[11px] text-gray-600 mt-0.5">{task.text}</p>}
                              {task.tags && <p className="text-[10px] text-gray-400 mt-0.5">{task.tags}</p>}
                              {task.items.length > 0 && (
                                <div className="mt-1.5 border-t border-gray-100 pt-1.5 space-y-0.5">
                                  {task.items.map(item => (
                                    <div key={item.id} className="flex justify-between text-[11px] text-gray-600">
                                      <span>{item.name}</span>
                                      <span className="text-gray-400">×{item.quantity} · ${parseFloat(item.price).toFixed(2)}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {task.photos.length > 0 && (
                                <div className="flex gap-1 flex-wrap mt-1.5">
                                  {task.photos.map(p => (
                                    <a key={p.id} href={p.url || p.path} target="_blank" rel="noopener noreferrer">
                                      <img src={p.url || p.path} alt="" className="w-12 h-12 object-cover rounded border border-gray-200" />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Visit-level tasks for current visit */}
                    {jobTasks.filter(t => t.visitId === currentVisitId).length > 0 && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-1">Visit Tasks</p>
                        <div className="space-y-1.5">
                          {jobTasks.filter(t => t.visitId === currentVisitId).map(task => (
                            <div key={task.id} className="rounded border border-gray-200 bg-white p-2">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[12px] font-medium text-[#111827]">{task.title}</p>
                                <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${task.status === 'completed' ? 'bg-green-100 text-green-700' : task.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                                  {task.status}
                                </span>
                              </div>
                              {task.text && <p className="text-[11px] text-gray-600 mt-0.5">{task.text}</p>}
                              {task.tags && <p className="text-[10px] text-gray-400 mt-0.5">{task.tags}</p>}
                              {task.items.length > 0 && (
                                <div className="mt-1.5 border-t border-gray-100 pt-1.5 space-y-0.5">
                                  {task.items.map(item => (
                                    <div key={item.id} className="flex justify-between text-[11px] text-gray-600">
                                      <span>{item.name}</span>
                                      <span className="text-gray-400">×{item.quantity} · ${parseFloat(item.price).toFixed(2)}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {task.photos.length > 0 && (
                                <div className="flex gap-1 flex-wrap mt-1.5">
                                  {task.photos.map(p => (
                                    <a key={p.id} href={p.url || p.path} target="_blank" rel="noopener noreferrer">
                                      <img src={p.url || p.path} alt="" className="w-12 h-12 object-cover rounded border border-gray-200" />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  sowEntries.length === 0 && <p className="text-[12px] text-gray-400">—</p>
                )}
                </>);
                })()}
              </div>

              {/* ✅ Field notes (+ append line) */}
              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[13px] font-semibold text-[#111827]">Field notes</div>
                </div>

                <textarea
                  value={fieldNotes}
                  onChange={(e) => setFieldNotes(e.target.value)}
                  placeholder="Enter"
                  className="w-full min-h-[70px] rounded-md border border-black/10 px-2 py-2 text-[12px] text-[#111827] resize-none"
                />
              </div>

              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[13px] font-semibold text-[#111827]">Invoice notes</div>
                </div>

                <textarea
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  placeholder="Enter"
                  className="w-full min-h-[70px] rounded-md border border-black/10 px-2 py-2 text-[12px] text-[#111827] resize-none"
                />
              </div>

              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[13px] font-semibold text-[#111827]">Notes for next Occurrence</div>
                </div>

                <textarea
                  value={nextOccurrenceNotes}
                  onChange={(e) => setNextOccurrenceNotes(e.target.value)}
                  placeholder="Enter"
                  className="w-full min-h-[70px] rounded-md border border-black/10 px-2 py-2 text-[12px] text-[#111827] resize-none"
                />
              </div>

              {/* Items (same style as AddJob) */}
              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="flex justify-between items-center mb-2">
                  <div className="text-[13px] font-semibold text-[#111827]">Items</div>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => [...prev, { name: "", quantity: 1, price: 0 }])}
                    className="text-blue-500 text-xs hover:underline"
                  >
                    + Add Item
                  </button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-3 py-2 border-b">
                    <div className="grid grid-cols-3 gap-2 text-[11px] font-medium text-[#6B7280]">
                      <span>Item</span>
                      <span>Quantity</span>
                      <span>Unit Price</span>
                    </div>
                  </div>
                  {items.map((item, index) => (
                    <div key={item.id || index} className="p-2 grid grid-cols-3 gap-2">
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
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-[12px]"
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
                                    const next = [...items];
                                    next[index] = { ...next[index], name: t.name, price: t.price };
                                    setItems(next);
                                    setItemDropdownOpen(null);
                                  }}
                                  className="px-3 py-2 cursor-pointer hover:bg-blue-50 hover:text-blue-700 flex justify-between"
                                >
                                  <span>{t.name}</span>
                                  <span className="text-gray-400">${Number(t.price).toFixed(2)}</span>
                                </li>
                              ))}
                            {tenantItems.filter(t => t.name.toLowerCase().includes((itemSearch[index] ?? '').toLowerCase())).length === 0 && (
                              <li className="px-3 py-2 text-gray-400 italic">No items found</li>
                            )}
                          </ul>
                        )}
                      </div>
                      <input
                        type="number"
                        placeholder="Qty"
                        value={item.quantity ?? item.qty ?? ""}
                        onChange={(e) => {
                          const next = [...items];
                          next[index] = { ...next[index], quantity: Number(e.target.value) };
                          setItems(next);
                        }}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-[12px]"
                      />
                      <div className="flex items-center">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Price"
                          value={item.price ?? ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[index] = { ...next[index], price: Number(e.target.value) };
                            setItems(next);
                          }}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                          className="ml-1 text-red-500 hover:text-red-700 text-sm"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="p-3 text-center text-[12px] text-[#6B7280]">No items added</div>
                  )}
                </div>
              </div>

              {/* Extras (same style as AddJob) */}
              <div className="rounded-md border border-black/10 bg-white p-3 mt-2">
                <div className="flex justify-between items-center mb-2">
                  <div className="text-[13px] font-semibold text-[#111827]">Extras</div>
                  <button
                    type="button"
                    onClick={() => setExtras((prev) => [...prev, { name: "", qty: 1 }])}
                    className="text-blue-500 text-xs hover:underline"
                  >
                    + Add Extra
                  </button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-3 py-2 border-b">
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-medium text-[#6B7280]">
                      <span>Extra Name</span>
                      <span>Quantity</span>
                    </div>
                  </div>
                  {extras.map((extra, index) => (
                    <div key={extra.id || index} className="p-2 grid grid-cols-2 gap-2 items-center">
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
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-[12px]"
                        />
                        {extraDropdownOpen === index && extraDropdownRect && (
                          <ul
                            style={{ position: 'fixed', top: extraDropdownRect.top + 4, left: extraDropdownRect.left, width: extraDropdownRect.width, zIndex: 9999 }}
                            className="bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto text-sm"
                          >
                            {tenantExtras
                              .filter(t => t.name.toLowerCase().includes((extraSearch[index] ?? '').toLowerCase()))
                              .map(t => (
                                <li
                                  key={t.id}
                                  onMouseDown={() => {
                                    const next = [...extras];
                                    next[index] = { ...next[index], name: t.name };
                                    setExtras(next);
                                    setExtraDropdownOpen(null);
                                  }}
                                  className="px-3 py-2 cursor-pointer hover:bg-blue-50 hover:text-blue-700"
                                >
                                  {t.name}
                                </li>
                              ))}
                            {tenantExtras.filter(t => t.name.toLowerCase().includes((extraSearch[index] ?? '').toLowerCase())).length === 0 && (
                              <li className="px-3 py-2 text-gray-400 italic">No extras found</li>
                            )}
                          </ul>
                        )}
                      </div>
                      <div className="flex items-center">
                        <input
                          type="number"
                          placeholder="Qty"
                          value={extra.qty ?? ""}
                          onChange={(e) => {
                            const next = [...extras];
                            next[index] = { ...next[index], qty: Number(e.target.value) };
                            setExtras(next);
                          }}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={() => setExtras((prev) => prev.filter((_, i) => i !== index))}
                          className="ml-1 text-red-500 hover:text-red-700 text-sm"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                  {extras.length === 0 && (
                    <div className="p-3 text-center text-[12px] text-[#6B7280]">No extras added</div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Generate Invoice banner — shown when job is completed */}
        {!notFinished && (
          <div className="shrink-0 px-4 py-3 bg-white border-t border-gray-100 space-y-2">
            {invoiceMsg && (
              <div className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium ${
                invoiceMsg.type === 'success'
                  ? 'bg-green-50 border border-green-200 text-green-700'
                  : 'bg-red-50 border border-red-200 text-red-600'
              }`}>
                {invoiceMsg.text}
              </div>
            )}
            {invoiceRaised ? (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-green-50 border border-green-200 px-4 py-3">
                <svg className="w-4 h-4 text-green-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm font-medium text-green-700">Invoice already raised for this visit</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={generatingInvoice}
                onClick={async () => {
                  if (!tenantId || !currentVisitId) return;
                  setGeneratingInvoice(true);
                  setInvoiceMsg(null);
                  try {
                    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
                    const res = await fetch(`${apiUrl}/invoices/from-visit/${encodeURIComponent(currentVisitId)}`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ tenantId }),
                    });
                    if (!res.ok) {
                      const err = await res.json().catch(() => ({}));
                      throw new Error(err.message || 'Failed to generate invoice');
                    }
                    setInvoiceRaised(true);
                    setInvoiceMsg({ type: 'success', text: 'Invoice generated successfully' });
                  } catch (e: any) {
                    setInvoiceMsg({ type: 'error', text: e?.message || 'Failed to generate invoice' });
                  } finally {
                    setGeneratingInvoice(false);
                  }
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-50 text-white font-semibold text-sm px-4 py-3 transition-colors"
              >
                {generatingInvoice ? (
                  <svg className="w-4 h-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                )}
                {generatingInvoice ? 'Generating…' : 'Generate Invoice'}
              </button>
            )}
          </div>
        )}

        {/* ✅ Bottom fixed */}
        <div className="shrink-0">
          <BottomTabs onSave={canSave ? () => handleSave(true) : undefined} />
        </div>
      </div>
    </div>
  );
}
