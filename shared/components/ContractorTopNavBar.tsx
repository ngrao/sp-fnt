import React from "react";
import { FaHome, FaUser, FaPhone, FaBriefcase, FaClipboardList, FaFileInvoiceDollar, FaBell, FaInfoCircle, FaBars } from "react-icons/fa";
import { FaSearch } from "react-icons/fa";

interface ContractorTopNavBarProps {
  isMobile?: boolean;
  onMobileMenuToggle?: () => void;
  sidebarCollapsed?: boolean;
  title?: string;
  subtitle?: string;
}

export default function ContractorTopNavBar({
  isMobile = false,
  onMobileMenuToggle,
  sidebarCollapsed = false,
  title,
  subtitle,
}: ContractorTopNavBarProps) {
  return (
    <div className="topnav-wrapper border-b px-4 py-3 shrink-0 bg-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          {/* Mobile menu button */}
          {isMobile && (
            <button className="mr-3 p-2 md:hidden" onClick={onMobileMenuToggle}>
              <FaBars className="text-lg topnav-icon" />
            </button>
          )}

          {/* Title */}
          <h1 className="topnav-title text-xl font-bold">
            {title || "Dashboard"}{" "}
            <span className="topnav-subtitle font-normal text-base capitalize">| {subtitle || "Contractor Admin"}</span>
          </h1>
        </div>

        {/* Right side - Icons */}
        {!isMobile && (
          <div className="flex items-center gap-4">
            {/* Notifications */}
            <button className="relative">
              <FaBell className="w-5 h-5 topnav-icon hover:topnav-icon-hover transition-colors" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            {/* Help/Info */}
            <button>
              <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center">
                <span className="text-xs text-white font-bold">?</span>
              </div>
            </button>

            {/* Search */}
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 topnav-icon w-4 h-4" />
              <input
                type="text"
                placeholder="Search"
                className="topnav-input pl-10 pr-4 py-2 border rounded-lg text-sm w-64 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
