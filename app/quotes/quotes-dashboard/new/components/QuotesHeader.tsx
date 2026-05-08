"use client";

import { useQuoteForm } from "./QuotesFormContext";

export function Header() {
  const { activeTab } = useQuoteForm();

  const titleMap: Record<typeof activeTab, string> = {
    quotes: "Quotes",
    problems: "Problems",
    solutions: "Solutions",
    email: "Email",
  };

  return (
    <header className="px-4 py-2 border-b border-gray-300 bg-[#f3f3f3] flex items-center justify-between text-sm">
      <span className="font-semibold">{titleMap[activeTab]}</span>
      <span className="text-xs text-gray-500">Log Out in 07:22 hrs</span>
    </header>
  );
}
