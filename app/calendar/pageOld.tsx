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

export interface CalendarEvent {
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

// Draggable Event Component
function DraggableEvent({
  event,
  onClick,
  isDragging = false,
  stackPosition = 0,
  totalInStack = 1,
}: {
  event: CalendarEvent;
  onClick: () => void;
  isDragging?: boolean;
  stackPosition?: number;
  totalInStack?: number;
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
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: sortableIsDragging ? 0.5 : 1,
  };

  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const now = Date.now();
    const isDoubleClick = now - lastClickTime < 300;
    setLastClickTime(now);

    if (isDoubleClick) {
      onClick();
    }
  };

  // Determine size based on stack position - more compact for time slots
  const heightClass = totalInStack > 2 ? "h-12" : totalInStack > 1 ? "h-16" : "h-20";
  const fontSize = totalInStack > 2 ? "text-xs" : "text-sm";

  return (
    <div ref={setNodeRef} style={style} className={`group relative ${isDragging ? "pointer-events-none" : ""}`}>
      <div
        {...attributes}
        {...listeners}
        onClick={handleCardClick}
        className={`rounded p-1.5 hover:shadow-md transition-all relative bg-white cursor-grab active:cursor-grabbing w-full overflow-hidden border-l-3 ${heightClass} ${fontSize}`}
        style={{
          backgroundColor: getStatusSecondaryColor(event.status),
          borderLeftColor: getStatusColor(event.status),
        }}
      >
        <div className="overflow-hidden h-full flex flex-col justify-center">
          <div className="font-bold text-gray-900 text-[10px] leading-none break-words overflow-hidden">
            {event.location || event.title}
          </div>
          {heightClass !== "h-12" && (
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
  activeEvent,
  onEmptySlotClick,
  isToday = false,
}: {
  date: Date;
  dayName: string;
  dayNumber: number;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  activeEvent: CalendarEvent | null;
  onEmptySlotClick?: (hour: number) => void;
  isToday?: boolean;
}) {
  const eventIds = events.map((event) => event.id);
  // Use a consistent date format that avoids timezone issues
  const dayId = `day-${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  // Group events by time to create stacks for same time slots
  const groupEventsByTime = (events: CalendarEvent[]) => {
    const grouped: { [key: string]: CalendarEvent[] } = {};

    events.forEach((event) => {
      const timeKey = event.time || "no-time";
      if (!grouped[timeKey]) {
        grouped[timeKey] = [];
      }
      grouped[timeKey].push(event);
    });

    return grouped;
  };

  const groupedEvents = groupEventsByTime(events);

  console.log("Events grouped by time:", {
    date: date.toDateString(),
    dayId,
    totalEvents: events.length,
    groups: Object.keys(groupedEvents).map((time) => ({
      time,
      count: groupedEvents[time].length,
    })),
  });

  const { setNodeRef, isOver } = useDroppable({
    id: dayId,
    data: {
      type: "day",
      date: date,
    },
  });

  return (
    <div ref={setNodeRef} className={`border-r border-gray-200 bg-white transition-colors ${isOver ? "bg-blue-50 border-blue-200" : ""}`}>
      {/* Header */}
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

      {/* Events Container with Time Slot Grid */}
      <div className="relative">
        {Array.from({ length: 13 }, (_, slotIndex) => {
          const hour = slotIndex + 6;
          // Filter events for this time slot
          const slotEvents = events.filter((event) => {
            if (!event.time) return slotIndex === 0; // Events without time go to first slot

            // Parse time more accurately - handle various formats
            const timeMatch = event.time.match(/(\d{1,2}):?(\d{0,2})\s*(AM|PM)/i);
            if (!timeMatch) return false;

            let eventHour = parseInt(timeMatch[1]);
            const eventMinute = parseInt(timeMatch[2]) || 0;
            const period = timeMatch[3].toUpperCase();

            // Convert to 24-hour format
            if (period === "PM" && eventHour !== 12) eventHour += 12;
            if (period === "AM" && eventHour === 12) eventHour = 0;

            // Debug logging for time slot alignment
            if (eventHour === hour) {
              console.log(`📍 Event "${event.title}" time: ${event.time} -> Hour: ${eventHour} matches slot: ${hour}`);
            }

            // Check if the event falls within this hour slot
            return eventHour === hour;
          });

          const slotId = `${dayId}-${hour}`;

          return (
            <TimeSlotDropZone
              key={slotId}
              slotId={slotId}
              hour={hour}
              events={slotEvents}
              onEventClick={onEventClick}
              onEmptySlotClick={onEmptySlotClick}
              activeEvent={activeEvent}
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
  events,
  onEventClick,
  activeEvent,
  onEmptySlotClick,
}: {
  slotId: string;
  hour: number;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  activeEvent: CalendarEvent | null;
  onEmptySlotClick?: (hour: number) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: slotId,
    data: {
      type: "timeSlot",
      hour: hour,
    },
  });

  const eventIds = events.map((e) => e.id);

  return (
    <div
      ref={setNodeRef}
      className={`h-24 border-b border-gray-200 p-1 transition-all duration-200 relative flex items-start ${
        isOver ? "bg-blue-100 border-blue-300 ring-2 ring-blue-200" : "hover:bg-gray-25"
      }`}
      onClick={() => {
        if (events.length === 0 && onEmptySlotClick) {
          onEmptySlotClick(hour);
        }
      }}
      style={{ cursor: events.length === 0 ? "pointer" : "default" }}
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
              {events.slice(0, 3).map((event, index) => (
                <div key={event.id} className="flex items-start">
                  <DraggableEvent event={event} onClick={() => onEventClick(event)} />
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
  events: CalendarEvent[];
  totalJobs: number;
  onEventClick: (event: CalendarEvent) => void;
  activeEvent: CalendarEvent | null;
  onNewEventClick: (date: Date) => void;
  onDayEventsClick: (events: CalendarEvent[], date: Date) => void;
}) {
  const dayId = `month-day-${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const eventIds = events.map((event) => event.id);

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
        !isCurrentMonth ? "bg-gray-50 text-gray-400" : "bg-white"
      } ${isToday ? "bg-blue-50 border-blue-200" : ""} ${isSelectedDay ? "ring-2 ring-blue-500 bg-blue-25" : ""} ${
        isOver ? "bg-green-50 border-green-200" : "hover:bg-gray-50"
      } ${totalJobs === 0 && isCurrentMonth ? "hover:bg-blue-50" : ""}`}
      onClick={(e) => {
        console.log("Day clicked:", date.toDateString(), "totalJobs:", totalJobs, "isCurrentMonth:", isCurrentMonth);
        if (isCurrentMonth) {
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
      {/* Date Number and Total Jobs Row */}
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
            Total Jobs {totalJobs}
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
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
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
const generateSampleEvents = (): CalendarEvent[] => {
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
  const events: CalendarEvent[] = [
    // Today's events
    {
      id: "22",
      title: "12 George Street Sydney NSW 2000",
      date: new Date(today),
      time: "9:30 AM",
      duration: "1 hr",
      location: "12 George Street Sydney NSW 2000",
      customer: "Customer 22",
      status: "Gardening",
      type: "maintenance",
      description: "Garden maintenance",
      priority: "low",
      color: "#cbfac4",
    },
    {
      id: "23",
      title: "12 George Street Sydney NSW 2000",
      date: new Date(today),
      time: "10:30 AM",
      duration: "1 hr",
      location: "12 George Street Sydney NSW 2000",
      customer: "Customer 23",
      status: "Plumbing",
      type: "repair",
      description: "Plumbing repair",
      priority: "high",
      color: "#3B82F6",
    },

    // Yesterday's events
    {
      id: "101",
      title: "12 King Street Sydney NSW 2000",
      date: new Date(today.getTime() - 24 * 60 * 60 * 1000),
      time: "8:00 AM",
      duration: "1 hr",
      location: "12 King Street Sydney NSW 2000",
      customer: "Customer 101",
      status: "Electrical",
      type: "repair",
      description: "Switchboard check",
      priority: "high",
      color: "#EF4444",
      teamAssigned: true,
      assignedTo: "Team A",
      teamColor: "#EF4444",
    },
    {
      id: "102",
      title: "22 Queen Road Parramatta NSW 2150",
      date: new Date(today.getTime() - 24 * 60 * 60 * 1000),
      time: "9:30 AM",
      duration: "1.5 hrs",
      location: "22 Queen Road Parramatta NSW 2150",
      customer: "Customer 102",
      status: "Plumbing",
      type: "maintenance",
      description: "Leak inspection",
      priority: "medium",
      color: "#3B82F6",
      teamAssigned: false,
    },

    // Tomorrow's events
    {
      id: "103",
      title: "7 George St Sydney NSW 2000",
      date: new Date(today.getTime() + 24 * 60 * 60 * 1000),
      time: "10:00 AM",
      duration: "2 hrs",
      location: "7 George St Sydney NSW 2000",
      customer: "Customer 103",
      status: "Gardening",
      type: "service",
      description: "Hedge trimming",
      priority: "low",
      color: "#cbfac4",
      teamAssigned: true,
      assignedTo: "Team B",
      teamColor: "#cbfac4",
    },
    {
      id: "104",
      title: "19 Bridge Street Sydney NSW 2000",
      date: new Date(today.getTime() + 24 * 60 * 60 * 1000),
      time: "11:00 AM",
      duration: "1 hr",
      location: "19 Bridge Street Sydney NSW 2000",
      customer: "Customer 104",
      status: "Cleaning",
      type: "maintenance",
      description: "Office cleaning",
      priority: "medium",
      color: "#F59E0B",
      teamAssigned: false,
    },

    // This week events
    {
      id: "105",
      title: "28 Pitt Street Sydney NSW 2000",
      date: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000),
      time: "12:30 PM",
      duration: "2 hrs",
      location: "28 Pitt Street Sydney NSW 2000",
      customer: "Customer 105",
      status: "HVAC",
      type: "repair",
      description: "AC not cooling",
      priority: "high",
      color: "#8B5CF6",
      teamAssigned: true,
      assignedTo: "Team C",
      teamColor: "#8B5CF6",
    },
    {
      id: "106",
      title: "42 Argyle Street Parramatta NSW 2150",
      date: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
      time: "2:00 PM",
      duration: "1 hr",
      location: "42 Argyle Street Parramatta NSW 2150",
      customer: "Customer 106",
      status: "Electrical",
      type: "inspection",
      description: "Lighting check",
      priority: "low",
      color: "#0EA5E9",
      teamAssigned: false,
    },
    {
      id: "107",
      title: "55 Clarence Street Sydney NSW 2000",
      date: new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000),
      time: "3:00 PM",
      duration: "1.5 hrs",
      location: "55 Clarence Street Sydney NSW 2000",
      customer: "Customer 107",
      status: "Plumbing",
      type: "repair",
      description: "Blocked drain",
      priority: "high",
      color: "#3B82F6",
      teamAssigned: true,
      assignedTo: "Team A",
      teamColor: "#3B82F6",
    },
    {
      id: "108",
      title: "78 Hunter Street Sydney NSW 2000",
      date: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000),
      time: "4:30 PM",
      duration: "1 hr",
      location: "78 Hunter Street Sydney NSW 2000",
      customer: "Customer 108",
      status: "Gardening",
      type: "maintenance",
      description: "Plant watering",
      priority: "low",
      color: "#84CC16",
      teamAssigned: false,
    },
    {
      id: "109",
      title: "91 Macquarie Street Parramatta NSW 2150",
      date: new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000),
      time: "5:00 PM",
      duration: "1 hr",
      location: "91 Macquarie Street Parramatta NSW 2150",
      customer: "Customer 109",
      status: "Cleaning",
      type: "service",
      description: "Carpet cleaning",
      priority: "medium",
      color: "#F97316",
      teamAssigned: true,
      assignedTo: "Team B",
      teamColor: "#F97316",
    },
    {
      id: "109",
      title: "91 Macquarie Street Parramatta NSW 2150",
      date: new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000),
      time: "5:00 PM",
      duration: "1 hr",
      location: "91 Macquarie Street Parramatta NSW 2150",
      customer: "Customer 109",
      status: "Cleaning",
      type: "service",
      description: "Carpet cleaning",
      priority: "medium",
      color: "#F97316",
      teamAssigned: true,
      assignedTo: "Team B",
      teamColor: "#F97316",
    },
  ];

  return events;
};

const sampleEvents = generateSampleEvents();
const sampleJobs: CalendarEvent[] = [
  // Monday 18 (today) - Morning 9:00 AM slot with multiple properties
  {
    id: "1",
    title: "12 George Street Sydney NSW 2000",
    date: new Date(2025, 10, 18),
    time: "9:00 AM",
    duration: "1 hr",
    location: "12 George Street Sydney NSW 2000",
    customer: "Customer 1",
    status: "Gardening",
    type: "maintenance",
    description: "Garden maintenance",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },
  {
    id: "2",
    title: "14 King Street Parramatta NSW 2150",
    date: new Date(2025, 10, 18),
    time: "9:00 AM",
    duration: "1 hr",
    location: "14 King Street Parramatta NSW 2150",
    customer: "Customer 2",
    status: "Plumbing",
    type: "repair",
    description: "Plumbing repair",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },
  {
    id: "3",
    title: "47 High Street Windsor NSW 2756",
    date: new Date(2025, 10, 18),
    time: "9:00 AM",
    duration: "1 hr",
    location: "47 High Street Windsor NSW 2756",
    customer: "Customer 3",
    status: "Plumbing",
    type: "installation",
    description: "Plumbing installation",
    priority: "low",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },

  // Monday 18 - Afternoon 2:00 PM slot with multiple properties
  {
    id: "4",
    title: "9 Pacific Highway Chatswood NSW 2067",
    date: new Date(2025, 10, 18),
    time: "2:00 PM",
    duration: "2 hrs",
    location: "9 Pacific Highway Chatswood NSW 2067",
    customer: "Customer 4",
    status: "Land Scaping",
    type: "maintenance",
    description: "Landscaping work",
    priority: "medium",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },
  {
    id: "5",
    title: "25 Main Road Liverpool NSW 2170",
    date: new Date(2025, 10, 18),
    time: "2:00 PM",
    duration: "2 hrs",
    location: "25 Main Road Liverpool NSW 2170",
    customer: "Customer 5",
    status: "Maintenance",
    type: "repair",
    description: "General maintenance",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },

  // Tuesday 19 - Morning 10:00 AM slot with 4 properties (great for stacking demo)
  {
    id: "6",
    title: "12 George High St Sydney NSW 2000",
    date: new Date(2025, 10, 19),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "12 George High St Sydney NSW 2000",
    customer: "Customer 6",
    status: "Plumbing",
    type: "repair",
    description: "Plumbing repair",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },
  {
    id: "7",
    title: "34 Smith Street Blacktown NSW 2148",
    date: new Date(2025, 10, 19),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "34 Smith Street Blacktown NSW 2148",
    customer: "Customer 7",
    status: "Gardening",
    type: "maintenance",
    description: "Garden maintenance",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: false,
  },
  {
    id: "8",
    title: "56 Brown Avenue Penrith NSW 2750",
    date: new Date(2025, 10, 19),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "56 Brown Avenue Penrith NSW 2750",
    customer: "Customer 8",
    status: "Plumbing",
    type: "installation",
    description: "New pipes installation",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },
  {
    id: "9",
    title: "78 Green Road Campbelltown NSW 2560",
    date: new Date(2025, 10, 19),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "78 Green Road Campbelltown NSW 2560",
    customer: "Customer 9",
    status: "Land Scaping",
    type: "design",
    description: "Landscape design",
    priority: "low",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },

  // Tuesday 19 - Afternoon 3:00 PM slot with 2 properties
  {
    id: "10",
    title: "90 Oak Street Bankstown NSW 2200",
    date: new Date(2025, 10, 19),
    time: "3:00 PM",
    duration: "2 hrs",
    location: "90 Oak Street Bankstown NSW 2200",
    customer: "Customer 10",
    status: "Maintenance",
    type: "repair",
    description: "General maintenance",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "11",
    title: "102 Pine Avenue Fairfield NSW 2165",
    date: new Date(2025, 10, 19),
    time: "3:00 PM",
    duration: "2 hrs",
    location: "102 Pine Avenue Fairfield NSW 2165",
    customer: "Customer 11",
    status: "Gardening",
    type: "maintenance",
    description: "Garden cleanup",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },

  // Wednesday 20 - Morning 8:00 AM slot with 3 properties
  {
    id: "12",
    title: "15 Cedar Lane Hornsby NSW 2077",
    date: new Date(2025, 10, 20),
    time: "8:00 AM",
    duration: "2 hrs",
    location: "15 Cedar Lane Hornsby NSW 2077",
    customer: "Customer 12",
    status: "Plumbing",
    type: "emergency",
    description: "Emergency plumbing",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Emergency Team",
    teamColor: "#EF4444",
  },
  {
    id: "13",
    title: "27 Maple Street Ryde NSW 2112",
    date: new Date(2025, 10, 20),
    time: "8:00 AM",
    duration: "2 hrs",
    location: "27 Maple Street Ryde NSW 2112",
    customer: "Customer 13",
    status: "Gardening",
    type: "installation",
    description: "New garden bed",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: false,
  },
  {
    id: "14",
    title: "39 Elm Road Epping NSW 2121",
    date: new Date(2025, 10, 20),
    time: "8:00 AM",
    duration: "2 hrs",
    location: "39 Elm Road Epping NSW 2121",
    customer: "Customer 14",
    status: "Land Scaping",
    type: "maintenance",
    description: "Lawn care",
    priority: "low",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },

  // Wednesday 20 - Single property at 1:00 PM (no stacking)
  {
    id: "15",
    title: "51 Willow Drive Castle Hill NSW 2154",
    date: new Date(2025, 10, 20),
    time: "1:00 PM",
    duration: "3 hrs",
    location: "51 Willow Drive Castle Hill NSW 2154",
    customer: "Customer 15",
    status: "Maintenance",
    type: "inspection",
    description: "Property inspection",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },

  // Thursday 21 - Morning 11:00 AM slot with 2 properties
  {
    id: "16",
    title: "63 Ash Street Parramatta NSW 2150",
    date: new Date(2025, 10, 21),
    time: "11:00 AM",
    duration: "1 hr",
    location: "63 Ash Street Parramatta NSW 2150",
    customer: "Customer 16",
    status: "Gardening",
    type: "maintenance",
    description: "Garden maintenance",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },
  {
    id: "17",
    title: "75 Birch Avenue Eastwood NSW 2122",
    date: new Date(2025, 10, 21),
    time: "11:00 AM",
    duration: "1 hr",
    location: "75 Birch Avenue Eastwood NSW 2122",
    customer: "Customer 17",
    status: "Plumbing",
    type: "repair",
    description: "Pipe repair",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },

  // Friday 22 - Mixed time slots
  {
    id: "18",
    title: "87 Rose Street Strathfield NSW 2135",
    date: new Date(2025, 10, 22),
    time: "9:30 AM",
    duration: "1.5 hrs",
    location: "87 Rose Street Strathfield NSW 2135",
    customer: "Customer 18",
    status: "Gardening",
    type: "design",
    description: "Garden design consultation",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },
  {
    id: "19",
    title: "99 Lily Road Burwood NSW 2134",
    date: new Date(2025, 10, 22),
    time: "2:30 PM",
    duration: "2 hrs",
    location: "99 Lily Road Burwood NSW 2134",
    customer: "Customer 19",
    status: "Maintenance",
    type: "repair",
    description: "General repairs",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },

  // Friday 22
  {
    id: "20",
    title: "12 George Street Sydney NSW 2000",
    date: new Date(2025, 10, 22),
    time: "9:00 AM",
    duration: "1 hr",
    location: "12 George Street Sydney NSW 2000",
    customer: "Customer 20",
    status: "Gardening",
    type: "maintenance",
    description: "Garden maintenance",
    priority: "low",
    color: "#cbfac4",
  },
  {
    id: "21",
    title: "12 George Street Sydney NSW 2000",
    date: new Date(2025, 10, 22),
    time: "10:00 AM",
    duration: "1 hr",
    location: "12 George Street Sydney NSW 2000",
    customer: "Customer 21",
    status: "Plumbing",
    type: "repair",
    description: "Plumbing repair",
    priority: "high",
    color: "#3B82F6",
  },

  // Today - November 28, 2025
  {
    id: "22",
    title: "12 George Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "9:30 AM",
    duration: "1 hr",
    location: "12 George Street Sydney NSW 2000",
    customer: "Customer 22",
    status: "Gardening",
    type: "maintenance",
    description: "Garden maintenance",
    priority: "low",
    color: "#cbfac4",
  },
  {
    id: "23",
    title: "12 George Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "10:30 AM",
    duration: "1 hr",
    location: "12 George Street Sydney NSW 2000",
    customer: "Customer 23",
    status: "Plumbing",
    type: "repair",
    description: "Plumbing repair",
    priority: "high",
    color: "#3B82F6",
  },

  // ------ NEW DATA FROM ID 24 TO 100 BELOW ------

  {
    id: "24",
    title: "18 King Street Sydney NSW 2000",
    date: new Date(2025, 10, 1),
    time: "9:00 AM",
    duration: "1 hr",
    location: "18 King Street Sydney NSW 2000",
    customer: "Customer 24",
    status: "Gardening",
    type: "maintenance",
    description: "Garden trimming",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },
  {
    id: "25",
    title: "22 Queen Road Parramatta NSW 2150",
    date: new Date(2025, 10, 1),
    time: "11:00 AM",
    duration: "1.5 hrs",
    location: "22 Queen Road Parramatta NSW 2150",
    customer: "Customer 25",
    status: "Plumbing",
    type: "repair",
    description: "Leak fix",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },

  {
    id: "26",
    title: "45 Hillcrest Ave Blacktown NSW 2148",
    date: new Date(2025, 10, 2),
    time: "8:30 AM",
    duration: "2 hrs",
    location: "45 Hillcrest Ave Blacktown NSW 2148",
    customer: "Customer 26",
    status: "Land Scaping",
    type: "design",
    description: "Landscape planning",
    priority: "low",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },
  {
    id: "27",
    title: "19 Murray Street Penrith NSW 2750",
    date: new Date(2025, 10, 2),
    time: "1:00 PM",
    duration: "3 hrs",
    location: "19 Murray Street Penrith NSW 2750",
    customer: "Customer 27",
    status: "Maintenance",
    type: "repair",
    description: "Door repair",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "28",
    title: "7 Railway Road Liverpool NSW 2170",
    date: new Date(2025, 10, 3),
    time: "10:00 AM",
    duration: "1 hr",
    location: "7 Railway Road Liverpool NSW 2170",
    customer: "Customer 28",
    status: "Plumbing",
    type: "installation",
    description: "New tap installation",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },
  {
    id: "29",
    title: "88 River Street Campbelltown NSW 2560",
    date: new Date(2025, 10, 3),
    time: "2:00 PM",
    duration: "1.5 hrs",
    location: "88 River Street Campbelltown NSW 2560",
    customer: "Customer 29",
    status: "Gardening",
    type: "maintenance",
    description: "Weeding service",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: false,
  },

  {
    id: "30",
    title: "101 Station Road Burwood NSW 2134",
    date: new Date(2025, 10, 4),
    time: "9:00 AM",
    duration: "2 hrs",
    location: "101 Station Road Burwood NSW 2134",
    customer: "Customer 30",
    status: "Maintenance",
    type: "inspection",
    description: "Property inspection",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },

  {
    id: "31",
    title: "14 Pine Street Strathfield NSW 2135",
    date: new Date(2025, 10, 4),
    time: "12:00 PM",
    duration: "1 hr",
    location: "14 Pine Street Strathfield NSW 2135",
    customer: "Customer 31",
    status: "Gardening",
    type: "design",
    description: "Garden consultation",
    priority: "high",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },

  {
    id: "32",
    title: "67 Orchard Road Chatswood NSW 2067",
    date: new Date(2025, 10, 5),
    time: "11:00 AM",
    duration: "2 hrs",
    location: "67 Orchard Road Chatswood NSW 2067",
    customer: "Customer 32",
    status: "Plumbing",
    type: "emergency",
    description: "Emergency pipe burst",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Emergency Team",
    teamColor: "#EF4444",
  },

  {
    id: "33",
    title: "29 Riverbank Ave Ryde NSW 2112",
    date: new Date(2025, 10, 5),
    time: "3:00 PM",
    duration: "3 hrs",
    location: "29 Riverbank Ave Ryde NSW 2112",
    customer: "Customer 33",
    status: "Maintenance",
    type: "repair",
    description: "Electrical issue repair",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "34",
    title: "82 Hilltop Drive Epping NSW 2121",
    date: new Date(2025, 10, 6),
    time: "9:00 AM",
    duration: "2 hrs",
    location: "82 Hilltop Drive Epping NSW 2121",
    customer: "Customer 34",
    status: "Gardening",
    type: "maintenance",
    description: "Hedge trimming",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },

  {
    id: "35",
    title: "13 Ocean View Lane Manly NSW 2095",
    date: new Date(2025, 10, 6),
    time: "1:00 PM",
    duration: "1 hr",
    location: "13 Ocean View Lane Manly NSW 2095",
    customer: "Customer 35",
    status: "Land Scaping",
    type: "design",
    description: "Outdoor area design",
    priority: "medium",
    color: "#8B5CF6",
    teamAssigned: false,
  },

  {
    id: "36",
    title: "146 York Street Sydney NSW 2000",
    date: new Date(2025, 10, 7),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "146 York Street Sydney NSW 2000",
    customer: "Customer 36",
    status: "Plumbing",
    type: "repair",
    description: "Pipe leakage fix",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },

  {
    id: "37",
    title: "22 Baker Street Hornsby NSW 2077",
    date: new Date(2025, 10, 7),
    time: "3:00 PM",
    duration: "2 hrs",
    location: "22 Baker Street Hornsby NSW 2077",
    customer: "Customer 37",
    status: "Gardening",
    type: "maintenance",
    description: "Garden cleanup",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: false,
  },

  {
    id: "38",
    title: "55 Hill Street Castle Hill NSW 2154",
    date: new Date(2025, 10, 8),
    time: "9:00 AM",
    duration: "1 hr",
    location: "55 Hill Street Castle Hill NSW 2154",
    customer: "Customer 38",
    status: "Maintenance",
    type: "repair",
    description: "Fence repair",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },

  {
    id: "39",
    title: "120 Forest Road Hurstville NSW 2220",
    date: new Date(2025, 10, 8),
    time: "12:00 PM",
    duration: "1.5 hrs",
    location: "120 Forest Road Hurstville NSW 2220",
    customer: "Customer 39",
    status: "Plumbing",
    type: "installation",
    description: "New shower installation",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },

  {
    id: "40",
    title: "3 Station Street Newtown NSW 2042",
    date: new Date(2025, 10, 9),
    time: "8:00 AM",
    duration: "2 hrs",
    location: "3 Station Street Newtown NSW 2042",
    customer: "Customer 40",
    status: "Gardening",
    type: "design",
    description: "Yard redesign",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },

  {
    id: "41",
    title: "76 Bondi Road Bondi NSW 2026",
    date: new Date(2025, 10, 9),
    time: "1:30 PM",
    duration: "2 hrs",
    location: "76 Bondi Road Bondi NSW 2026",
    customer: "Customer 41",
    status: "Land Scaping",
    type: "maintenance",
    description: "Lawn service",
    priority: "low",
    color: "#8B5CF6",
    teamAssigned: false,
  },

  {
    id: "42",
    title: "40 Princes Highway Kogarah NSW 2217",
    date: new Date(2025, 10, 10),
    time: "11:00 AM",
    duration: "1 hr",
    location: "40 Princes Highway Kogarah NSW 2217",
    customer: "Customer 42",
    status: "Gardening",
    type: "maintenance",
    description: "Hedge trimming",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },

  {
    id: "43",
    title: "10 Victoria Road Drummoyne NSW 2047",
    date: new Date(2025, 10, 10),
    time: "2:00 PM",
    duration: "2 hrs",
    location: "10 Victoria Road Drummoyne NSW 2047",
    customer: "Customer 43",
    status: "Maintenance",
    type: "repair",
    description: "Gutter repair",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "44",
    title: "5 River Street Parramatta NSW 2150",
    date: new Date(2025, 10, 11),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "5 River Street Parramatta NSW 2150",
    customer: "Customer 44",
    status: "Plumbing",
    type: "repair",
    description: "Pipe issue check",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },

  {
    id: "45",
    title: "200 Main Street Sydney NSW 2000",
    date: new Date(2025, 10, 11),
    time: "3:00 PM",
    duration: "3 hrs",
    location: "200 Main Street Sydney NSW 2000",
    customer: "Customer 45",
    status: "Gardening",
    type: "maintenance",
    description: "Garden service",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: false,
  },

  {
    id: "46",
    title: "14 York Road Penrith NSW 2750",
    date: new Date(2025, 10, 12),
    time: "9:00 AM",
    duration: "1 hr",
    location: "14 York Road Penrith NSW 2750",
    customer: "Customer 46",
    status: "Land Scaping",
    type: "design",
    description: "Front lawn landscape",
    priority: "high",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },

  {
    id: "47",
    title: "88 James Street Campbelltown NSW 2560",
    date: new Date(2025, 10, 12),
    time: "1:30 PM",
    duration: "2 hrs",
    location: "88 James Street Campbelltown NSW 2560",
    customer: "Customer 47",
    status: "Plumbing",
    type: "installation",
    description: "Sink installation",
    priority: "medium",
    color: "#3B82F6",
    teamAssigned: false,
  },

  {
    id: "48",
    title: "7 Park Avenue Burwood NSW 2134",
    date: new Date(2025, 10, 13),
    time: "10:00 AM",
    duration: "2 hrs",
    location: "7 Park Avenue Burwood NSW 2134",
    customer: "Customer 48",
    status: "Gardening",
    type: "design",
    description: "Garden planning",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },

  {
    id: "49",
    title: "33 Meadow Street Hurstville NSW 2220",
    date: new Date(2025, 10, 13),
    time: "3:00 PM",
    duration: "1 hr",
    location: "33 Meadow Street Hurstville NSW 2220",
    customer: "Customer 49",
    status: "Maintenance",
    type: "repair",
    description: "Window repair",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "50",
    title: "250 Crown Street Surry Hills NSW 2010",
    date: new Date(2025, 10, 14),
    time: "9:00 AM",
    duration: "1.5 hrs",
    location: "250 Crown Street Surry Hills NSW 2010",
    customer: "Customer 50",
    status: "Plumbing",
    type: "repair",
    description: "Bathroom leak",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },

  // IDs 51 to 100 CONTINUE...
  {
    id: "51",
    title: "12 George St Sydney NSW 2000",
    date: new Date(2025, 10, 2),
    time: "8:00 AM",
    duration: "1 hr",
    location: "12 George St Sydney NSW 2000",
    customer: "Customer 51",
    status: "Gardening",
    type: "maintenance",
    description: "Lawn mowing",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },
  {
    id: "52",
    title: "45 Market St Sydney NSW 2000",
    date: new Date(2025, 10, 2),
    time: "9:30 AM",
    duration: "1.5 hrs",
    location: "45 Market St Sydney NSW 2000",
    customer: "Customer 52",
    status: "Electrical",
    type: "repair",
    description: "Switchboard check",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },
  {
    id: "53",
    title: "88 Oxford St Bondi NSW 2026",
    date: new Date(2025, 10, 2),
    time: "11:00 AM",
    duration: "2 hrs",
    location: "88 Oxford St Bondi NSW 2026",
    customer: "Customer 53",
    status: "Cleaning",
    type: "service",
    description: "Deep cleaning",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#F59E0B",
  },
  {
    id: "54",
    title: "72 River Rd Parramatta NSW 2150",
    date: new Date(2025, 10, 2),
    time: "1:00 PM",
    duration: "1 hr",
    location: "72 River Rd Parramatta NSW 2150",
    customer: "Customer 54",
    status: "Plumbing",
    type: "repair",
    description: "Pipe blockage",
    priority: "high",
    color: "#EF4444",
    teamAssigned: false,
  },
  {
    id: "55",
    title: "19 Pacific Hwy North Sydney NSW 2060",
    date: new Date(2025, 10, 2),
    time: "3:30 PM",
    duration: "30 mins",
    location: "19 Pacific Hwy North Sydney NSW 2060",
    customer: "Customer 55",
    status: "Gardening",
    type: "maintenance",
    description: "Hedge trimming",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#cbfac4",
  },

  {
    id: "56",
    title: "30 Smith St Chatswood NSW 2067",
    date: new Date(2025, 10, 3),
    time: "9:00 AM",
    duration: "1 hr",
    location: "30 Smith St Chatswood NSW 2067",
    customer: "Customer 56",
    status: "Painting",
    type: "service",
    description: "Fence painting",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "57",
    title: "14 Albert Rd Strathfield NSW 2135",
    date: new Date(2025, 10, 3),
    time: "10:30 AM",
    duration: "1 hr",
    location: "14 Albert Rd Strathfield NSW 2135",
    customer: "Customer 57",
    status: "Electrical",
    type: "repair",
    description: "Light replacement",
    priority: "medium",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#3B82F6",
  },
  {
    id: "58",
    title: "99 Miller St Pyrmont NSW 2009",
    date: new Date(2025, 10, 3),
    time: "1:00 PM",
    duration: "2 hrs",
    location: "99 Miller St Pyrmont NSW 2009",
    customer: "Customer 58",
    status: "Cleaning",
    type: "service",
    description: "Office cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "59",
    title: "66 Ocean Ave Coogee NSW 2034",
    date: new Date(2025, 10, 3),
    time: "3:00 PM",
    duration: "1 hr",
    location: "66 Ocean Ave Coogee NSW 2034",
    customer: "Customer 59",
    status: "Plumbing",
    type: "repair",
    description: "Tap leakage",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team D",
    teamColor: "#EF4444",
  },
  {
    id: "60",
    title: "21 Church St Ryde NSW 2112",
    date: new Date(2025, 10, 3),
    time: "4:30 PM",
    duration: "45 mins",
    location: "21 Church St Ryde NSW 2112",
    customer: "Customer 60",
    status: "Gardening",
    type: "maintenance",
    description: "Garden cleanup",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: false,
  },

  {
    id: "61",
    title: "7 King St Newtown NSW 2042",
    date: new Date(2025, 10, 4),
    time: "8:00 AM",
    duration: "1 hr",
    location: "7 King St Newtown NSW 2042",
    customer: "Customer 61",
    status: "Electrical",
    type: "repair",
    description: "Power outage check",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },
  {
    id: "62",
    title: "25 Park Rd Auburn NSW 2144",
    date: new Date(2025, 10, 4),
    time: "9:30 AM",
    duration: "1.5 hrs",
    location: "25 Park Rd Auburn NSW 2144",
    customer: "Customer 62",
    status: "Cleaning",
    type: "service",
    description: "House cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "63",
    title: "10 Hill St Lidcombe NSW 2141",
    date: new Date(2025, 10, 4),
    time: "11:00 AM",
    duration: "1 hr",
    location: "10 Hill St Lidcombe NSW 2141",
    customer: "Customer 63",
    status: "Plumbing",
    type: "repair",
    description: "Drain blockage",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#EF4444",
  },
  {
    id: "64",
    title: "52 Arthur St Homebush NSW 2140",
    date: new Date(2025, 10, 4),
    time: "2:00 PM",
    duration: "1 hr",
    location: "52 Arthur St Homebush NSW 2140",
    customer: "Customer 64",
    status: "Gardening",
    type: "maintenance",
    description: "Tree cutting",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: false,
  },
  {
    id: "65",
    title: "80 Stanley St Darlinghurst NSW 2010",
    date: new Date(2025, 10, 4),
    time: "4:00 PM",
    duration: "45 mins",
    location: "80 Stanley St Darlinghurst NSW 2010",
    customer: "Customer 65",
    status: "Painting",
    type: "service",
    description: "Wall repaint",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team D",
    teamColor: "#F59E0B",
  },

  {
    id: "66",
    title: "22 Pitt St Sydney NSW 2000",
    date: new Date(2025, 10, 5),
    time: "9:00 AM",
    duration: "1 hr",
    location: "22 Pitt St Sydney NSW 2000",
    customer: "Customer 66",
    status: "Cleaning",
    type: "service",
    description: "Window cleaning",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "67",
    title: "14 Bond St Sydney NSW 2000",
    date: new Date(2025, 10, 5),
    time: "10:30 AM",
    duration: "1 hr",
    location: "14 Bond St Sydney NSW 2000",
    customer: "Customer 67",
    status: "Electrical",
    type: "repair",
    description: "Fuse repair",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#3B82F6",
  },
  {
    id: "68",
    title: "19 Walker St Rhodes NSW 2138",
    date: new Date(2025, 10, 5),
    time: "12:00 PM",
    duration: "1.5 hrs",
    location: "19 Walker St Rhodes NSW 2138",
    customer: "Customer 68",
    status: "Plumbing",
    type: "repair",
    description: "Toilet repair",
    priority: "high",
    color: "#EF4444",
    teamAssigned: false,
  },
  {
    id: "69",
    title: "29 Forest Rd Hurstville NSW 2220",
    date: new Date(2025, 10, 5),
    time: "3:00 PM",
    duration: "2 hrs",
    location: "29 Forest Rd Hurstville NSW 2220",
    customer: "Customer 69",
    status: "Gardening",
    type: "maintenance",
    description: "Garden reshaping",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#cbfac4",
  },
  {
    id: "70",
    title: "101 Regent St Redfern NSW 2016",
    date: new Date(2025, 10, 5),
    time: "5:00 PM",
    duration: "45 mins",
    location: "101 Regent St Redfern NSW 2016",
    customer: "Customer 70",
    status: "Cleaning",
    type: "service",
    description: "Carpet cleaning",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "71",
    title: "4 Crown St Wollongong NSW 2500",
    date: new Date(2025, 10, 6),
    time: "8:30 AM",
    duration: "1 hr",
    location: "4 Crown St Wollongong NSW 2500",
    customer: "Customer 71",
    status: "Electrical",
    type: "repair",
    description: "Socket repair",
    priority: "medium",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#3B82F6",
  },
  {
    id: "72",
    title: "6 Beach Rd Bondi NSW 2026",
    date: new Date(2025, 10, 6),
    time: "10:00 AM",
    duration: "1 hr",
    location: "6 Beach Rd Bondi NSW 2026",
    customer: "Customer 72",
    status: "Gardening",
    type: "maintenance",
    description: "Plant watering",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: false,
  },
  {
    id: "73",
    title: "89 Henry St Penrith NSW 2750",
    date: new Date(2025, 10, 6),
    time: "12:00 PM",
    duration: "2 hrs",
    location: "89 Henry St Penrith NSW 2750",
    customer: "Customer 73",
    status: "Plumbing",
    type: "repair",
    description: "Shower fix",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team D",
    teamColor: "#EF4444",
  },
  {
    id: "74",
    title: "120 Park St Sydney NSW 2000",
    date: new Date(2025, 10, 6),
    time: "3:00 PM",
    duration: "1 hr",
    location: "120 Park St Sydney NSW 2000",
    customer: "Customer 74",
    status: "Cleaning",
    type: "service",
    description: "Floor mopping",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "75",
    title: "77 Church St Parramatta NSW 2150",
    date: new Date(2025, 10, 6),
    time: "4:30 PM",
    duration: "45 mins",
    location: "77 Church St Parramatta NSW 2150",
    customer: "Customer 75",
    status: "Painting",
    type: "service",
    description: "Gate painting",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#F59E0B",
  },

  {
    id: "76",
    title: "10 Bridge St Sydney NSW 2000",
    date: new Date(2025, 10, 7),
    time: "9:00 AM",
    duration: "1 hr",
    location: "10 Bridge St Sydney NSW 2000",
    customer: "Customer 76",
    status: "Electrical",
    type: "repair",
    description: "Ceiling light fix",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },
  {
    id: "77",
    title: "5 Park Ave Castle Hill NSW 2154",
    date: new Date(2025, 10, 7),
    time: "10:30 AM",
    duration: "1.5 hrs",
    location: "5 Park Ave Castle Hill NSW 2154",
    customer: "Customer 77",
    status: "Gardening",
    type: "maintenance",
    description: "Mulching work",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#cbfac4",
  },
  {
    id: "78",
    title: "39 George St Liverpool NSW 2170",
    date: new Date(2025, 10, 7),
    time: "12:30 PM",
    duration: "1 hr",
    location: "39 George St Liverpool NSW 2170",
    customer: "Customer 78",
    status: "Plumbing",
    type: "repair",
    description: "Kitchen sink leak",
    priority: "high",
    color: "#EF4444",
    teamAssigned: false,
  },
  {
    id: "79",
    title: "11 Hillcrest Ave Blacktown NSW 2148",
    date: new Date(2025, 10, 7),
    time: "2:30 PM",
    duration: "1 hr",
    location: "11 Hillcrest Ave Blacktown NSW 2148",
    customer: "Customer 79",
    status: "Cleaning",
    type: "service",
    description: "Garage cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#F59E0B",
  },
  {
    id: "80",
    title: "29 York St Sydney NSW 2000",
    date: new Date(2025, 10, 7),
    time: "4:00 PM",
    duration: "30 mins",
    location: "29 York St Sydney NSW 2000",
    customer: "Customer 80",
    status: "Electrical",
    type: "repair",
    description: "Fan repair",
    priority: "low",
    color: "#3B82F6",
    teamAssigned: false,
  },

  {
    id: "81",
    title: "202 Clarence St Sydney NSW 2000",
    date: new Date(2025, 10, 8),
    time: "8:00 AM",
    duration: "1 hr",
    location: "202 Clarence St Sydney NSW 2000",
    customer: "Customer 81",
    status: "Gardening",
    type: "maintenance",
    description: "Weed removal",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team D",
    teamColor: "#cbfac4",
  },
  {
    id: "82",
    title: "17 Boundary Rd Mascot NSW 2020",
    date: new Date(2025, 10, 8),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "17 Boundary Rd Mascot NSW 2020",
    customer: "Customer 82",
    status: "Cleaning",
    type: "service",
    description: "Kitchen cleaning",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "83",
    title: "8 Grove St Marrickville NSW 2204",
    date: new Date(2025, 10, 8),
    time: "1:00 PM",
    duration: "1 hr",
    location: "8 Grove St Marrickville NSW 2204",
    customer: "Customer 83",
    status: "Plumbing",
    type: "repair",
    description: "Bathroom blockage",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#EF4444",
  },
  {
    id: "84",
    title: "13 Chapel St Rockdale NSW 2216",
    date: new Date(2025, 10, 8),
    time: "3:00 PM",
    duration: "1 hr",
    location: "13 Chapel St Rockdale NSW 2216",
    customer: "Customer 84",
    status: "Painting",
    type: "service",
    description: "Door painting",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "85",
    title: "44 Princes Hwy Kogarah NSW 2217",
    date: new Date(2025, 10, 8),
    time: "4:30 PM",
    duration: "45 mins",
    location: "44 Princes Hwy Kogarah NSW 2217",
    customer: "Customer 85",
    status: "Gardening",
    type: "maintenance",
    description: "Branch cutting",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#cbfac4",
  },

  {
    id: "86",
    title: "6 Station St Penrith NSW 2750",
    date: new Date(2025, 10, 9),
    time: "8:30 AM",
    duration: "1 hr",
    location: "6 Station St Penrith NSW 2750",
    customer: "Customer 86",
    status: "Electrical",
    type: "repair",
    description: "Wiring check",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },
  {
    id: "87",
    title: "41 Main Rd Campbelltown NSW 2560",
    date: new Date(2025, 10, 9),
    time: "10:00 AM",
    duration: "1.5 hrs",
    location: "41 Main Rd Campbelltown NSW 2560",
    customer: "Customer 87",
    status: "Cleaning",
    type: "service",
    description: "Window cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team D",
    teamColor: "#F59E0B",
  },
  {
    id: "88",
    title: "27 Hilltop Ave Glenfield NSW 2167",
    date: new Date(2025, 10, 9),
    time: "12:00 PM",
    duration: "1 hr",
    location: "27 Hilltop Ave Glenfield NSW 2167",
    customer: "Customer 88",
    status: "Gardening",
    type: "maintenance",
    description: "Shrub trimming",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: false,
  },
  {
    id: "89",
    title: "9 Riverbank Dr The Ponds NSW 2769",
    date: new Date(2025, 10, 9),
    time: "2:00 PM",
    duration: "1 hr",
    location: "9 Riverbank Dr The Ponds NSW 2769",
    customer: "Customer 89",
    status: "Plumbing",
    type: "repair",
    description: "Sink blockage",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#EF4444",
  },
  {
    id: "90",
    title: "100 William St Sydney NSW 2011",
    date: new Date(2025, 10, 9),
    time: "4:00 PM",
    duration: "45 mins",
    location: "100 William St Sydney NSW 2011",
    customer: "Customer 90",
    status: "Painting",
    type: "service",
    description: "Fence repair & paint",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "91",
    title: "78 Pittwater Rd Manly NSW 2095",
    date: new Date(2025, 10, 10),
    time: "9:00 AM",
    duration: "1 hr",
    location: "78 Pittwater Rd Manly NSW 2095",
    customer: "Customer 91",
    status: "Electrical",
    type: "repair",
    description: "Breaker trip issue",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#3B82F6",
  },
  {
    id: "92",
    title: "14 Oceanview Dr Dee Why NSW 2099",
    date: new Date(2025, 10, 10),
    time: "11:00 AM",
    duration: "2 hrs",
    location: "14 Oceanview Dr Dee Why NSW 2099",
    customer: "Customer 92",
    status: "Cleaning",
    type: "service",
    description: "Balcony cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },
  {
    id: "93",
    title: "5 Queens Rd Five Dock NSW 2046",
    date: new Date(2025, 10, 10),
    time: "2:00 PM",
    duration: "1 hr",
    location: "5 Queens Rd Five Dock NSW 2046",
    customer: "Customer 93",
    status: "Plumbing",
    type: "repair",
    description: "Hot water issue",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#EF4444",
  },
  {
    id: "94",
    title: "33 Station Rd Auburn NSW 2144",
    date: new Date(2025, 10, 10),
    time: "3:30 PM",
    duration: "1 hr",
    location: "33 Station Rd Auburn NSW 2144",
    customer: "Customer 94",
    status: "Gardening",
    type: "maintenance",
    description: "Garden refresh",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: false,
  },
  {
    id: "95",
    title: "67 Victoria Rd Drummoyne NSW 2047",
    date: new Date(2025, 10, 10),
    time: "5:00 PM",
    duration: "30 mins",
    location: "67 Victoria Rd Drummoyne NSW 2047",
    customer: "Customer 95",
    status: "Painting",
    type: "service",
    description: "Wall touch-up",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team D",
    teamColor: "#F59E0B",
  },

  {
    id: "96",
    title: "11 Harbour St Sydney NSW 2000",
    date: new Date(2025, 10, 11),
    time: "8:00 AM",
    duration: "1 hr",
    location: "11 Harbour St Sydney NSW 2000",
    customer: "Customer 96",
    status: "Plumbing",
    type: "repair",
    description: "Water pressure issue",
    priority: "high",
    color: "#EF4444",
    teamAssigned: false,
  },
  {
    id: "97",
    title: "44 Mountain Rd Hornsby NSW 2077",
    date: new Date(2025, 10, 11),
    time: "10:00 AM",
    duration: "1 hr",
    location: "44 Mountain Rd Hornsby NSW 2077",
    customer: "Customer 97",
    status: "Gardening",
    type: "maintenance",
    description: "Bush trimming",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#cbfac4",
  },
  {
    id: "98",
    title: "55 Lakeside Dr Baulkham Hills NSW 2153",
    date: new Date(2025, 10, 11),
    time: "12:00 PM",
    duration: "1.5 hrs",
    location: "55 Lakeside Dr Baulkham Hills NSW 2153",
    customer: "Customer 98",
    status: "Electrical",
    type: "repair",
    description: "Switchboard upgrade",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: false,
  },
  {
    id: "99",
    title: "9 Princes St Cronulla NSW 2230",
    date: new Date(2025, 10, 11),
    time: "3:00 PM",
    duration: "1 hr",
    location: "9 Princes St Cronulla NSW 2230",
    customer: "Customer 99",
    status: "Cleaning",
    type: "service",
    description: "Bathroom cleaning",
    priority: "low",
    color: "#F59E0B",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#F59E0B",
  },
  {
    id: "100",
    title: "21 King Georges Rd Beverly Hills NSW 2209",
    date: new Date(2025, 10, 11),
    time: "5:00 PM",
    duration: "45 mins",
    location: "21 King Georges Rd Beverly Hills NSW 2209",
    customer: "Customer 100",
    status: "Painting",
    type: "service",
    description: "Window frame painting",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "101",
    title: "12 King Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "8:00 AM",
    duration: "1 hr",
    location: "12 King Street Sydney NSW 2000",
    customer: "Customer 101",
    status: "Electrical",
    type: "repair",
    description: "Switchboard check",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#EF4444",
  },

  {
    id: "102",
    title: "22 Queen Road Parramatta NSW 2150",
    date: new Date(2025, 10, 28),
    time: "9:30 AM",
    duration: "1.5 hrs",
    location: "22 Queen Road Parramatta NSW 2150",
    customer: "Customer 102",
    status: "Plumbing",
    type: "maintenance",
    description: "Leak inspection",
    priority: "medium",
    color: "#3B82F6",
    teamAssigned: false,
  },

  {
    id: "103",
    title: "7 George St Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "10:00 AM",
    duration: "2 hrs",
    location: "7 George St Sydney NSW 2000",
    customer: "Customer 103",
    status: "Gardening",
    type: "service",
    description: "Hedge trimming",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#cbfac4",
  },

  {
    id: "104",
    title: "19 Bridge Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "11:00 AM",
    duration: "1 hr",
    location: "19 Bridge Street Sydney NSW 2000",
    customer: "Customer 104",
    status: "Cleaning",
    type: "maintenance",
    description: "Office cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "105",
    title: "28 Pitt Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "12:30 PM",
    duration: "2 hrs",
    location: "28 Pitt Street Sydney NSW 2000",
    customer: "Customer 105",
    status: "HVAC",
    type: "repair",
    description: "AC not cooling",
    priority: "high",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },

  {
    id: "106",
    title: "42 Argyle Street Parramatta NSW 2150",
    date: new Date(2025, 10, 28),
    time: "2:00 PM",
    duration: "1 hr",
    location: "42 Argyle Street Parramatta NSW 2150",
    customer: "Customer 106",
    status: "Electrical",
    type: "inspection",
    description: "Lighting check",
    priority: "low",
    color: "#0EA5E9",
    teamAssigned: false,
  },

  {
    id: "107",
    title: "55 Clarence Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "3:00 PM",
    duration: "1.5 hrs",
    location: "55 Clarence Street Sydney NSW 2000",
    customer: "Customer 107",
    status: "Plumbing",
    type: "repair",
    description: "Blocked drain",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#3B82F6",
  },

  {
    id: "108",
    title: "78 Hunter Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "4:30 PM",
    duration: "1 hr",
    location: "78 Hunter Street Sydney NSW 2000",
    customer: "Customer 108",
    status: "Gardening",
    type: "maintenance",
    description: "Plant watering",
    priority: "low",
    color: "#84CC16",
    teamAssigned: false,
  },

  {
    id: "109",
    title: "91 Macquarie Street Parramatta NSW 2150",
    date: new Date(2025, 10, 28),
    time: "5:00 PM",
    duration: "1 hr",
    location: "91 Macquarie Street Parramatta NSW 2150",
    customer: "Customer 109",
    status: "Cleaning",
    type: "service",
    description: "Carpet cleaning",
    priority: "medium",
    color: "#F97316",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#F97316",
  },

  {
    id: "110",
    title: "102 Sussex Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "6:00 PM",
    duration: "1 hr",
    location: "102 Sussex Street Sydney NSW 2000",
    customer: "Customer 110",
    status: "HVAC",
    type: "inspection",
    description: "Heater check",
    priority: "medium",
    color: "#A855F7",
    teamAssigned: false,
  },
  {
    id: "111",
    title: "14 King Street Sydney NSW 2000",
    date: new Date(2025, 10, 26),
    time: "8:00 AM",
    duration: "1 hr",
    location: "14 King Street Sydney NSW 2000",
    customer: "Customer 111",
    status: "Electrical",
    type: "repair",
    description: "Fuse replacement",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#EF4444",
  },

  {
    id: "112",
    title: "25 Queen Road Parramatta NSW 2150",
    date: new Date(2025, 10, 26),
    time: "9:00 AM",
    duration: "1 hr",
    location: "25 Queen Road Parramatta NSW 2150",
    customer: "Customer 112",
    status: "Plumbing",
    type: "maintenance",
    description: "Tap servicing",
    priority: "medium",
    color: "#3B82F6",
    teamAssigned: false,
  },

  {
    id: "113",
    title: "10 George St Sydney NSW 2000",
    date: new Date(2025, 10, 26),
    time: "10:00 AM",
    duration: "2 hrs",
    location: "10 George St Sydney NSW 2000",
    customer: "Customer 113",
    status: "Gardening",
    type: "service",
    description: "Lawn mowing",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#cbfac4",
  },

  {
    id: "114",
    title: "21 Bridge Street Sydney NSW 2000",
    date: new Date(2025, 10, 26),
    time: "11:30 AM",
    duration: "1 hr",
    location: "21 Bridge Street Sydney NSW 2000",
    customer: "Customer 114",
    status: "Cleaning",
    type: "maintenance",
    description: "Window cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "115",
    title: "33 Pitt Street Sydney NSW 2000",
    date: new Date(2025, 10, 26),
    time: "1:00 PM",
    duration: "2 hrs",
    location: "33 Pitt Street Sydney NSW 2000",
    customer: "Customer 115",
    status: "HVAC",
    type: "repair",
    description: "AC noise issue",
    priority: "high",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },

  {
    id: "116",
    title: "48 Argyle Street Parramatta NSW 2150",
    date: new Date(2025, 10, 26),
    time: "2:30 PM",
    duration: "1 hr",
    location: "48 Argyle Street Parramatta NSW 2150",
    customer: "Customer 116",
    status: "Electrical",
    type: "inspection",
    description: "Wiring check",
    priority: "low",
    color: "#0EA5E9",
    teamAssigned: false,
  },

  {
    id: "117",
    title: "60 Clarence Street Sydney NSW 2000",
    date: new Date(2025, 10, 26),
    time: "3:00 PM",
    duration: "1.5 hrs",
    location: "60 Clarence Street Sydney NSW 2000",
    customer: "Customer 117",
    status: "Plumbing",
    type: "repair",
    description: "Pipe blockage",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#3B82F6",
  },

  {
    id: "118",
    title: "82 Hunter Street Sydney NSW 2000",
    date: new Date(2025, 10, 26),
    time: "4:30 PM",
    duration: "1 hr",
    location: "82 Hunter Street Sydney NSW 2000",
    customer: "Customer 118",
    status: "Gardening",
    type: "maintenance",
    description: "Garden cleanup",
    priority: "low",
    color: "#84CC16",
    teamAssigned: false,
  },

  {
    id: "119",
    title: "95 Macquarie Street Parramatta NSW 2150",
    date: new Date(2025, 10, 26),
    time: "5:30 PM",
    duration: "1 hr",
    location: "95 Macquarie Street Parramatta NSW 2150",
    customer: "Customer 119",
    status: "Cleaning",
    type: "service",
    description: "Carpet vacuuming",
    priority: "medium",
    color: "#F97316",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#F97316",
  },

  {
    id: "120",
    title: "110 Sussex Street Sydney NSW 2000",
    date: new Date(2025, 10, 26),
    time: "6:30 PM",
    duration: "1 hr",
    location: "110 Sussex Street Sydney NSW 2000",
    customer: "Customer 120",
    status: "HVAC",
    type: "inspection",
    description: "Heater servicing",
    priority: "medium",
    color: "#A855F7",
    teamAssigned: false,
  },
  {
    id: "121",
    title: "18 Queen Street Sydney NSW 2000",
    date: new Date(2025, 10, 25),
    time: "8:00 AM",
    duration: "1 hr",
    location: "18 Queen Street Sydney NSW 2000",
    customer: "Customer 121",
    status: "Electrical",
    type: "repair",
    description: "Power outage check",
    priority: "high",
    color: "#EF4444",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#EF4444",
  },

  {
    id: "122",
    title: "30 York Road Parramatta NSW 2150",
    date: new Date(2025, 10, 25),
    time: "9:30 AM",
    duration: "1 hr",
    location: "30 York Road Parramatta NSW 2150",
    customer: "Customer 122",
    status: "Plumbing",
    type: "maintenance",
    description: "Tap leak prevention",
    priority: "medium",
    color: "#3B82F6",
    teamAssigned: false,
  },

  {
    id: "123",
    title: "6 George St Sydney NSW 2000",
    date: new Date(2025, 10, 25),
    time: "11:00 AM",
    duration: "2 hrs",
    location: "6 George St Sydney NSW 2000",
    customer: "Customer 123",
    status: "Gardening",
    type: "service",
    description: "Shrub trimming",
    priority: "low",
    color: "#cbfac4",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#cbfac4",
  },

  {
    id: "124",
    title: "45 Bridge Street Sydney NSW 2000",
    date: new Date(2025, 10, 25),
    time: "1:00 PM",
    duration: "1 hr",
    location: "45 Bridge Street Sydney NSW 2000",
    customer: "Customer 124",
    status: "Cleaning",
    type: "maintenance",
    description: "Deep cleaning",
    priority: "medium",
    color: "#F59E0B",
    teamAssigned: false,
  },

  {
    id: "125",
    title: "70 Pitt Street Sydney NSW 2000",
    date: new Date(2025, 10, 25),
    time: "3:00 PM",
    duration: "1.5 hrs",
    location: "70 Pitt Street Sydney NSW 2000",
    customer: "Customer 125",
    status: "HVAC",
    type: "repair",
    description: "Cooling issue",
    priority: "high",
    color: "#8B5CF6",
    teamAssigned: true,
    assignedTo: "Team C",
    teamColor: "#8B5CF6",
  },
  {
    id: "126",
    title: "25 King Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "8:30 AM",
    duration: "1 hr",
    location: "25 King Street Sydney NSW 2000",
    customer: "Customer 126",
    status: "Electrical",
    type: "inspection",
    description: "Switch test",
    priority: "low",
    color: "#0EA5E9",
    teamAssigned: false,
  },

  {
    id: "127",
    title: "40 Queen Road Parramatta NSW 2150",
    date: new Date(2025, 10, 28),
    time: "10:00 AM",
    duration: "1 hr",
    location: "40 Queen Road Parramatta NSW 2150",
    customer: "Customer 127",
    status: "Plumbing",
    type: "repair",
    description: "Drain cleaning",
    priority: "high",
    color: "#3B82F6",
    teamAssigned: true,
    assignedTo: "Team A",
    teamColor: "#3B82F6",
  },

  {
    id: "128",
    title: "15 George St Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "12:00 PM",
    duration: "1.5 hrs",
    location: "15 George St Sydney NSW 2000",
    customer: "Customer 128",
    status: "Gardening",
    type: "maintenance",
    description: "Tree pruning",
    priority: "medium",
    color: "#cbfac4",
    teamAssigned: false,
  },

  {
    id: "129",
    title: "90 Hunter Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "2:00 PM",
    duration: "1 hr",
    location: "90 Hunter Street Sydney NSW 2000",
    customer: "Customer 129",
    status: "Cleaning",
    type: "service",
    description: "Office cleaning",
    priority: "medium",
    color: "#F97316",
    teamAssigned: true,
    assignedTo: "Team B",
    teamColor: "#F97316",
  },

  {
    id: "130",
    title: "112 Sussex Street Sydney NSW 2000",
    date: new Date(2025, 10, 28),
    time: "4:00 PM",
    duration: "1 hr",
    location: "112 Sussex Street Sydney NSW 2000",
    customer: "Customer 130",
    status: "HVAC",
    type: "inspection",
    description: "Heater noise check",
    priority: "low",
    color: "#A855F7",
    teamAssigned: false,
  },
  {
    id: "131",
    title: "112 Sussex Street Sydney NSW 2000",
    date: new Date(2025, 11, 3),
    time: "4:00 PM",
    duration: "1 hr",
    location: "112 Sussex Street Sydney NSW 2000",
    customer: "Customer 130",
    status: "HVAC",
    type: "inspection",
    description: "Heater noise check",
    priority: "low",
    color: "#A855F7",
    teamAssigned: false,
  },
  {
    id: "134",
    title: "112 Sussex Street Sydney NSW 2000",
    date: new Date(2025, 12, 3),
    time: "4:00 PM",
    duration: "1 hr",
    location: "112 Sussex Street Sydney NSW 2000",
    customer: "Customer 130",
    status: "HVAC",
    type: "inspection",
    description: "Heater noise check",
    priority: "low",
    color: "#A855F7",
    teamAssigned: false,
  },
];

function JobCalendarContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get("tenantId");
  const tabParam = searchParams.get("tab");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Determine active sidebar item based on URL tab parameter
  const activeSidebarItem = tabParam === "jobs" ? "jobs" : "calendar";

  // Calendar state - Week view (November 25-29, 2025)
  const [currentWeek, setCurrentWeek] = useState(() => {
    const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const monday = new Date(today);
    monday.setDate(today.getDate() - dayOfWeek + 1); // Get Monday of current week
    return monday;
  });

  // Current day for day navigation
  const [currentDay, setCurrentDay] = useState(() => {
    return new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
  });
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<CalendarEvent[]>([]);

  // Load events from localStorage on component mount
  useEffect(() => {
    const savedEvents = localStorage.getItem("calendarEvents");
    if (savedEvents) {
      try {
        const parsedEvents = JSON.parse(savedEvents).map((event: any) => ({
          ...event,
          date: new Date(event.date), // Convert date strings back to Date objects
        }));
        console.log("📦 Loaded events from localStorage:", parsedEvents.length);
        setEvents(parsedEvents);
      } catch (error) {
        console.error("Error loading events from localStorage:", error);
        // Fallback to sample data if there's an error
        setEvents(sampleJobs);
      }
    } else {
      // If no saved events, use sample data
      console.log("📦 No saved events found, using sample data");
      setEvents(sampleJobs);
    }
  }, []);

  // Save events to localStorage whenever events change
  useEffect(() => {
    if (events.length > 0) {
      console.log("💾 Saving events to localStorage:", events.length);
      localStorage.setItem("calendarEvents", JSON.stringify(events));
    }
  }, [events]);

  // Debug logging
  console.log("📊 Total sampleJobs:", sampleJobs.length);
  console.log("📊 Current events:", events.length);
  console.log("📊 Current filteredEvents:", filteredEvents.length);
  console.log("📅 Today is:", new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney" }));
  console.log("📅 Current week starts:", currentWeek.toLocaleDateString("en-AU", { timeZone: "Australia/Sydney" }));

  // Find events for today specifically
  const sydneyToday = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
  const todaysEvents = filteredEvents.filter((event) => event.date.toDateString() === sydneyToday.toDateString());
  console.log(
    "🎯 Today's events found:",
    todaysEvents.length,
    todaysEvents.map((e) => e.title)
  );

  const [loading, setLoading] = useState(false);
  const [calendarView, setCalendarView] = useState<"day" | "week" | "month" | "map" | "teams">("week");

  // Filter state
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal state
  const [showEventModal, setShowEventModal] = useState(false);
  const [showNewEventModal, setShowNewEventModal] = useState(false);
  const [showDayEventsModal, setShowDayEventsModal] = useState(false);
  const [selectedDayEvents, setSelectedDayEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const handleJobSave = (jobData: any) => {
    console.log("✅ Job data to save:", jobData);
    // Send to API: POST /jobs with jobData
    // Maps perfectly to Job + JobVisit + JobItem
  };
  // Form state for editing events
  

  

  // Google Places Autocomplete refs and state
  
  

  // Drag and Drop state
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);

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
    for (let i = 0; i < 5; i++) {
      // Monday to Friday
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const weekDates = getWeekDates(currentWeek);
  console.log(
    "📅 Week dates:",
    weekDates.map((d) => d.toLocaleDateString("en-AU", { timeZone: "Australia/Sydney" }))
  );

  // Format week range for display
  const formatWeekRange = (startDate: Date) => {
    const dates = getWeekDates(startDate);
    const firstDay = dates[0];
    const lastDay = dates[dates.length - 1];

    const formatOptions: Intl.DateTimeFormatOptions = {
      month: "long",
      day: "numeric",
      timeZone: "Australia/Sydney",
    };

    const startFormatted = firstDay.toLocaleDateString("en-AU", formatOptions);
    const endFormatted = lastDay.toLocaleDateString("en-AU", formatOptions);
    const year = firstDay.getFullYear();

    return `${startFormatted} - ${endFormatted}, ${year}`;
  };

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    const dateEvents = filteredEvents.filter((event) => {
      const eventDateString = event.date.toDateString();
      const queryDateString = date.toDateString();
      const matches = eventDateString === queryDateString;

      if (matches) {
        console.log(`✅ Found event on ${queryDateString}: ${event.title}`);
      }

      return matches;
    });

    console.log(`🗓️ Events for ${date.toDateString()}:`, dateEvents.length, "events found");
    if (dateEvents.length > 0) {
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

  

  

  const goToToday = () => {
    const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const monday = new Date(today);
    monday.setDate(today.getDate() - dayOfWeek + 1); // Get Monday of current week
    setCurrentWeek(monday);
    console.log("🏠 Navigating to current week starting:", monday.toLocaleDateString("en-AU", { timeZone: "Australia/Sydney" }));
  };

  // Handle view change
  const handleViewChange = (view: "day" | "week" | "month" | "map" | "teams") => {
    setCalendarView(view);
    console.log(`Switched to ${view} view`);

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

    filteredEvents.forEach((event) => {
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
                    timeZone: "Australia/Sydney",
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

    // Find the dragged event - could be from active data or events array
    let draggedEvent = events.find((e) => e.id === active.id);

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

    // Find the dragged event - could be from active data or events array
    let draggedEvent = events.find((e) => e.id === active.id);

    // If not found directly, check if it's a status group drag
    if (!draggedEvent && active.data.current?.type === "statusGroup") {
      const statusEvents = active.data.current.events;
      if (statusEvents && statusEvents.length > 0) {
        draggedEvent = statusEvents[0]; // Use representative event
      }
    }

    if (!draggedEvent) {
      console.log("❌ No dragged event found");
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

      // Update the event's date
      const updatedEvents = events.map((event) => (event.id === draggedEvent.id ? { ...event, date: new Date(targetDate) } : event));

      setEvents(updatedEvents);
      setFilteredEvents(updatedEvents);
      console.log("✅ MONTH DAY MOVE SUCCESS - Event moved to:", targetDate.toDateString());
      return;
    }

    // Check if we're dropping on a time slot (format: day-YYYY-MM-DD-hour)
    if (overId.includes("-")) {
      const parts = overId.split("-");

      if (parts.length >= 4) {
        // Time slot drop: day-YYYY-MM-DD-hour
        const [, year, month, day, hourStr] = parts;
        const hour = parseInt(hourStr);
        const targetDate = new Date(parseInt(year), parseInt(month), parseInt(day));

        // Convert hour back to time string
        const timeLabel = hour <= 12 ? `${hour === 12 ? 12 : hour}:00 ${hour < 12 ? "AM" : "PM"}` : `${hour - 12}:00 PM`;

        console.log("🎯 Time slot drop:", {
          overId,
          targetDate: targetDate.toDateString(),
          hour,
          timeLabel,
          originalDate: draggedEvent.date.toDateString(),
          originalTime: draggedEvent.time,
        });

        // Update the event's date and time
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

        // Update the event's date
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
          event.customer?.toLowerCase().includes(query) ||
          event.location?.toLowerCase().includes(query)
      );
    }

    setFilteredEvents(filtered);
    console.log("🔍 Filters applied:", { total: events.length, filtered: filtered.length });
  }, [events, statusFilter, typeFilter, searchQuery]);

  const goTodashboard = () => {
    if (!tenantId) return;

    router.push(`/calendar/jobDashboard?tenantId=${tenantId}&tab=jobs`);
  };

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
            title="Dashboard | Jobs"
            subtitle="calendar"
          />
          <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 pr-6 sm:pr-8 md:pr-10 lg:pr-12 space-y-4">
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
                          timeZone: "Australia/Sydney",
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
                            timeZone: "Australia/Sydney",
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
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <Button onClick={goTodashboard} className="w-1/6 mt-2 mb-2 h-11 bg-[#F97316] hover:bg-[#ea580c] text-white rounded-md">
                      Job App
                    </Button>
                    <h1 className="text-xl font-bold text-gray-900">|</h1>
                    {[
                      { name: "Day", key: "day" },
                      { name: "Week", key: "week" },
                      { name: "Month", key: "month" },
                      { name: "Yearly", key: "yearly" },
                      { name: "Maps", key: "map" },
                      { name: "Teams", key: "teams" },
                      { name: "Subcontractors", key: "subcontractors" },
                      { name: "Jobs", key: "jobs" },
                      { name: "Roster", key: "roster" },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => {
                          if (tab.key === "day" || tab.key === "week" || tab.key === "month" || tab.key === "map" || tab.key === "teams") {
                            handleViewChange(tab.key as "day" | "week" | "month" | "map" | "teams");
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
                  <div className={`${cardContainer} overflow-hidden`}>
                    <div className="grid min-h-[600px]" style={{ gridTemplateColumns: "4% 19.2% 19.2% 19.2% 19.2% 19.2%" }}>
                      {/* Time Column */}
                      <div className="bg-gray-50 border-r border-gray-200">
                        <div className="h-12 border-b border-gray-200 flex items-center justify-center font-medium text-sm text-gray-900">
                          Time
                        </div>
                        {/* Time slots from 6 AM to 6 PM */}
                        {Array.from({ length: 13 }, (_, i) => {
                          const hour = i + 6;
                          const timeLabel = hour <= 12 ? `${hour === 12 ? 12 : hour} ${hour < 12 ? "AM" : "PM"}` : `${hour - 12} PM`;
                          return (
                            <div key={hour} className="h-24 border-b border-gray-200 flex items-start justify-end pr-2 pt-1">
                              <span className="text-[10px] text-gray-500 font-medium">{timeLabel}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Day Columns */}
                      {weekDates.map((date, dayIndex) => {
                        const dayEvents = getEventsForDate(date);
                        const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
                        const currentDate = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
                        const isToday = date.toDateString() === currentDate.toDateString();

                        return (
                          <DroppableDay
                            key={dayIndex}
                            date={date}
                            dayName={dayNames[dayIndex]}
                            dayNumber={date.getDate()}
                            events={dayEvents}
                            onEventClick={(event) => {
                              setSelectedEvent(event);
                              setShowEventModal(true);
                            }}
                            onEmptySlotClick={(hour) => {
                              // Create a new empty event for the clicked time slot
                              const newEvent: CalendarEvent = {
                                id: "new-" + Date.now(),
                                title: "",
                                date: date,
                                time: hour <= 12 ? `${hour === 12 ? 12 : hour}:00 ${hour < 12 ? "AM" : "PM"}` : `${hour - 12}:00 PM`,
                                duration: "1 hr",
                                location: "",
                                customer: "",
                                status: "",
                                type: "maintenance",
                                description: "",
                                priority: "medium",
                                color: "#3B82F6",
                              };
                              setSelectedEvent(newEvent);
                              setShowEventModal(true);
                            }}
                            activeEvent={activeEvent}
                            isToday={isToday}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Day View - Week-like Display */}
                {calendarView === "day" && (
                  <div className={`${cardContainer} overflow-hidden`}>
                    {(() => {
                      const displayDate = currentDay; // Use currentDay from navigation state
                      const todayDate = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
                      const isToday = displayDate.toDateString() === todayDate.toDateString();

                      return (
                        <>
                          <div className="grid min-h-[600px]" style={{ gridTemplateColumns: "4% 96%" }}>
                            {/* Time Column */}
                            <div className="bg-gray-50 border-r border-gray-200">
                              <div className="h-12 border-b border-gray-200 flex items-center justify-center font-medium text-sm text-gray-900">
                                Time
                              </div>
                              {/* Time slots from 6 AM to 6 PM */}
                              {Array.from({ length: 13 }, (_, i) => {
                                const hour = i + 6;
                                const timeLabel = hour <= 12 ? `${hour === 12 ? 12 : hour} ${hour < 12 ? "AM" : "PM"}` : `${hour - 12} PM`;
                                return (
                                  <div key={hour} className="h-20 border-b border-gray-200 flex items-start justify-end pr-1 pt-1">
                                    <span className="text-[10px] text-gray-500 font-medium">{timeLabel}</span>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Single Day Column */}
                            {(() => {
                              const dayEvents = getEventsForDate(displayDate);
                              const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

                              return (
                                <DroppableDay
                                  key="single-day"
                                  date={displayDate}
                                  dayName={dayNames[displayDate.getDay()]}
                                  dayNumber={displayDate.getDate()}
                                  events={dayEvents}
                                  onEventClick={(event) => {
                                    setSelectedEvent(event);
                                    setShowEventModal(true);
                                  }}
                                  onEmptySlotClick={(hour) => {
                                    // Create a new empty event for the clicked time slot
                                    const newEvent: CalendarEvent = {
                                      id: "new-" + Date.now(),
                                      title: "",
                                      date: displayDate,
                                      time: hour <= 12 ? `${hour === 12 ? 12 : hour}:00 ${hour < 12 ? "AM" : "PM"}` : `${hour - 12}:00 PM`,
                                      duration: "1 hr",
                                      location: "",
                                      customer: "",
                                      status: "",
                                      type: "maintenance",
                                      description: "",
                                      priority: "medium",
                                      color: "#3B82F6",
                                    };
                                    setSelectedEvent(newEvent);
                                    setShowEventModal(true);
                                  }}
                                  activeEvent={activeEvent}
                                  isToday={isToday}
                                />
                              );
                            })()}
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
                            timeZone: "Australia/Sydney",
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
                            const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Sydney" }));
                            const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                            const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
                            const startOfCalendar = new Date(firstDayOfMonth);
                            startOfCalendar.setDate(startOfCalendar.getDate() - firstDayOfMonth.getDay()); // Start from Sunday

                            const days = [];
                            const currentDate = new Date(startOfCalendar);

                            // Generate 42 days (6 weeks)
                            for (let i = 0; i < 42; i++) {
                              const dayDate = new Date(currentDate);
                              const isCurrentMonth = dayDate.getMonth() === today.getMonth();
                              const isToday = dayDate.toDateString() === today.toDateString();
                              const isSelectedDay = dayDate.toDateString() === currentDay.toDateString();
                              const dayEvents = getEventsForDate(dayDate);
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
                                    setShowEventModal(true);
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
                                      customer: "",
                                      description: "",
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

                {/* Map View */}
                {calendarView === "map" && (
                  <div className={`${cardContainer} overflow-hidden`}>
                    <div className="h-[750px] relative p-2">
                      {/* Map Header */}
                      <div className="absolute top-0 left-0 right-0 bg-white bg-opacity-90 backdrop-blur-sm z-10 p-4 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold text-gray-900">Calendar Events Map View</h3>
                          <div className="text-sm text-gray-600">{filteredEvents.length} events displayed</div>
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
                          {filteredEvents.map((event) => (
                            <div
                              key={event.id}
                              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-gray-100"
                              onClick={() => {
                                setSelectedEvent(event);
                                setShowEventModal(true);
                              }}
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
                                    timeZone: "Australia/Sydney",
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
                                    setShowEventModal(true);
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
                                        timeZone: "Australia/Sydney",
                                      })}
                                    </div>
                                  </div>
                                </div>
                              ))}

                            <div className="text-xs text-gray-500 pt-2 border-t">
                              {filteredEvents.filter((event) => event.status.toLowerCase() === "gardening").length} total jobs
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
                                    setShowEventModal(true);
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
                                        timeZone: "Australia/Sydney",
                                      })}
                                    </div>
                                  </div>
                                </div>
                              ))}

                            <div className="text-xs text-gray-500 pt-2 border-t">
                              {filteredEvents.filter((event) => event.status.toLowerCase() === "maintenance").length} total jobs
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
                                    setShowEventModal(true);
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
                                        timeZone: "Australia/Sydney",
                                      })}
                                    </div>
                                  </div>
                                </div>
                              ))}

                            <div className="text-xs text-gray-500 pt-2 border-t">
                              {filteredEvents.filter((event) => event.status.toLowerCase() === "cleaning").length} total jobs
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
                                <span className="text-sm font-medium text-gray-700">Total Jobs</span>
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
              <AddJob showEventModal={showEventModal} setShowEventModal={setShowEventModal}
              selectedEvent={selectedEvent}
              setSelectedEvent={setSelectedEvent}
              isGoogleLoaded={isGoogleLoaded}
              tenantId={tenantId}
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
                        timeZone: "Australia/Sydney",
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
                                {event.customer && (
                                  <div className="flex items-center gap-1">
                                    <User size={14} />
                                    {event.customer}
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
