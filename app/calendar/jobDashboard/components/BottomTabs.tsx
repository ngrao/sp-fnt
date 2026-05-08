/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Briefcase, LogOut, Shield, Wrench } from "lucide-react";
import { useUserStore } from "@/shared/store/useUserStore";

type TabKey = "logout" | "jobs" | "teams" | "extras" | "save";

interface BottomTabsProps {
  onSave?: () => void;
}

function getJobIdFromPathname(pathname: string): string | null {
  const m = pathname.match(/\/calendar\/jobDashboard\/jobs\/([^/?#]+)/i);
  return m?.[1] ?? null;
}

export default function BottomTabs({ onSave }: BottomTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tenantId = searchParams.get("tenantId");
  const jobIdFromQuery = searchParams.get("jobId");
  const jobIdFromPath = getJobIdFromPathname(pathname);
  const selectedJobId = jobIdFromQuery ?? jobIdFromPath;
  const clearAuth = useUserStore((state) => state.clearAuth);

  const active: TabKey = useMemo(() => {
    if (pathname.includes("/calendar/jobDashboard/jobs/")) return "jobs";

    const tab = (searchParams.get("tab") || "jobs").toLowerCase();
    if (tab === "teams") return "teams";
    if (tab === "extras") return "extras";
    if (tab === "save") return "save";
    if (tab === "logout") return "logout";
    return "jobs";
  }, [pathname, searchParams]);

  const go = (tab: TabKey) => {
    if (!tenantId) return;

    if (tab === "save") {
      onSave?.();
      return;
    }

    if (tab === "logout") {
      console.log("TODO: Logout action");
      clearAuth();
      router.push("/login");
      return;
    }

    const params = new URLSearchParams();
    params.set("tenantId", tenantId);
    params.set("tab", tab);
    if (selectedJobId) params.set("jobId", selectedJobId);

    router.push(`/calendar/jobDashboard?${params.toString()}`);
  };

  const items: Array<{
    key: TabKey;
    label: string;
    Icon: any;
    action?: boolean;
    disabled?: boolean;
  }> = [
    { key: "logout", label: "Log Out", Icon: LogOut },
    { key: "jobs", label: "Jobs", Icon: Briefcase },
    { key: "teams", label: "Teams", Icon: Shield },
    { key: "extras", label: "Extras", Icon: Wrench },
    { key: "save", label: "Save", Icon: ArrowRight, action: true, disabled: !onSave },
  ];

  return (
    <div className="w-full">
      {/* subtle top shadow */}
      <div className="h-3 bg-gradient-to-t from-black/10 to-transparent" />

      <div className="border-t border-black/10 bg-white">
        <div className="mx-auto px-2 pb-[calc(env(safe-area-inset-bottom,0px)+6px)] pt-2">
          <div className="flex items-center justify-between">
            {items.map(({ key, label, Icon, action, disabled }) => {
              const isActive = active === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => go(key)}
                  disabled={disabled}
                  className={[
                    "flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition",
                    disabled ? "opacity-40" : "active:scale-[0.98]",
                  ].join(" ")}
                >
                  <div
                    className={[
                      "flex h-10 w-10 items-center justify-center rounded-full transition",
                      isActive
                        ? "bg-[#F97316] text-white shadow-sm"
                        : action
                        ? "bg-black/5 text-[#111827]"
                        : "bg-transparent text-[#6B7280]",
                    ].join(" ")}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className={["text-[11px] leading-none", isActive ? "font-semibold text-[#111827]" : "text-[#6B7280]"].join(" ")}>
                    {label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
