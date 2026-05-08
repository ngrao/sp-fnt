"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Script from "next/script";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import moment from "moment";
import { CalendarUI } from "@/features/invoices/components/Calendar";

interface TrackPoint {
  id: string;
  userId: string;
  username: string;
  latitude: number;
  longitude: number;
  trackedAt: string;
  userType?: string | null;
}

interface UserOption {
  id: string;
  name: string;
  email: string;
}

type PresetFilter = "this_week" | "last_week" | "this_month" | "last_month" | "custom";

function getPresetDates(preset: PresetFilter): { startDate: string; endDate: string } {
  const now = moment();
  switch (preset) {
    case "this_week":
      return {
        startDate: now.clone().startOf("isoWeek").toISOString(),
        endDate: now.clone().endOf("isoWeek").toISOString(),
      };
    case "last_week":
      return {
        startDate: now.clone().subtract(1, "week").startOf("isoWeek").toISOString(),
        endDate: now.clone().subtract(1, "week").endOf("isoWeek").toISOString(),
      };
    case "this_month":
      return {
        startDate: now.clone().startOf("month").toISOString(),
        endDate: now.clone().endOf("month").toISOString(),
      };
    case "last_month":
      return {
        startDate: now.clone().subtract(1, "month").startOf("month").toISOString(),
        endDate: now.clone().subtract(1, "month").endOf("month").toISOString(),
      };
    default:
      return { startDate: "", endDate: "" };
  }
}

function TrackingPageContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [trackPoints, setTrackPoints] = useState<TrackPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<UserOption[]>([]);

  const [activePreset, setActivePreset] = useState<PresetFilter>("this_week");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");

  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  /* ---- Mobile check ---- */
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

  /* ---- Fetch users for dropdown ---- */
  useEffect(() => {
    if (!tenantId) return;
    const fetchUsers = async () => {
      try {
        const res = await fetch(`${apiUrl}/users/tenant/${tenantId}/list`);
        if (!res.ok) return;
        const data = await res.json();
        const mapped = (Array.isArray(data) ? data : []).map((ut: any) => ({
          id: ut.user?.id || ut.userId || ut.id,
          name: ut.user?.name || ut.user?.firstName || ut.user?.email?.split("@")[0] || "Unknown",
          email: ut.user?.email || ut.email || "",
        }));
        setUsers(mapped);
      } catch (err) {
        console.error("Error fetching users:", err);
      }
    };
    fetchUsers();
  }, [tenantId]);

  /* ---- Fetch tracks ---- */
  const fetchTracks = useCallback(
    async (startDate?: string, endDate?: string, userId?: string) => {
      if (!tenantId) return;
      try {
        setLoading(true);
        const params = new URLSearchParams({ tenantId });
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);
        if (userId) params.set("userId", userId);

        const res = await fetch(`${apiUrl}/location-track?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to fetch tracks");
        const data = await res.json();
        setTrackPoints(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching tracks:", err);
        setTrackPoints([]);
      } finally {
        setLoading(false);
      }
    },
    [tenantId, apiUrl],
  );

  /* ---- Initial fetch ---- */
  useEffect(() => {
    if (!tenantId) return;
    const { startDate, endDate } = getPresetDates("this_week");
    fetchTracks(startDate, endDate, "");
  }, [tenantId, fetchTracks]);

  /* ---- Handle preset click ---- */
  const handlePresetClick = (preset: PresetFilter) => {
    setActivePreset(preset);
    if (preset !== "custom") {
      const { startDate, endDate } = getPresetDates(preset);
      fetchTracks(startDate, endDate, selectedUserId || undefined);
    }
  };

  /* ---- Handle custom date ---- */
  const handleCustomStartDate = (date: string) => {
    setCustomStartDate(date);
    setActivePreset("custom");
    const parsed = moment(date, "DD/MM/YYYY");
    if (parsed.isValid()) {
      const endParsed = moment(customEndDate, "DD/MM/YYYY");
      fetchTracks(
        parsed.toISOString(),
        endParsed.isValid() ? endParsed.toISOString() : undefined,
        selectedUserId || undefined,
      );
    }
  };

  const handleCustomEndDate = (date: string) => {
    setCustomEndDate(date);
    setActivePreset("custom");
    const parsed = moment(date, "DD/MM/YYYY");
    if (parsed.isValid()) {
      const startParsed = moment(customStartDate, "DD/MM/YYYY");
      fetchTracks(
        startParsed.isValid() ? startParsed.toISOString() : undefined,
        parsed.toISOString(),
        selectedUserId || undefined,
      );
    }
  };

  /* ---- Handle user filter ---- */
  const handleUserChange = (userId: string) => {
    setSelectedUserId(userId);
    if (activePreset === "custom") {
      const startParsed = moment(customStartDate, "DD/MM/YYYY");
      const endParsed = moment(customEndDate, "DD/MM/YYYY");
      fetchTracks(
        startParsed.isValid() ? startParsed.toISOString() : undefined,
        endParsed.isValid() ? endParsed.toISOString() : undefined,
        userId || undefined,
      );
    } else {
      const { startDate, endDate } = getPresetDates(activePreset);
      fetchTracks(startDate, endDate, userId || undefined);
    }
  };

  /* ---- Google Maps loaded ---- */
  const handleGoogleLoad = () => {
    setIsGoogleLoaded(true);
  };

  useEffect(() => {
    if (window.google?.maps) {
      setIsGoogleLoaded(true);
    }
  }, []);

  /* ---- Init map ---- */
  useEffect(() => {
    if (!isGoogleLoaded || !mapRef.current || mapInstanceRef.current) return;
    mapInstanceRef.current = new google.maps.Map(mapRef.current, {
      center: { lat: -33.8688, lng: 151.2093 },
      zoom: 10,
      mapTypeControl: true,
      streetViewControl: false,
    });
  }, [isGoogleLoaded]);

  /* ---- Update markers when trackPoints change ---- */
  useEffect(() => {
    if (!mapInstanceRef.current || !isGoogleLoaded) return;

    // Clear existing markers
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (trackPoints.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    const path: google.maps.LatLngLiteral[] = [];

    // Color based on userType
    const userTypeColors: Record<string, string> = {
      Contractor: "#3B82F6",   // blue
      Employee: "#10B981",     // green
      Supervisor: "#F59E0B",   // amber
      Admin: "#8B5CF6",        // purple
      Contact: "#EC4899",      // pink
      Owner: "#06B6D4",        // cyan
    };
    const fallbackColors = ["#EF4444", "#F97316", "#14B8A6", "#6366F1", "#D946EF", "#0EA5E9"];
    let fallbackIdx = 0;
    const userColors: Record<string, string> = {};

    // Person marker SVG icon builder
    const buildPersonIcon = (color: string) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
        <path d="M16 0C7.16 0 0 7.16 0 16c0 12 16 24 16 24s16-12 16-24C32 7.16 24.84 0 16 0z" fill="${color}"/>
        <circle cx="16" cy="12" r="4.5" fill="white"/>
        <path d="M16 18c-4 0-7.5 2-7.5 4.5V24h15v-1.5c0-2.5-3.5-4.5-7.5-4.5z" fill="white"/>
      </svg>`;
      return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
    };

    trackPoints.forEach((point) => {
      if (!userColors[point.userId]) {
        const uType = point.userType || "";
        if (uType && userTypeColors[uType]) {
          userColors[point.userId] = userTypeColors[uType];
        } else {
          userColors[point.userId] = fallbackColors[fallbackIdx % fallbackColors.length];
          fallbackIdx++;
        }
      }

      const pos = { lat: point.latitude, lng: point.longitude };
      path.push(pos);
      bounds.extend(pos);

      const color = userColors[point.userId];

      const marker = new google.maps.Marker({
        position: pos,
        map: mapInstanceRef.current!,
        title: `${point.username} - ${moment(point.trackedAt).format("DD/MM/YY hh:mma")}`,
        icon: {
          url: buildPersonIcon(color),
          scaledSize: new google.maps.Size(32, 40),
          anchor: new google.maps.Point(16, 40),
        },
      });

      const userTypeLabel = point.userType || "Unknown";
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="font-size:13px;line-height:1.5;min-width:150px">
            <strong>${point.username}</strong>
            <span style="display:inline-block;margin-left:6px;padding:1px 6px;border-radius:4px;font-size:11px;color:#fff;background:${color}">${userTypeLabel}</span><br/>
            <span style="color:#666">${moment(point.trackedAt).format("DD/MM/YYYY hh:mm A")}</span><br/>
            <span style="color:#888;font-size:11px">Lat: ${point.latitude.toFixed(6)}, Lng: ${point.longitude.toFixed(6)}</span>
          </div>
        `,
      });
      marker.addListener("click", () => {
        infoWindow.open(mapInstanceRef.current!, marker);
      });

      markersRef.current.push(marker);
    });

    // Draw polyline if single user selected
    if (selectedUserId && path.length > 1) {
      polylineRef.current = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: userColors[selectedUserId] || "#3B82F6",
        strokeOpacity: 0.7,
        strokeWeight: 3,
        map: mapInstanceRef.current,
      });
    }

    mapInstanceRef.current.fitBounds(bounds);
    if (trackPoints.length === 1) {
      mapInstanceRef.current.setZoom(15);
    }
  }, [trackPoints, isGoogleLoaded, selectedUserId]);

  const presets: { key: PresetFilter; label: string }[] = [
    { key: "this_week", label: "This Week" },
    { key: "last_week", label: "Last Week" },
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "custom", label: "Custom" },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Script
        src="https://maps.googleapis.com/maps/api/js?key=AIzaSyC9Tz80OpMttj8zcpMqb3lKv0InYMbALlk&libraries=places"
        onLoad={handleGoogleLoad}
        strategy="lazyOnload"
      />

      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="tracking"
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
          title="Administration"
          subtitle="Location Tracking"
        />

        <main className="flex-1 overflow-hidden flex flex-col p-3 sm:p-4 md:p-6">
          {/* Filters */}
          <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
            <div className="flex flex-wrap gap-3 items-end">
              {/* Preset buttons */}
              <div className="flex gap-1 flex-wrap">
                {presets.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => handlePresetClick(p.key)}
                    className={`px-3 py-2 rounded text-sm font-medium transition-colors ${
                      activePreset === p.key
                        ? "bg-orange-500 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Custom date pickers */}
              {activePreset === "custom" && (
                <>
                  <CalendarUI
                    label="Start Date"
                    placeholder="dd/mm/yyyy"
                    updateDateValue={handleCustomStartDate}
                  />
                  <span className="text-gray-400 self-end pb-2">-</span>
                  <CalendarUI
                    label="End Date"
                    placeholder="dd/mm/yyyy"
                    updateDateValue={handleCustomEndDate}
                  />
                </>
              )}

              {/* User select */}
              <div>
                <select
                  value={selectedUserId}
                  onChange={(e) => handleUserChange(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-sm bg-white min-w-[180px]"
                >
                  <option value="">All Users</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Count badge */}
              <div className="self-end pb-2">
                <span className="text-sm text-gray-500">
                  {loading ? "Loading..." : `${trackPoints.length} point${trackPoints.length !== 1 ? "s" : ""}`}
                </span>
              </div>
            </div>
          </div>

          {/* Legend */}
          {trackPoints.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm px-4 py-2 mb-4 flex flex-wrap gap-4 items-center">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Legend:</span>
              {Object.entries(
                trackPoints.reduce<Record<string, string>>((acc, pt) => {
                  const type = pt.userType || "Unknown";
                  if (!acc[type]) {
                    const typeColors: Record<string, string> = {
                      Contractor: "#3B82F6", Employee: "#10B981", Supervisor: "#F59E0B",
                      Admin: "#8B5CF6", Contact: "#EC4899", Owner: "#06B6D4",
                    };
                    acc[type] = typeColors[type] || "#9CA3AF";
                  }
                  return acc;
                }, {})
              ).map(([type, color]) => (
                <div key={type} className="flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-sm text-gray-700">{type}</span>
                </div>
              ))}
            </div>
          )}

          {/* Map */}
          <div className="flex-1 bg-white rounded-lg shadow-sm overflow-hidden relative">
            {!isGoogleLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
                <div className="text-center text-gray-500">
                  <div className="w-10 h-10 border-4 border-gray-300 border-t-orange-500 rounded-full animate-spin mx-auto mb-3"></div>
                  Loading map...
                </div>
              </div>
            )}
            <div ref={mapRef} className="w-full h-full min-h-[400px]" />
          </div>
        </main>
      </div>
    </div>
  );
}

export default function TrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen">Loading...</div>
      }
    >
      <TrackingPageContent />
    </Suspense>
  );
}
