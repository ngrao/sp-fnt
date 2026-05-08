/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useState, useEffect, Suspense, useRef } from "react";

import { useSearchParams, useRouter } from "next/navigation";
import Script from "next/script";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { cardContainer } from "@/shared/lib/ui";
import { Button } from "@/shared/ui/button";
import { Clock, User, CalendarIcon as CalendarIconLucide, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DndContext,
  rectIntersection,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  DragOverEvent,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import AddJob from "@/features/calendar/components/AddJob";
import AddQuote from "@/features/quotes/components/AddQuote";
import AddRoster from "@/features/roaster/components/AddRoaster";
import RosterHistory from "@/features/roaster/components/RosterHistory";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";

// Utility function for status colors
const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "gardening":
      return "#ab4987"; // Medium green
    case "plumbing":
      return "#e06782"; // Medium blue
    case "land scaping":
    case "landscaping":
      return "#e3688b"; // Medium orange
    case "maintenance":
      return "#ab4987"; // Medium pink
    case "Cleaning":
      return "#ab4987"; // Medium pink
    case "cleaning":
      return "#ab4987"; // Medium pink
    default:
      return "#ab4987"; // Medium gray
  }
};

const getStatusSecondaryColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "gardening":
      return "#cbfac4"; // Light green
    case "plumbing":
      return "#dcecf9"; // Light blue
    case "land scaping":
    case "landscaping":
      return "#FFFFC5"; // Light orange
    case "maintenance":
      return "#FFD1DE"; // Light pink
    case "Cleaning":
      return "#cbc3e3"; // Medium pink
    case "cleaning":
      return "#cbc3e3"; // Medium pink
    default:
      return "#9e9e9e"; // Light gray
  }
};

// Define types for better type safety
export type RosterEvent = {
  id: string;
  employeeId: string;
  employeeName: string;
  startAt: Date;
  endAt: Date;
  hours: number;
  jobTitle: string;
  team: string;
  availability: string;
  role: string;
  notes?: string;
  repeatEnabled: boolean;
  date: Date;
  timeLabel: string;
  status: string;
  time: string;
  duration: string;
  durationMinutes?: number;
  rosterId: string;
  shiftId?: string;
  isActive: boolean
};

