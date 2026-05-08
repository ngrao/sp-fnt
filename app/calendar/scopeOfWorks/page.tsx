'use client';

import React, { useState, useEffect, Suspense, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, X, Loader2, ChevronsUpDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/ui/command';
import LeftSidebar from '@/shared/components/LeftSidebar';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import ScopeOfWorksColumn, { ScopeTask, RawNote, NotePhoto, VisitTask } from '@/features/calendar/components/ScopeOfWorksColumn';
import { GoalsExpandedPanel, GoalsCollapsedStrip, GoalListEntry } from '@/features/calendar/components/GoalsPanel';
import { GoalsAddTaskModal, GoalsAddGoalModal } from '@/features/calendar/components/GoalsModals';
import ScopeTaskModal from '@/features/calendar/components/ScopeTaskModal';

interface Visit {
  id: string;
  startsAt: string;
  status: string;
  jobType?: string | null;
  jobId?: string;
  rawNotes: RawNote[];
}

interface PropertyOption {
  id: string;
  name: string;
  address: string;
}

const PROPERTY_VISITS_PAGE_SIZE = 3;

/* ─────────────────────────── helpers ─────────────────────────── */
const fmtDate = (d: string) => {
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getFullYear()).slice(-2)}`;
};



/* ─────────────────────────── main page ─────────────────────────── */
function ScopeOfWorksContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get('tenantId');
  const jobId    = searchParams.get('jobId');
  const propertyIdParam = searchParams.get('propertyId');
  const apiUrl   = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen]     = useState(false);
  const [isMobile, setIsMobile]                 = useState(false);

  const [visits, setVisits]           = useState<Visit[]>([]);
  const [everyVisitRawNotes, setEveryVisitRawNotes] = useState<RawNote[]>([]);
  const [photosByNoteId, setPhotosByNoteId] = useState<Record<string, NotePhoto[]>>({});
  const [tasksByVisitId, setTasksByVisitId] = useState<Record<string, VisitTask[]>>({});
  const [jobTasks, setJobTasks] = useState<VisitTask[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(false);
  const [loading]                      = useState(false);
  const [visitIndex, setVisitIndex]   = useState(0);
  const [propertyVisitPage, setPropertyVisitPage] = useState(0);
  const [modal, setModal]             = useState<{ open: boolean; task: Partial<ScopeTask> | null; visitId?: string }>({ open: false, task: null });
  const [saving, setSaving]           = useState(false);
  const [goalsExpanded, setGoalsExpanded] = useState(false);
  const [goalTaskModalOpen, setGoalTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<{ task: VisitTask; visitId: string | null; jobId: string } | null>(null);
  const [taskEditModalOpen, setTaskEditModalOpen] = useState(false);
  const [goalAddModalOpen, setGoalAddModalOpen] = useState(false);
  const [ideaEntries] = useState<GoalListEntry[]>([]);
  const [longTermEntries, setLongTermEntries] = useState<GoalListEntry[]>([]);
  const [shortTermEntries] = useState<GoalListEntry[]>([]);
  const [propertiesList, setPropertiesList] = useState<PropertyOption[]>([]);
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [propertyPickerOpen, setPropertyPickerOpen] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState(propertyIdParam || '');
  const [serviceOptions, setServiceOptions] = useState<string[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [selectedService, setSelectedService] = useState('');
  const goalTaskSourceRef = useRef<'ideas' | 'scope'>('ideas');
  const goalTaskVisitIdRef = useRef<string | null>(null);
  const prevPropertyServiceKeyRef = useRef('');
  const propertyServicesBusyPropertyIdRef = useRef<string | null>(null);

  const openGoalTaskForIdeas = useCallback(() => {
    goalTaskSourceRef.current = 'ideas';
    goalTaskVisitIdRef.current = null;
    setGoalTaskModalOpen(true);
  }, []);

  const openGoalTaskForScopeColumn = useCallback((visitId: string | null) => {
    goalTaskSourceRef.current = 'scope';
    goalTaskVisitIdRef.current = visitId;
    setGoalTaskModalOpen(true);
  }, []);

  const closeGoalTaskModal = useCallback(() => {
    setGoalTaskModalOpen(false);
  }, []);

  useEffect(() => {
    if (propertyIdParam) setSelectedPropertyId(propertyIdParam);
  }, [propertyIdParam]);

  useEffect(() => {
    setSelectedService('');
    setServiceOptions([]);
    if (!tenantId || !selectedPropertyId) {
      propertyServicesBusyPropertyIdRef.current = null;
      return;
    }
    const propId = selectedPropertyId;
    propertyServicesBusyPropertyIdRef.current = propId;
    setServicesLoading(true);
    const qs = new URLSearchParams({
      tenantId,
      propertyId: selectedPropertyId,
    });
    fetch(`${apiUrl}/jobs/by-contact-property?${qs.toString()}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((jobs: unknown) => {
        const arr = Array.isArray(jobs) ? jobs : [];
        const types = new Set<string>();
        for (const j of arr as any[]) {
          const t = j?.jobType;
          if (t != null && String(t).trim()) types.add(String(t).trim());
        }
        const sorted = Array.from(types).sort((a, b) => a.localeCompare(b));
        setServiceOptions(sorted);
        setSelectedService(sorted.length > 0 ? sorted[0] : '');
      })
      .catch(() => {
        setServiceOptions([]);
        setSelectedService('');
      })
      .finally(() => {
        setServicesLoading(false);
        if (propertyServicesBusyPropertyIdRef.current === propId) {
          propertyServicesBusyPropertyIdRef.current = null;
        }
      });
  }, [tenantId, selectedPropertyId, apiUrl]);

  useEffect(() => {
    if (!tenantId) {
      setPropertiesList([]);
      return;
    }
    setPropertiesLoading(true);
    fetch(`${apiUrl}/properties?tenantId=${encodeURIComponent(tenantId)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: unknown) => {
        const arr = Array.isArray(data) ? data : [];
        setPropertiesList(
          arr.map((p: any) => ({
            id: String(p.id),
            name: typeof p.name === 'string' ? p.name : '',
            address: typeof p.address === 'string' ? p.address : '',
          })),
        );
      })
      .catch(() => setPropertiesList([]))
      .finally(() => setPropertiesLoading(false));
  }, [tenantId, apiUrl]);

  /* ---------- responsive ---------- */
  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!selectedPropertyId) setPropertyVisitPage(0);
  }, [selectedPropertyId]);

  const visitsFromProperty = Boolean(selectedPropertyId && tenantId);

  useEffect(() => {
    if (!selectedPropertyId || !tenantId) return;
    if (propertyServicesBusyPropertyIdRef.current === selectedPropertyId) {
      setVisitsLoading(true);
      setVisits([]);
      return;
    }
    const svcKey = `${selectedPropertyId}|${selectedService.trim()}`;
    if (prevPropertyServiceKeyRef.current !== svcKey) {
      prevPropertyServiceKeyRef.current = svcKey;
      if (propertyVisitPage !== 0) {
        setPropertyVisitPage(0);
        return;
      }
    }
    let cancelled = false;
    setVisitsLoading(true);
    const offset = propertyVisitPage * PROPERTY_VISITS_PAGE_SIZE;
    const qs = new URLSearchParams({
      propertyId: selectedPropertyId,
      tenantId,
      limit: String(PROPERTY_VISITS_PAGE_SIZE),
      offset: String(offset),
    });
    if (selectedService.trim()) qs.set('jobType', selectedService.trim());
    fetch(`${apiUrl}/jobs/property-visits?${qs.toString()}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: unknown) => {
        if (cancelled) return;
        const arr = Array.isArray(rows) ? rows : [];
        const mapped: Visit[] = arr.map((r: any) => ({
          id: String(r.visitId ?? r.id ?? ''),
          startsAt:
            typeof r.startsAt === 'string'
              ? r.startsAt
              : r.startsAt
                ? new Date(r.startsAt).toISOString()
                : '',
          status: typeof r.status === 'string' ? r.status : 'planned',
          jobType: r.jobType ?? null,
          jobId: r.jobId != null ? String(r.jobId) : undefined,
          rawNotes: Array.isArray(r.visitNotes) ? r.visitNotes : [],
        })).filter((v) => v.id);
        const firstJob = arr[0];
        const everyNotes = Array.isArray(firstJob?.visitNotes)
          ? firstJob.visitNotes.filter((n: any) => n?.noteType === 'everyVisit')
          : [];
        setEveryVisitRawNotes(everyNotes);
        setVisits(mapped);
        setVisitIndex(0);
      })
      .catch(() => {
        if (!cancelled) setVisits([]);
      })
      .finally(() => {
        if (!cancelled) setVisitsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    selectedPropertyId,
    selectedService,
    tenantId,
    apiUrl,
    propertyVisitPage,
  ]);

  useEffect(() => {
    if (selectedPropertyId && tenantId) return;
    if (jobId && tenantId) {
      setVisitsLoading(true);
      fetch(`${apiUrl}/jobs/getJob/${jobId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data) {
            setVisits([]);
            return;
          }
          const upcoming: Visit[] = (data.visits || [])
            .filter((v: Visit) => new Date(v.startsAt) >= new Date())
            .sort(
              (a: Visit, b: Visit) =>
                new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
            )
            .map((v: any) => ({
              id: String(v.id ?? ''),
              startsAt:
                typeof v.startsAt === 'string'
                  ? v.startsAt
                  : v.startsAt
                    ? new Date(v.startsAt).toISOString()
                    : '',
              status: typeof v.status === 'string' ? v.status : 'planned',
              jobType: data.jobType ?? null,
              jobId: data.id != null ? String(data.id) : undefined,
              rawNotes: Array.isArray(v.visitNotes) ? v.visitNotes : [],
            }))
            .filter((v: Visit) => v.id);
          const everyNotes = (data.visits || []).flatMap((v: any) =>
            Array.isArray(v.visitNotes)
              ? v.visitNotes.filter((n: any) => n?.noteType === 'everyVisit')
              : []
          );
          setEveryVisitRawNotes(everyNotes.length > 0 ? [everyNotes[0]] : []);
          setVisits(upcoming);
          setVisitIndex(0);
        })
        .catch(() => { setVisits([]); setEveryVisitRawNotes([]); })
        .finally(() => setVisitsLoading(false));
      return;
    }
    setVisits([]);
    setVisitsLoading(false);
  }, [selectedPropertyId, tenantId, jobId, apiUrl]);


  /* ---------- fetch photos for loaded visits ---------- */
  useEffect(() => {
    const visitsWithJob = visits.filter(v => v.jobId);
    if (!visitsWithJob.length) { setPhotosByNoteId({}); return; }
    Promise.all(
      visitsWithJob.map(v =>
        fetch(`${apiUrl}/jobs/${v.jobId}/photos?visitId=${v.id}${tenantId ? `&tenantId=${tenantId}` : ''}`)
          .then(r => r.ok ? r.json() : [])
          .then((photos: any[]) => ({ photos }))
          .catch(() => ({ photos: [] }))
      )
    ).then(results => {
      const map: Record<string, NotePhoto[]> = {};
      for (const { photos } of results) {
        for (const p of photos) {
          const key = p.noteId ?? '__general__';
          if (!map[key]) map[key] = [];
          map[key].push({ id: String(p.id), path: String(p.path) });
        }
      }
      setPhotosByNoteId(map);
    });
  }, [visits, tenantId, apiUrl]);

  /* ---------- fetch visit-level tasks ---------- */
  useEffect(() => {
    const visitsWithJob = visits.filter(v => v.jobId && v.id);
    if (!visitsWithJob.length || !tenantId) { setTasksByVisitId({}); return; }
    let cancelled = false;
    Promise.all(
      visitsWithJob.map(v =>
        fetch(`${apiUrl}/tasks?tenantId=${encodeURIComponent(tenantId)}&jobId=${encodeURIComponent(v.jobId!)}&visitId=${encodeURIComponent(v.id)}`)
          .then(r => r.ok ? r.json() : [])
          .then((tasks: VisitTask[]) => ({ visitId: v.id, tasks: Array.isArray(tasks) ? tasks : [] }))
          .catch(() => ({ visitId: v.id, tasks: [] }))
      )
    ).then(results => {
      if (cancelled) return;
      const map: Record<string, VisitTask[]> = {};
      for (const { visitId, tasks } of results) map[visitId] = tasks;
      setTasksByVisitId(map);
    });
    return () => { cancelled = true; };
  }, [visits, tenantId, apiUrl]);

  /* ---------- fetch job-level tasks ---------- */
  useEffect(() => {
    const jId = jobId ?? visits[0]?.jobId;
    if (!jId || !tenantId) { setJobTasks([]); return; }
    let cancelled = false;
    fetch(`${apiUrl}/tasks?tenantId=${encodeURIComponent(tenantId)}&jobId=${encodeURIComponent(jId)}&visitId=`)
      .then(r => r.ok ? r.json() : [])
      .then((tasks: VisitTask[]) => { if (!cancelled) setJobTasks(Array.isArray(tasks) ? tasks : []); })
      .catch(() => { if (!cancelled) setJobTasks([]); });
    return () => { cancelled = true; };
  }, [jobId, visits, tenantId, apiUrl]);

  /* ---------- helpers ---------- */

  const withPhotos = (notes: RawNote[]) =>
    notes.map(n => ({ ...n, photos: n.id ? (photosByNoteId[n.id] ?? []) : [] }));

  const visibleVisits = visitsFromProperty
    ? visits
    : visits.slice(visitIndex, visitIndex + PROPERTY_VISITS_PAGE_SIZE);

  /* ---------- save handler ---------- */
  const handleSave = async (form: Partial<ScopeTask>) => {
    if (!tenantId) return;
    setSaving(true);
    try {
      const isEdit = !!form.id;
      const fd = new FormData();
      if (tenantId) fd.append('tenantId', tenantId);
      fd.append('service', form.title!.trim());
      fd.append('scope', form.frequency ?? 'Do Every Visit');
      if (form.visitId) fd.append('visitId', form.visitId);

      const res = await fetch(
        isEdit ? `${apiUrl}/scope-of-works/${form.id}` : `${apiUrl}/scope-of-works`,
        { method: isEdit ? 'PUT' : 'POST', body: fd },
      );
      if (!res.ok) throw new Error();
      await res.json();
      setModal({ open: false, task: null });
    } catch {
      alert('Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------- chevron logic ---------- */
  const colChevron = (idx: number, total: number): 'left' | 'right' | 'none' => {
    if (total === 1) return 'none';
    return idx < total - 1 ? 'left' : 'right';
  };

  /* ---------- render ---------- */
  return (
    <div className="flex h-screen overflow-hidden bg-[#f7f8fa]">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={() => setSidebarCollapsed(c => !c)}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        isMobile={isMobile}
        colorScheme="blue"
        activeItem="calendar"
        tenantId={tenantId || undefined}
      />

      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : isMobile ? 'ml-0' : 'ml-64'
        }`}
      >
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(o => !o)}
          sidebarCollapsed={sidebarCollapsed}
          title="Jobs"
          subtitle="Scope of Works"
        />

        <main className="flex-1 overflow-hidden flex flex-col">
          {/* ── TOP BAR ── */}
          <div className="flex items-center gap-2 px-3 py-2 bg-white border-b border-gray-300 shrink-0">
            <Popover open={propertyPickerOpen} onOpenChange={setPropertyPickerOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  disabled={!tenantId || propertiesLoading}
                  className="flex min-w-0 max-w-md flex-1 items-center justify-between gap-1 overflow-hidden rounded border border-gray-300 bg-white px-2 py-1.5 text-sm shrink disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="truncate text-left">
                    {propertiesLoading
                      ? 'Loading properties…'
                      : selectedPropertyId
                        ? ([propertiesList.find(p => p.id === selectedPropertyId)?.name, propertiesList.find(p => p.id === selectedPropertyId)?.address].filter(Boolean).join(' — ') || selectedPropertyId)
                        : (tenantId ? 'All properties' : 'Sign in / tenant required')}
                  </span>
                  <ChevronsUpDown size={14} className="shrink-0 text-gray-400" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="p-0 w-[420px]" align="start">
                <Command>
                  <CommandInput placeholder="Search properties…" />
                  <CommandList>
                    <CommandEmpty>No properties found.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value=""
                        onSelect={() => { setSelectedPropertyId(''); setPropertyPickerOpen(false); }}
                      >
                        All properties
                      </CommandItem>
                      {propertiesList.map((p) => {
                        const label = [p.name, p.address].filter(Boolean).join(' — ') || p.id;
                        return (
                          <CommandItem
                            key={p.id}
                            value={label}
                            onSelect={() => { setSelectedPropertyId(p.id); setPropertyPickerOpen(false); }}
                          >
                            <div className="flex flex-col">
                              {p.name && <span className="font-medium">{p.name}</span>}
                              {p.address && <span className="text-xs text-gray-500">{p.address}</span>}
                            </div>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            <button
              type="button"
              title="Clear property and service"
              onClick={() => {
                setSelectedPropertyId('');
                setSelectedService('');
                setServiceOptions([]);
              }}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-400 text-white transition-colors hover:bg-gray-500"
            >
              <X size={13} />
            </button>

            <div className="flex shrink-0 items-center overflow-hidden rounded border border-gray-300">
              <select
                className="min-w-[10rem] max-w-[14rem] cursor-pointer truncate bg-white px-2 py-1.5 text-sm focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                disabled={!selectedPropertyId || servicesLoading}
              >
                <option value="">
                  {!selectedPropertyId
                    ? 'Select property for services'
                    : servicesLoading
                      ? 'Loading services…'
                      : serviceOptions.length === 0
                        ? 'No job services for this property'
                        : 'All services'}
                </option>
                {serviceOptions.map((s) => (
                  <option key={s} value={s} title={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {(visitsFromProperty || jobId) && (
              <div className="ml-1 flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (visitsFromProperty) {
                      setPropertyVisitPage((p) => Math.max(0, p - 1));
                    } else {
                      setVisitIndex((i) => Math.max(0, i - 1));
                    }
                  }}
                  disabled={
                    visitsFromProperty
                      ? propertyVisitPage === 0 || visitsLoading
                      : visitIndex === 0
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-1 text-sm font-medium text-gray-700">Visit</span>
                <button
                  type="button"
                  onClick={() => {
                    if (visitsFromProperty) {
                      setPropertyVisitPage((p) => p + 1);
                    } else {
                      setVisitIndex((i) =>
                        Math.min(
                          Math.max(0, visits.length - PROPERTY_VISITS_PAGE_SIZE),
                          i + 1,
                        ),
                      );
                    }
                  }}
                  disabled={
                    visitsFromProperty
                      ? visitsLoading ||
                        visits.length < PROPERTY_VISITS_PAGE_SIZE ||
                        visits.length === 0
                      : visitIndex >= visits.length - PROPERTY_VISITS_PAGE_SIZE ||
                        visits.length === 0
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>

          {/* ── BODY ── */}
          <div className="flex flex-1 overflow-hidden">
            {goalsExpanded ? (
              <GoalsExpandedPanel
                onCollapse={() => setGoalsExpanded(false)}
                onAddGoal={() => setGoalAddModalOpen(true)}
                onAddTask={openGoalTaskForIdeas}
                ideaEntries={ideaEntries}
                longTermEntries={longTermEntries}
                shortTermEntries={shortTermEntries}
                jobTasks={jobTasks}
                onEditJobTask={(task) => {
                  const jId = jobId ?? visits[0]?.jobId ?? '';
                  setEditingTask({ task, visitId: null, jobId: jId });
                  setTaskEditModalOpen(true);
                }}
              />
            ) : (
              <GoalsCollapsedStrip onExpand={() => setGoalsExpanded(true)} />
            )}

            {/* Columns */}
            {loading || visitsLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <Loader2 size={24} className="animate-spin text-blue-500" />
              </div>
            ) : (
              <div className="flex flex-1 overflow-x-auto">
                {/* Every Visit column — always first */}
                <ScopeOfWorksColumn
                  title="Every Visit Works"
                  chevron={visibleVisits.length > 0 ? 'left' : 'none'}
                  onAdd={openGoalTaskForIdeas}
                  onEditNote={(note) => setModal({ open: true, task: { id: note.id, title: note.text, createdBy: note.createdBy, frequency: note.noteType === 'everyVisit' ? 'Do Every Visit' : 'Do This Visit' } })}
                  rawNotes={withPhotos(everyVisitRawNotes)}
                  noteTypeFilter="everyVisit"
                  tasks={jobTasks}
                  onEditTask={(task) => {
                    const jId = jobId ?? visits[0]?.jobId ?? '';
                    setEditingTask({ task, visitId: null, jobId: jId });
                    setTaskEditModalOpen(true);
                  }}
                  apiUrl={apiUrl}
                />

                {/* Visit-specific columns */}
                {visibleVisits.map((visit, idx) => (
                  <ScopeOfWorksColumn
                    key={visit.id}
                    title={`${fmtDate(visit.startsAt)} | ${(visit.jobType && String(visit.jobType).trim()) || 'Special Works'}`}
                    chevron={colChevron(idx, visibleVisits.length)}
                    onAdd={() => openGoalTaskForScopeColumn(visit.id)}
                    rawNotes={withPhotos(visit.rawNotes)}
                    noteTypeFilter="thisVisit"
                    tasks={tasksByVisitId[visit.id] ?? []}
                    onEditTask={(task) => {
                      setEditingTask({ task, visitId: visit.id, jobId: visit.jobId ?? '' });
                      setTaskEditModalOpen(true);
                    }}
                    apiUrl={apiUrl}
                  />
                ))}

               
              </div>
            )}
          </div>
        </main>
      </div>

      <GoalsAddTaskModal
        open={goalTaskModalOpen}
        onClose={closeGoalTaskModal}
        apiUrl={apiUrl}
        tenantId={tenantId ?? undefined}
        propertyId={selectedPropertyId || undefined}
        onSave={async (payload) => {
          if (!tenantId) {
            alert('Tenant ID is required to save a task.');
            return;
          }
          // ideas → job-level (vid = null), scope column → visit-level (vid = visitId)
          const vid = goalTaskVisitIdRef.current;
          const resolvedJobId =
            vid
              ? (visits.find(v => v.id === vid)?.jobId ?? jobId ?? '')
              : (jobId ?? visits[0]?.jobId ?? '');
          if (!resolvedJobId) {
            alert('No job found — please open this page from a job.');
            return;
          }
          const fd = new FormData();
          fd.append('tenantId', tenantId);
          fd.append('jobId', resolvedJobId);
          if (vid) fd.append('visitId', vid);
          fd.append('title', payload.text);
          if (payload.tags) fd.append('tags', payload.tags);
          fd.append('items', JSON.stringify(payload.items));
          payload.photos.forEach(f => fd.append('photos', f));
          try {
            const res = await fetch(`${apiUrl}/tasks`, { method: 'POST', body: fd });
            if (!res.ok) throw new Error(await res.text());
            const created = await res.json();
            if (vid) {
              setTasksByVisitId(prev => ({
                ...prev,
                [vid]: [...(prev[vid] ?? []), created],
              }));
            } else {
              setJobTasks(prev => [...prev, created]);
            }
          } catch (e) {
            alert('Failed to save task.');
            console.error(e);
            return;
          }
          closeGoalTaskModal();
        }}
      />
      <GoalsAddGoalModal
        open={goalAddModalOpen}
        onClose={() => setGoalAddModalOpen(false)}
        apiUrl={apiUrl}
        tenantId={tenantId ?? undefined}
        propertyId={selectedPropertyId || undefined}
        onSave={({ text, tags }) => {
          const id =
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `goal-${Date.now()}`;
          setLongTermEntries((prev) => [...prev, { id, text, tags }]);
          setGoalAddModalOpen(false);
        }}
      />

      {/* ── MODAL ── */}
      <ScopeTaskModal
        open={modal.open}
        task={modal.task}
        visitId={modal.visitId}
        onClose={() => setModal({ open: false, task: null })}
        onSave={handleSave}
      />

      {/* ── TASK EDIT MODAL ── */}
      <GoalsAddTaskModal
        open={taskEditModalOpen}
        onClose={() => { setTaskEditModalOpen(false); setEditingTask(null); }}
        apiUrl={apiUrl}
        tenantId={tenantId ?? undefined}
        propertyId={selectedPropertyId || undefined}
        initialValues={editingTask ? {
          id: editingTask.task.id,
          text: editingTask.task.title,
          tags: editingTask.task.tags ?? '',
          items: editingTask.task.items,
        } : undefined}
        onSave={async (payload) => {
          if (!editingTask || !tenantId) return;
          const fd = new FormData();
          fd.append('title', payload.text);
          if (payload.tags) fd.append('tags', payload.tags);
          fd.append('items', JSON.stringify(payload.items));
          payload.photos.forEach(f => fd.append('photos', f));
          try {
            const res = await fetch(`${apiUrl}/tasks/${editingTask.task.id}`, { method: 'PUT', body: fd });
            if (!res.ok) throw new Error(await res.text());
            const updated = await res.json();
            if (editingTask.visitId) {
              const vid = editingTask.visitId;
              setTasksByVisitId(prev => ({
                ...prev,
                [vid]: (prev[vid] ?? []).map((t: VisitTask) => t.id === updated.id ? updated : t),
              }));
            } else {
              setJobTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
            }
          } catch (e) {
            alert('Failed to update task.');
            console.error(e);
            return;
          }
          setTaskEditModalOpen(false);
          setEditingTask(null);
        }}
        onDelete={async () => {
          if (!editingTask) return;
          try {
            const res = await fetch(`${apiUrl}/tasks/${editingTask.task.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(await res.text());
            if (editingTask.visitId) {
              const vid = editingTask.visitId;
              setTasksByVisitId(prev => ({
                ...prev,
                [vid]: (prev[vid] ?? []).filter((t: VisitTask) => t.id !== editingTask.task.id),
              }));
            } else {
              setJobTasks(prev => prev.filter(t => t.id !== editingTask.task.id));
            }
          } catch (e) {
            alert('Failed to delete task.');
            console.error(e);
            return;
          }
          setTaskEditModalOpen(false);
          setEditingTask(null);
        }}
      />
    </div>
  );
}

export default function ScopeOfWorksPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <Loader2 size={24} className="animate-spin text-blue-500" />
      </div>
    }>
      <ScopeOfWorksContent />
    </Suspense>
  );
}
