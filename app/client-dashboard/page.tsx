'use client';

import { useState } from 'react';
import { FaHome, FaFileInvoiceDollar, FaClipboardList, FaCalendarAlt, FaBuilding, FaChartBar, FaClock, FaBell, FaSignOutAlt, FaStar, FaPhone, FaEnvelope, FaGlobe, FaChevronLeft, FaChevronRight, FaBars } from 'react-icons/fa';
import { useUserStore } from '@/shared/store/useUserStore';
import { useRouter } from 'next/navigation';

export default function ClientAdminDashboard() {
    const [currentMonth, setCurrentMonth] = useState(new Date(2025, 9, 1)); // October 2025
    const [selectedDate, setSelectedDate] = useState<number | null>(18);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    const user = useUserStore((state) => state.user);
    const clearAuth = useUserStore((state) => state.clearAuth);
    const router = useRouter();

    // Get user initials for avatar
    const getUserInitials = () => {
        if (!user?.name) return 'U';
        const names = user.name.split(' ');
        if (names.length >= 2) {
            return (names[0][0] + names[1][0]).toUpperCase();
        }
        return user.name.substring(0, 2).toUpperCase();
    };

    // Handle logout
    const handleLogout = () => {
        clearAuth();
        router.push('/login');
    };

    // Calendar logic
    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        return { firstDay, daysInMonth };
    };

    const { firstDay, daysInMonth } = getDaysInMonth(currentMonth);
    const monthName = currentMonth.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    const prevMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    };

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Left Sidebar */}
            <aside className={`bg-yellow-50 border-r border-gray-200 flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'w-20' : 'w-64'}`}>
                <div className={`p-6 flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
                    {isSidebarCollapsed ? (
                        <button
                            onClick={() => setIsSidebarCollapsed(false)}
                            className="text-2xl font-bold text-orange-500 hover:text-orange-600 transition-colors cursor-pointer"
                            title="Click to expand sidebar"
                        >
                            SP
                        </button>
                    ) : (
                        <>
                            <h1 className="text-2xl font-bold text-orange-500">SamePage</h1>
                            <button
                                onClick={() => setIsSidebarCollapsed(true)}
                                className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 hover:text-orange-500 transition-colors"
                                title="Collapse Sidebar"
                            >
                                <FaBars className="text-lg" />
                            </button>
                        </>
                    )}
                </div>

                <nav className="flex-1 px-4">
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-orange-500 bg-orange-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Dashboard">
                        <FaHome />
                        {!isSidebarCollapsed && <span className="font-medium">Dashboard</span>}
                    </a>
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Contact">
                        <FaPhone />
                        {!isSidebarCollapsed && <span>Contact</span>}
                    </a>
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Jobs">
                        <FaClipboardList />
                        {!isSidebarCollapsed && <span>Jobs</span>}
                    </a>
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Quote">
                        <FaFileInvoiceDollar />
                        {!isSidebarCollapsed && <span>Quote</span>}
                    </a>
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Invoice">
                        <FaFileInvoiceDollar />
                        {!isSidebarCollapsed && <span>Invoice</span>}
                    </a>
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Property">
                        <FaBuilding />
                        {!isSidebarCollapsed && <span>Property</span>}
                    </a>
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Reports">
                        <FaChartBar />
                        {!isSidebarCollapsed && <span>Reports</span>}
                    </a>
                    <a href="#" className={`flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg mb-1 ${isSidebarCollapsed ? 'justify-center' : ''}`} title="Schedule">
                        <FaCalendarAlt />
                        {!isSidebarCollapsed && <span>Schedule</span>}
                    </a>
                </nav>

                <div className="p-4 border-t border-gray-200">
                    {!isSidebarCollapsed ? (
                        <>
                            <div className="flex items-center gap-3 px-4 py-3">
                                <div className="w-8 h-8 rounded-full bg-orange-200 flex items-center justify-center text-orange-600 font-semibold text-sm">
                                    {getUserInitials()}
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-gray-900">{user?.name || 'Guest User'}</p>
                                    <p className="text-xs text-gray-500">{user?.email || 'No email'}</p>
                                </div>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg w-full"
                            >
                                <FaSignOutAlt />
                                <span>Log Out</span>
                            </button>
                        </>
                    ) : (
                        <div className="flex flex-col items-center gap-3">
                            <div
                                className="w-8 h-8 rounded-full bg-orange-200 flex items-center justify-center text-orange-600 font-semibold text-sm"
                                title={user?.name || 'Guest User'}
                            >
                                {getUserInitials()}
                            </div>
                            <button
                                onClick={handleLogout}
                                className="p-3 text-gray-600 hover:bg-gray-50 rounded-lg"
                                title="Log Out"
                            >
                                <FaSignOutAlt />
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                {/* Header */}
                <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
                    <div>
                        <h2 className="text-2xl font-semibold text-gray-900">Dashboard | <span className="text-orange-500">Client Admin</span></h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <button className="p-2 text-gray-400 hover:text-gray-600">
                            <FaBell className="text-xl" />
                        </button>
                        <button className="p-2 text-gray-400 hover:text-gray-600">
                            <FaClock className="text-xl" />
                        </button>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search"
                                className="pl-4 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 w-64"
                            />
                            <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                                🔍
                            </button>
                        </div>
                    </div>
                </header>

                {/* Content Grid */}
                <div className="p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left Column - Main Content */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* Gallery Section */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">Gallery at a Glance</h3>
                                    <div className="flex items-center gap-4 text-sm text-gray-500">
                                        <a href="#" className="flex items-center gap-1 hover:text-orange-500">
                                            <FaFileInvoiceDollar />
                                            View all
                                        </a>
                                        <a href="#" className="flex items-center gap-1 hover:text-orange-500">
                                            <FaFileInvoiceDollar />
                                            Upload photos
                                        </a>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <img
                                        src="/samepage-property.jpg"
                                        alt="Property 1"
                                        className="w-full h-48 object-cover rounded-lg shadow-sm hover:shadow-md transition-shadow"
                                    />
                                    <img
                                        src="/property2.jpg"
                                        alt="Property 2"
                                        className="w-full h-48 object-cover rounded-lg shadow-sm hover:shadow-md transition-shadow"
                                    />
                                </div>
                            </div>

                            {/* Special Notes */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">Special Notes for Your Property</h3>
                                    <a href="#" className="text-sm text-orange-500 hover:text-orange-600">View notes history</a>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg">
                                        <span className="text-orange-500 text-sm">📋</span>
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-gray-900">This Visit Only <span className="text-gray-500">- Entry Visit</span></p>
                                            <p className="text-sm text-gray-600 mt-1">📋 Upcoming Visit: 18 October, 2025 at 10:00 AM - Quarterly maintenance inspection scheduled</p>
                                        </div>
                                    </div>
                                    <div className="p-3 border border-gray-200 rounded-lg">
                                        <textarea
                                            placeholder="Job Notes"
                                            className="w-full text-sm text-gray-600 border-none focus:outline-none resize-none"
                                            rows={2}
                                        />
                                    </div>
                                </div>
                                <button className="mt-4 px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                    Save notes
                                </button>
                            </div>

                            {/* Scope of Works */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">Scope of Works</h3>
                                    <a href="#" className="text-sm text-orange-500 hover:text-orange-600">View all</a>
                                </div>
                                <ul className="space-y-2">
                                    <li className="flex items-start gap-2 text-sm text-gray-700">
                                        <span className="text-orange-500 mt-1">🔹</span>
                                        <span>HVAC system inspection and filter replacement</span>
                                    </li>
                                    <li className="flex items-start gap-2 text-sm text-gray-700">
                                        <span className="text-orange-500 mt-1">🔹</span>
                                        <span>Gutter cleaning and debris removal</span>
                                    </li>
                                    <li className="flex items-start gap-2 text-sm text-gray-700">
                                        <span className="text-orange-500 mt-1">🔹</span>
                                        <span>Exterior pressure washing</span>
                                    </li>
                                    <li className="flex items-start gap-2 text-sm text-gray-700">
                                        <span className="text-orange-500 mt-1">🔹</span>
                                        <span>Window cleaning (interior and exterior)</span>
                                    </li>
                                    <li className="flex items-start gap-2 text-sm text-gray-700">
                                        <span className="text-orange-500 mt-1">🔹</span>
                                        <span>Lawn maintenance and landscaping touch-ups</span>
                                    </li>
                                </ul>
                            </div>

                            {/* Recent Invoices */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">Recent Invoices</h3>
                                    <a href="#" className="text-sm text-orange-500 hover:text-orange-600">View all</a>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b border-gray-200 text-left">
                                                <th className="pb-3 text-sm font-medium text-gray-600">Invoice</th>
                                                <th className="pb-3 text-sm font-medium text-gray-600">Address</th>
                                                <th className="pb-3 text-sm font-medium text-gray-600">Amount</th>
                                                <th className="pb-3 text-sm font-medium text-gray-600">Due date</th>
                                                <th className="pb-3 text-sm font-medium text-gray-600">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-sm">
                                            <tr className="border-b border-gray-100">
                                                <td className="py-3 text-gray-900">RINV-2025-001</td>
                                                <td className="py-3 text-gray-700">25 King St, Sydney</td>
                                                <td className="py-3 text-gray-900">$450.00</td>
                                                <td className="py-3 text-gray-700">18 Oct 2025</td>
                                                <td className="py-3"><span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs">Paid</span></td>
                                            </tr>
                                            <tr className="border-b border-gray-100">
                                                <td className="py-3 text-gray-900">RINV-2025-002</td>
                                                <td className="py-3 text-gray-700">25 King St, Sydney</td>
                                                <td className="py-3 text-gray-900">$250.00</td>
                                                <td className="py-3 text-gray-700">31 Oct 2025</td>
                                                <td className="py-3"><span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs">Pending</span></td>
                                            </tr>
                                            <tr className="border-b border-gray-100">
                                                <td className="py-3 text-gray-900">RINV-2025-001</td>
                                                <td className="py-3 text-gray-700">50 queen St, Sydney</td>
                                                <td className="py-3 text-gray-900">$450.00</td>
                                                <td className="py-3 text-gray-700">18 Oct 2025</td>
                                                <td className="py-3"><span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs">Paid</span></td>
                                            </tr>
                                            <tr className="border-b border-gray-100">
                                                <td className="py-3 text-gray-900">RINV-2025-002</td>
                                                <td className="py-3 text-gray-700">25 King St, Sydney</td>
                                                <td className="py-3 text-gray-900">$250.00</td>
                                                <td className="py-3 text-gray-700">31 Oct 2025</td>
                                                <td className="py-3"><span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs">Pending</span></td>
                                            </tr>
                                            <tr className="border-b border-gray-100">
                                                <td className="py-3 text-gray-900">RINV-2025-002</td>
                                                <td className="py-3 text-gray-700">25 King St, Sydney</td>
                                                <td className="py-3 text-gray-900">$250.00</td>
                                                <td className="py-3 text-gray-700">31 Oct 2025</td>
                                                <td className="py-3"><span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs">Pending</span></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                <div className="flex items-center justify-center gap-2 mt-4 text-sm">
                                    <button className="px-3 py-1 text-gray-600 hover:text-gray-900">← Previous</button>
                                    <button className="px-3 py-1 bg-orange-500 text-white rounded">1</button>
                                    <button className="px-3 py-1 text-gray-600 hover:text-gray-900">2</button>
                                    <button className="px-3 py-1 text-gray-600 hover:text-gray-900">3</button>
                                    <button className="px-3 py-1 text-gray-600 hover:text-gray-900">4</button>
                                    <button className="px-3 py-1 text-gray-600 hover:text-gray-900">5</button>
                                    <button className="px-3 py-1 text-gray-600 hover:text-gray-900">Next →</button>
                                </div>
                            </div>

                            {/* Feedback Section */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Feedback</h3>
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Client Feedback</label>
                                        <textarea
                                            placeholder="Share your feedback..."
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                                            rows={3}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Contractor Feedback</label>
                                        <textarea
                                            placeholder="Contractor notes..."
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                                            rows={3}
                                        />
                                    </div>
                                </div>
                                <div className="mt-4 flex items-center gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Rate Service <span className="text-xs text-gray-500">(5 stars)</span></label>
                                        <div className="flex items-center gap-1">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <FaStar key={star} className="text-xl text-yellow-400 cursor-pointer hover:text-yellow-500" />
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Rating: <span className="text-orange-500">Excellent service ⭐⭐⭐⭐⭐</span></label>
                                    </div>
                                </div>
                                <button className="mt-4 px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                    Post Feedback
                                </button>
                            </div>

                            {/* Bottom Three Sections Row */}
                            <div className="grid grid-cols-3 gap-6">
                                {/* Create Quote */}
                                <div className="bg-white rounded-lg shadow p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Quote</h3>
                                    <div className="space-y-3">
                                        <input
                                            type="text"
                                            placeholder="Quote name"
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Amount"
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                                        />
                                        <select className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm text-gray-600">
                                            <option>Status</option>
                                            <option>Pending</option>
                                            <option>Approved</option>
                                            <option>Rejected</option>
                                        </select>
                                        <input
                                            type="text"
                                            placeholder="Add text"
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                                        />
                                    </div>
                                    <button className="w-full mt-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                        Create Quote
                                    </button>
                                </div>

                                {/* Quotes review */}
                                <div className="bg-white rounded-lg shadow p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Quotes review</h3>
                                    <div className="space-y-3 text-sm">
                                        <div>
                                            <p className="font-medium text-gray-900 mb-1">Quote Number</p>
                                            <p className="text-gray-600">Lorem Ipsum Lorem Ipsum Lorem Ipsum Lorem Ipsum</p>
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900 mb-1">Contributors to do</p>
                                            <p className="text-gray-600">Lorem Ipsum Lorem Ipsum Lorem Ipsum Lorem Ipsum</p>
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900 mb-1">Accepted quotes</p>
                                            <p className="text-gray-600">Lorem Ipsum Lorem Ipsum Lorem Ipsum Lorem Ipsum</p>
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900 mb-1">Declined Quotes</p>
                                            <p className="text-gray-600">Lorem Ipsum Lorem Ipsum Lorem Ipsum Lorem Ipsum</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Create Quick Links */}
                                <div className="bg-white rounded-lg shadow p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Quick Links</h3>
                                    <p className="text-sm text-gray-600 mb-4">Create a one time quick link to this page to email out.</p>
                                    <div className="space-y-3">
                                        <input
                                            type="text"
                                            placeholder="Who are they?"
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Their first name"
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                                        />
                                        <input
                                            type="email"
                                            placeholder="Their email"
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                                        />
                                    </div>
                                    <button className="w-full mt-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                        Create Quick Links
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Sidebar */}
                        <div className="space-y-6">
                            {/* Upcoming Service Date */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming service date</h3>
                                <div className="text-center mb-4">
                                    <div className="text-4xl font-bold text-orange-500">18 October 2025</div>
                                    <div className="text-lg text-gray-600">10:00 AM</div>
                                </div>

                                {/* Calendar */}
                                <div className="border border-gray-200 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-4">
                                        <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded">
                                            <FaChevronLeft className="text-gray-600" />
                                        </button>
                                        <h4 className="font-semibold text-gray-900">{monthName}</h4>
                                        <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded">
                                            <FaChevronRight className="text-gray-600" />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-7 gap-1">
                                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                                            <div key={i} className="text-center text-xs font-medium text-gray-500 py-2">
                                                {day}
                                            </div>
                                        ))}
                                        {Array.from({ length: firstDay }, (_, i) => (
                                            <div key={`empty-${i}`} className="text-center py-2"></div>
                                        ))}
                                        {Array.from({ length: daysInMonth }, (_, i) => {
                                            const day = i + 1;
                                            const isSelected = day === selectedDate;
                                            const isToday = day === 18;
                                            return (
                                                <button
                                                    key={day}
                                                    onClick={() => setSelectedDate(day)}
                                                    className={`text-center py-2 text-sm rounded-full hover:bg-gray-100 ${isSelected ? 'bg-orange-500 text-white font-bold' :
                                                        isToday ? 'bg-orange-100 text-orange-600 font-semibold' :
                                                            'text-gray-700'
                                                        }`}
                                                >
                                                    {day}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Service Badges */}
                                <div className="mt-4 space-y-2">
                                    <div className="flex items-center gap-2">
                                        <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                                        <span className="text-sm text-gray-700">Past services</span>
                                        <span className="ml-auto px-2 py-1 bg-orange-100 text-orange-600 text-xs rounded">Upcoming services</span>
                                    </div>
                                </div>

                                {/* Next Services */}
                                <div className="mt-4 p-3 bg-orange-50 rounded-lg">
                                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Next services</h4>
                                    <p className="text-xs text-gray-600">🔹 Gardening services by Pristine Properties on 18 October 2025</p>
                                    <p className="text-xs text-gray-600 mt-1">🔹 Plumbing services by Pristine Properties on 31 October 2025</p>
                                </div>
                            </div>

                            {/* Contacts */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">Contacts</h3>
                                    <button className="text-orange-500 hover:text-orange-600">✏️ Edit</button>
                                </div>
                                <div className="space-y-4">
                                    <div className="flex items-start gap-3">
                                        <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-600 font-semibold text-sm">
                                            JS
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-semibold text-gray-900">John Smith</h4>
                                            <p className="text-xs text-gray-500">Property Manager</p>
                                            <div className="mt-2 space-y-1 text-xs text-gray-600">
                                                <p className="flex items-center gap-2">
                                                    <FaPhone className="text-orange-500" />
                                                    Mobile: 0404 456 940
                                                </p>
                                                <p className="flex items-center gap-2">
                                                    <FaEnvelope className="text-orange-500" />
                                                    <a href="mailto:john@example.com" className="text-orange-500 hover:underline">john@pristineproperties.com</a>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3 pt-4 border-t border-gray-200">
                                        <div className="w-10 h-10 rounded-full bg-purple-200 flex items-center justify-center text-purple-600 font-semibold text-sm">
                                            SJ
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-semibold text-gray-900">Sarah Johnson</h4>
                                            <p className="text-xs text-gray-500">Maintenance Coordinator</p>
                                            <div className="mt-2 space-y-1 text-xs text-gray-600">
                                                <p className="flex items-center gap-2">
                                                    <FaPhone className="text-orange-500" />
                                                    Office: 0404 456 940
                                                </p>
                                                <p className="flex items-center gap-2">
                                                    <FaEnvelope className="text-orange-500" />
                                                    <a href="mailto:sarah@example.com" className="text-orange-500 hover:underline">sarah@pristineproperties.com</a>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <button className="w-full mt-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                    View All
                                </button>
                            </div>

                            {/* Who's Servicing Our Property */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">Who's Servicing Our Property</h3>
                                    <button className="text-gray-400 hover:text-gray-600">❓</button>
                                </div>
                                <div className="text-center mb-4">
                                    <div className="h-16 bg-gradient-to-r from-green-100 to-green-200 rounded-lg flex items-center justify-center mb-2">
                                        <span className="text-lg font-bold text-green-700">Pristine Properties</span>
                                    </div>
                                    <h4 className="font-semibold text-gray-900">Gardening Contact</h4>
                                    <p className="text-sm text-gray-600 mt-2">
                                        Name: John Smith<br />
                                        Mobile: 0404 456 940
                                    </p>
                                    <p className="text-sm text-orange-500 mt-2">
                                        <a href="mailto:john@example.com" className="hover:underline">john@pristineproperties.com</a>
                                    </p>
                                    <p className="text-sm text-gray-600 mt-2">
                                        <span className="font-medium">Office phone</span><br />
                                        Primary: 1300XXXX 082
                                    </p>
                                    <p className="text-sm text-gray-600 mt-2">
                                        <span className="font-medium">Website</span><br />
                                        <a href="#" className="text-orange-500 hover:underline">pristineproperties.com.au</a>
                                    </p>
                                </div>
                                <div className="space-y-2 text-sm">
                                    <div className="p-2 bg-red-50 rounded flex items-center gap-2">
                                        <span className="text-red-500">📄</span>
                                        <a href="#" className="text-red-500 hover:underline">Public liability 2024-2025</a>
                                    </div>
                                    <div className="p-2 bg-red-50 rounded flex items-center gap-2">
                                        <span className="text-red-500">📄</span>
                                        <a href="#" className="text-red-500 hover:underline">Workers Comp 2021-2023</a>
                                    </div>
                                </div>

                                {/* Invite Section */}
                                <div className="mt-6 pt-6 border-t border-gray-200">
                                    <h4 className="font-semibold text-gray-900 mb-3">Invite neighbours & contractors</h4>
                                    <input
                                        type="text"
                                        placeholder="Write one here"
                                        className="w-full p-2 border border-gray-300 rounded mb-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Their first name"
                                        className="w-full p-2 border border-gray-300 rounded mb-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                                    />
                                    <input
                                        type="email"
                                        placeholder="Their email"
                                        className="w-full p-2 border border-gray-300 rounded mb-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                                    />
                                    <button className="w-full py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                        Invite
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