// Draggable Event Component
function DraggableEvent({
  event,
  onClick,
  onEventSelect,
  isDragging = false,
  stackPosition = 0,
  totalInStack = 1,
  showDeletedEvent = false,
  isPastSlot=false,
  heightPx,
}: {
  event: RosterEvent;
  onClick: () => void;
  onEventSelect: () => void;
  isDragging?: boolean;
  stackPosition?: number;
  totalInStack?: number;
  showDeletedEvent: boolean;
  isPastSlot: boolean;
  heightPx?: number;
}) {
  const [lastClickTime, setLastClickTime] = useState<number>(0);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: sortableIsDragging,
  } = useSortable({
    id: event.id,
    data: {
      type: "event",
      event,
    },
    disabled: isPastSlot
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: sortableIsDragging ? 0.5 : 1,
  };

  const deletedStyle = {
      transform: CSS.Transform.toString(transform),
      transition,
      opacity: sortableIsDragging ? 0.5 : 1,
      textDecoration: 'line-through'
    };

  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const now = Date.now();
    const isDoubleClick = now - lastClickTime < 300;
    setLastClickTime(now);

    if (isDoubleClick) {
      onClick();
    } else {
      onEventSelect()
    }
  };

  // If heightPx provided (duration-based), use that; otherwise fall back to stack-based classes
  const heightClass = heightPx ? "" : totalInStack > 2 ? "h-12" : totalInStack > 1 ? "h-16" : "h-20";
  const fontSize = totalInStack > 2 ? "text-xs" : "text-sm";
  const heightStyle = heightPx ? { height: `${heightPx}px` } : {};

  if(!event.isActive && !showDeletedEvent) {
    return null
  }
  return (
    <div ref={setNodeRef} style={(!event.isActive && showDeletedEvent) ? deletedStyle : style } className={`group relative ${isDragging ? "pointer-events-none" : ""}`}>
      <div
        {...attributes}
        {...listeners}
        onClick={handleCardClick}
        className={`rounded p-1.5 hover:shadow-md transition-all relative bg-white cursor-grab active:cursor-grabbing w-full overflow-hidden border-l-3 ${heightClass} ${fontSize}`}
        style={{
          ...heightStyle,
          backgroundColor: getStatusSecondaryColor(event.status),
          borderLeftColor: getStatusColor(event.status),
        }}
      >
        <div className="overflow-hidden h-full flex flex-col justify-center">
          <div className="font-bold text-gray-900 text-[10px] leading-none break-words overflow-hidden">
            {event.employeeName}
          </div>
          {heightClass !== "h-12" && (
            <div className="flex items-center gap-2 mt-0.5">
              {event.time && (
                <div className="text-gray-600 text-[8px] flex items-center gap-0.5">
                  <Clock size={10} />
                  {event.time}
                </div>
              )}
              <div className="text-gray-700 text-[8px] font-bold overflow-hidden">{event.duration} - {event.status}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Droppable Day Column Component
function DroppableDay({
  date,
  dayName,
  dayNumber,
  events,
  onEventClick,
  onEventSelect,
  activeEvent,
  onEmptySlotClick,
  isToday = false,
  hideHeader = false,
  showDeletedEvent = false,
  slotMinutes = 60,
}: {
  date: Date;
  dayName: string;
  dayNumber: number;
  events: RosterEvent[];
  onEventClick: (event: RosterEvent) => void;
  onEventSelect: (event: RosterEvent) => void;
  activeEvent: RosterEvent | null;
  onEmptySlotClick?: (hour: number, minute: number) => void;
  isToday?: boolean;
  hideHeader?: boolean;
  showDeletedEvent: boolean;
  slotMinutes?: number;
}) {
  const slotsPerHour = 60 / slotMinutes;
  // Use a consistent date format that avoids timezone issues
  const dayId = `day-${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const { setNodeRef, isOver } = useDroppable({
    id: dayId,
    data: {
      type: "day",
      date: date,
    },
  });

  return (
    <div ref={setNodeRef} className={`border-r border-gray-200 bg-white transition-colors ${isOver ? "bg-blue-50 border-blue-200" : ""}`}>
      {/* Header - only show if not hidden */}
      {!hideHeader && (
        <div
          className={`h-12 border-b border-gray-200 p-2 flex items-center justify-center ${
            isToday ? "bg-blue-50 border-b-blue-200" : "bg-gray-50"
          }`}
        >
          <div className="text-center">
            <div className={`text-sm font-medium ${isToday ? "text-blue-600" : "text-gray-900"}`}>
              {dayName}
              {isToday ? (
                <span className="ml-1 bg-blue-600 text-white px-1.5 py-0.5 rounded-full text-xs font-bold">{dayNumber}</span>
              ) : (
                ` ${dayNumber}`
              )}
            </div>
          </div>
        </div>
      )}

      {/* Events Container with Time Slot Grid */}
      <div className="relative">
        {Array.from({ length: 24 * slotsPerHour }, (_, slotIndex) => {
          const hour = Math.floor(slotIndex / slotsPerHour);
          const minute = (slotIndex % slotsPerHour) * slotMinutes;
          // Filter events for this time slot
          const slotEvents = events.filter((event) => {
            if (!event.time) return slotIndex === 0;

            const timeMatch = event.time.match(/(\d{1,2}):?(\d{0,2})\s*(AM|PM)/i);
            if (!timeMatch) return false;

            let eventHour = parseInt(timeMatch[1]);
            const eventMinute = parseInt(timeMatch[2]) || 0;
            const period = timeMatch[3].toUpperCase();

            if (period === "PM" && eventHour !== 12) eventHour += 12;
            if (period === "AM" && eventHour === 12) eventHour = 0;

            return eventHour === hour && eventMinute >= minute && eventMinute < minute + slotMinutes;
          });

          const slotId = `${dayId}-${hour}-${minute}`;

          return (
            <TimeSlotDropZone
              key={slotId}
              slotId={slotId}
              hour={hour}
              minute={minute}
              slotMinutes={slotMinutes}
              events={slotEvents}
              onEventClick={onEventClick}
              onEventSelect={onEventSelect}
              onEmptySlotClick={onEmptySlotClick}
              activeEvent={activeEvent}
              showDeletedEvent={showDeletedEvent}
              slotDate={date}
            />
          );
        })}
      </div>
    </div>
  );
}

// Time Slot Drop Zone Component
function TimeSlotDropZone({
  slotId,
  hour,
  minute = 0,
  slotMinutes = 60,
  events,
  onEventClick,
  onEventSelect,
  activeEvent: _activeEvent,
  onEmptySlotClick,
  showDeletedEvent,
  slotDate
}: {
  slotId: string;
  hour: number;
  minute?: number;
  slotMinutes?: number;
  events: RosterEvent[];
  onEventClick: (event: RosterEvent) => void;
  onEventSelect: (event: RosterEvent) => void;
  activeEvent: RosterEvent | null;
  onEmptySlotClick?: (hour: number, minute: number) => void;
  showDeletedEvent: boolean;
  slotDate: Date;
}) {
  // Check if this time slot is in the past
  const now = new Date();
  const slotDateTime = new Date(slotDate);
  slotDateTime.setHours(hour, minute + slotMinutes, 0, 0);
  const isPastSlot = slotDateTime < now;

  const slotPx = slotMinutes === 15 ? 24 : slotMinutes === 30 ? 48 : 96;

  const { setNodeRef, isOver } = useDroppable({
    id: slotId,
    data: {
      type: "timeSlot",
      hour,
      minute,
    },
    disabled: isPastSlot,
  });

  const eventIds = events.map((e) => e.id);

  return (
    <div
      ref={setNodeRef}
      className={`border-b border-gray-200 p-1 transition-all duration-200 relative flex items-start ${
        isPastSlot ? "bg-gray-100 opacity-60" : isOver ? "bg-blue-100 border-blue-300 ring-2 ring-blue-200" : "hover:bg-gray-25"
      }`}
      onClick={() => {
        if (!isPastSlot && events.length === 0 && onEmptySlotClick) {
          onEmptySlotClick(hour, minute);
        }
      }}
      style={{ height: `${slotPx}px`, cursor: isPastSlot ? "not-allowed" : events.length === 0 ? "pointer" : "default" }}
    >
      <SortableContext items={eventIds} strategy={verticalListSortingStrategy}>
        {/* Events absolutely positioned so they can span multiple hour rows */}
        {events.map((event, index) => {
          const timeMatch = event.time?.match(/(\d{1,2}):?(\d{0,2})\s*(AM|PM)/i);
          const startMinute = timeMatch ? parseInt(timeMatch[2]) || 0 : 0;
          const topPx = (startMinute / 60) * slotPx;
          const durationMins = event.durationMinutes ?? (event.hours ? event.hours * 60 : 60);
          const heightPx = Math.max(28, (durationMins / 60) * slotPx);
          // Side-by-side for overlapping events (max 3 columns)
          const total = Math.min(events.length, 3);
          const colWidth = 100 / total;
          const leftPct = (index % 3) * colWidth;
          return (
            <div
              key={event.id}
              style={{
                position: "absolute",
                top: `${topPx}px`,
                height: `${heightPx}px`,
                left: `${leftPct}%`,
                width: `${colWidth - 1}%`,
                zIndex: 10,
              }}
            >
              <DraggableEvent
                event={event}
                onClick={() => onEventClick(event)}
                onEventSelect={() => onEventSelect(event)}
                showDeletedEvent={showDeletedEvent}
                isPastSlot={isPastSlot}
                heightPx={heightPx}
              />
            </div>
          );
        })}
        {events.length > 3 && (
          <div className="absolute bottom-0 right-0 z-20">
            <span className="text-[9px] text-gray-500 bg-gray-100 px-1 rounded font-bold">+{events.length - 3}</span>
          </div>
        )}
      </SortableContext>

      {/* Drop indicator */}
      {isOver && (
        <div className="absolute inset-0 border-2 border-dashed border-blue-400 bg-blue-50 bg-opacity-50 rounded pointer-events-none flex items-center justify-center">
          <span className="text-xs text-blue-600 font-medium bg-white px-2 py-1 rounded shadow">Drop here</span>
        </div>
      )}
    </div>
  );
}

// Droppable Month Day Component
function DroppableMonthDay({
  date,
  isCurrentMonth,
  isToday,
  isSelectedDay,
  events,
  totalJobs,
  onEventClick,
  activeEvent,
  onNewEventClick,
  onDayEventsClick,
}: {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelectedDay: boolean;
  events: RosterEvent[];
  totalJobs: number;
  onEventClick: (event: RosterEvent) => void;
  activeEvent: RosterEvent | null;
  onNewEventClick: (date: Date) => void;
  onDayEventsClick: (events: RosterEvent[], date: Date) => void;
}) {
  const dayId = `month-day-${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const eventIds = events.map((event) => event.id);

  // Check if this day is in the past
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const isPastDay = dayDate < today;

  const { setNodeRef, isOver } = useDroppable({
    id: dayId,
    data: {
      type: "monthDay",
      date: date,
    },
    disabled: isPastDay,
  });

  return (
    <div
      ref={setNodeRef}
      className={`h-20 border-r border-b border-gray-200 p-1.5 transition-colors relative text-xs ${
        !isCurrentMonth ? "bg-gray-50 text-gray-400" : isPastDay ? "bg-gray-100 opacity-60" : "bg-white"
      } ${isToday ? "bg-blue-50 border-blue-200" : ""} ${isSelectedDay ? "ring-2 ring-blue-500 bg-blue-25" : ""} ${
        !isPastDay && isOver ? "bg-green-50 border-green-200" : !isPastDay ? "hover:bg-gray-50" : ""
      } ${totalJobs === 0 && isCurrentMonth && !isPastDay ? "hover:bg-blue-50" : ""}`}
      style={{ cursor: isPastDay ? "not-allowed" : "pointer" }}
      onClick={(e) => {
        console.log("Day clicked:", date.toDateString(), "totalJobs:", totalJobs, "isCurrentMonth:", isCurrentMonth, "isPastDay:", isPastDay);
        if (isCurrentMonth && !isPastDay) {
          e.stopPropagation();
          if (totalJobs === 0) {
            console.log("Opening new event modal for empty cell");
            onNewEventClick(date);
          } else {
            console.log("Cell has events, not opening new event modal");
          }
        }
      }}
    >
      {/* Date Number and Total Rosters Row */}
      <div className="flex items-center justify-between mb-1">
        {isToday ? (
          <div className="bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">
            {date.getDate()}
          </div>
        ) : (
          <div className={`text-sm font-medium ${isCurrentMonth ? "text-gray-900" : "text-gray-400"}`}>{date.getDate()}</div>
        )}
        {totalJobs > 0 && isCurrentMonth && (
          <div
            className="text-xs text-blue-600 leading-none cursor-pointer hover:text-blue-800 hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              // Show modal with all events for this day
              onDayEventsClick(events, date);
            }}
          >
            Total Rosters {totalJobs}
          </div>
        )}
      </div>

      {/* Calendar and Location Icons Row - Centered */}
      {isCurrentMonth && (
        <div className="flex items-center justify-center gap-2 mb-1">
          {/* Calendar Icon */}
          <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          {/* Location Icon */}
          <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        </div>
      )}

      {/* Status Numbers Row - Centered */}
      {totalJobs > 0 && isCurrentMonth && (
        <div className="flex items-center justify-center gap-2">
          {(() => {
            // Create status counts in specific order: Gardening, Plumbing, Landscaping, Maintenance
            const statusOrder = ["Gardening", "Plumbing", "Land Scaping", "Landscaping", "Maintenance"];
            const statusCounts = events.reduce((acc, event) => {
              acc[event.status] = (acc[event.status] || 0) + 1;
              return acc;
            }, {} as Record<string, number>);

            return statusOrder
              .map((status) => {
                const count = statusCounts[status];
                if (!count) return null;

                return (
                  <DraggableStatusIndicator
                    key={status}
                    status={status}
                    count={count}
                    events={events.filter((e) => e.status === status)}
                    onEventClick={onEventClick}
                    isDragging={events.some((e) => e.status === status && activeEvent?.id === e.id)}
                  />
                );
              })
              .filter(Boolean);
          })()}
        </div>
      )}

      {/* Drop indicator */}
      {isOver && (
        <div className="absolute inset-0 border-2 border-dashed border-green-400 bg-green-50 bg-opacity-30 rounded pointer-events-none flex items-center justify-center">
          <span className="text-xs text-green-600 font-medium bg-white px-2 py-1 rounded shadow">Drop here</span>
        </div>
      )}
    </div>
  );
}

// Draggable Status Indicator Component for Month View
function DraggableStatusIndicator({
  status,
  count,
  events,
  onEventClick,
  isDragging = false,
}: {
  status: string;
  count: number;
  events: RosterEvent[];
  onEventClick: (event: RosterEvent) => void;
  isDragging?: boolean;
}) {
  // Use the first event of this status as the draggable item
  const representativeEvent = events[0];

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging: draggableIsDragging,
  } = useDraggable({
    id: representativeEvent.id,
    data: {
      type: "statusGroup",
      status,
      events,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: draggableIsDragging ? 0.5 : 1,
    color: getStatusColor(status),
  };

  return (
    <span
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`inline-block text-xs px-1 py-0.5 rounded cursor-grab active:cursor-grabbing font-bold ${
        isDragging || draggableIsDragging ? "pointer-events-none" : ""
      }`}
      onClick={(e) => {
        e.stopPropagation();
        if (events.length === 1) {
          onEventClick(events[0]);
        } else {
          onEventClick(events[0]);
        }
      }}
    >
      {count}
    </span>
  );
}

// Droppable Team Cell Component for Teams View
function DroppableTeamCell({
  team,
  hour,
  isPast,
  isCurrentHour,
  currentMinuteOffset,
  children,
  onEmptyCellClick,
}: {
  team: string;
  hour: number;
  isPast: boolean;
  isCurrentHour: boolean;
  currentMinuteOffset: number;
  children: React.ReactNode;
  onEmptyCellClick: () => void;
}) {
  const cellId = `team-${team}-${hour}`;
  const { setNodeRef, isOver } = useDroppable({
    id: cellId,
    data: {
      type: "teamCell",
      team,
      hour,
    },
    disabled: isPast,
  });

  return (
    <div
      ref={setNodeRef}
      key={`${team}-${hour}`}
      className={`h-20 border-b border-r border-gray-200 relative ${
        isPast ? "bg-gray-100 opacity-60" : isOver ? "bg-blue-50 ring-2 ring-blue-300" : "hover:bg-gray-50"
      }`}
      style={{ cursor: isPast ? "not-allowed" : "pointer" }}
      onClick={() => { if (!isPast) onEmptyCellClick(); }}
    >
      {/* {isCurrentHour && (
        <div
          className="absolute left-0 right-0 z-20 pointer-events-none"
          style={{ top: `${currentMinuteOffset}px` }}
        >
          <div className="flex items-center">
            <div className="w-2 h-2 rounded-full bg-red-500 -ml-1"></div>
            <div className="flex-1 h-0.5 bg-red-500"></div>
          </div>
        </div>
      )} */}
      {children}
      {isOver && (
        <div className="absolute inset-0 border-2 border-dashed border-blue-400 bg-blue-50 bg-opacity-50 rounded pointer-events-none flex items-center justify-center z-20">
          <span className="text-xs text-blue-600 font-medium bg-white px-2 py-1 rounded shadow">Drop here</span>
        </div>
      )}
    </div>
  );
}

// Draggable Team Event Card Component for Teams View
function DraggableTeamEventCard({
  event,
  topPx,
  heightPx,
  onClick,
}: {
  event: RosterEvent;
  topPx: number;
  heightPx: number;
  onClick: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: event.shiftId || event.id,
    data: {
      type: "event",
      event,
    },
  });

  const style: React.CSSProperties = {
    top: `${topPx}px`,
    height: `${heightPx}px`,
    backgroundColor: getStatusSecondaryColor(event.status),
    borderLeftColor: getStatusColor(event.status),
    borderLeftWidth: "3px",
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className="absolute left-0.5 right-0.5 rounded-md px-1.5 py-0.5 text-xs cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow border-l-3 overflow-hidden z-10"
      style={style}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <div className="font-medium text-gray-900 truncate leading-tight">
        {event.employeeName}
      </div>
      {heightPx >= 36 && (
        <div className="text-[10px] text-gray-600 truncate">
          {event.time} - {event.duration }
        </div>
      )}
      {heightPx >= 52 && event.role && (
        <div className="text-[10px] text-gray-500 truncate">
          {event.role}
        </div>
      )}
    </div>
  );
}

// Sample data with dynamic dates relative to today in Sydney timezone
const generateSampleEvents = (): RosterEvent[] => {
  const today = new Date();
  const events: RosterEvent[] = [
    // Today's events
    
  ];

  return events;
};

const sampleEvents = generateSampleEvents();
const sampleJobs: RosterEvent[] = [
  // Monday 18 (today) - Morning 9:00 AM slot with multiple properties
  
];

function RosterCalendarContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get("tenantId");
  const tabParam = searchParams.get("tab");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [calendarDateTime, setCalendarDateTime] = useState('');
  const start = new Date();
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  // Determine active sidebar item based on URL tab parameter
  const activeSidebarItem = tabParam === "jobs" ? "jobs" : "calendar";

  // Settings-derived calendar configuration
  const { jobSettings } = useTenantSettingsStore();
  const parseWorkHour = (label: string, fallback: number) => {
    if (!label || label === 'Midnight') return 0;
    const m = label.match(/(\d+)\s*(AM|PM)/i);
    if (!m) return fallback;
    let h = parseInt(m[1]);
    if (m[2].toUpperCase() === 'PM' && h !== 12) h += 12;
    if (m[2].toUpperCase() === 'AM' && h === 12) h = 0;
    return h;
  };
  const startHour = parseWorkHour((jobSettings?.workHoursFrom as string) ?? '', 6);
  const resizeCalendarTo = (jobSettings?.resizeCalendarTo as string) ?? '';
  const slotMinutes = resizeCalendarTo.startsWith('15') ? 15 : resizeCalendarTo.startsWith('30') ? 30 : 60;
  const slotsPerHour = 60 / slotMinutes;
  const workWeekSetting = (jobSettings?.workWeek as string) ?? '';
  const workWeekDays = workWeekSetting.startsWith('7') ? 7 : workWeekSetting.startsWith('6') ? 6 : 5;
  const SHOW_WEEKENDS = workWeekDays > 5;
  const weekDayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].slice(0, workWeekDays);
  const colWidth = (96 / workWeekDays).toFixed(1);
  const weekGridTemplate = `4% ${Array(workWeekDays).fill(`${colWidth}%`).join(' ')}`;
  const defaultViewSetting = (jobSettings?.defaultView as string) ?? '';
  const defaultView: "day" | "week" | "month" = defaultViewSetting.startsWith('Day') ? 'day' : defaultViewSetting.startsWith('Month') ? 'month' : 'week';

  // Calendar state - Week view (November 25-29, 2025)
  const [currentWeek, setCurrentWeek] = useState(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const monday = new Date(today);
    monday.setDate(today.getDate() - daysFromMonday);
    return monday;
  });

  // Current day for day navigation
  const [currentDay, setCurrentDay] = useState(() => {
    return new Date();
  });

  // Current month for month navigation
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [currentYear, setCurrentYear] = useState(() => {
    return new Date().getFullYear();
  });
  const [events, setEvents] = useState<RosterEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<RosterEvent[]>([]);
  const [calendarView, setCalendarView] = useState<"day" | "week" | "month" | "yearly" | "map" | "teams" | "role">(defaultView);
  const [allTeams, setAllTeams] = useState<{ id: string; name: string }[]>([]);

  // Load events from localStorage on component mount
//   useEffect(() => {
//     const savedEvents = localStorage.getItem("calendarEvents");
//     if (savedEvents) {
//       try {
//         const parsedEvents = JSON.parse(savedEvents).map((event: any) => ({
//           ...event,
//           date: new Date(event.date), // Convert date strings back to Date objects
//         }));
//         console.log("📦 Loaded events from localStorage:", parsedEvents.length);
//         setEvents(parsedEvents);
//       } catch (error) {
//         console.error("Error loading events from localStorage:", error);
//         // Fallback to sample data if there's an error
//         setEvents(sampleJobs);
//       }
//     } else {
//       // If no saved events, use sample data
//       console.log("📦 No saved events found, using sample data");
//       setEvents(sampleJobs);
//     }
//   }, []);

  // Save events to localStorage whenever events change
