'use client';
import { PieChart, Pie, Cell, Legend, ResponsiveContainer } from 'recharts';
import { cardContainer } from "@/shared/lib/ui";

const COLORS = ['#4ade80', '#fb7185', '#93c5fd']; // Green, Red/Pink, Light Blue

interface PieChartProps {
    active?: number;
    suspended?: number;
    newThisWeek?: number;
    title?: string;
    labels?: {
        active?: string;
        suspended?: string;
        newThisWeek?: string;
    };
}

export default function ActiveSuspendedPieChart({
    active = 116,
    suspended = 8,
    newThisWeek = 9,
    title = "Active VS Suspended Contractors",
    labels = {
        active: "Active",
        suspended: "Suspended",
        newThisWeek: "New this week"
    }
}: PieChartProps) {
    const data = [
        { name: labels.active || 'Active', value: active },
        { name: labels.suspended || 'Suspended', value: suspended },
        { name: labels.newThisWeek || 'New this week', value: newThisWeek },
    ];
    return (
        <div className={`${cardContainer} p-6 flex flex-col w-full h-[320px] min-w-0`}>
            <h3 className="text-base font-semibold text-gray-900 mb-4">{title}</h3>
            <div className="flex items-center justify-between flex-1">
                {/* Legend on the left */}
                <div className="flex flex-col gap-3 text-sm">
                    <div className="flex items-center gap-2">
                        <span className="inline-block w-3 h-3 rounded-full" style={{ background: COLORS[0] }} />
                        <span className="text-gray-700">{data[0].name}</span>
                        <span className="font-semibold text-gray-900 ml-auto">{data[0].value}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-block w-3 h-3 rounded-full" style={{ background: COLORS[1] }} />
                        <span className="text-gray-700">{data[1].name}</span>
                        <span className="font-semibold text-gray-900 ml-auto">{data[1].value}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-block w-3 h-3 rounded-full" style={{ background: COLORS[2] }} />
                        <span className="text-gray-700">{data[2].name}</span>
                        <span className="font-semibold text-gray-900 ml-auto">{data[2].value}</span>
                    </div>
                </div>

                {/* Chart on the right */}
                <div className="w-[200px] h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={50}
                                outerRadius={90}
                                fill="#8884d8"
                                paddingAngle={0}
                                dataKey="value"
                                label={false}
                                startAngle={90}
                                endAngle={-270}
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
