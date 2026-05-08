/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { API_BASE_URL, API_ENDPOINTS } from "@/shared/lib/config/config";
import { useUserStore } from "@/shared/store/useUserStore";

interface TeamMember {
  id: string;
  name: string;
  userId: string | null;
  jobTitle: string;
}

export default function TeamsTab() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  const user = useUserStore((state) => state.user);

  const [teamName, setTeamName] = useState<string | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Track which role sections are collapsed
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!tenantId || !user?.id) return;

    let alive = true;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const url = `${API_BASE_URL}${API_ENDPOINTS.teams.teams}/members?tenantId=${encodeURIComponent(tenantId)}&userId=${encodeURIComponent(user.id)}`;
        const res = await fetch(url, { method: "GET", cache: "no-store" });
        if (!res.ok) throw new Error(`Failed to load team (${res.status})`);

        const data = await res.json();
        if (alive) {
          setTeamName(data.teamName || null);
          setMembers(Array.isArray(data.members) ? data.members : []);
        }
      } catch (e: any) {
        if (alive) setError(e?.message ?? "Failed to load team");
      } finally {
        if (alive) setLoading(false);
      }
    };

    void load();
    return () => { alive = false; };
  }, [tenantId, user]);

  const toggleSection = (role: string) => {
    setCollapsed((prev) => ({ ...prev, [role]: !prev[role] }));
  };

  if (loading) return <div className="text-sm text-[#6B7280]">Loading…</div>;
  if (error) return <div className="text-sm text-red-600">{error}</div>;
  if (members.length === 0) {
    return <div className="text-sm text-[#6B7280]">No team members found.</div>;
  }

  // Group members by jobTitle/role
  const grouped: Record<string, TeamMember[]> = {};
  for (const m of members) {
    const key = m.jobTitle || "Team Member";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(m);
  }

  const roles = Object.keys(grouped).sort();

  return (
    <div className="flex flex-col gap-3">
      {/* Team name header */}
      {teamName && (
        <div className="rounded-md border border-black/10 bg-white px-3 py-2">
          <div className="text-[11px] text-[#6B7280] uppercase">Team</div>
          <div className="text-[14px] font-semibold text-[#111827]">{teamName}</div>
        </div>
      )}

      {/* Members grouped by Job Title/Role — collapsible */}
      {roles.map((role) => {
        const isCollapsed = collapsed[role] ?? false;
        const roleMembers = grouped[role];

        return (
          <div key={role} className="rounded-md border border-black/10 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection(role)}
              className="w-full flex items-center justify-between px-3 py-2.5 bg-blue-500 hover:bg-blue-500 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold text-white">{role}</span>
                <span className="text-[11px] text-[#6B7280] bg-gray-200 rounded-full px-1.5 py-0.5">
                  {roleMembers.length}
                </span>
              </div>
              <span className="text-white text-sm select-none">
                {isCollapsed ? "▸" : "▾"}
              </span>
            </button>

            {!isCollapsed && (
              <div className="divide-y divide-gray-100">
                {roleMembers.map((member) => (
                  <div key={member.id} className="px-3 py-2 flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[12px] font-semibold shrink-0">
                      {member.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#111827] truncate">{member.name}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