//   useEffect(() => {
//     if (events.length > 0) {
//       console.log("💾 Saving events to localStorage:", events.length);
//       localStorage.setItem("calendarEvents", JSON.stringify(events));
//     }
//   }, [events]);
    const fetchRoaster = async (view: "day" | "week" | "month" | "yearly" | "map" | "teams" | "role" = calendarView) => {
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

            const toLocalDateStr = (date: Date) => {
                const y = date.getFullYear();
                const m = String(date.getMonth() + 1).padStart(2, '0');
                const d = String(date.getDate()).padStart(2, '0');
                return `${y}-${m}-${d}`;
            };

            let startDate: string;
            let endDateStr: string;

            if (view === "day" || view === "teams" || view === "role") {
                // Day view & Teams view: fetch just that day
                startDate = toLocalDateStr(currentDay);
                endDateStr = toLocalDateStr(currentDay);
            } else if (view === "yearly") {
                // Yearly view: fetch the entire year
                startDate = `${currentYear}-01-01`;
                endDateStr = `${currentYear}-12-31`;
            } else if (view === "month") {
                // Month view: fetch the entire month plus padding for calendar display
                const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
                // Start from the Sunday before the first day of month (for calendar grid)
                const startOfCalendar = new Date(firstDayOfMonth);
                startOfCalendar.setDate(startOfCalendar.getDate() - firstDayOfMonth.getDay());
                // End at 42 days from start (6 weeks for calendar grid)
                const endOfCalendar = new Date(startOfCalendar);
                endOfCalendar.setDate(endOfCalendar.getDate() + 41);
                startDate = toLocalDateStr(startOfCalendar);
                endDateStr = toLocalDateStr(endOfCalendar);
            } else {
                // Week view (default): fetch the week
                startDate = toLocalDateStr(currentWeek);
                const endDate = new Date(currentWeek);
                const daysToFetch = workWeekDays - 1;
                endDate.setDate(endDate.getDate() + daysToFetch);
                endDate.setHours(23, 59, 59);
                endDateStr = toLocalDateStr(endDate);
            }

            const response = await fetch(`${apiUrl}/rosters/calendar?tenantId=${tenantId}&startDate=${startDate}&endDate=${endDateStr}`);
            if(response.ok) {
                let jobEvents: RosterEvent[] = await response.json();
                if(jobEvents.length) {
                  jobEvents = jobEvents.map((jobEvent: RosterEvent) => {
                    const jobTime = new Date(jobEvent.date);
                    const timeOnly = new Date(jobEvent.date).toLocaleTimeString(undefined, {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    });
                    return {
                      ...jobEvent,
                      date: jobTime,
                      time: timeOnly
                    }
                  })
                  setEvents(jobEvents);
                }
                setEvents(jobEvents);
                console.log(`✅ Loaded ${jobEvents.length} quote events`);
            }
            
        } catch (error) {
            console.error('Failed to load quotes:', error);
            setEvents([]); // Fallback to empty
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        if (tenantId) fetchRoaster(calendarView);
    }, [tenantId, currentWeek, currentDay, currentMonth, currentYear, calendarView]);

    // Fetch all teams for the teams view
    useEffect(() => {
        if (!tenantId) return;
        const fetchAllTeams = async () => {
            try {
                const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
                const res = await fetch(`${apiUrl}/teams?tenantId=${tenantId}`);
                if (!res.ok) return;
                const data = await res.json();
                setAllTeams(Array.isArray(data) ? data.filter((t: any) => t.name).map((t: any) => ({ id: t.id, name: t.name })) : []);
            } catch (err) {
                console.error("Error fetching teams:", err);
            }
        };
        fetchAllTeams();
    }, [tenantId]);

     const onSave = () => {
        fetchRoaster()
     }

  // History panel handlers
  const handleEditShift = (rosterId: string, shiftId: string) => {
    // Try to find the event by rosterId and shiftId
    let event = events.find(e => e.rosterId === rosterId && e.shiftId === shiftId);

    // If not found by shiftId, try to find by rosterId only
    if (!event) {
      event = events.find(e => e.rosterId === rosterId);
    }

    // If still not found, create a minimal event object to open the modal
    if (!event) {
      event = {
        id: shiftId || '',
        rosterId: rosterId,
        shiftId: shiftId,
        employeeId: '',
        employeeName: '',
        startAt: new Date(),
        endAt: new Date(),
        hours: 1,
        jobTitle: '',
        team: '',
        availability: 'Confirmed',
        role: '',
        notes: '',
        repeatEnabled: false,
        date: new Date(),
        timeLabel: '',
        status: '',
        time: '',
        duration: '1 hr',
        isActive: true
      } as RosterEvent;
    }

    setSelectedEvent(event);
    setCurrentShiftId(shiftId);
    setShowHistory(false);
    setShowEventModal(true);
  };

  const handleCloseHistory = () => {
    setShowHistory(false);
    setSelectedEvent(null);
    setCurrentShiftId(undefined);
  };

  const handleRefreshAfterHistoryAction = () => {
    fetchRoaster();
    setShowHistory(false);
    setSelectedEvent(null);
    setCurrentShiftId(undefined);
  };

  // Handle drag drop update for single or all roster shifts
  const handleDragDropUpdate = async (mode: 'single' | 'all') => {
    if (!dragDropData) return;

    const { event, newDate, newTime } = dragDropData;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

    try {
      // Check if this is a roster event with shiftId
      if (!event.shiftId) {
        console.error('Missing shiftId for roster event');
        return;
      }

      // Combine newDate with newTime if provided, otherwise use event's existing time
      const targetTime = newTime || event.time || '12:00 AM';

      // Parse the time string to get hours and minutes
      const timeMatch = targetTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!timeMatch) {
        console.error('Invalid time format:', targetTime);
        return;
      }

      let hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);
      const period = timeMatch[3].toUpperCase();

      // Convert to 24-hour format
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;

      // Create the full datetime by combining newDate with the time
      const datetime = new Date(newDate);
      datetime.setHours(hours, minutes, 0, 0);

      // Get duration from event or use default
      const duration = event.duration || '1h';

      if (mode === 'single') {
        // Update only this shift
        const response = await fetch(`${apiUrl}/rosters/shifts/${event.shiftId}/update`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            rosterId: event.rosterId,
            datetime: datetime.toISOString(),
            duration,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to update shift');
        }
      } else {
        // Update all future shifts
        const response = await fetch(`${apiUrl}/rosters/shifts/${event.shiftId}/update-all`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            rosterId: event.rosterId,
            datetime: datetime.toISOString(),
            duration,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to update all shifts');
        }
      }

      // Close modal and refresh events
      setShowDragDropModal(false);
      setDragDropData(null);

      // Reload events from API
      fetchRoaster();
    } catch (error) {
      console.error('Error updating shift(s):', error);
      alert('Failed to update shift(s). Please try again.');
    }
  };

  // Debug logging
  console.log("📊 Total sampleJobs:", sampleJobs.length);
  console.log("📊 Current events:", events.length);
  console.log("📊 Current filteredEvents:", filteredEvents.length);
  console.log("📅 Today is:", new Date().toLocaleDateString("en-AU"));
  console.log("📅 Current week starts:", currentWeek.toLocaleDateString("en-AU"));

  // Find events for today specifically
  const sydneyToday = new Date();
//   const todaysEvents = filteredEvents.filter((event) => event.date.toDateString() === sydneyToday.toDateString());
//   console.log(
//     "🎯 Today's events found:",
//     todaysEvents.length,
//     todaysEvents.map((e) => e.title)
//   );

  const [loading, setLoading] = useState(false);

  // Filter state
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal state
  const [showEventModal, setShowEventModal] = useState(false);
  const [showNewEventModal, setShowNewEventModal] = useState(false);
  const [showDayEventsModal, setShowDayEventsModal] = useState(false);
  const [selectedDayEvents, setSelectedDayEvents] = useState<RosterEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<RosterEvent | null>(null);
  const [showDeletedEvents, setShowDeletedEvents] = useState<boolean>(false);

  // History panel state
  const [showHistory, setShowHistory] = useState(false);
  const [currentShiftId, setCurrentShiftId] = useState<string | undefined>(undefined);
  const [editMode, setEditMode] = useState<'roster' | 'single-shift' | 'all-shifts'>('roster');

  // Drag and drop modal state for roster shifts
  const [showDragDropModal, setShowDragDropModal] = useState(false);
  const [dragDropData, setDragDropData] = useState<{
    event: RosterEvent;
    newDate: Date;
    newTime?: string;
  } | null>(null);

  // Refs for scrollable containers
  const weekViewScrollRef = useRef<HTMLDivElement>(null);
  const dayViewScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to start hour when view changes
  useEffect(() => {
    const scrollToStartHour = () => {
      const slotH = slotMinutes === 15 ? 24 : slotMinutes === 30 ? 48 : 96;
      const scrollPosition = startHour * slotsPerHour * slotH;

      if (calendarView === 'week' && weekViewScrollRef.current) {
        weekViewScrollRef.current.scrollTop = scrollPosition;
      } else if (calendarView === 'day' && dayViewScrollRef.current) {
        dayViewScrollRef.current.scrollTop = scrollPosition;
      }
    };

    const timeoutId = setTimeout(scrollToStartHour, 100);
    return () => clearTimeout(timeoutId);
  }, [calendarView, startHour]);

  const handleJobSave = (jobData: any) => {
    console.log("✅ Job data to save:", jobData);
    // Send to API: POST /jobs with jobData
    // Maps perfectly to Job + JobVisit + JobItem
  };
  // Form state for editing events
  

  

  // Google Places Autocomplete refs and state
  
  

  // Drag and Drop state
  const [activeEvent, setActiveEvent] = useState<RosterEvent | null>(null);

  // Google Maps state
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [isGoogleMapsLoaded, setIsGoogleMapsLoaded] = useState(false);
  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);
  // Sensors for drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3, // Reduced from 8 to make dragging more responsive
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  

  // Handle Google Maps API load
  const handleGoogleLoad = () => {
    console.log("🗺️ Google Maps API loaded");
    setIsGoogleLoaded(true);
    setIsGoogleMapsLoaded(true);
  };

  // Check if Google Maps is already loaded (e.g. when navigating from another route)
  useEffect(() => {
    if (window.google?.maps) {
      console.log("🗺️ Google Maps API already available");
      setIsGoogleLoaded(true);
      setIsGoogleMapsLoaded(true);
    }
  }, []);

  // Check if mobile and handle responsive behavior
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

  // Get week dates
  const getWeekDates = (startDate: Date) => {
    const dates = [];
    const daysToShow = workWeekDays;
    for (let i = 0; i < daysToShow; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const weekDates = getWeekDates(currentWeek);
  console.log(
    "📅 Week dates:",
    weekDates.map((d) => d.toLocaleDateString("en-AU"))
  );

  // Format week range for display
  const formatWeekRange = (startDate: Date) => {
    const dates = getWeekDates(startDate);
    const firstDay = dates[0];
    const lastDay = dates[dates.length - 1];

    const formatOptions: Intl.DateTimeFormatOptions = {
      month: "long",
      day: "numeric",

    };

    const startFormatted = firstDay.toLocaleDateString("en-AU", formatOptions);
    const endFormatted = lastDay.toLocaleDateString("en-AU", formatOptions);
    const year = firstDay.getFullYear();

    return `${startFormatted} - ${endFormatted}, ${year}`;
  };

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    const dateEvents = filteredEvents.filter((event) => {
        const eventDate = typeof event.date === 'string' 
        ? new Date(event.date) 
        : event.date;
      const eventDateString = eventDate?.toDateString();
      const queryDateString = date.toDateString();
      const matches = eventDateString === queryDateString;
        console.log("eventDateString, queryDateString, event.jobId")
        console.log(eventDateString, queryDateString, event.id)
        console.log(event)
      if (matches) {
        console.log(`✅ Found event on ${queryDateString}: ${event.employeeName}`);
      }

      return matches;
    });

    console.log(`🗓️ Events for ${date.toDateString()}:`, dateEvents.length, "events found");
    if (dateEvents.length > 0) {
      console.log(dateEvents)
      console.log(
        "📋 Event details:",
        dateEvents.map((e) => ({ id: e.id, title: e.employeeName, time: e.time }))
      );
    }
    return dateEvents;
  };

  // Navigate weeks
  const navigateWeek = (direction: "prev" | "next") => {
    const newDate = new Date(currentWeek);
    newDate.setDate(currentWeek.getDate() + (direction === "next" ? 7 : -7));
    setCurrentWeek(newDate);

    // Keep currentDay within the new week - adjust to the same day of week in the new week
    const dayOfWeekOffset = currentDay.getDay() === 0 ? 6 : currentDay.getDay() - 1; // Convert to Monday=0 format
    const newCurrentDay = new Date(newDate);
    newCurrentDay.setDate(newDate.getDate() + dayOfWeekOffset);
    setCurrentDay(newCurrentDay);
  };

  // Navigate days
  const navigateDay = (direction: "prev" | "next") => {
    const newDate = new Date(currentDay);
    newDate.setDate(currentDay.getDate() + (direction === "next" ? 1 : -1));
    setCurrentDay(newDate);

    // Update the week view to show the week containing the selected day
    const dayOfWeek = newDate.getDay();
    const monday = new Date(newDate);
    monday.setDate(newDate.getDate() - dayOfWeek + 1); // Get Monday of the week containing the selected day
    setCurrentWeek(monday);
  };

  // Navigate months
  const navigateMonth = (direction: "prev" | "next") => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + (direction === "next" ? 1 : -1));
    setCurrentMonth(newMonth);
  };

  const navigateYear = (direction: "prev" | "next") => {
    setCurrentYear((prev) => prev + (direction === "next" ? 1 : -1));
  };

  // Format month display
  const formatMonthDisplay = (date: Date) => {
    return date.toLocaleDateString("en-AU", {
      month: "long",
      year: "numeric",

    });
  };

  const goToToday = () => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const monday = new Date(today);
    monday.setDate(today.getDate() - daysFromMonday);
    setCurrentWeek(monday);
    console.log("🏠 Navigating to current week starting:", monday.toLocaleDateString("en-AU"));
  };

  // Handle view change
  const handleViewChange = (view: "day" | "week" | "month" | "yearly" | "map" | "teams" | "role") => {
    setCalendarView(view);
    console.log(`Switched to ${view} view`);

    // Fetch calendar events based on the new view
    if (tenantId && (view === "day" || view === "week" || view === "month" || view === "yearly" || view === "teams")) {
      fetchRoaster(view);
    }

    // Initialize map when switching to map view
    if (view === "map" && isGoogleMapsLoaded && mapRef.current && !map) {
      initializeMap();
    }
  };

  // Initialize Google Map
  const initializeMap = () => {
    if (!mapRef.current || !window.google) return;

    const mapOptions = {
      center: { lat: -33.8688, lng: 151.2093 }, // Sydney coordinates
      zoom: 12,
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      styles: [
        {
          featureType: "poi",
          elementType: "labels",
          stylers: [{ visibility: "off" }],
        },
      ],
    };

    const newMap = new google.maps.Map(mapRef.current, mapOptions);
    setMap(newMap);

    // Add markers for events
    // addEventMarkers(newMap);
  };

  // Add markers for calendar events
