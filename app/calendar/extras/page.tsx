'use client';

import React, { useCallback, useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Extra {
  name: string;
  quantity: string;
}

interface JobEvent {
  id: string;
  title: string;
  date: Date;
  customer?: string | null;
  location?: string;
  status: string;
  jobId: string;
  visitId?: string;
  assignTo?: string | null;
  extras?: Extra[];
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatWeekRange(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  return `${monday.toLocaleDateString('en-AU', opts)} – ${sunday.toLocaleDateString('en-AU', { ...opts, year: 'numeric' })}`;
}

const STATUS_COLORS: Record<string, { bg: string; border: string }> = {
  scheduled:   { bg: '#EFF6FF', border: '#3B82F6' },
  'in-progress': { bg: '#FFF7ED', border: '#F59E0B' },
  completed:   { bg: '#F0FDF4', border: '#22C55E' },
  cancelled:   { bg: '#FFF1F2', border: '#F43F5E' },
};

function getColors(status: string) {
  return STATUS_COLORS[status?.toLowerCase()] ?? { bg: '#F9FAFB', border: '#9CA3AF' };
}

export function ExtrasPageContent({ tenantId: tenantIdProp }: { tenantId?: string | null } = {}) {
  const searchParams = useSearchParams();
  const tenantId = tenantIdProp ?? searchParams.get('tenantId');

  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => getMonday(new Date()));
  const [events, setEvents] = useState<JobEvent[]>([]);
  const [loading, setLoading] = useState(false);

  // Build the 7 days of the current week
  const weekDays: Date[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentWeekMonday);
    d.setDate(currentWeekMonday.getDate() + i);
    return d;
  });

  const fetchEvents = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const startDate = currentWeekMonday.toISOString().split('T')[0];
      const end = new Date(currentWeekMonday);
      end.setDate(end.getDate() + 6);
      const endDate = end.toISOString().split('T')[0];

      const res = await fetch(
        `${apiUrl}/jobs/calendar-events?tenantId=${tenantId}&startDate=${startDate}&endDate=${endDate}`
      );
      if (!res.ok) return;
      const data = await res.json();
      const mapped: JobEvent[] = (data as any[]).map((e: any) => ({
        id: e.id,
        title: e.title,
        date: new Date(e.date),
        customer: e.customer,
        location: e.location,
        status: e.status,
        jobId: e.jobId,
        visitId: e.visitId,
        assignTo: e.assignTo,
        extras: e.extras || [],
      }));
      // Only keep events that have at least one extra
      setEvents(mapped.filter(e => (e.extras?.length ?? 0) > 0));
    } finally {
      setLoading(false);
    }
  }, [tenantId, currentWeekMonday]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const navigateWeek = (dir: 'prev' | 'next') => {
    setCurrentWeekMonday(prev => {
      const d = new Date(prev);
      d.setDate(d.getDate() + (dir === 'next' ? 7 : -7));
      return d;
    });
  };

  const today = new Date();
  const isCurrentWeek = isSameDay(currentWeekMonday, getMonday(today));

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 shadow-sm">
        <h1 className="text-base font-semibold text-gray-800">Extras</h1>

        <div className="flex items-center gap-2">
          {/* Today button */}
          {!isCurrentWeek && (
            <button
              onClick={() => setCurrentWeekMonday(getMonday(today))}
              className="px-3 py-1 text-xs font-medium text-blue-500 border border-blue-500 rounded-md hover:bg-blue-500 transition-colors"
            >
              Today
            </button>
          )}

          {/* Week navigation */}
          <div className="flex items-center gap-1 pl-2 border-l border-gray-200">
            <button
              onClick={() => navigateWeek('prev')}
              className="p-1 rounded hover:bg-gray-100 transition-colors"
              title="Previous week"
            >
              <ChevronLeft size={16} className="text-gray-600" />
            </button>
            <span className="text-xs font-medium text-gray-600 min-w-[160px] text-center">
              {formatWeekRange(currentWeekMonday)}
            </span>
            <button
              onClick={() => navigateWeek('next')}
              className="p-1 rounded hover:bg-gray-100 transition-colors"
              title="Next week"
            >
              <ChevronRight size={16} className="text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Column grid ── */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-400">
            Loading extras…
          </div>
        ) : (
          <div className="grid h-full" style={{ gridTemplateColumns: `repeat(7, minmax(160px, 1fr))` }}>
            {weekDays.map((day) => {
              const isToday = isSameDay(day, today);
              const dayEvents = events.filter(e => isSameDay(e.date, day));
              const totalExtras = dayEvents.reduce((sum, e) => sum + (e.extras?.length ?? 0), 0);

              return (
                <div
                  key={day.toISOString()}
                  className="flex flex-col border-r border-gray-200 last:border-r-0"
                >
                  {/* Day header */}
                  <div
                    className={`sticky top-0 z-10 px-3 py-2.5 border-b border-gray-200 ${
                      isToday ? 'bg-blue-50' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-baseline justify-between">
                      <span
                        className={`text-xs font-semibold uppercase tracking-wide ${
                          isToday ? 'text-blue-600' : 'text-gray-500'
                        }`}
                      >
                        {DAY_NAMES[day.getDay()]}
                      </span>
                      <span
                        className={`text-lg font-bold leading-none ${
                          isToday ? 'text-blue-600' : 'text-gray-800'
                        }`}
                      >
                        {day.getDate()}
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-400 mt-0.5">
                      {totalExtras === 0
                        ? 'No extras'
                        : `${totalExtras} extra${totalExtras !== 1 ? 's' : ''} · ${dayEvents.length} job${dayEvents.length !== 1 ? 's' : ''}`}
                    </div>
                  </div>

                  {/* Cards */}
                  <div className="flex-1 overflow-y-auto p-2 space-y-2">
                    {dayEvents.length === 0 ? (
                      <div className="flex items-center justify-center h-20">
                        <span className="text-xs text-gray-300">—</span>
                      </div>
                    ) : (
                      dayEvents.map((event) => {
                        const { bg, border } = getColors(event.status);
                        return (
                          <div
                            key={event.id}
                            className="rounded-lg border-l-4 p-2.5 shadow-sm"
                            style={{ backgroundColor: bg, borderLeftColor: border }}
                          >
                            {/* Job title */}
                            <p className="text-xs font-semibold text-gray-800 truncate leading-snug">
                              {event.title || 'Untitled Job'}
                            </p>

                            {/* Customer */}
                            {event.customer && (
                              <p className="text-[10px] text-gray-500 truncate mt-0.5">
                                {event.customer}
                              </p>
                            )}

                            {/* Assigned to */}
                            {event.assignTo && (
                              <p className="text-[10px] text-gray-400 truncate">
                                {event.assignTo}
                              </p>
                            )}

                            {/* Divider */}
                            <div className="mt-2 pt-1.5 border-t border-gray-200/60">
                              {/* Extras list */}
                              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">
                                Extras
                              </p>
                              <ul className="space-y-0.5">
                                {(event.extras ?? []).map((ex, i) => (
                                  <li key={i} className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] text-gray-700 truncate flex-1">
                                      {ex.name}
                                    </span>
                                    <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-full flex-shrink-0">
                                      ×{ex.quantity}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExtrasPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen text-sm text-gray-400">Loading…</div>}>
      <ExtrasPageContent />
    </Suspense>
  );
}
