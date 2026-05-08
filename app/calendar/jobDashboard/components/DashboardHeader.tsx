"use client";

export default function DashboardHeader({ title }: { title: string }) {
  return (
    <header className="px-4 py-2 border-b border-gray-300 bg-[#f3f3f3] flex items-center justify-between text-sm">
      <span className="font-semibold">{title}</span>
      <span className="text-xs text-gray-500">Log Out in 07:22 hrs</span>
    </header>
  );
}
