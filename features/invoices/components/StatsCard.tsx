import React from "react";
import { Building2, Briefcase, FileText, Receipt } from "lucide-react";
import { cardContainer, cardContainerHover } from "@/shared/lib/ui";

interface InvoiceStatsCardProps {
    label: string;
    value: string | number;
    sublabel?: string;
    children?: React.ReactNode;
}

export default function StatsCard({ label, value, sublabel, children }: InvoiceStatsCardProps) {
    return (
        <div className={`${cardContainer} ${cardContainerHover} p-3 flex items-center gap-2.5 w-full relative min-h-[90px]`}>
            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="text-xs text-gray-600 font-normal mb-0.5">{label}</div>
                <div className="text-2xl font-bold text-gray-900 leading-none mb-1">
                    {value}
                </div>
                
                <div>{sublabel}</div>
            </div>

            {/* Options menu */}
            <button className="text-gray-400 hover:text-gray-600 text-base flex-shrink-0 absolute top-2 right-2" title="Options">
                &#8942;
            </button>
        </div>
    );
}