//   const addEventMarkers = (mapInstance: google.maps.Map) => {
//     const geocoder = new google.maps.Geocoder();
//     const infoWindow = new google.maps.InfoWindow();

//     filteredEvents.forEach((event) => {
//       if (event.location) {
//         geocoder.geocode({ address: event.location + ", Sydney, Australia" }, (results, status) => {
//           if (status === "OK" && results && results[0]) {
//             const marker = new google.maps.Marker({
//               position: results[0].geometry.location,
//               map: mapInstance,
//               title: event.title,
//               icon: {
//                 url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
//                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
//                     <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="${getStatusColor(
//                       event.status
//                     )}"/>
//                     <circle cx="12" cy="9" r="2.5" fill="white"/>
//                   </svg>
//                 `)}`,
//                 scaledSize: new google.maps.Size(24, 24),
//                 anchor: new google.maps.Point(12, 24),
//               },
//             });

//             marker.addListener("click", () => {
//               const content = `
//                 <div class="p-3 max-w-xs">
//                   <h3 class="font-medium text-gray-900 mb-2">${event.title}</h3>
//                   <p class="text-sm text-gray-600 mb-1"><strong>Time:</strong> ${event.time}</p>
//                   <p class="text-sm text-gray-600 mb-1"><strong>Date:</strong> ${event.date.toLocaleDateString("en-AU", {
//                     month: "short",
//                     day: "numeric",
//               
//                   })}</p>
//                   <p class="text-sm text-gray-600 mb-1"><strong>Status:</strong> ${event.status}</p>
//                   <p class="text-sm text-gray-600 mb-2"><strong>Address:</strong> ${event.location}</p>
//                   <button 
//                     onclick="window.openEventModal('${event.id}')"
//                     class="bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600"
//                   >
//                     View Details
//                   </button>
//                 </div>
//               `;
//               infoWindow.setContent(content);
//               infoWindow.open(mapInstance, marker);
//             });
//           }
//         });
//       }
//     });
//   };

  // Global function to open event modal from map info window
  useEffect(() => {
    (window as any).openEventModal = (eventId: string) => {
      const event = filteredEvents.find((e) => e.id === eventId);
      if (event) {
        setSelectedEvent(event);
        setShowEventModal(true);
      }
    };
  }, [filteredEvents]);

  // Initialize map when Google Maps is loaded and view is map
  useEffect(() => {
    if (calendarView === "map" && isGoogleMapsLoaded && mapRef.current) {
      // Always reinitialize map when switching to map view to ensure it works
      if (!map) {
        initializeMap();
      } else {
        // If map exists but view switched, reinitialize to ensure proper display
        const timeoutId = setTimeout(() => {
          if (mapRef.current && google.maps) {
            // Trigger resize to fix display issues when switching views
            google.maps.event.trigger(map, "resize");
            // Recenter the map
            map.setCenter({ lat: -33.8688, lng: 151.2093 });
            // Re-add markers
            // addEventMarkers(map);
          }
        }, 100);

        return () => clearTimeout(timeoutId);
      }
    }
  }, [calendarView, isGoogleMapsLoaded]);

  // Reset map when switching away from map view
  useEffect(() => {
    if (calendarView !== "map" && map) {
      // Optional: Reset map state when switching away
      // This ensures clean state when returning to map view
      const timeoutId = setTimeout(() => {
        setMap(null);
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [calendarView, map]);

  // Update markers when filtered events change
  useEffect(() => {
    if (map && calendarView === "map") {
      // Clear existing markers
      // Note: In a production app, you'd want to keep track of markers to clear them properly
    //   addEventMarkers(map);
    }
  }, [filteredEvents, map, calendarView]);

  // Drag and Drop handlers
  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;

    // Find the dragged event - search by shiftId first (for roster events), then by id
    let draggedEvent = events.find((e) => (e.shiftId && e.shiftId === active.id) || e.id === active.id);

    // If not found directly, check if it's a status group drag
    if (!draggedEvent && active.data.current?.type === "statusGroup") {
      const statusEvents = active.data.current.events;
      if (statusEvents && statusEvents.length > 0) {
        draggedEvent = statusEvents[0]; // Use representative event
      }
    }

    // Also try to get from the drag data if not found
    if (!draggedEvent && active.data.current?.event) {
      draggedEvent = active.data.current.event;
    }

    console.log("🎯 Drag Start:", {
      activeId: active.id,
      activeData: active.data.current,
      draggedEvent: draggedEvent?.employeeName,
      shiftId: draggedEvent?.shiftId,
    });

    setActiveEvent(draggedEvent || null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    // Optional: Handle drag over for visual feedback
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveEvent(null);

    if (!over) return;

    // If dropping on the same position, do nothing
    if (active.id === over.id) return;

    // Find the dragged event - search by shiftId first (for roster events), then by id
    let draggedEvent = events.find((e) => (e.shiftId && e.shiftId === active.id) || e.id === active.id);

    // If not found directly, check if it's a status group drag
    if (!draggedEvent && active.data.current?.type === "statusGroup") {
      const statusEvents = active.data.current.events;
      if (statusEvents && statusEvents.length > 0) {
        draggedEvent = statusEvents[0]; // Use representative event
      }
    }

    // Also try to get from the drag data if not found
    if (!draggedEvent && active.data.current?.event) {
      draggedEvent = active.data.current.event;
    }

    if (!draggedEvent) {
      console.log("❌ No dragged event found for active.id:", active.id);
      return;
    }

    // Handle different drop targets
    const overId = over.id.toString();

    console.log("🎯 Drag End Event:", {
      activeId: active.id,
      overId,
      activeData: active.data.current,
      overData: over.data.current,
      draggedEvent: draggedEvent?.employeeName,
      draggedEventShiftId: draggedEvent?.shiftId,
      draggedEventRosterId: draggedEvent?.rosterId,
    });

    // Check if we're dropping on a month day (format: month-day-YYYY-MM-DD)
    if (overId.startsWith("month-day-") || over.data.current?.type === "monthDay") {
      let targetDate: Date;

      if (over.data.current?.type === "monthDay") {
        targetDate = over.data.current.date;
      } else {
        const parts = overId.split("-");
        if (parts.length === 5) {
          const [, , year, month, day] = parts;
          targetDate = new Date(parseInt(year), parseInt(month), parseInt(day));
        } else {
          console.log("❌ Invalid month day format");
          return;
        }
      }

      console.log("🎯 Month day drop:", {
        overId,
        targetDate: targetDate.toDateString(),
        originalDate: draggedEvent.date.toDateString(),
      });

      // Check if it's actually a different date
      if (targetDate.toDateString() === draggedEvent.date.toDateString()) {
        console.log("Same date, no move needed");
        return;
      }

      // Check if this is a roster event with shiftId - show modal for API update
      if (draggedEvent.shiftId) {
        console.log("📋 Opening drag drop modal for month day drop:", {
          shiftId: draggedEvent.shiftId,
          rosterId: draggedEvent.rosterId,
          newDate: targetDate.toDateString(),
        });
        setDragDropData({
          event: draggedEvent,
          newDate: targetDate,
          newTime: draggedEvent.time, // Keep existing time for month day drop
        });
        setShowDragDropModal(true);
        return;
      }

      // For events without shiftId, update locally
      const updatedEvents = events.map((event) => (event.id === draggedEvent.id ? { ...event, date: new Date(targetDate) } : event));

      setEvents(updatedEvents);
      setFilteredEvents(updatedEvents);
      console.log("✅ MONTH DAY MOVE SUCCESS - Event moved to:", targetDate.toDateString());
      return;
    }

    // Check if we're dropping on a team cell (teams view drag-and-drop)
    if (over.data.current?.type === "teamCell") {
      const targetTeam = over.data.current.team as string;
      const currentTeam = draggedEvent.team || "Unassigned";

      // If same team, no change needed
      if (targetTeam === currentTeam) {
        console.log("Same team, no move needed");
        return;
      }

      if (draggedEvent.shiftId && draggedEvent.rosterId) {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const newTeamValue = targetTeam === "Unassigned" ? "" : targetTeam;

        try {
          const response = await fetch(`${apiUrl}/rosters/shifts/${draggedEvent.shiftId}/update-team`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              rosterId: draggedEvent.rosterId,
              team: newTeamValue,
            }),
          });

          if (!response.ok) {
            throw new Error("Failed to update team");
          }

          // Refresh events after successful update
          fetchRoaster(calendarView);
          console.log(`✅ Team updated from "${currentTeam}" to "${targetTeam}"`);
        } catch (err) {
          console.error("Error updating team:", err);
        }
      }
      return;
    }

    // Check if we're dropping on a time slot (format: day-YYYY-MM-DD-hour)
    if (overId.includes("-")) {
      const parts = overId.split("-");

      if (parts.length >= 4) {
        // Time slot drop: day-YYYY-MM-DD-hour[-minute]
        const [, year, month, day, hourStr, minuteStr] = parts;
        const hour = parseInt(hourStr);
        const minute = minuteStr ? parseInt(minuteStr) : 0;
        const targetDate = new Date(parseInt(year), parseInt(month), parseInt(day));

        const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const ampm = hour < 12 ? 'AM' : 'PM';
        const timeLabel = `${h12}:${String(minute).padStart(2,'0')} ${ampm}`;

        console.log("🎯 Time slot drop:", {
          overId,
          targetDate: targetDate.toDateString(),
          hour,
          timeLabel,
        //   originalDate: draggedEvent.date.toDateString(),
          originalTime: draggedEvent.time,
        });

        // Check if this is a roster event with shiftId - show modal for API update
        if (draggedEvent.shiftId) {
          console.log("📋 Opening drag drop modal for time slot:", {
            shiftId: draggedEvent.shiftId,
            rosterId: draggedEvent.rosterId,
            newDate: targetDate.toDateString(),
            newTime: timeLabel,
          });
          setDragDropData({
            event: draggedEvent,
            newDate: targetDate,
            newTime: timeLabel,
          });
          setShowDragDropModal(true);
          return;
        }

        // For events without shiftId, update locally
        const updatedEvents = events.map((event) =>
          event.id === active.id ? { ...event, date: new Date(targetDate), time: timeLabel } : event
        );

        setEvents(updatedEvents);
        setFilteredEvents(updatedEvents);
        console.log("✅ TIME SLOT MOVE SUCCESS");
        return;
      }

      // Day drop (format: day-YYYY-MM-DD)
      if (parts.length === 4 && parts[0] === "day") {
        const [, year, month, day] = parts;
        const targetDate = new Date(parseInt(year), parseInt(month), parseInt(day));

        console.log("🎯 Day drop:", {
          overId,
          targetDate: targetDate.toDateString(),
          originalDate: draggedEvent.date.toDateString(),
        });

        // Check if it's actually a different date
        if (targetDate.toDateString() === draggedEvent.date.toDateString()) {
          console.log("Same date, no move needed");
          return;
        }

        // Check if this is a roster event with shiftId - show modal for API update
        if (draggedEvent.shiftId) {
          console.log("📋 Opening drag drop modal for day drop:", {
            shiftId: draggedEvent.shiftId,
            rosterId: draggedEvent.rosterId,
            newDate: targetDate.toDateString(),
          });
          setDragDropData({
            event: draggedEvent,
            newDate: targetDate,
            newTime: draggedEvent.time, // Keep existing time for day drop
          });
          setShowDragDropModal(true);
          return;
        }

        // For events without shiftId, update locally
        const updatedEvents = events.map((event) => (event.id === active.id ? { ...event, date: new Date(targetDate) } : event));

        setEvents(updatedEvents);
        setFilteredEvents(updatedEvents);
        console.log("✅ DAY MOVE SUCCESS");
        return;
      }
    }

    // If we get here, it's reordering within the same day or between events
    const draggedIndex = events.findIndex((e) => e.id === active.id);
    const targetIndex = events.findIndex((e) => e.id === over.id);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      const newEvents = [...events];
      const [draggedItem] = newEvents.splice(draggedIndex, 1);
      newEvents.splice(targetIndex, 0, draggedItem);

      setEvents(newEvents);
      setFilteredEvents(newEvents);

      console.log(`✅ Reordered events: moved "${draggedEvent.employeeName}" to position ${targetIndex}`);
    }
  };

  // Apply filters
  useEffect(() => {
    console.log("🔍 Running filter effect with events:", events.length);
    let filtered = events;

    if (statusFilter !== "all") {
      filtered = filtered.filter((event) => event.status?.toLowerCase().includes(statusFilter.toLowerCase()));
    }

    if (typeFilter !== "all") {
      filtered = filtered.filter((event) => event.employeeName?.toLowerCase() === typeFilter.toLowerCase());
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (event) =>
          event.employeeName.toLowerCase().includes(query) 
        // ||
        //   event.description?.toLowerCase().includes(query) ||
        //   event.contact?.toLowerCase().includes(query) ||
        //   event.location?.toLowerCase().includes(query)
      );
    }

    setFilteredEvents(filtered);
    console.log("🔍 Filters applied:", { total: events.length, filtered: filtered.length });
  }, [events, statusFilter, typeFilter, searchQuery]);

  const goTodashboard = () => {
    if (!tenantId) return;

    router.push(`/calendar/jobDashboard?tenantId=${tenantId}&tab=jobs`);
  };

  const toggleDeletedEvents = () => {
    setShowDeletedEvents(!showDeletedEvents)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#f7f8fa] items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Google Maps Script */}
      <Script
        src={`https://maps.googleapis.com/maps/api/js?key=AIzaSyC9Tz80OpMttj8zcpMqb3lKv0InYMbALlk&libraries=places`}
        onLoad={handleGoogleLoad}
        strategy="lazyOnload"
      />
      <div className="flex h-screen overflow-hidden bg-[#f7f8fa]">
        <LeftSidebar
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          isMobile={isMobile}
          colorScheme="blue"
          activeItem={activeSidebarItem}
          tenantId={tenantId || undefined}
        />
        <div
          className={`flex-1 flex flex-col transition-all duration-300 ${
            sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : isMobile ? "ml-0" : "ml-64"
          }`}
        >
          <ContractorTopNavBar
            isMobile={isMobile}
            onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            sidebarCollapsed={sidebarCollapsed}
            title="Roster"
            subtitle="calendar"
          />
          <main className="flex-1 overflow-hidden">
            <div className="flex h-full gap-4 p-4">
              <section className={`transition-all duration-300 ${showHistory ? "flex-1" : "w-full"} min-w-0 overflow-y-auto space-y-4`}>
                {/* Calendar Card Container */}
                <div className={`${cardContainer} p-0`}>
              {/* Header */}
              <div className="bg-white border-b border-gray-200 rounded-t-lg px-4 py-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <CalendarIconLucide size={18} className="text-gray-600" />
                      <span className="text-sm font-medium text-gray-900">
                        Today{" "}
                        {new Date().toLocaleDateString("en-AU", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                    
                        })}
                      </span>
                    </div>

                    {/* Week Navigation - Show only for week view */}
                    {calendarView === "week" && (
                      <div className="flex items-center gap-2 pl-3 border-l ">
                        <button onClick={() => navigateWeek("prev")} className="p-1  rounded-md transition-colors" title="Previous week">
                          <ChevronLeft size={16} className="text-white bg-blue-600" />
                        </button>
                        <span className="text-xs text-gray-500 min-w-fit font-medium">{formatWeekRange(currentWeek)}</span>
                        <button onClick={() => navigateWeek("next")} className="p-1 hover:rounded-md transition-colors" title="Next week">
                          <ChevronRight size={16} className="text-white  bg-blue-600" />
                        </button>
                      </div>
                    )}

                    {/* Day Navigation - Show only for day view */}
                    {calendarView === "day" && (
                      <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                        <button
                          onClick={() => navigateDay("prev")}
                          className="p-1 hover: rounded-md transition-colors"
                          title="Previous day"
                        >
                          <ChevronLeft size={16} className="text-white bg-blue-600" />
                        </button>
                        <span className="text-xs text-gray-500 min-w-fit font-medium">
                          {currentDay.toLocaleDateString("en-AU", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                      
                          })}
                        </span>
                        <button onClick={() => navigateDay("next")} className="p-1 hover: rounded-md transition-colors" title="Next day">
                          <ChevronRight size={16} className="text-white  bg-blue-600" />
                        </button>
                        <button className="p-0.5 ">
                          <svg className="w-4 h-4 bg-blue-500 " fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </button>
                      </div>
                    )}

                    {/* Month Navigation - Show only for month view */}
                    {calendarView === "month" && (
                      <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                        <button
                          onClick={() => navigateMonth("prev")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Previous month"
                        >
                          <ChevronLeft size={16} className="text-white bg-blue-600" />
                        </button>
                        <span className="text-xs text-gray-500 min-w-fit font-medium">
                          {formatMonthDisplay(currentMonth)}
                        </span>
                        <button
                          onClick={() => navigateMonth("next")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Next month"
                        >
                          <ChevronRight size={16} className="text-white bg-blue-600" />
                        </button>
                      </div>
                    )}

                    {/* Teams Day Navigation - Show only for teams view */}
                    {calendarView === "teams" && (
                      <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                        <button
                          onClick={() => navigateDay("prev")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Previous day"
                        >
                          <ChevronLeft size={16} className="text-white bg-blue-600" />
                        </button>
                        <span className="text-xs text-gray-500 min-w-fit font-medium">
                          {currentDay.toLocaleDateString("en-AU", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                      
                          })}
                        </span>
                        <button
                          onClick={() => navigateDay("next")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Next day"
                        >
                          <ChevronRight size={16} className="text-white bg-blue-600" />
                        </button>
                      </div>
                    )}

                    {/* Teams Day Navigation - Show only for teams view */}
                    {calendarView === "role" && (
                      <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                        <button
                          onClick={() => navigateDay("prev")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Previous day"
                        >
                          <ChevronLeft size={16} className="text-white bg-blue-600" />
                        </button>
                        <span className="text-xs text-gray-500 min-w-fit font-medium">
                          {currentDay.toLocaleDateString("en-AU", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                      
                          })}
                        </span>
                        <button
                          onClick={() => navigateDay("next")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Next day"
                        >
                          <ChevronRight size={16} className="text-white bg-blue-600" />
                        </button>
                      </div>
                    )}

                    {/* Year Navigation - Show only for yearly view */}
                    {calendarView === "yearly" && (
                      <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                        <button
                          onClick={() => navigateYear("prev")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Previous year"
                        >
                          <ChevronLeft size={16} className="text-white bg-blue-600" />
                        </button>
                        <span className="text-xs text-gray-500 min-w-fit font-medium">
                          {currentYear}
                        </span>
                        <button
                          onClick={() => navigateYear("next")}
                          className="p-1 hover:rounded-md transition-colors"
                          title="Next year"
                        >
                          <ChevronRight size={16} className="text-white bg-blue-600" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-medium text-gray-700">Show Deleted Events</label>
                      <button
                      onClick={toggleDeletedEvents}
                      className={`relative w-10 h-5 rounded-full transition-all ${showDeletedEvents ? 'bg-blue-600' : 'bg-gray-300'}`}
                      >
                      <span className={`block w-4 h-4 bg-white rounded-full shadow absolute top-0.5 transition-transform ${showDeletedEvents ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        setCurrentDay(new Date());
                        handleViewChange("day");
                      }}
                      className="px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-green-500 text-white hover:bg-green-600"
                    >
                      Today
                    </button>
                    {[
                      { name: "Day", key: "day" },
                      { name: "Week", key: "week" },
                      { name: "Month", key: "month" },
                      { name: "Yearly", key: "yearly" },
                      // { name: "Maps", key: "map" },
                      { name: "Teams", key: "teams" },
                      { name: "Role", key: "role" },
                      // { name: "Subcontractors", key: "subcontractors" }
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => {
                          if (tab.key === "day" || tab.key === "week" || tab.key === "month" || tab.key === "yearly" || tab.key === "map" || tab.key === "teams" || tab.key === "role") {
                            handleViewChange(tab.key as "day" | "week" | "month" | "yearly" | "map" | "teams" | "role");
                          } else {
                            console.log(`${tab.name} clicked - feature coming soon`);
                          }
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          tab.key === calendarView || (tab.key === "week" && calendarView === "week")
                            ? "bg-blue-500 text-white"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-gray-200"
                        }`}
                      >
                        {tab.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {/* Calendar Content - Different views */}
              <DndContext
                sensors={sensors}
                collisionDetection={rectIntersection}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              >
                {calendarView === "week" && (
                  <div className={`${cardContainer} overflow-hidden flex flex-col`}>
                    {/* Sticky Header Row */}
                    <div className="grid" style={{ gridTemplateColumns: weekGridTemplate }}>
                      {/* Time Column Header */}
                      <div className="bg-gray-50 border-r border-b border-gray-200 sticky top-0 z-10">
                        <div className="h-12 flex items-center justify-center font-medium text-sm text-gray-900">
                          Time
                        </div>
                      </div>
                      {/* Day Headers */}
                      {weekDates.map((date, dayIndex) => {
                        const dayNames = weekDayNames;
                        const currentDate = new Date();
                        const isToday = date.toDateString() === currentDate.toDateString();

                        return (
                          <div
                            key={dayIndex}
                            className={`h-12 border-b border-r border-gray-200 p-2 flex items-center justify-center sticky top-0 z-10 ${
                              isToday ? "bg-blue-50 border-b-blue-200" : "bg-gray-50"
                            }`}
                          >
                            <div className="text-center">
                              <div className={`text-sm font-medium ${isToday ? "text-blue-600" : "text-gray-900"}`}>
                                {dayNames[dayIndex]}
                                {isToday ? (
                                  <span className="ml-1 bg-blue-600 text-white px-1.5 py-0.5 rounded-full text-xs font-bold">{date.getDate()}</span>
                                ) : (
                                  ` ${date.getDate()}`
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Scrollable container for 24-hour view */}
                    <div
                      ref={weekViewScrollRef}
                      className="overflow-y-auto"
                      style={{ scrollBehavior: 'smooth', maxHeight: 'calc(100vh - 200px)' }}
                    >
                      <div className="grid" style={{ gridTemplateColumns: weekGridTemplate }}>
                        {/* Time Column */}
                        <div className="bg-gray-50 border-r border-gray-200">
                          {Array.from({ length: 24 * slotsPerHour }, (_, i) => {
                            const hour = Math.floor(i / slotsPerHour);
                            const minute = (i % slotsPerHour) * slotMinutes;
                            const slotH = slotMinutes === 15 ? 24 : slotMinutes === 30 ? 48 : 96;
                            const timeLabel = minute === 0
                              ? (hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`)
                              : `${String(minute).padStart(2, '0')}`;
                            return (
                              <div key={i} className="border-b border-gray-200 flex items-start justify-end pr-2 pt-1" style={{ height: `${slotH}px` }}>
                                <span className="text-[10px] text-gray-500 font-medium">{timeLabel}</span>
                              </div>
                            );
                          })}
                        </div>

                      {/* Day Columns */}
                      {weekDates.map((date, dayIndex) => {
                        const dayEvents = getEventsForDate(date);
                        const dayNames = weekDayNames;
                        const currentDate = new Date();
                        const isToday = date.toDateString() === currentDate.toDateString();

                        return (
                          <DroppableDay
                            key={dayIndex}
                            date={date}
                            dayName={dayNames[dayIndex]}
                            dayNumber={date.getDate()}
                            events={dayEvents}
                            hideHeader={true}
                            showDeletedEvent={showDeletedEvents}
                            onEventClick={(event) => {
                              setSelectedEvent(event);
                              setCurrentShiftId(event.shiftId);
                              setShowHistory(true);
                            }}
                            onEventSelect={(event) => {
                              setShowHistory(true);
                              setSidebarCollapsed(true);
                              setSelectedEvent(event);
                            }}
                            onEmptySlotClick={(hour, minute) => {
                              const slotDate = new Date(date);
                              slotDate.setHours(hour, minute, 0, 0);
                              const slotEndDate = new Date(slotDate.getTime() + 60 * 60 * 1000);
                              const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                              const ampm = hour < 12 ? 'AM' : 'PM';
                              const timeLabel = `${h12}:${String(minute).padStart(2,'0')} ${ampm}`;
                              const newEvent: RosterEvent = {
                                id: "",
                                employeeId: "",
                                employeeName: "",
                                startAt: slotDate,
                                endAt: slotEndDate,
                                hours: 1,
                                jobTitle: "",
                                team: "",
                                availability: "Confirmed",
                                role: "",
                                notes: "",
                                repeatEnabled: false,
                                timeLabel: timeLabel,
                                status: "",
                                date: slotDate,
                                time: timeLabel,
                                duration: "1 hr",
                                rosterId: "",
                                isActive: false
                              };
                              setSelectedEvent(newEvent);
                              setShowEventModal(true);
                              setCalendarDateTime(slotDate.toISOString())
                            }}
                            activeEvent={activeEvent}
                            isToday={isToday}
                            slotMinutes={slotMinutes}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
                )}

                {/* Day View - Week-like Display with 24-hour support */}
                {calendarView === "day" && (
                  <div className={`${cardContainer} overflow-hidden flex flex-col`}>
                    {(() => {
                      const displayDate = currentDay; // Use currentDay from navigation state
                      const todayDate = new Date();
                      const isToday = displayDate.toDateString() === todayDate.toDateString();
                      const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

                      return (
                        <>
                          {/* Sticky Header Row */}
                          <div className="grid" style={{ gridTemplateColumns: "4% 96%" }}>
                            {/* Time Column Header */}
                            <div className="bg-gray-50 border-r border-b border-gray-200 sticky top-0 z-10">
                              <div className="h-12 flex items-center justify-center font-medium text-sm text-gray-900">
                                Time
                              </div>
                            </div>
                            {/* Day Header */}
                            <div
                              className={`h-12 border-b border-r border-gray-200 p-2 flex items-center justify-center sticky top-0 z-10 ${
                                isToday ? "bg-blue-50 border-b-blue-200" : "bg-gray-50"
                              }`}
                            >
                              <div className="text-center">
                                <div className={`text-sm font-medium ${isToday ? "text-blue-600" : "text-gray-900"}`}>
                                  {dayNames[displayDate.getDay()]}
                                  {isToday ? (
                                    <span className="ml-1 bg-blue-600 text-white px-1.5 py-0.5 rounded-full text-xs font-bold">{displayDate.getDate()}</span>
                                  ) : (
                                    ` ${displayDate.getDate()}`
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Scrollable container for 24-hour view */}
                          <div
                            ref={dayViewScrollRef}
                            className="overflow-y-auto"
                            style={{ scrollBehavior: 'smooth', maxHeight: 'calc(100vh - 10px)' }}
                          >
                            <div className="grid" style={{ gridTemplateColumns: "4% 96%" }}>
                              {/* Time Column */}
                              <div className="bg-gray-50 border-r border-gray-200">
                                {Array.from({ length: 24 * slotsPerHour }, (_, i) => {
                                  const hour = Math.floor(i / slotsPerHour);
                                  const minute = (i % slotsPerHour) * slotMinutes;
                                  const slotH = slotMinutes === 15 ? 24 : slotMinutes === 30 ? 48 : 96;
                                  const timeLabel = minute === 0
                                    ? (hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`)
                                    : `${String(minute).padStart(2, '0')}`;
                                  return (
                                    <div key={i} className="border-b border-gray-200 flex items-start justify-end pr-1 pt-1" style={{ height: `${slotH}px` }}>
                                      <span className="text-[10px] text-gray-500 font-medium">{timeLabel}</span>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Single Day Column */}
                              {(() => {
                                const dayEvents = getEventsForDate(displayDate);

                                return (
                                  <DroppableDay
                                    key="single-day"
                                    date={displayDate}
                                    dayName={dayNames[displayDate.getDay()]}
                                    dayNumber={displayDate.getDate()}
                                    events={dayEvents}
                                    hideHeader={true}
                                    showDeletedEvent={showDeletedEvents}
                                    onEventClick={(event) => {
                                      setSelectedEvent(event);
                                      setCurrentShiftId(event.shiftId);
                                      setShowHistory(true);
                                    }}
                                    onEventSelect={(event) => {
                                      setShowHistory(true);
                                      setSidebarCollapsed(true);
                                      setSelectedEvent(event);
                                    }}
                                    onEmptySlotClick={(hour, minute) => {
                                      const slotDate = new Date(displayDate);
                                      slotDate.setHours(hour, minute, 0, 0);
                                      const slotEndDate = new Date(slotDate.getTime() + 60 * 60 * 1000);
                                      const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                                      const ampm = hour < 12 ? 'AM' : 'PM';
                                      const timeLabel = `${h12}:${String(minute).padStart(2,'0')} ${ampm}`;
                                      const newEvent: RosterEvent = {
                                        id: "",
                                        employeeId: "",
                                        employeeName: "",
                                        startAt: slotDate,
                                        endAt: slotEndDate,
                                        hours: 1,
                                        jobTitle: "",
                                        team: "",
                                        availability: "Confirmed",
                                        role: "",
                                        notes: "",
                                        repeatEnabled: false,
                                        timeLabel: timeLabel,
                                        status: "",
                                        date: slotDate,
                                        time: timeLabel,
                                        duration: "1 hr",
                                        rosterId: "",
                                        isActive: false
                                      };
                                      setSelectedEvent(newEvent);
                                      setShowEventModal(true);
                                    }}
                                    activeEvent={activeEvent}
                                    isToday={isToday}
                                    slotMinutes={slotMinutes}
                                  />
                                );
                              })()}
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Month View */}
                {calendarView === "month" && (
                  <div className={`${cardContainer} overflow-hidden`}>
                    <div className="p-6">
                      <div className="mb-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {new Date().toLocaleDateString("en-AU", {
                            month: "long",
                            year: "numeric",
                      
                          })}
                        </h3>
                        <p className="text-sm text-gray-600">Click on a date to view scheduled jobs</p>
                      </div>

                      {/* Month Calendar Grid */}
                      <div className="bg-white border rounded-lg overflow-hidden">
                        {/* Calendar Header */}
                        <div className="grid grid-cols-7 bg-gray-50 border-b">
                          {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
                            <div
                              key={day}
                              className="p-3 text-center text-sm font-medium text-gray-600 border-r border-gray-200 last:border-r-0"
                            >
                              {day}
                            </div>
                          ))}
                        </div>

                        {/* Calendar Days */}
                        <div className="grid grid-cols-7">
                          {(() => {
                            const today = new Date();
                            const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
                            const lastDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
                            const startOfCalendar = new Date(firstDayOfMonth);
                            startOfCalendar.setDate(startOfCalendar.getDate() - firstDayOfMonth.getDay()); // Start from Sunday

                            const days = [];
                            const currentDate = new Date(startOfCalendar);

                            // Generate 42 days (6 weeks)
                            for (let i = 0; i < 42; i++) {
                              const dayDate = new Date(currentDate);
                              const isCurrentMonth = dayDate.getMonth() === currentMonth.getMonth();
                              const isToday = dayDate.toDateString() === today.toDateString();
                              const isSelectedDay = dayDate.toDateString() === currentDay.toDateString();
                              const dayEvents = getEventsForDate(dayDate).filter(
                                (event) => event.isActive || showDeletedEvents
                              );
                              const totalJobs = dayEvents.length;

                              days.push(
                                <DroppableMonthDay
                                  key={dayDate.toDateString()}
                                  date={dayDate}
                                  isCurrentMonth={isCurrentMonth}
                                  isToday={isToday}
                                  isSelectedDay={isSelectedDay}
                                  events={dayEvents}
                                  totalJobs={totalJobs}
                                  onEventClick={(event) => {
                                    setSelectedEvent(event);
                                    setCurrentShiftId(event.shiftId);
                                    setShowHistory(true);
                                  }}
                                  onDayEventsClick={(events, date) => {
                                    setSelectedDayEvents(events);
                                    setSelectedDate(date);
                                    setShowDayEventsModal(true);
                                  }}
                                  onNewEventClick={(date) => {
                                    // Use clicked date with default time of 9 AM
                                    const slotDate = new Date(date);
                                    slotDate.setHours(9, 0, 0, 0);
                                    const slotEndDate = new Date(slotDate.getTime() + 60 * 60 * 1000);

                                    setSelectedEvent({
                                        id: "",
                                        employeeId: "",
                                        employeeName: "",
                                        startAt: slotDate,
                                        endAt: slotEndDate,
                                        hours: 1,
                                        jobTitle: "",
                                        team: "",
                                        availability: "Confirmed",
                                        role: "",
                                        notes: "",
                                        repeatEnabled: false,
                                        timeLabel: "9:00 AM",
                                        status: "",
                                        date: slotDate,
                                        time: "9:00 AM",
                                        duration: "1 hr",
                                        rosterId: "",
                                        isActive: false
                                    });
                                    setShowNewEventModal(true);
                                  }}
                                  activeEvent={activeEvent}
                                />
                              );

                              currentDate.setDate(currentDate.getDate() + 1);
                            }

                            return days;
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Yearly View */}
                {calendarView === "yearly" && (
                  <div className={`${cardContainer} overflow-hidden`}>
                    <div className="p-6">
                      <div className="mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">{currentYear}</h3>
                        <p className="text-sm text-gray-600">Click on a date to view scheduled roster events</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {Array.from({ length: 12 }, (_, monthIdx) => {
                          const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
                          const dayLabels = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
                          const firstDay = new Date(currentYear, monthIdx, 1);
                          const lastDay = new Date(currentYear, monthIdx + 1, 0);
                          const startDayOfWeek = firstDay.getDay();
                          const daysInMonth = lastDay.getDate();
                          const today = new Date();

                          return (
                            <div key={monthIdx} className="border rounded-lg bg-white overflow-hidden">
                              <div className="bg-gray-50 px-3 py-2 border-b">
                                <h4 className="text-sm font-semibold text-gray-800">{monthNames[monthIdx]}</h4>
                              </div>
                              <div className="p-2">
                                <div className="grid grid-cols-7 mb-1">
                                  {dayLabels.map((d) => (
                                    <div key={d} className="text-center text-[10px] font-medium text-gray-400 py-0.5">
                                      {d}
                                    </div>
                                  ))}
                                </div>
                                <div className="grid grid-cols-7">
                                  {Array.from({ length: startDayOfWeek }, (_, i) => (
                                    <div key={`empty-${i}`} className="h-7" />
                                  ))}
                                  {Array.from({ length: daysInMonth }, (_, i) => {
                                    const dayNum = i + 1;
                                    const dayDate = new Date(currentYear, monthIdx, dayNum);
                                    const isToday = dayDate.toDateString() === today.toDateString();
                                    const dayEvents = filteredEvents.filter((event) => {
                                      if (!event.isActive && !showDeletedEvents) return false;
                                      const eventDate = typeof event.date === "string" ? new Date(event.date) : event.date;
                                      return eventDate.toDateString() === dayDate.toDateString();
                                    });
                                    const hasEvents = dayEvents.length > 0;

                                    return (
                                      <button
                                        key={dayNum}
                                        type="button"
                                        className={`h-7 w-full flex items-center justify-center text-xs rounded relative transition-colors
                                          ${isToday ? "bg-blue-600 text-white font-bold" : hasEvents ? "font-medium text-gray-900 hover:bg-blue-50" : ""}
                                        `}
                                        title={hasEvents ? `${dayEvents.length} event(s)` : undefined}
                                        onClick={() => {
                                          if (hasEvents) {
                                            setSelectedDayEvents(dayEvents);
                                            setSelectedDate(dayDate);
                                            setShowDayEventsModal(true);
                                          } else {
                                            setCurrentDay(dayDate);
                                            setCurrentMonth(new Date(currentYear, monthIdx, 1));
                                            setCalendarView("day");
                                          }
                                        }}
                                      >
                                        {dayNum}
                                        {hasEvents && !isToday && (
                                          <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-blue-500" />
                                        )}
                                        {hasEvents && isToday && (
                                          <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Map View */}
                {calendarView === "map" && (
                  <div className={`${cardContainer} overflow-hidden`}>
                    <div className="h-[750px] relative p-2">
                      {/* Map Header */}
                      <div className="absolute top-0 left-0 right-0 bg-white bg-opacity-90 backdrop-blur-sm z-10 p-4 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold text-gray-900">Calendar Events Map View</h3>
                          <div className="text-sm text-gray-600">{filteredEvents.filter((e) => e.isActive || showDeletedEvents).length} events displayed</div>
                        </div>
                      </div>

                      {/* Map Content */}
                      <div ref={mapRef} className="h-full pt-16 bg-gray-100">
                        {!isGoogleMapsLoaded && (
                          <div className="h-full flex items-center justify-center">
                            <div className="text-center">
                              <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                  ></path>
                                </svg>
                              </div>
                              <h4 className="text-lg font-medium text-gray-900 mb-2">Loading Map...</h4>
                              <p className="text-gray-600 max-w-md">Preparing to display your calendar events on the map.</p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Events List Overlay */}
                      <div className="absolute top-20 right-4 w-80 bg-white rounded-lg shadow-lg border border-gray-200 max-h-[70vh] overflow-y-auto z-20">
                        <div className="p-3 border-b border-gray-200">
                          <h4 className="font-medium text-gray-900">Events on Map</h4>
                        </div>
                        <div className="space-y-2 p-3">
                          {filteredEvents.filter((event) => event.isActive || showDeletedEvents).map((event) => (
                            <div
                              key={event.id}
                              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-gray-100"
                              onClick={() => {
                                setSelectedEvent(event);
                                setCurrentShiftId(event.shiftId);
                                setShowHistory(true);
                              }}
                            >
                              <div
                                className="w-3 h-3 rounded-full flex-shrink-0"
                                style={{ backgroundColor: getStatusColor(event.status) }}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm text-gray-900 truncate">{event.employeeName}</div>
                                <div className="text-xs text-gray-500">
                                  {event.time} •{" "}
                                  {event.date.toLocaleDateString("en-AU", {
                                    month: "short",
                                    day: "numeric",
                              
                                  })}
                                </div>
                                <div className="text-xs text-gray-600 truncate">{event.employeeName}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Teams View - Day grid with team columns and hour rows */}
                {calendarView === "teams" && (
                  <div className={`${cardContainer} overflow-hidden flex flex-col`}>
                    {(() => {
                      const displayDate = currentDay;
                      const todayDate = new Date();
                      const isToday = displayDate.toDateString() === todayDate.toDateString();

                      // Get events for this day
                      const dayEvents = filteredEvents.filter((event) => {
                        if (!event.isActive && !showDeletedEvents) return false;
                        const eventDate = new Date(event.date);
                        return (
                          eventDate.getFullYear() === displayDate.getFullYear() &&
                          eventDate.getMonth() === displayDate.getMonth() &&
                          eventDate.getDate() === displayDate.getDate()
                        );
                      });

                      // Use all existing teams as columns, always include "Unassigned" at the end
                      const teamNames = allTeams.map((t) => t.name).filter(Boolean);
                      // const columns = [...teamNames, "Unassigned"];
                      const columns = [...teamNames];

                      // Team colors for columns
                      const teamColors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#84CC16"];

                      // Parse event hour from date
                      const getEventHour = (event: RosterEvent) => {
                        const eventDate = new Date(event.date);
                        return eventDate.getHours();
                      };

                      // Get event minute offset
                      const getEventMinute = (event: RosterEvent) => {
                        const eventDate = new Date(event.date);
                        return eventDate.getMinutes();
                      };

                      // Get events for a specific column (team) and hour
                      const getEventsForColumnAndHour = (team: string, hour: number) => {
                        return dayEvents.filter((event) => {
                          const eventTeam = (!event.team || event.team.trim() === "" || !teamNames.includes(event.team))
                            ? "Unassigned"
                            : event.team;
                          return eventTeam === team && getEventHour(event) === hour;
                        });
                      };

                      // Column width calculation
                      const colCount = columns.length;
                      const timeColWidth = "60px";
                      const gridTemplate = `${timeColWidth} repeat(${colCount}, 1fr)`;

                      return (
                        <>
                          {/* Header with team columns */}
                          <div className="grid sticky top-0 z-10 bg-white" style={{ gridTemplateColumns: gridTemplate }}>
                            {/* Time header */}
                            <div className="bg-gray-50 border-r border-b border-gray-200">
                              <div className="h-14 flex items-center justify-center font-medium text-xs text-gray-500">
                                Time
                              </div>
                            </div>
                            {/* Column headers - one per team */}
                            {columns.map((team, colIdx) => (
                              <div
                                key={team}
                                className={`h-14 border-b border-r border-gray-200 p-2 flex flex-col items-center justify-center ${
                                  isToday ? "bg-blue-50" : "bg-gray-50"
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <div
                                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                    style={{ backgroundColor: teamColors[colIdx % teamColors.length] }}
                                  />
                                  <span className="text-sm font-medium text-gray-900 truncate max-w-[120px]">
                                    {team}
                                  </span>
                                </div>
                                <span className="text-[10px] text-gray-500">
                                  {dayEvents.filter((e) => {
                                    const et = (!e.team || e.team.trim() === "" || !teamNames.includes(e.team)) ? "Unassigned" : e.team;
                                    return et === team;
                                  }).length} shifts
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Scrollable hour rows */}
                          <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 10px)" }}>
                            <div className="grid" style={{ gridTemplateColumns: gridTemplate }}>
                              {/* Render each hour row */}
                              {Array.from({ length: 24 }, (_, i) => {
                                const hour = i;
                                const timeLabel =
                                  hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`;

                                // Current time indicator
                                const now = new Date();
                                const isCurrentHour = isToday && now.getHours() === hour;
                                const currentMinuteOffset = isCurrentHour ? (now.getMinutes() / 60) * 80 : 0;

                                return (
                                  <React.Fragment key={hour}>
                                    {/* Time label cell */}
                                    <div className="h-20 border-b border-r border-gray-200 bg-gray-50 flex items-start justify-end pr-1.5 pt-1">
                                      <span className="text-[10px] text-gray-500 font-medium">{timeLabel}</span>
                                    </div>

                                    {/* One cell per column (team) - droppable */}
                                    {columns.map((team) => {
                                      const cellEvents = getEventsForColumnAndHour(team, hour);
                                      const isPast = isToday && hour < now.getHours();

                                      return (
                                        <DroppableTeamCell
                                          key={`${team}-${hour}`}
                                          team={team}
                                          hour={hour}
                                          isPast={isPast}
                                          isCurrentHour={isCurrentHour}
                                          currentMinuteOffset={currentMinuteOffset}
                                          onEmptyCellClick={() => {
                                            if (cellEvents.length === 0) {
                                              const newEvent: RosterEvent = {
                                                id: "new-" + Date.now(),
                                                employeeId: "",
                                                employeeName: "",
                                                startAt: displayDate,
                                                endAt: displayDate,
                                                hours: 1,
                                                jobTitle: "",
                                                team: team === "Unassigned" ? "" : team,
                                                availability: "Confirmed",
                                                role: "",
                                                repeatEnabled: false,
                                                date: displayDate,
                                                timeLabel: "",
                                                status: "Confirmed",
                                                time:
                                                  hour === 0
                                                    ? "12:00 AM"
                                                    : hour < 12
                                                    ? `${hour}:00 AM`
                                                    : hour === 12
                                                    ? "12:00 PM"
                                                    : `${hour - 12}:00 PM`,
                                                duration: "1 hr",
                                                rosterId: "",
                                                shiftId: "",
                                                isActive: false,
                                              };
                                              setSelectedEvent(newEvent);
                                              setShowEventModal(true);
                                            }
                                          }}
                                        >
                                          {/* Render draggable events */}
                                          {cellEvents.map((event) => {
                                            const minuteOffset = getEventMinute(event);
                                            const topPx = (minuteOffset / 60) * 80;
                                            const durationMins = event.durationMinutes ?? (event.hours ? event.hours * 60 : 60);
                                            const heightPx = Math.max(28, (durationMins / 60) * 80);

                                            return (
                                              <DraggableTeamEventCard
                                                key={event.id}
                                                event={event}
                                                topPx={topPx}
                                                heightPx={heightPx}
                                                onClick={() => {
                                                  setSelectedEvent(event);
                                                  setCurrentShiftId(event.shiftId);
                                                  setShowEventModal(true);
                                                }}
                                              />
                                            );
                                          })}
                                        </DroppableTeamCell>
                                      );
                                    })}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Role View - Day grid with role columns and hour rows */}
                {calendarView === "role" && (
                  <div className={`${cardContainer} overflow-hidden flex flex-col`}>
                    {(() => {
                      const displayDate = currentDay;
                      const todayDate = new Date();
                      const isToday = displayDate.toDateString() === todayDate.toDateString();

                      // Get events for this day
                      const dayEvents = filteredEvents.filter((event) => {
                        if (!event.isActive && !showDeletedEvents) return false;
                        const eventDate = new Date(event.date);
                        return (
                          eventDate.getFullYear() === displayDate.getFullYear() &&
                          eventDate.getMonth() === displayDate.getMonth() &&
                          eventDate.getDate() === displayDate.getDate()
                        );
                      });

                      // Get unique role values from events
                      const roleValues = Array.from(
                        new Set(dayEvents.map((e) => e.role || "Unassigned"))
                      ).sort((a, b) => {
                        if (a === "Unassigned") return 1;
                        if (b === "Unassigned") return -1;
                        return a.localeCompare(b);
                      });

                      const columns = roleValues.length > 0 ? roleValues : ["Unassigned"];

                      // Role colors for columns
                      const roleColors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#84CC16"];

                      // Parse event hour from date
                      const getEventHour = (event: RosterEvent) => {
                        const eventDate = new Date(event.date);
                        return eventDate.getHours();
                      };

                      // Get event minute offset
                      const getEventMinute = (event: RosterEvent) => {
                        const eventDate = new Date(event.date);
                        return eventDate.getMinutes();
                      };

                      // Get events for a specific column (role) and hour
                      const getEventsForColumnAndHour = (role: string, hour: number) => {
                        return dayEvents.filter((event) => {
                          const eventRole = event.role || "Unassigned";
                          return eventRole === role && getEventHour(event) === hour;
                        });
                      };

                      // Column width calculation
                      const colCount = columns.length;
                      const timeColWidth = "60px";
                      const gridTemplate = `${timeColWidth} repeat(${colCount}, 1fr)`;

                      return (
                        <>
                          {/* Header with role columns */}
                          <div className="grid sticky top-0 z-10 bg-white" style={{ gridTemplateColumns: gridTemplate }}>
                            {/* Time header */}
                            <div className="bg-gray-50 border-r border-b border-gray-200">
                              <div className="h-14 flex items-center justify-center font-medium text-xs text-gray-500">
                                Time
                              </div>
                            </div>
                            {/* Column headers - one per role */}
                            {columns.map((role, colIdx) => (
                              <div
                                key={role}
                                className={`h-14 border-b border-r border-gray-200 p-2 flex flex-col items-center justify-center ${
                                  isToday ? "bg-blue-50" : "bg-gray-50"
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <div
                                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                    style={{ backgroundColor: roleColors[colIdx % roleColors.length] }}
                                  />
                                  <span className="text-sm font-medium text-gray-900 truncate max-w-[120px]">
                                    {role}
                                  </span>
                                </div>
                                <span className="text-[10px] text-gray-500">
                                  {dayEvents.filter((e) => (e.role || "Unassigned") === role).length} shifts
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Scrollable hour rows */}
                          <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 10px)" }}>
                            <div className="grid" style={{ gridTemplateColumns: gridTemplate }}>
                              {/* Render each hour row */}
                              {Array.from({ length: 24 }, (_, i) => {
                                const hour = i;
                                const timeLabel =
                                  hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`;

                                // Current time indicator
                                const now = new Date();
                                const isCurrentHour = isToday && now.getHours() === hour;
                                const currentMinuteOffset = isCurrentHour ? (now.getMinutes() / 60) * 80 : 0;

                                return (
                                  <React.Fragment key={hour}>
                                    {/* Time label cell */}
                                    <div className="h-20 border-b border-r border-gray-200 bg-gray-50 flex items-start justify-end pr-1.5 pt-1">
                                      <span className="text-[10px] text-gray-500 font-medium">{timeLabel}</span>
                                    </div>

                                    {/* One cell per column (role) */}
                                    {columns.map((role) => {
                                      const cellEvents = getEventsForColumnAndHour(role, hour);
                                      const isPast = isToday && hour < now.getHours();

                                      return (
                                        <div
                                          key={`${role}-${hour}`}
                                          className={`h-20 border-b border-r border-gray-200 relative ${
                                            isPast ? "bg-gray-100 opacity-60" : "hover:bg-gray-50"
                                          }`}
                                          style={{ cursor: isPast ? "not-allowed" : cellEvents.length === 0 ? "pointer" : "default" }}
                                          onClick={() => {
                                            if (!isPast && cellEvents.length === 0) {
                                              // Create a new empty roster event
                                              const newEvent: RosterEvent = {
                                                id: "new-" + Date.now(),
                                                employeeId: "",
                                                employeeName: "",
                                                startAt: displayDate,
                                                endAt: displayDate,
                                                hours: 1,
                                                jobTitle: "",
                                                team: "",
                                                availability: "Confirmed",
                                                role: role === "Unassigned" ? "" : role,
                                                repeatEnabled: false,
                                                date: displayDate,
                                                timeLabel: "",
                                                status: "Confirmed",
                                                time:
                                                  hour === 0
                                                    ? "12:00 AM"
                                                    : hour < 12
                                                    ? `${hour}:00 AM`
                                                    : hour === 12
                                                    ? "12:00 PM"
                                                    : `${hour - 12}:00 PM`,
                                                duration: "1 hr",
                                                rosterId: "",
                                                shiftId: "",
                                                isActive: false,
                                              };
                                              setSelectedEvent(newEvent);
                                              setShowEventModal(true);
                                            }
                                          }}
                                        >
                                          {/* Current time indicator line */}
                                          {/* {isCurrentHour && (
                                            <div
                                              className="absolute left-0 right-0 z-20 pointer-events-none"
                                              style={{ top: `${currentMinuteOffset}px` }}
                                            >
                                              <div className="flex items-center">
                                                <div className="w-2 h-2 rounded-full bg-red-500 -ml-1"></div>
                                                <div className="flex-1 h-0.5 bg-red-500"></div>
                                              </div>
                                            </div>
                                          )} */}

                                          {/* Render events */}
                                          {cellEvents.map((event) => {
                                            const minuteOffset = getEventMinute(event);
                                            const topPx = (minuteOffset / 60) * 80;
                                            const durationMins = event.durationMinutes ?? (event.hours ? event.hours * 60 : 60);
                                            const heightPx = Math.max(28, (durationMins / 60) * 80);

                                            return (
                                              <div
                                                key={event.id}
                                                className="absolute left-0.5 right-0.5 rounded-md px-1.5 py-0.5 text-xs cursor-pointer hover:shadow-md transition-shadow border-l-3 overflow-hidden z-10"
                                                style={{
                                                  top: `${topPx}px`,
                                                  height: `${heightPx}px`,
                                                  backgroundColor: getStatusSecondaryColor(event.status),
                                                  borderLeftColor: getStatusColor(event.status),
                                                  borderLeftWidth: "3px",
                                                }}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setSelectedEvent(event);
                                                  setCurrentShiftId(event.shiftId);
                                                  setShowEventModal(true);
                                                }}
                                              >
                                                <div className="font-medium text-gray-900 truncate leading-tight">
                                                  {event.employeeName}
                                                </div>
                                                {heightPx >= 36 && (
                                                  <div className="text-[10px] text-gray-600 truncate">
                                                    {event.time} - {event.duration}
                                                  </div>
                                                )}
                                                {heightPx >= 52 && event.team && (
                                                  <div className="text-[10px] text-gray-500 truncate">
                                                    {event.team}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      );
                                    })}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Drag Overlay */}
                <DragOverlay>
                  {activeEvent ? (
                    <div
                      className="rounded-lg p-2 text-xs border-l-4 shadow-lg bg-white"
                      style={{
                        backgroundColor: getStatusSecondaryColor(activeEvent.status),
                        borderLeftColor: getStatusColor(activeEvent.status),
                      }}
                    >
                      <div className="font-medium text-gray-900 mb-1 leading-tight">{activeEvent.employeeName}</div>
                      <div className="text-gray-600 mb-1">{activeEvent.time}</div>
                      <div className="text-gray-600">{activeEvent.status}</div>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </div>

            {/* Event Detail Modal */}
            {showEventModal && selectedEvent && tenantId &&(
              <AddRoster showQuoteModal={showEventModal}
              setShowRoasterModal={setShowEventModal}
              selectedEvent={selectedEvent}
              setSelectedEvent={setSelectedEvent}
              tenantId={tenantId}
              onSave={onSave}
              editMode={editMode}
              currentShiftId={currentShiftId}
              showWeekends={SHOW_WEEKENDS}
              // calendarDateTime={calendarDateTime}
               />
            )}

            {/* New Event Modal */}
            {showNewEventModal && selectedEvent && (
              <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-4xl w-full h-[85vh] overflow-y-auto shadow-2xl">
                  {/* Header */}
                  <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                    <h3 className="text-lg font-semibold text-gray-900">New Item</h3>
                    <div className="flex items-center gap-3">
                      <button className="text-blue-600 text-sm hover:underline">New Property</button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowNewEventModal(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <span className="text-2xl">×</span>
                      </Button>
                    </div>
                  </div>

                  <div className="p-4 space-y-4">
                    {/* Basic Information Section */}
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Address *</label>
                        <input
                          type="text"
                          placeholder="Enter address"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Job Type *</label>
                        <select className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm">
                          <option>Select</option>
                          <option>Gardening</option>
                          <option>Plumbing</option>
                          <option>Land Scaping</option>
                          <option>Landscaping</option>
                          <option>Maintenance</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Hours *</label>
                        <input type="text" placeholder="0.25" className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm" />
                      </div>
                    </div>

                    {/* Repeat Event Toggle */}
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-medium text-gray-700">Repeat Event</label>
                      <div className="relative inline-block w-10 h-5">
                        <div className="w-10 h-5 bg-gray-300 rounded-full shadow-inner"></div>
                        <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"></div>
                      </div>
                    </div>

                    {/* Repeat Options */}
                    <div className="grid grid-cols-5 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Repeat Type</label>
                        <select className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm">
                          <option>Daily</option>
                          <option>Weekly</option>
                          <option>Monthly</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Repeat Pattern</label>
                        <select className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm">
                          <option>Repeat</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Stop Condition</label>
                        <select className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm">
                          <option>End after</option>
                          <option>Never</option>
                        </select>
                      </div>
                      <div>
                        <input
                          type="text"
                          placeholder="visits"
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm mt-5"
                        />
                      </div>
                      <div>
                        <select className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm mt-5">
                          <option>End by</option>
                          <option>Select Date</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      {/* Left Column */}
                      <div className="space-y-4">
                        {/* Autofill Section */}
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Autofill details from matching Address and Job Type</h4>
                          <div className="flex items-center gap-3">
                            <div className="relative inline-block w-10 h-5">
                              <div className="w-10 h-5 bg-gray-300 rounded-full shadow-inner"></div>
                              <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"></div>
                            </div>
                            <button className="text-blue-600 text-sm hover:underline">Start Autofill Section</button>
                          </div>
                        </div>

                        {/* Fixed Price Section */}
                        <div className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium text-gray-900 text-sm">Fixed Price (incl GST) - service</h4>
                            <div className="relative inline-block w-10 h-5">
                              <div className="w-10 h-5 bg-gray-300 rounded-full shadow-inner"></div>
                              <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"></div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">$</label>
                              <input
                                type="text"
                                placeholder="$0.00"
                                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">Key *</label>
                              <input
                                type="text"
                                placeholder="No Key"
                                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 mt-3">
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">Assign to *</label>
                              <select className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm">
                                <option>Unassigned</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">Confirm date? *</label>
                              <select className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm">
                                <option>Confirmed</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Column */}
                      <div className="space-y-4">
                        {/* Upload Section */}
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                          <svg className="w-6 h-6 text-blue-600 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          <p className="text-xs text-gray-600 mb-1">Drag your file(s) or browse</p>
                          <p className="text-xs text-gray-500">Max 10 MB files are allowed</p>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-3 border-t">
                      <Button variant="outline" onClick={() => setShowNewEventModal(false)} className="px-4 py-2">
                        Cancel
                      </Button>
                      <Button className="bg-blue-600 hover:bg-blue-700 px-4 py-2">Save</Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Day Events Modal */}
            {showDayEventsModal && selectedDayEvents && selectedDate && (
              <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-4xl w-full max-h-[85vh] overflow-y-auto shadow-2xl">
                  {/* Header */}
                  <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Jobs for{" "}
                      {selectedDate.toLocaleDateString("en-AU", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                  
                      })}
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowDayEventsModal(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <span className="text-2xl">×</span>
                    </Button>
                  </div>

                  {/* Events List */}
                  <div className="p-4">
                    <div className="space-y-3">
                      {selectedDayEvents.map((event, index) => (
                        <div
                          key={event.id}
                          className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => {
                            setSelectedEvent(event);
                            setShowDayEventsModal(false);
                            setShowEventModal(true);
                          }}
                          style={{
                            borderLeftColor: getStatusColor(event.status),
                            borderLeftWidth: "4px",
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">{event.employeeName}</h4>
                              <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                                {event.time && (
                                  <div className="flex items-center gap-1">
                                    <Clock size={14} />
                                    {event.time}
                                  </div>
                                )}
                                <div className="flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getStatusColor(event.status) }}></span>
                                  {event.status}
                                </div>
                                {event.employeeName && (
                                  <div className="flex items-center gap-1">
                                    <User size={14} />
                                    {event.employeeName}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-gray-500">#{event.id}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Drag and Drop Update Modal */}
            {showDragDropModal && dragDropData && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-md w-full shadow-xl">
                  <div className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Update Roster Shift Schedule
                    </h3>
                    <p className="text-gray-600 mb-2">
                      Moving <strong>{dragDropData.event.employeeName}</strong>&apos;s shift to:
                    </p>
                    <p className="text-gray-800 font-medium mb-6">
                      {dragDropData.newDate.toLocaleDateString('en-AU', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                      {dragDropData.newTime && ` at ${dragDropData.newTime}`}
                    </p>
                    <p className="text-gray-600 mb-6">
                      Do you want to update only this shift or all future shifts for this roster?
                    </p>
                    <div className="space-y-3">
                      <button
                        className="mr-3 px-2.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap bg-blue-500 text-white hover:bg-blue-600"
                        onClick={() => handleDragDropUpdate('single')}
                      >
                        This Shift Only
                      </button>
                      <button
                        onClick={() => handleDragDropUpdate('all')}
                        className="mr-3 px-2.5 py-2 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors"
                      >
                        Update All Future Shifts
                      </button>
                      <button
                        onClick={() => {
                          setShowDragDropModal(false);
                          setDragDropData(null);
                        }}
                        className="px-8 py-2 bg-gray-200 text-xs text-gray-700 rounded hover:bg-gray-300 transition-colors font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
              </section>

              {/* Roster History Sidebar */}
              {showHistory && tenantId && selectedEvent && (
                <aside className="w-[340px] shrink-0 bg-white border-l border-gray-200 rounded-lg overflow-y-auto transition-all duration-300">
                  <RosterHistory
                    tenantId={tenantId}
                    rosterId={selectedEvent.rosterId}
                    shiftId={selectedEvent.shiftId}
                    colorScheme="blue"
                    onEditShift={handleEditShift}
                    onClose={handleCloseHistory}
                    onRefresh={handleRefreshAfterHistoryAction}
                  />
                </aside>
              )}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

export default function JobCalendar() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RosterCalendarContent />
    </Suspense>
  );
}
