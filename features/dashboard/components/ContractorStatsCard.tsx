import React from "react";
import { Building2, Briefcase, FileText, Receipt } from "lucide-react";
import { cardContainer, cardContainerHover } from "@/shared/lib/ui";

interface ContractorStatsCardProps {
    label: string;
    value: string | number;
    sublabel?: string;
    children?: React.ReactNode;
}

const iconMap = {
    Properties: { icon: Building2, bgColor: "bg-blue-100", iconColor: "text-blue-600" },
    Jobs: { icon: Briefcase, bgColor: "bg-blue-100", iconColor: "text-blue-600" },
    Quotes: { icon: FileText, bgColor: "bg-blue-100", iconColor: "text-blue-600" },
    Invoices: { icon: Receipt, bgColor: "bg-blue-100", iconColor: "text-blue-600" },
};

export default function ContractorStatsCard({ label, value, sublabel, children }: ContractorStatsCardProps) {
    const iconData = iconMap[label as keyof typeof iconMap] || iconMap.Properties;
    const { icon: IconComponent, bgColor, iconColor } = iconData;

    // Parse sublabel to add colors
    const renderSublabel = () => {
        if (!sublabel) return null;

        // Split by comma
        const parts = sublabel.split(',').map(part => part.trim());

        return (
            <div className="text-[11px] leading-snug mt-1 space-y-0">
                {parts.map((part, index) => {
                    // Extract label and number
                    const match = part.match(/^(.+?)\s+(.+)$/);
                    if (!match) return null;

                    const [, labelText, numberText] = match;
                    const isPositive = /approved|completed|paid|active/i.test(labelText);
                    const isNegative = /declined|pending|overdue|suspended|inactive/i.test(labelText);

                    return (
                        <div key={index} className={isPositive ? "text-green-600" : isNegative ? "text-red-500" : "text-gray-600"}>
                            <span className="font-medium text-[11px]">{labelText} {numberText}</span>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className={`${cardContainer} ${cardContainerHover} p-3 flex items-center gap-2.5 w-full relative min-h-[90px]`}>
            {/* Icon */}
            <div className={`${bgColor} p-2 rounded-full flex-shrink-0`}>
                <IconComponent className={`w-5 h-5 ${iconColor}`} />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="text-2xl font-bold text-gray-900 leading-none mb-1">
                    {value}
                </div>
                <div className="text-xs text-gray-600 font-normal mb-0.5">{label}</div>
                {renderSublabel()}
            </div>

            {/* Options menu */}
            <button className="text-gray-400 hover:text-gray-600 text-base flex-shrink-0 absolute top-2 right-2" title="Options">
                &#8942;
            </button>
        </div>
    );
}

