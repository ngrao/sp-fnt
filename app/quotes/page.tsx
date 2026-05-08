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
import QuoteHistory from "@/features/quotes/components/QuoteHistory";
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
interface Job {
  id: string;
  jobTitle: string;
  jobDescription: string;
  jobStatus: string;
  jobType: string;
  scheduledDate: string;
  scheduledTime?: string;
  propertyAddress?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  estimatedDuration?: string;
  priority?: "low" | "medium" | "high";
  color?: string;
}

export interface CalendarEventOld {
  id: string;
  title: string;
  date: Date;
  time?: string;
  duration?: string;
  location?: string;
  customer?: string;
  status: string;
  type: string;
  description?: string;
  priority?: "low" | "medium" | "high";
  color: string;
  teamAssigned?: boolean;
  assignedTo?: string;
  teamColor?: string;
}

export interface CalendarQuoteEvent {
  id: string;
  title: string;
  date: Date;
  time?: string;
  duration?: string;
  location?: string;
  contact?: string | null;
  property?: string | null;
  status: string;
  type: string;
  description?: string | null;
  priority?: any;
  jobId: string;
  visitId?: string; 
  repeatEnabled: boolean;
  color: string;
  isActive: boolean;
}

// Draggable Event Component
function DraggableEvent({
  event,
  onClick,
  onEventSelect,
  isDragging = false,
  stackPosition = 0,
  totalInStack = 1,
  showDeletedEvent= false,
  isPastSlot = false,
  slotMinutes = 60,
}: {
  event: CalendarQuoteEvent;
  onClick: () => void;
  onEventSelect: () => void;
  isDragging?: boolean;
  stackPosition?: number;
  totalInStack?: number;
  showDeletedEvent: boolean;
  isPastSlot: boolean;
  slotMinutes?: number;
}) {
  const [lastClickTime, setLastClickTime] = useState<number>(0);

  // Use visitId as unique identifier when available (for quote events), otherwise use id
  const uniqueId = event.visitId || event.id;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: sortableIsDragging,
  } = useSortable({
    id: uniqueId,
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
      onEventSelect();
    }
  };

  // Determine size based on slot minutes and stack
  const slotPx = slotMinutes === 15 ? 24 : slotMinutes === 30 ? 48 : 96;
  const eventPx = Math.max(Math.floor((slotPx - 4) / (totalInStack > 2 ? 3 : totalInStack)), 12);
  const showDetails = eventPx >= 28;
  const fontSize = totalInStack > 2 ? "text-xs" : "text-sm";

  if(!event.isActive && !showDeletedEvent) {
    return null
  }

  return (
    <div ref={setNodeRef} style={(!event.isActive && showDeletedEvent) ? deletedStyle : style } className={`group relative ${isDragging ? "pointer-events-none" : ""}`}>
      <div
        {...attributes}
        {...listeners}
        onClick={handleCardClick}
        className={`rounded p-1.5 hover:shadow-md transition-all relative bg-white cursor-grab active:cursor-grabbing w-full overflow-hidden border-l-3 ${fontSize}`}
        style={{
          backgroundColor: getStatusSecondaryColor(event.status),
          borderLeftColor: getStatusColor(event.status),
          height: `${eventPx}px`,
        }}
      >
        <div className="overflow-hidden h-full flex flex-col justify-center">
          <div className="font-bold text-gray-900 text-[10px] leading-none break-words overflow-hidden">
            {event.location || event.title}
          </div>
          {showDetails && (
            <div className="flex items-center gap-2 mt-0.5">
              {event.time && (
                <div className="text-gray-600 text-[8px] flex items-center gap-0.5">
                  <Clock size={10} />
                  {event.time}
                </div>
              )}
              <div className="text-gray-700 text-[8px] font-bold overflow-hidden">{event.status}</div>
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
  events: CalendarQuoteEvent[];
  onEventClick: (event: CalendarQuoteEvent) => void;
  onEventSelect: (event: CalendarQuoteEvent) => void;
  activeEvent: CalendarQuoteEvent | null;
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
  events: CalendarQuoteEvent[];
  onEventClick: (event: CalendarQuoteEvent) => void;
  onEventSelect: (event: CalendarQuoteEvent) => void;
  activeEvent: CalendarQuoteEvent | null;
  onEmptySlotClick?: (hour: number, minute: number) => void;
  showDeletedEvent: boolean;
  slotDate: Date
}) {
  // Check if this time slot is in the past
  const now = new Date();
  const slotDateTime = new Date(slotDate);
  slotDateTime.setHours(hour, minute, 0, 0);
  const isPastSlot = slotDateTime < now;

  const slotPx = slotMinutes === 15 ? 24 : slotMinutes === 30 ? 48 : 96;

  const { setNodeRef, isOver } = useDroppable({
    id: slotId,
    data: {
      type: "timeSlot",
      hour,
      minute,
    },
    disabled: isPastSlot
  });

  // Use visitId as unique identifier when available (for quote events), otherwise use id
  const eventIds = events.map((e) => e.visitId || e.id);

  return (
    <div
      ref={setNodeRef}
      className={`border-b border-gray-200 p-1 transition-all duration-200 relative flex items-start ${
        isPastSlot ? "bg-gray-100 opacity-60" : isOver ? "bg-blue-100 border-blue-300 ring-2 ring-blue-200" : "hover:bg-gray-25"
      }`}
      style={{ height: `${slotPx}px`, cursor: isPastSlot ? "not-allowed" : events.length === 0 ? "pointer" : "default" }}
      onClick={() => {
        if (!isPastSlot && events.length === 0 && onEmptySlotClick) {
          onEmptySlotClick(hour, minute);
        }
      }}
    >
      <SortableContext items={eventIds} strategy={verticalListSortingStrategy}>
        <div className="w-full h-full flex flex-col justify-start">
          {/* Display events with proper alignment */}
          {events.length > 0 && (
            <div
              className={`grid gap-1 h-full w-full ${
                events.length === 1 ? "grid-cols-1" : events.length === 2 ? "grid-cols-2" : "grid-cols-3"
              }`}
            >
              {events.slice(0, 3).map((event) => (
                <div key={event.id} className="flex items-start">
                  <DraggableEvent event={event} onClick={() => onEventClick(event)} onEventSelect={() => onEventSelect(event)} showDeletedEvent={showDeletedEvent} isPastSlot={isPastSlot} slotMinutes={slotMinutes} />
                </div>
              ))}
              {events.length > 3 && (
                <div className="col-span-full flex items-center justify-center mt-1">
                  <span className="text-[9px] text-gray-500 bg-gray-100 px-1 rounded font-bold">+{events.length - 3} more</span>
                </div>
              )}
            </div>
          )}
        </div>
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
  events: CalendarQuoteEvent[];
  totalJobs: number;
  onEventClick: (event: CalendarQuoteEvent) => void;
  activeEvent: CalendarQuoteEvent | null;
  onNewEventClick: (date: Date) => void;
  onDayEventsClick: (events: CalendarQuoteEvent[], date: Date) => void;
}) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const isPastDay = dayDate < today;

  const dayId = `month-day-${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  // Use visitId as unique identifier when available (for quote events), otherwise use id
  const eventIds = events.map((event) => event.visitId || event.id);

  const { setNodeRef, isOver } = useDroppable({
    id: dayId,
    data: {
      type: "monthDay",
      date: date,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`h-20 border-r border-b border-gray-200 p-1.5 cursor-pointer transition-colors relative text-xs ${
        !isCurrentMonth ? "bg-gray-50 text-gray-400" : isPastDay ? "bg-gray-100 opacity-60" : "bg-white"
      } ${isToday ? "bg-blue-50 border-blue-200" : ""} ${isSelectedDay ? "ring-2 ring-blue-500 bg-blue-25" : ""} ${
        !isPastDay && isOver ? "bg-green-50 border-green-200" : !isPastDay ? "hover:bg-gray-50" : ""
      } ${totalJobs === 0 && isCurrentMonth && !isPastDay ? "hover:bg-blue-50" : ""}`}
      style={{ cursor: isPastDay ? "not-allowed" : "pointer" }}
      onClick={(e) => {
        console.log("Day clicked:", date.toDateString(), "totalJobs:", totalJobs, "isCurrentMonth:", isCurrentMonth);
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
      {/* Date Number and Total quotes Row */}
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
            Total Quotes {totalJobs}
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
  events: CalendarQuoteEvent[];
  onEventClick: (event: CalendarQuoteEvent) => void;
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

// Sample data with dynamic dates relative to today in Sydney timezone
const generateSampleEvents = (): CalendarQuoteEvent[] => {
  const today = new Date();
  const events: CalendarQuoteEvent[] = [
    // Today's events
    
  ];

  return events;
};

const sampleEvents = generateSampleEvents();
const sampleJobs: CalendarQuoteEvent[] = [
  // Monday 18 (today) - Morning 9:00 AM slot with multiple properties
  
];

function JobCalendarContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get("tenantId");
  const tabParam = searchParams.get("tab");
  const quoteIdParam = searchParams.get("quoteId");
  const modeParam = searchParams.get("mode");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [calendarDateTime, setCalendarDateTime] = useState('');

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

  // Refs for scrollable containers
  const weekViewScrollRef = useRef<HTMLDivElement>(null);
  const dayViewScrollRef = useRef<HTMLDivElement>(null);

  // Determine active sidebar item based on URL tab parameter
  const activeSidebarItem = "quote";

  // Calendar state - Week view (November 25-29, 2025)
  const [currentWeek, setCurrentWeek] = useState(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, …, 6 = Saturday
    // Sunday (0) → treat as 7 so offset is -6; Mon (1) → 0; Tue (2) → -1; etc.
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
  const [events, setEvents] = useState<CalendarQuoteEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<CalendarQuoteEvent[]>([]);
  const [calendarView, setCalendarView] = useState<"day" | "week" | "month" | "yearly" | "map" | "teams">(defaultView);
  const [updateError, setUpdateError] = useState("")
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
    const fetchQuotes = async (view: "day" | "week" | "month" | "yearly" | "map" | "teams" = calendarView) => {
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

            let startDate: string;
            let endDateStr: string;

            if (view === "day") {
                // Day view: fetch just that day
                startDate = currentDay.toISOString().split("T")[0];
                endDateStr = currentDay.toISOString().split("T")[0];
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
                startDate = startOfCalendar.toISOString().split("T")[0];
                endDateStr = endOfCalendar.toISOString().split("T")[0];
            } else {
                // Week view (default): fetch the week
                startDate = currentWeek.toISOString().split('T')[0];
                const endDate = new Date(currentWeek);
                const daysToFetch = workWeekDays - 1;
                endDate.setDate(endDate.getDate() + daysToFetch);
                endDate.setHours(23, 59, 59);
                endDateStr = endDate.toISOString().split('T')[0];
            }

            const response = await fetch(`${apiUrl}/quotes/calendar-events?tenantId=${tenantId}&startDate=${startDate}&endDate=${endDateStr}`);
            if(response.ok) {
                let jobEvents: CalendarQuoteEvent[] = await response.json();
                if(jobEvents.length) {
                  jobEvents = jobEvents.map((jobEvent: CalendarQuoteEvent) => {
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
                // setEvents(jobEvents);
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
        if (tenantId) fetchQuotes(calendarView);
    }, [tenantId, currentWeek, currentDay, currentMonth, currentYear, calendarView]);

     const onSave = () => {
        if (quoteIdParam) {
          // Opened from URL param (e.g. from dashboard) — navigate back
          router.push(`/contractor-dashboard${tenantId ? `?tenantId=${tenantId}` : ''}`);
          return;
        }
        fetchQuotes()
     }

  // Handle drag drop update for single or all quote visits
  const handleDragDropUpdate = async (mode: 'single' | 'all') => {
    setUpdateError('')
    if (!dragDropData) return;

    const { event, newDate, newTime } = dragDropData;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

    try {
      // Check if this is a quote event
      if (event.type !== 'quote' || !event.visitId) {
        console.error('Not a quote event or missing visitId');
        setUpdateError('Not a quote event or missing visitId')
        return;
      }

      // Combine newDate with newTime if provided, otherwise use event's existing time
      const targetTime = newTime || event.time || '12:00 AM';

      // Parse the time string to get hours and minutes
      const timeMatch = targetTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!timeMatch) {
        console.error('Invalid time format:', targetTime);
        setUpdateError('Invalid time format')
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
        // Update only this visit
        const response = await fetch(`${apiUrl}/quotes/visits/${event.visitId}/update`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            quoteId: event.id,
            datetime: datetime.toISOString(),
            duration,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to update visit');
        }
      } else {
        // Update all future visits
        const response = await fetch(`${apiUrl}/quotes/visits/${event.visitId}/update-all`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            quoteId: event.id,
            datetime: datetime.toISOString(),
            duration,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to update all visits');
        }
      }

      // Close modal and refresh events
      setShowDragDropModal(false);
      setDragDropData(null);

      // Reload events from API
      onSave();
    } catch (error) {
      console.error('Error updating quote visit:', error);
      alert(`Failed to update: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
  const [showHistory, setShowHistory] = useState(false);
  const [selectedDayEvents, setSelectedDayEvents] = useState<CalendarQuoteEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarQuoteEvent | null>(null);
  const [editMode, setEditMode] = useState<'quote' | 'single-visit' | 'all-visits'>('quote');
  const [currentVisitId, setCurrentVisitId] = useState<string | undefined>(undefined);
  const [showDeletedEvents, setShowDeletedEvents] = useState<boolean>(false);

  // Drag and drop modal state for quote visits
  const [showDragDropModal, setShowDragDropModal] = useState(false);
  const [dragDropData, setDragDropData] = useState<{
    event: CalendarQuoteEvent;
    newDate: Date;
    newTime?: string;
  } | null>(null);

  // Auto-select quote from URL parameter and show history or edit modal
  useEffect(() => {
    if (!quoteIdParam) return;

    const matchingEvent = filteredEvents.find((e) => e.id === quoteIdParam);
    if (matchingEvent) {
      setSelectedEvent(matchingEvent);
      setCurrentVisitId(matchingEvent.visitId);
      if (modeParam === 'edit') {
        setShowEventModal(true);
        setShowHistory(false);
      } else {
        setShowHistory(true);
      }
      return;
    }

    // If not found in current view, fetch from API
    const fetchQuoteById = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const response = await fetch(`${apiUrl}/quotes/calendar-quote/${quoteIdParam}`);
        if (!response.ok) return;

        const quote = await response.json();
        if (!quote) return;

        // Transform to CalendarQuoteEvent format using the first visit (or quote itself)
        const visit = quote.visits?.[0];
        const startsAt = visit?.startsAt ? new Date(visit.startsAt) : new Date(quote.createdAt);
        const durationMinutes = visit?.durationMinutes || 60;
        const durationDisplay = durationMinutes >= 60
          ? `${Math.round(durationMinutes / 60)}h`
          : `${durationMinutes}m`;

        const calendarEvent: CalendarQuoteEvent = {
          id: quote.id,
          jobId: quote.id,
          visitId: visit?.id,
          title: quote.jobType || 'Quote',
          date: startsAt,
          time: startsAt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true }),
          duration: durationDisplay,
          location: quote.address || quote.property?.address || '',
          contact: quote.contact?.name || quote.property?.name || null,
          property: quote.property?.name || null,
          status: visit?.status || 'scheduled',
          type: 'quote',
          description: quote.notes || '',
          priority: 'medium',
          repeatEnabled: false,
          color: '#FBBF24',
          isActive: visit?.isActive ?? true,
        };

        setSelectedEvent(calendarEvent);
        setCurrentVisitId(calendarEvent.visitId);
        if (modeParam === 'edit') {
          setShowEventModal(true);
          setShowHistory(false);
        } else {
          setShowHistory(true);
        }
      } catch (error) {
        console.error('Failed to fetch quote by ID:', error);
      }
    };

    fetchQuoteById();
  }, [quoteIdParam, modeParam, filteredEvents]);


  const handleJobSave = (jobData: any) => {
    console.log("✅ Job data to save:", jobData);
    // Send to API: POST /jobs with jobData
    // Maps perfectly to Job + JobVisit + JobItem
  };

  // Handler for editing visits from QuoteHistory
  const handleEditVisit = async (quoteId: string, visitId: string) => {
    console.log('Edit quote visit:', { quoteId, visitId });

    // Find the event with this quoteId and visitId
    const event = filteredEvents.find((e) => e.id === quoteId && e.visitId === visitId);

    if (event) {
      setSelectedEvent(event);
      setCurrentVisitId(visitId);
      setShowEventModal(true);
      setShowHistory(false);
      return;
    }

    // If event not found in current view, find any event with this quoteId
    const foundEvent = filteredEvents.find((e) => e.id === quoteId);
    if (foundEvent) {
      setSelectedEvent({ ...foundEvent, visitId });
      setCurrentVisitId(visitId);
      setShowEventModal(true);
      setShowHistory(false);
      return;
    }

    // If not found at all in filteredEvents, fetch from API
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const response = await fetch(`${apiUrl}/quotes/calendar-quote/${quoteId}`);
      if (!response.ok) return;

      const quote = await response.json();
      if (!quote) return;

      const visit = quote.visits?.find((v: any) => v.id === visitId) || quote.visits?.[0];
      const startsAt = visit?.startsAt ? new Date(visit.startsAt) : new Date(quote.createdAt);
      const durationMinutes = visit?.durationMinutes || 60;
      const durationDisplay = durationMinutes >= 60
        ? `${Math.round(durationMinutes / 60)}h`
        : `${durationMinutes}m`;

      const calendarEvent: CalendarQuoteEvent = {
        id: quote.id,
        jobId: quote.id,
        visitId: visit?.id || visitId,
        title: quote.jobType || 'Quote',
        date: startsAt,
        time: startsAt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true }),
        duration: durationDisplay,
        location: quote.address || quote.property?.address || '',
        contact: quote.contact?.name || quote.property?.name || null,
        property: quote.property?.name || null,
        status: visit?.status || 'scheduled',
        type: 'quote',
        description: quote.notes || '',
        priority: 'medium',
        repeatEnabled: false,
        color: '#FBBF24',
        isActive: visit?.isActive ?? true,
      };

      setSelectedEvent(calendarEvent);
      setCurrentVisitId(visitId);
      setShowEventModal(true);
      setShowHistory(false);
    } catch (error) {
      console.error('Failed to fetch quote for edit:', error);
    }
  };

  // Handler to close history panel
  const handleCloseHistory = () => {
    setShowHistory(false);
  };

  // Form state for editing events
  

  

  // Google Places Autocomplete refs and state
  
  

  // Drag and Drop state
  const [activeEvent, setActiveEvent] = useState<CalendarQuoteEvent | null>(null);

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
    for (let i = 0; i < workWeekDays; i++) {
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
        console.log(eventDateString, queryDateString, event.jobId)
        console.log(event)
      if (matches) {
        console.log(`✅ Found event on ${queryDateString}: ${event.title}`);
      }

      return matches;
    });

    console.log(`🗓️ Events for ${date.toDateString()}:`, dateEvents.length, "events found");
    if (dateEvents.length > 0) {
      console.log(dateEvents)
      console.log(
        "📋 Event details:",
        dateEvents.map((e) => ({ id: e.id, title: e.title, time: e.time }))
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
    const monday = new Date(today);
    monday.setDate(today.getDate() - dayOfWeek + 1); // Get Monday of current week
    setCurrentWeek(monday);
    console.log("🏠 Navigating to current week starting:", monday.toLocaleDateString("en-AU"));
  };

  // Handle view change
  const handleViewChange = (view: "day" | "week" | "month" | "yearly" | "map" | "teams") => {
    setCalendarView(view);
    console.log(`Switched to ${view} view`);

    // Fetch calendar events based on the new view
    if (tenantId && (view === "day" || view === "week" || view === "month" || view === "yearly")) {
      fetchQuotes(view);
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
    addEventMarkers(newMap);
  };

  // Add markers for calendar events
  const addEventMarkers = (mapInstance: google.maps.Map) => {
    const geocoder = new google.maps.Geocoder();
    const infoWindow = new google.maps.InfoWindow();

    const mapEvents = filteredEvents.filter((event) => event.isActive || showDeletedEvents);
    mapEvents.forEach((event) => {
      if (event.location) {
        geocoder.geocode({ address: event.location + ", Sydney, Australia" }, (results, status) => {
          if (status === "OK" && results && results[0]) {
            const marker = new google.maps.Marker({
              position: results[0].geometry.location,
              map: mapInstance,
              title: event.title,
              icon: {
                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="${getStatusColor(
                      event.status
                    )}"/>
                    <circle cx="12" cy="9" r="2.5" fill="white"/>
                  </svg>
                `)}`,
                scaledSize: new google.maps.Size(24, 24),
                anchor: new google.maps.Point(12, 24),
              },
            });

            marker.addListener("click", () => {
              const content = `
                <div class="p-3 max-w-xs">
                  <h3 class="font-medium text-gray-900 mb-2">${event.title}</h3>
                  <p class="text-sm text-gray-600 mb-1"><strong>Time:</strong> ${event.time}</p>
                  <p class="text-sm text-gray-600 mb-1"><strong>Date:</strong> ${event.date.toLocaleDateString("en-AU", {
                    month: "short",
                    day: "numeric",
              
                  })}</p>
                  <p class="text-sm text-gray-600 mb-1"><strong>Status:</strong> ${event.status}</p>
                  <p class="text-sm text-gray-600 mb-2"><strong>Address:</strong> ${event.location}</p>
                  <button 
                    onclick="window.openEventModal('${event.id}')"
                    class="bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600"
                  >
                    View Details
                  </button>
                </div>
              `;
              infoWindow.setContent(content);
              infoWindow.open(mapInstance, marker);
            });
          }
        });
      }
    });
  };

  // Global function to open event modal from map info window
  useEffect(() => {
    (window as any).openEventModal = (eventId: string) => {
      const event = filteredEvents.find((e) => e.id === eventId);
      if (event) {
        setSelectedEvent(event);
        setCurrentVisitId(event.visitId);
        setShowHistory(true);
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
            addEventMarkers(map);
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

  // Auto-scroll to configured start hour when view changes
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

    // Small delay to ensure DOM is rendered
    const timeoutId = setTimeout(scrollToStartHour, 100);
    return () => clearTimeout(timeoutId);
  }, [calendarView, startHour]);

  // Update markers when filtered events change
  useEffect(() => {
    if (map && calendarView === "map") {
      // Clear existing markers
      // Note: In a production app, you'd want to keep track of markers to clear them properly
      addEventMarkers(map);
    }
  }, [filteredEvents, map, calendarView]);

  // Drag and Drop handlers
  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;

    // Find the dragged event - search by visitId first (for quote events), then by id
    let draggedEvent = events.find((e) => (e.visitId && e.visitId === active.id) || e.id === active.id);

    // If not found directly, check if it's a status group drag
    if (!draggedEvent && active.data.current?.type === "statusGroup") {
      const statusEvents = active.data.current.events;
      if (statusEvents && statusEvents.length > 0) {
        draggedEvent = statusEvents[0]; // Use representative event
      }
    }

    console.log("🎯 Drag Start:", {
      activeId: active.id,
      activeData: active.data.current,
      draggedEvent: draggedEvent?.title,
      draggedVisitId: draggedEvent?.visitId,
    });

    setActiveEvent(draggedEvent || null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    // Optional: Handle drag over for visual feedback
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveEvent(null);

    if (!over) return;

    // If dropping on the same position, do nothing
    if (active.id === over.id) return;

    // Find the dragged event - search by visitId first (for quote events), then by id
    let draggedEvent = events.find((e) => (e.visitId && e.visitId === active.id) || e.id === active.id);

    // If not found directly, check if it's a status group drag
    if (!draggedEvent && active.data.current?.type === "statusGroup") {
      const statusEvents = active.data.current.events;
      if (statusEvents && statusEvents.length > 0) {
        draggedEvent = statusEvents[0]; // Use representative event
      }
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
      draggedEvent: draggedEvent?.title,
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

      // Check if this is a quote event with visitId - show modal
      if (draggedEvent.type === 'quote' && draggedEvent.visitId) {
        setDragDropData({
          event: draggedEvent,
          newDate: targetDate,
          newTime: draggedEvent.time, // Keep existing time for month day drop
        });
        setShowDragDropModal(true);
        return;
      }

      // For non-quote events, update directly
      // Compare using visitId if available, otherwise use id
      const updatedEvents = events.map((event) => {
        const eventUniqueId = event.visitId || event.id;
        const draggedUniqueId = draggedEvent.visitId || draggedEvent.id;
        return eventUniqueId === draggedUniqueId ? { ...event, date: new Date(targetDate) } : event;
      });

      setEvents(updatedEvents);
      setFilteredEvents(updatedEvents);
      console.log("✅ MONTH DAY MOVE SUCCESS - Event moved to:", targetDate.toDateString());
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

        // Convert to time string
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

        // Check if this is a quote event with visitId - show modal
        if (draggedEvent.type === 'quote' && draggedEvent.visitId) {
          setDragDropData({
            event: draggedEvent,
            newDate: targetDate,
            newTime: timeLabel,
          });
          setShowDragDropModal(true);
          return;
        }

        // For non-quote events, update directly
        // Compare using visitId if available, otherwise use id
        const updatedEvents = events.map((event) => {
          const eventUniqueId = event.visitId || event.id;
          const draggedUniqueId = draggedEvent.visitId || draggedEvent.id;
          return eventUniqueId === draggedUniqueId ? { ...event, date: new Date(targetDate), time: timeLabel } : event;
        });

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

        // Check if this is a quote event with visitId - show modal
        if (draggedEvent.type === 'quote' && draggedEvent.visitId) {
          setDragDropData({
            event: draggedEvent,
            newDate: targetDate,
            newTime: draggedEvent.time, // Keep existing time for day drop
          });
          setShowDragDropModal(true);
          return;
        }

        // For non-quote events, update directly
        // Compare using visitId if available, otherwise use id
        const updatedEvents = events.map((event) => {
          const eventUniqueId = event.visitId || event.id;
          const draggedUniqueId = draggedEvent.visitId || draggedEvent.id;
          return eventUniqueId === draggedUniqueId ? { ...event, date: new Date(targetDate) } : event;
        });

        setEvents(updatedEvents);
        setFilteredEvents(updatedEvents);
        console.log("✅ DAY MOVE SUCCESS");
        return;
      }
    }

    // If we get here, it's reordering within the same day or between events
    const draggedIndex = events.findIndex((e) => (e.visitId && e.visitId === active.id) || e.id === active.id);
    const targetIndex = events.findIndex((e) => (e.visitId && e.visitId === over.id) || e.id === over.id);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      const newEvents = [...events];
      const [draggedItem] = newEvents.splice(draggedIndex, 1);
      newEvents.splice(targetIndex, 0, draggedItem);

      setEvents(newEvents);
      setFilteredEvents(newEvents);

      console.log(`✅ Reordered events: moved "${draggedEvent.title}" to position ${targetIndex}`);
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
      filtered = filtered.filter((event) => event.type?.toLowerCase() === typeFilter.toLowerCase());
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (event) =>
          event.title.toLowerCase().includes(query) ||
          event.description?.toLowerCase().includes(query) ||
          event.contact?.toLowerCase().includes(query) ||
          event.location?.toLowerCase().includes(query)
      );
    }

    setFilteredEvents(filtered);
    console.log("🔍 Filters applied:", { total: events.length, filtered: filtered.length });
  }, [events, statusFilter, typeFilter, searchQuery]);

  const goTodashboard = () => {
    if (!tenantId) return;

    router.push(`/quotes/quotes-dashboard?tenantId=${tenantId}&tab=quotes`);
  };
  const goToTemplates = () => {
    if (!tenantId) return;

    router.push(`/quotes/template?tenantId=${tenantId}&tab=quotes`);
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
            title="Quotes"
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
                      onClick={goTodashboard}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-blue-500 text-white`}
                    >
                      Quotes App
                    </button>
                    <button
                      onClick={() => {
                        setCurrentDay(new Date());
                        handleViewChange("day");
                      }}
                      className="px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-green-500 text-white hover:bg-green-600"
                    >
                      Today
                    </button>
                    <h1 className="text-xl font-bold text-gray-900">|</h1>
                    {[
                      { name: "Day", key: "day" },
                      { name: "Week", key: "week" },
                      { name: "Month", key: "month" },
                      { name: "Yearly", key: "yearly" },
                      { name: "Maps", key: "map" }
                      // { name: "Teams", key: "teams" },
                      // { name: "Subcontractors", key: "subcontractors" }
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => {
                          if (tab.key === "day" || tab.key === "week" || tab.key === "month" || tab.key === "yearly" || tab.key === "map" || tab.key === "teams") {
                            handleViewChange(tab.key as "day" | "week" | "month" | "yearly" | "map" | "teams");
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
                    <button
                      onClick={goToTemplates}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-blue-500 text-white`}
                    >
                      Templates
                    </button>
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
                            const slotPx = slotMinutes === 15 ? 24 : slotMinutes === 30 ? 48 : 96;
                            const timeLabel = minute === 0
                              ? (hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`)
                              : `${String(minute).padStart(2, '0')}`;
                            return (
                              <div key={i} className="border-b border-gray-200 flex items-start justify-end pr-2 pt-1" style={{ height: `${slotPx}px` }}>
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
                              setCurrentVisitId(event.visitId);
                              setShowHistory(true);
                            }}
                            onEventSelect={(event) => {
                              setShowHistory(true);
                              setSidebarCollapsed(true);
                              setSelectedEvent(event);
                            }}
                            onEmptySlotClick={(hour, minute) => {
                              const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                              const ampm = hour < 12 ? 'AM' : 'PM';
                              const timeStr = `${h12}:${String(minute).padStart(2,'0')} ${ampm}`;
                              const newEvent: CalendarQuoteEvent = {
                                id: "",
                                title: "",
                                date: date,
                                time: timeStr,
                                duration: "1 hr",
                                location: "",
                                contact: "",
                                status: "",
                                type: "maintenance",
                                description: "",
                                priority: "medium",
                                color: "#3B82F6",
                                jobId: "",
                                visitId: "",
                                repeatEnabled: false,
                                isActive: false
                              };
                              setSelectedEvent(newEvent);
                              setShowEventModal(true);
                              setCalendarDateTime(new Date(date.setHours(hour, minute, 0)).toISOString())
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

                {/* Day View - Week-like Display */}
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
                                      setCurrentVisitId(event.visitId);
                                      setShowHistory(true);
                                    }}
                                    onEventSelect={(event) => {
                                      setShowHistory(true);
                                      setSidebarCollapsed(true);
                                      setSelectedEvent(event);
                                    }}
                                    onEmptySlotClick={(hour, minute) => {
                                      const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                                      const ampm = hour < 12 ? 'AM' : 'PM';
                                      const timeStr = `${h12}:${String(minute).padStart(2,'0')} ${ampm}`;
                                      const newEvent: CalendarQuoteEvent = {
                                        id: "",
                                        title: "",
                                        date: displayDate,
                                        time: timeStr,
                                        duration: "1 hr",
                                        location: "",
                                        contact: "",
                                        status: "",
                                        type: "maintenance",
                                        description: "",
                                        priority: "medium",
                                        color: "#3B82F6",
                                        jobId: "",
                                        visitId: "",
                                        repeatEnabled: false,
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
                          {new Date(currentMonth).toLocaleDateString("en-AU", {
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
                                    setCurrentVisitId(event.visitId);
                                    setShowHistory(true);
                                  }}
                                  onDayEventsClick={(events, date) => {
                                    setSelectedDayEvents(events);
                                    setSelectedDate(date);
                                    setShowDayEventsModal(true);
                                  }}
                                  onNewEventClick={(date) => {
                                    setSelectedEvent({
                                      id: "new",
                                      title: "New Event",
                                      date: date,
                                      time: "9:00 AM",
                                      status: "Gardening",
                                      type: "appointment",
                                      color: "#cbfac4",
                                      location: "",
                                      contact: "",
                                      description: "",
                                      jobId: "",
                                      visitId: "", 
                                      repeatEnabled: false,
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
                        <p className="text-sm text-gray-600">Click on a date to view scheduled quotes</p>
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
                              // onClick={() => {
                              //   setSelectedEvent(event);
                              //   setCurrentVisitId(event.visitId);
                              //   setShowHistory(true);
                              // }}
                            >
                              <div
                                className="w-3 h-3 rounded-full flex-shrink-0"
                                style={{ backgroundColor: getStatusColor(event.status) }}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm text-gray-900 truncate">{event.title}</div>
                                <div className="text-xs text-gray-500">
                                  {event.time} •{" "}
                                  {event.date.toLocaleDateString("en-AU", {
                                    month: "short",
                                    day: "numeric",
                              
                                  })}
                                </div>
                                <div className="text-xs text-gray-600 truncate">{event.location}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Teams View */}
                {calendarView === "teams" && (
                  <div className={`${cardContainer} overflow-hidden`}>
                    <div className="p-6">
                      {/* Teams Header */}
                      <div className="mb-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Teams & Job Assignments</h3>
                        <p className="text-sm text-gray-600">View and manage team assignments for jobs and calendar events</p>
                      </div>

                      {/* Teams Grid */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                        {/* Team 1 - Gardening Team */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            <h4 className="font-medium text-gray-900">Gardening Team</h4>
                            <span className="ml-auto text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Active</span>
                          </div>

                          {/* Team Jobs */}
                          <div className="space-y-3">
                            {filteredEvents
                              .filter((event) => event.status.toLowerCase() === "gardening")
                              .slice(0, 3)
                              .map((event) => (
                                <div
                                  key={event.id}
                                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-gray-100"
                                  onClick={() => {
                                    setSelectedEvent(event);
                                    setCurrentVisitId(event.visitId);
                                    setShowHistory(true);
                                  }}
                                >
                                  <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0"></div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm text-gray-900 truncate">{event.title}</div>
                                    <div className="text-xs text-gray-500">
                                      {event.time} •{" "}
                                      {event.date.toLocaleDateString("en-AU", {
                                        month: "short",
                                        day: "numeric",
                                  
                                      })}
                                    </div>
                                  </div>
                                </div>
                              ))}

                            <div className="text-xs text-gray-500 pt-2 border-t">
                              {filteredEvents.filter((event) => event.status.toLowerCase() === "gardening").length} total quotes
                            </div>
                          </div>
                        </div>

                        {/* Team 2 - Maintenance Team */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                            <h4 className="font-medium text-gray-900">Maintenance Team</h4>
                            <span className="ml-auto text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">Active</span>
                          </div>

                          {/* Team Jobs */}
                          <div className="space-y-3">
                            {filteredEvents
                              .filter((event) => event.status.toLowerCase() === "maintenance")
                              .slice(0, 3)
                              .map((event) => (
                                <div
                                  key={event.id}
                                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-gray-100"
                                  onClick={() => {
                                    setSelectedEvent(event);
                                    setCurrentVisitId(event.visitId);
                                    setShowHistory(true);
                                  }}
                                >
                                  <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0"></div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm text-gray-900 truncate">{event.title}</div>
                                    <div className="text-xs text-gray-500">
                                      {event.time} •{" "}
                                      {event.date.toLocaleDateString("en-AU", {
                                        month: "short",
                                        day: "numeric",
                                  
                                      })}
                                    </div>
                                  </div>
                                </div>
                              ))}

                            <div className="text-xs text-gray-500 pt-2 border-t">
                              {filteredEvents.filter((event) => event.status.toLowerCase() === "maintenance").length} total quotes
                            </div>
                          </div>
                        </div>

                        {/* Team 3 - Cleaning Team */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                            <h4 className="font-medium text-gray-900">Cleaning Team</h4>
                            <span className="ml-auto text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">Active</span>
                          </div>

                          {/* Team Jobs */}
                          <div className="space-y-3">
                            {filteredEvents
                              .filter((event) => event.status.toLowerCase() === "cleaning")
                              .slice(0, 3)
                              .map((event) => (
                                <div
                                  key={event.id}
                                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-gray-100"
                                  onClick={() => {
                                    setSelectedEvent(event);
                                    setCurrentVisitId(event.visitId);
                                    setShowHistory(true);
                                  }}
                                >
                                  <div className="w-2 h-2 rounded-full bg-purple-500 flex-shrink-0"></div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm text-gray-900 truncate">{event.title}</div>
                                    <div className="text-xs text-gray-500">
                                      {event.time} •{" "}
                                      {event.date.toLocaleDateString("en-AU", {
                                        month: "short",
                                        day: "numeric",
                                  
                                      })}
                                    </div>
                                  </div>
                                </div>
                              ))}

                            <div className="text-xs text-gray-500 pt-2 border-t">
                              {filteredEvents.filter((event) => event.status.toLowerCase() === "cleaning").length} total quotes
                            </div>
                          </div>
                        </div>

                        {/* Team Summary Card */}
                        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200 p-4 lg:col-span-2 xl:col-span-1">
                          <div className="mb-4">
                            <h4 className="font-medium text-gray-900 mb-2">Team Summary</h4>
                            <p className="text-xs text-gray-600">Overview of all team assignments</p>
                          </div>

                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                <span className="text-sm text-gray-700">Gardening</span>
                              </div>
                              <span className="text-sm font-medium text-gray-900">
                                {filteredEvents.filter((event) => event.status.toLowerCase() === "gardening").length}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                <span className="text-sm text-gray-700">Maintenance</span>
                              </div>
                              <span className="text-sm font-medium text-gray-900">
                                {filteredEvents.filter((event) => event.status.toLowerCase() === "maintenance").length}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                                <span className="text-sm text-gray-700">Cleaning</span>
                              </div>
                              <span className="text-sm font-medium text-gray-900">
                                {filteredEvents.filter((event) => event.status.toLowerCase() === "cleaning").length}
                              </span>
                            </div>

                            <div className="pt-2 border-t border-gray-300">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-700">Total Quotes</span>
                                <span className="text-sm font-bold text-gray-900">{filteredEvents.length}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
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
                      <div className="font-medium text-gray-900 mb-1 leading-tight">{activeEvent.title}</div>
                      <div className="text-gray-600 mb-1">{activeEvent.time}</div>
                      <div className="text-gray-600">{activeEvent.status}</div>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </div>

            {/* Event Detail Modal */}
            {showEventModal && selectedEvent && tenantId &&(
              <AddQuote showQuoteModal={showEventModal} setShowQuoteModal={setShowEventModal}
              selectedEvent={selectedEvent}
              setSelectedEvent={setSelectedEvent}
              isGoogleLoaded={isGoogleLoaded}
              tenantId={tenantId}
              onSave={onSave}
              calendarDateTime={calendarDateTime}
              editMode={editMode}
              currentVisitId={currentVisitId}
              showWeekends={SHOW_WEEKENDS}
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
                            setCurrentVisitId(event.visitId);
                            setShowDayEventsModal(false);
                            setShowHistory(true);
                          }}
                          style={{
                            borderLeftColor: getStatusColor(event.status),
                            borderLeftWidth: "4px",
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">{event.location || event.title}</h4>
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
                                {event.contact && (
                                  <div className="flex items-center gap-1">
                                    <User size={14} />
                                    {event.contact}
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
                      Update Quote Visit Schedule
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Do you want to update only this visit or all future visits for this quote?
                    </p>
                    <div className="space-y-3">
                      <button
                        className="mr-3 px-2.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap bg-blue-500 text-white hover:bg-blue-600"
                        onClick={() => handleDragDropUpdate('single')}
                      >
                        This Visit Only
                      </button>
                      <button
                        onClick={() => handleDragDropUpdate('all')}
                        className="mr-3 px-2.5 py-2 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-600 transition-colors font-medium"
                      >
                        Update All Future Visits
                      </button>
                      {/* <button
                        onClick={() => handleDragDropUpdate('all')}
                        className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                      >
                        Update All Future Visits
                      </button> */}
                      <button
                        onClick={() => {
                          setShowDragDropModal(false);
                          setDragDropData(null);
                          setUpdateError('')
                        }}
                        className="px-8 py-2 bg-gray-200 text-xs text-gray-700 rounded hover:bg-gray-300 transition-colors font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="flex text-red-500 text-sm justify-center">
                      {updateError}
                    </div>
                  </div>
                </div>
              </div>
            )}
              </section>

              {/* Quote History Sidebar */}
              {showHistory && tenantId && selectedEvent && (
                <aside className="w-[340px] shrink-0 bg-white border-l border-gray-200 rounded-lg overflow-y-auto transition-all duration-300">
                  <QuoteHistory
                    tenantId={tenantId}
                    quoteId={selectedEvent?.id}
                    visitId={selectedEvent?.visitId}
                    onEditVisit={handleEditVisit}
                    onClose={handleCloseHistory}
                    onRefresh={onSave}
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
      <JobCalendarContent />
    </Suspense>
  );
}
