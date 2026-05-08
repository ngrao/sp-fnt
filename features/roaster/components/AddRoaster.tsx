"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/shared/ui/select";
import { EmployeeSelect } from "@/features/invoices/components/SelectEmployee";
import { RosterEvent } from "@/app/roster/page";
import { DateTimePicker } from "@/shared/components/DateTimePicker";
import { useTenantSettingsStore } from "@/shared/store/useTenantSettingsStore";

/* ================= HELPERS ================= */



/* ================= COMPONENT ================= */
type RosterEventData = {
    id: string;
    employeeId: string;
    startAt: Date;
    durationMinutes: number;
    jobTitle: string;
    team: string;
    availability: string;
    role: string;
    notes?: string;
    repeatEnabled: boolean,
    repeatType: string,
    repeatInterval: number,
    repeatDays: string[],
    repeatDayOfMonth: number,
    repeatEnds: string,
    repeatEndsAfter: number,
    repeatEndsBy: string,
};

const getDefaultForm = (defaultDurationMinutes: number): RosterEventData => {
  const start = new Date();

  return {
    employeeId: "",
    startAt: start,
    durationMinutes: defaultDurationMinutes,
    jobTitle: "",
    team: "",
    availability: "Confirmed",
    role: "",
    notes: "",
    repeatEnabled: false,
    id: "",
    repeatType: "daily",
    repeatInterval: 1,
    repeatDays: [],
    repeatDayOfMonth: 1,
    repeatEnds: "never",
    repeatEndsAfter: 10,
    repeatEndsBy: "",
  };
};
export default function AddRoster({
  tenantId,
  showQuoteModal,
  setShowRoasterModal,
  selectedEvent,
  setSelectedEvent,
  onSave,
  editMode = 'roster',
  currentShiftId,
  showWeekends
}: {
  tenantId: string;
  showQuoteModal: boolean;
  setShowRoasterModal: (v: boolean) => void;
  selectedEvent?: RosterEvent | null;
  setSelectedEvent?: (e: RosterEvent | null) => void;
  onSave: (data: RosterEventData) => void;
  editMode?: 'roster' | 'single-shift' | 'all-shifts';
  currentShiftId?: string;
  showWeekends: boolean
}) {
  const rosterSettings = useTenantSettingsStore(state => state.rosterSettings);
  const defaultDurationMinutes = rosterSettings?.defaultRosterLengthMinutes ?? 60;
  const isEdit = !!selectedEvent?.id;
  console.log("selectedEvent")
  console.log(selectedEvent)
  const [form, setForm] = useState<RosterEventData>(() => getDefaultForm(defaultDurationMinutes));
  const [employeeId, setEmployeeId] = useState("");
  const [employee, setEmployee] = useState<any>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Teams state for "Team" dropdown
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  // Roles derived from employee records
  const [employeeRoles, setEmployeeRoles] = useState<string[]>([]);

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
          // Auto-select "Unassigned" team for new rosters
          if (!selectedEvent?.id) {
            const unassigned = (data || []).find((t: { id: string; name: string }) => t.name === 'Unassigned');
            if (unassigned) {
              setForm(prev => ({ ...prev, team: unassigned.name }));
            }
          }
        }
      } catch (error) {
        console.error("Error fetching teams:", error);
      }
    };
    fetchTeams();
  }, [tenantId]);

  // Fetch roles from roles API
  useEffect(() => {
    const fetchRoles = async () => {
      if (!tenantId) return;
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${apiUrl}/roles/tenant/${tenantId}`);
        if (res.ok) {
          const json: { success: boolean; data: { id: string; name: string }[] } = await res.json();
          setEmployeeRoles((json.data || []).map(r => r.name));
        }
      } catch (error) {
        console.error("Error fetching roles:", error);
      }
    };
    fetchRoles();
  }, [tenantId]);
  const toggleRepeat = () => {
    setForm((p) => ({ ...p, repeatEnabled: !p.repeatEnabled }));
    };

    const updateRepeatField = (field: keyof RosterEventData, value: any) => {
    setForm((p) => ({ ...p, [field]: value }));
    };

  const handleDurationMinutesChange = (minutes: number) => {
    setForm(prev => ({ ...prev, durationMinutes: minutes }));
  };

  // Handler: When start time changes, just update the startAt field
  const handleStartAtChange = (newStartAt: Date) => {
    setForm({ ...form, startAt: newStartAt });
  };
    
  /* Init create / edit */
  useEffect(() => {
    const loadRosterForEdit = async () => {
        if (!selectedEvent?.id) return;

        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

            // Prefer the specific shiftId so we load the exact shift that was clicked
            const shiftId = currentShiftId || selectedEvent.shiftId;

            let data: any;

            if (shiftId) {
                // Fetch the specific shift (includes roster + employee details)
                const res = await fetch(`${apiUrl}/rosters/shifts/${shiftId}`);
                if (!res.ok) throw new Error("Failed to load shift");
                data = await res.json();
            } else {
                // Fallback: fetch roster and normalise to same shape using its first shift
                const res = await fetch(`${apiUrl}/rosters/${selectedEvent.rosterId}`);
                if (!res.ok) throw new Error("Failed to load roster");
                const roster = await res.json();
                const firstShift = roster.shifts?.[0];
                if (!firstShift) throw new Error("Roster has no shifts");
                data = {
                    rosterId: roster.id,
                    startsAt: firstShift.startsAt,
                    durationMinutes: firstShift.durationMinutes ?? 60,
                    availability: firstShift.availability,
                    repeatEnabled: firstShift.repeatEnabled,
                    repeatType: firstShift.repeatType,
                    repeatInterval: firstShift.repeatInterval,
                    repeatDays: firstShift.repeatDays,
                    repeatDayOfMonth: firstShift.repeatDayOfMonth,
                    repeatEnds: firstShift.repeatEnds,
                    repeatEndsAfter: firstShift.repeatEndsAfter,
                    repeatEndsBy: firstShift.repeatEndsBy,
                    employeeId: roster.employeeId,
                    employee: roster.employee,
                    jobTitle: roster.jobTitle,
                    team: roster.team,
                    role: roster.role,
                    notes: roster.notes,
                };
            }

            setEmployee(data.employee ?? null);

            setForm({
                /* ---------- IDs ---------- */
                id: data.rosterId,
                employeeId: data.employeeId,

                /* ---------- TIME ---------- */
                startAt: new Date(data.startsAt),
                durationMinutes: data.durationMinutes ?? 60,

                /* ---------- ROSTER FIELDS ---------- */
                jobTitle: data.jobTitle || "",
                team: data.team || "",
                role: data.role || "",
                notes: data.notes || "",
                availability: data.availability || "Confirmed",

                /* ---------- REPEAT ---------- */
                repeatEnabled: data.repeatEnabled ?? false,
                repeatType: data.repeatType || "daily",
                repeatInterval: data.repeatInterval || 1,
                repeatDays: data.repeatDays || [],
                repeatDayOfMonth: data.repeatDayOfMonth || 1,
                repeatEnds: data.repeatEnds || "never",
                repeatEndsAfter: data.repeatEndsAfter || 10,
                repeatEndsBy: data.repeatEndsBy
                    ? new Date(data.repeatEndsBy).toISOString().slice(0, 10)
                    : "",
            });
        } catch (err) {
            console.error("Failed to load roster for edit:", err);
        }
    };

    if (selectedEvent?.id) {
        loadRosterForEdit();
    } else if (selectedEvent && !selectedEvent.id) {
        // Create mode: use calendar slot date/time as default
        // Use startAt if available, otherwise fall back to date/time parsing
        let eventDateTime: Date;

        if (selectedEvent.startAt && selectedEvent.startAt instanceof Date && !isNaN(selectedEvent.startAt.getTime())) {
            eventDateTime = new Date(selectedEvent.startAt);
        } else if (selectedEvent.date) {
            eventDateTime = new Date(selectedEvent.date);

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
        } else {
            eventDateTime = new Date();
        }

        setForm({
            ...getDefaultForm(defaultDurationMinutes),
            startAt: eventDateTime,
        });
    } else {
        setForm(getDefaultForm(defaultDurationMinutes));
    }
    }, [selectedEvent, defaultDurationMinutes]);

  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {};

    /* ---------- BASIC REQUIRED ---------- */

    if (!form.employeeId) {
        newErrors.employeeId = "Employee is required";
    }

    if (!form.startAt) {
        newErrors.startAt = "Start date & time is required";
    }

    if (!form.availability) {
        newErrors.availability = "Availability is required";
    }

    if (!form.durationMinutes || form.durationMinutes <= 0) {
        newErrors.durationMinutes = "Duration must be a positive number of minutes";
    }

    /* ---------- REPEAT VALIDATION ---------- */

    if (form.repeatEnabled) {
        if (!form.repeatType) {
        newErrors.repeatType = "Repeat type is required";
        }

        if (!form.repeatInterval || form.repeatInterval < 1) {
        newErrors.repeatInterval = "Repeat interval must be at least 1";
        }

        if (
        form.repeatType === "weekly" &&
        (!form.repeatDays || form.repeatDays.length === 0)
        ) {
        newErrors.repeatDays = "Select at least one repeat day";
        }

        if (
        form.repeatType === "monthly" &&
        !form.repeatDayOfMonth
        ) {
        newErrors.repeatDayOfMonth = "Select day of month";
        }

        if (form.repeatEnds === "after") {
        if (
            !form.repeatEndsAfter ||
            form.repeatEndsAfter < 1
        ) {
            newErrors.repeatEndsAfter =
            "Occurrences must be at least 1";
        }
        }

        if (form.repeatEnds === "by") {
        if (!form.repeatEndsBy) {
            newErrors.repeatEndsBy = "End date is required";
        } else if (
            new Date(form.repeatEndsBy) <=
            new Date(form.startAt)
        ) {
            newErrors.repeatEndsBy =
            "End date must be after start date";
        }
        }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
    }, [form]);

  /* Save */
  const handleSaveRoster = useCallback(async () => {
    console.log("errors")
    console.log(errors)
        if (!validateForm()) return;
      setIsSubmitting(true)

        /* ---------------- ROSTER PAYLOAD ---------------- */
        const startdatetime = new Date(form.startAt)
        const startdatetimeValue = startdatetime.toISOString()
        const durationMinutes = form.durationMinutes > 0 ? form.durationMinutes : 60;
        const enddatetime = new Date(startdatetime.getTime() + durationMinutes * 60 * 1000)
        const enddatetimeValue = enddatetime.toISOString()
        const rosterData = {
          employeeId: form.employeeId,
          hours: durationMinutes / 60,
          role: form.role,
          team: form.team,
          jobTitle: form.jobTitle,
          notes: form.notes,
          availability: form.availability,

          startAt: startdatetimeValue,
          endAt: enddatetimeValue,

          repeatEnabled: form.repeatEnabled,
          repeatType: form.repeatType,
          repeatInterval: form.repeatInterval,
          repeatDays: form.repeatDays,
          repeatDayOfMonth: form.repeatDayOfMonth,
          repeatEnds: form.repeatEnds,
          repeatEndsAfter: form.repeatEndsAfter,
          repeatEndsBy: form.repeatEndsBy,
          showWeekends: showWeekends,
        };

        const payload = {
          tenantId,
          ...rosterData,
        };

        /* ---------------- API CONFIG ---------------- */

        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

        const isEdit = !!selectedEvent?.id;

        const url = isEdit
          ? `${apiUrl}/rosters/${selectedEvent!.rosterId}`
          : `${apiUrl}/rosters`;

        const method = isEdit ? "PUT" : "POST";

        /* ---------------- REQUEST ---------------- */

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData.message || "Failed to save roster");
        }

        const result = await res.json();

        /* ---------------- UI CLEANUP ---------------- */

        setShowRoasterModal(false);
      //   setSelectedEvent(null);

        onSave(result); // parent refreshes calendar
        setIsSubmitting(false)
    }, [
      form,
      validateForm,
      selectedEvent,
      tenantId,
      onSave,
      setShowRoasterModal,
      setSelectedEvent,
      showWeekends,
  ]);

  /* ---------------- HANDLE SHIFT UPDATE ---------------- */
  const handleShiftUpdate = useCallback(async (saveMode?: 'single-shift' | 'all-shifts') => {
    const shiftId = currentShiftId || selectedEvent?.shiftId;
    if (!shiftId || !selectedEvent?.rosterId) {
      alert('No shift selected');
      return;
    }

    try {
      setIsSubmitting(true)
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

      // Use the startAt from form as the new datetime
      const datetime = form.startAt.toISOString();

      const mins = form.durationMinutes > 0 ? form.durationMinutes : 60;
      const duration = `${mins} min`;

      // Use saveMode parameter or fall back to editMode prop
      const effectiveMode = saveMode || editMode;

      const endpoint = effectiveMode === 'single-shift'
        ? `/rosters/shifts/${shiftId}/update`
        : `/rosters/shifts/${shiftId}/update-all`;

      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          rosterId: selectedEvent.rosterId,
          datetime,
          duration,
          availability: form.availability,
          jobTitle: form.jobTitle,
          team: form.team,
          role: form.role,
          notes: form.notes,
          employeeId: form.employeeId,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update shift(s)');
      }

      const result = await res.json();
      console.log('Shift update successful:', result);

      setShowRoasterModal(false);
      if (setSelectedEvent) setSelectedEvent(null);
      onSave(result);
      setIsSubmitting(false)
    } catch (error) {
      console.error('Error updating shift(s):', error);
      alert(`Failed to update: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }, [form, selectedEvent, currentShiftId, editMode, tenantId, onSave, setShowRoasterModal, setSelectedEvent]);

  /* ---------------- DETERMINE WHICH SAVE TO USE ---------------- */
  const handleSave = useCallback((saveMode?: 'single-shift' | 'all-shifts') => {
    if (saveMode || editMode === 'single-shift' || editMode === 'all-shifts') {
      handleShiftUpdate(saveMode);
    } else {
      handleSaveRoster();
    }
  }, [editMode, handleShiftUpdate, handleSaveRoster]);

  if (!showQuoteModal) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full h-[85vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold">
            {editMode === 'single-shift' ? 'Update Shift' : editMode === 'all-shifts' ? 'Update All Shifts' : isEdit ? "Edit Roster" : "Add Roster"}
          </h3>
          <button
            onClick={() => {
              setShowRoasterModal(false);
              setSelectedEvent?.(null);
            }}
            className="text-xl"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-4">
          <div className="grid gap-4">
            <div className="p-4 grid grid-cols-3 gap-4">
              {/* Employee + Name */}
              <div>
                <EmployeeSelect
                  tenantId={tenantId}
                  value={employee}
                  onChange={(c: any) => {
                    setEmployee(c);
                    setForm((p) => ({ ...p, employeeId: c?.id || "" }));
                  }}
                />
              </div>

              <div>
                <label className="text-sm font-medium">Duration (minutes)</label>
                <Input
                  type="number"
                  min={1}
                  value={form.durationMinutes || ""}
                  onChange={(e) =>
                    handleDurationMinutesChange(e.target.value ? parseInt(e.target.value, 10) : 0)
                  }
                  className={errors.durationMinutes ? "border-red-500" : ""}
                />
                {errors.durationMinutes && <p className="text-xs text-red-500 mt-1">{errors.durationMinutes}</p>}
              </div>

              {/* Start + End */}
              <div>
                <label className="text-sm font-medium">Start</label>
                <DateTimePicker
                    value={form.startAt}
                    onChange={(date: any) =>
                    handleStartAtChange(new Date(date))
                  }
                />
              </div>
            </div>
          </div>

          {/* Repeat Toggle */}
            <div className="col-span-2 flex items-center gap-3 mt-2">
                <label className="text-sm font-medium text-gray-700">
                    Repeat Event
                </label>
                <button
                    onClick={toggleRepeat}
                    className={`relative w-10 h-5 rounded-full transition-all ${
                    form.repeatEnabled ? "bg-blue-600" : "bg-gray-300"
                    }`}
                >
                    <span
                    className={`block w-4 h-4 bg-white rounded-full shadow absolute top-0.5 transition-transform ${
                        form.repeatEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                    />
                </button>
            </div>

            {/* Repeat Options */}
            {form.repeatEnabled && (
            <div className="col-span-2 bg-gray-50 p-4 rounded-lg space-y-3">
                {/* Row 1 */}
                <div className="grid grid-cols-5 gap-3">
                {/* Type */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                    Type
                    </label>
                    <select
                    value={form.repeatType}
                    onChange={(e) =>
                        updateRepeatField("repeatType", e.target.value)
                    }
                    className="w-full px-2 py-2 border rounded-md text-xs"
                    >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    </select>
                </div>

                {/* Interval */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                    Every
                    </label>
                    <select
                    value={form.repeatInterval}
                    onChange={(e) =>
                        updateRepeatField("repeatInterval", parseInt(e.target.value))
                    }
                    className="w-full px-2 py-2 border rounded-md text-xs"
                    >
                    {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                        {n}
                        </option>
                    ))}
                    </select>
                </div>

                {/* Weekly Days */}
                {form.repeatType === "weekly" && (
                    <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                        Days
                    </label>
                    <div className="flex flex-wrap gap-1">
                        {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map(
                        (day) => (
                            <label key={day} className="text-xs">
                            <input
                                type="checkbox"
                                checked={form.repeatDays.includes(day)}
                                onChange={(e) => {
                                const days = e.target.checked
                                    ? [...form.repeatDays, day]
                                    : form.repeatDays.filter((d) => d !== day);
                                updateRepeatField("repeatDays", days);
                                }}
                                className="mr-1"
                            />
                            {day.toUpperCase()}
                            </label>
                        )
                        )}
                    </div>
                    </div>
                )}

                {/* Monthly */}
                {form.repeatType === "monthly" && (
                    <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                        Day
                    </label>
                    <select
                        value={form.repeatDayOfMonth}
                        onChange={(e) =>
                        updateRepeatField(
                            "repeatDayOfMonth",
                            parseInt(e.target.value)
                        )
                        }
                        className="w-full px-2 py-2 border rounded-md text-xs"
                    >
                        {[1, 15, 30].map((d) => (
                        <option key={d} value={d}>
                            {d}
                        </option>
                        ))}
                    </select>
                    </div>
                )}

                {/* Preview */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                    Preview
                    </label>
                    <div className="text-xs bg-white border rounded p-2">
                    {`${form.repeatType} every ${form.repeatInterval}`}
                    </div>
                </div>
                </div>

                {/* Row 2 */}
                <div className="grid grid-cols-3 gap-3">
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                    Ends
                    </label>
                    <select
                    value={form.repeatEnds}
                    onChange={(e) =>
                        updateRepeatField("repeatEnds", e.target.value)
                    }
                    className="w-full px-2 py-2 border rounded-md text-xs"
                    >
                    <option value="never">Never</option>
                    <option value="after">After</option>
                    <option value="by">By date</option>
                    </select>
                </div>

                {form.repeatEnds === "after" && (
                    <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                        Occurrences
                    </label>
                    <input
                        type="number"
                        min={1}
                        value={form.repeatEndsAfter}
                        onChange={(e) =>
                        updateRepeatField(
                            "repeatEndsAfter",
                            parseInt(e.target.value)
                        )
                        }
                        className="w-full px-2 py-2 border rounded-md text-xs"
                    />
                    </div>
                )}

                {form.repeatEnds === "by" && (
                    <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                        Date
                    </label>
                    <input
                        type="date"
                        value={form.repeatEndsBy}
                        onChange={(e) =>
                        updateRepeatField("repeatEndsBy", e.target.value)
                        }
                        className="w-full px-2 py-2 border rounded-md text-xs"
                    />
                    </div>
                )}
                </div>
            </div>
            )}

          <div className="p-4 grid grid-cols-2 gap-4">
              {/* Job Title + Team */}
            <div className="w-full">
              <label className="text-sm font-medium">Job Title</label>
              <Input
                value={form.jobTitle}
                onChange={(e) =>
                  setForm({ ...form, jobTitle: e.target.value })
                }
              />
            </div>

            <div className="w-full">
              <label className="text-sm font-medium">Team</label>
              <Select
                value={form.team}
                onValueChange={(v) =>
                  setForm({ ...form, team: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select team" />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((team) => (
                    <SelectItem key={team.id} value={team.name}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="p-4 grid grid-cols-2 gap-4">
            {/* Availability + Role */}
            <div className="w-full">
              <label className="text-sm font-medium">Availability</label>
              <Select
                value={form.availability}
                onValueChange={(v) =>
                  setForm({ ...form, availability: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Confirmed">Confirmed</SelectItem>
                  <SelectItem value="Tentative">Tentative</SelectItem>
                  <SelectItem value="Sick Leave">Sick Leave</SelectItem>
                  <SelectItem value="Holiday Leave">Holiday Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="w-full">
              <label className="text-sm font-medium">Role</label>
              <Select
                value={form.role}
                onValueChange={(v) =>
                  setForm({ ...form, role: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {employeeRoles.map(role => (
                    <SelectItem key={role} value={role}>{role}</SelectItem>
                  ))}
                  {employeeRoles.length === 0 && (
                    <div className="px-3 py-2 text-sm text-gray-400">No roles found</div>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          

          {/* Notes (full width) */}
          <div className="p-4 col-span-2">
            <label className="text-sm font-medium">Notes</label>
            <Textarea
              value={form.notes}
              onChange={(e) =>
                setForm({ ...form, notes: e.target.value })
              }
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-4 border-t justify-end">
          <button
            onClick={() => {
              setShowRoasterModal(false);
              setSelectedEvent?.(null);
            }}
            className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-md text-sm font-medium"
          >
            Cancel
          </button>

          {selectedEvent?.rosterId && (currentShiftId || selectedEvent?.shiftId) ? (
            <>
              <Button
              disabled={isSubmitting}
                onClick={() => handleSave('single-shift')}
                className="bg-blue-500 hover:bg-blue-600"
              >
                Update Single Shift
              </Button>
              <Button
              disabled={isSubmitting}
                onClick={() => handleSave('all-shifts')}
                className="bg-green-500 hover:bg-green-600"
              >
                Update All Shifts
              </Button>
            </>
          ) : (
            <Button
            disabled={isSubmitting}
              onClick={() => handleSave()}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {isEdit ? "Update" : "Save"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
