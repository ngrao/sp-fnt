// Custom bar chart using Chart.js to match expected output
'use client';
import { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { cardContainer } from "@/shared/lib/ui";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface BarChartProps {
    color?: string;
}

interface MonthlyJobStats {
    labels: string[];
    data: number[];
    year: number;
    totalJobs: number;
}

export default function BarChart({ color = '#93c5fd' }: BarChartProps) {
    const [jobsData, setJobsData] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const [labels, setLabels] = useState<string[]>(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function fetchMonthlyStats() {
            try {
                const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
                const currentYear = new Date().getFullYear();
                const response = await fetch(`${API_BASE_URL}/jobs/monthly-stats?year=${currentYear}`);

                if (response.ok) {
                    const data: MonthlyJobStats = await response.json();
                    setJobsData(data.data);
                    setLabels(data.labels);
                    console.log(`Loaded ${data.totalJobs} total jobs for ${data.year}`);
                } else {
                    console.error('Failed to fetch monthly job stats');
                }
            } catch (error) {
                console.error('Error fetching monthly job stats:', error);
            } finally {
                setIsLoading(false);
            }
        }

        fetchMonthlyStats();
    }, []);

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            title: { display: false },
            tooltip: {
                enabled: true,
                backgroundColor: '#1f2937',
                padding: 8,
                displayColors: false,
            },
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: {
                    font: { size: 11 },
                    color: '#6b7280',
                },
                border: {
                    display: false,
                },
            },
            y: {
                beginAtZero: true,
                max: 250,
                grid: {
                    color: '#e5e7eb',
                    drawBorder: false,
                },
                ticks: {
                    font: { size: 11 },
                    color: '#6b7280',
                    stepSize: 50,
                    callback: function (value: any) {
                        return value;
                    }
                },
                border: {
                    display: false,
                },
            },
        },
    };

    const data = {
        labels,
        datasets: [
            {
                label: 'Jobs',
                data: jobsData,
                backgroundColor: color,
                borderRadius: 4,
                barPercentage: 0.6,
                categoryPercentage: 0.8,
            },
        ],
    };

    return (
        <div className={`${cardContainer} p-6 flex flex-col w-full h-[320px] min-w-0`}>
            <h3 className="text-base font-semibold text-gray-900 mb-4">Jobs By Year</h3>
            <div className="flex-1 w-full">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        Loading...
                    </div>
                ) : (
                    <Bar data={data} options={options} />
                )}
            </div>
        </div>
    );
}
